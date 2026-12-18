//! 웹소켓 통로 — 한 포트에서 정적 파일(페이지 · 뷰 · 데이터)을 내주고, `/ws`로 붙은 뷰와 JSON 글 프레임 하나에 메시지 하나씩 주고받는다.
//!
//! 휴대폰 브라우저가 같은 기기의 `127.0.0.1`로 붙는 쓰임이라 바깥 주소에는 열지 않는다(주소는 부르는 쪽이 정하고, 프로그램은 `127.0.0.1`만 쓴다).
//! 연결마다 스레드 하나: HTTP 요청이면 파일 하나를 내주고 닫고, 웹소켓이면 짧은 읽기 시한으로 「보낼 것 보내기 · 온 것 읽기」를 돈다.
//! 다른 사이트의 페이지가 이 포트의 `/ws`에 붙지 못하게 `Origin`이 있으면 이 서버의 주소(`127.0.0.1` · `localhost`와 같은 포트)일 때만 받는다.

use super::Link;
use serde_json::Value;
use std::io::{self, Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::mpsc::{channel, Receiver, Sender};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::Duration;
use tungstenite::handshake::derive_accept_key;
use tungstenite::protocol::{Role, WebSocket};
use tungstenite::Message;

/// 웹소켓 경로.
pub const WS_PATH: &str = "/ws";
/// 틀(통로 장치 — 아래 셋도): 요청 머리의 최대 길이 — 브라우저의 요청은 이보다 훨씬 작다.
const MAX_HEAD: usize = 16 * 1024;
/// 요청 머리를 기다리는 최대 시간 — 머리를 보내지 않는 연결이 스레드를 붙잡지 않게.
const HEAD_WAIT: Duration = Duration::from_secs(10);
/// 웹소켓 연결의 읽기 시한 — 이만큼 온 것이 없으면 보낼 것을 보내러 돈다(보낼 때의 늦음이 이보다 크지 않다).
const POLL: Duration = Duration::from_millis(4);

/// 붙은 뷰마다 보낼 줄.
type Clients = Arc<Mutex<Vec<Sender<Arc<str>>>>>;

/// 웹소켓 통로의 엔진 쪽 끝 — [`serve`]로 만든다.
#[derive(Debug)]
pub struct WsLink {
    /// 모든 뷰에서 온 메시지(온 차례).
    incoming: Receiver<Value>,
    /// 붙어 있는 뷰들에게 보낼 줄.
    clients: Clients,
    /// 받는 주소.
    addr: SocketAddr,
}

impl WsLink {
    /// 받는 주소(포트 0으로 열었을 때 실제 포트를 얻는다).
    pub fn addr(&self) -> SocketAddr {
        self.addr
    }

    /// 지금 붙어 있는 뷰 수.
    pub fn views(&self) -> usize {
        self.clients.lock().map(|c| c.len()).unwrap_or(0)
    }
}

impl Link for WsLink {
    fn recv(&mut self) -> Vec<Value> {
        self.incoming.try_iter().collect()
    }

    fn send(&mut self, msg: &Value) {
        let text: Arc<str> = Arc::from(msg.to_string());
        if let Ok(mut c) = self.clients.lock() {
            // 끊긴 뷰(받는 쪽 스레드가 끝남)는 목록에서 뺀다.
            c.retain(|tx| tx.send(Arc::clone(&text)).is_ok());
        }
    }
}

/// 받는 소켓으로 서버를 띄운다 — 정적 파일의 뿌리 폴더는 `root`. 연결을 받는 스레드를 따로 돌리고 곧 돌아온다.
pub fn serve(listener: TcpListener, root: PathBuf) -> io::Result<WsLink> {
    let addr = listener.local_addr()?;
    let (in_tx, incoming) = channel();
    let clients: Clients = Arc::new(Mutex::new(Vec::new()));
    let cl = Arc::clone(&clients);
    let root = Arc::new(root);
    thread::spawn(move || {
        for stream in listener.incoming() {
            let Ok(stream) = stream else { continue };
            let (in_tx, cl, root) = (in_tx.clone(), Arc::clone(&cl), Arc::clone(&root));
            thread::spawn(move || handle(stream, &root, addr.port(), &in_tx, &cl));
        }
    });
    Ok(WsLink { incoming, clients, addr })
}

/// 읽은 요청 머리.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Head {
    /// 방법(`GET` · `HEAD` …).
    pub method: String,
    /// 요청 대상(경로와 질의, 풀지 않은 것).
    pub target: String,
    /// 머리들 — (소문자 이름, 값), 온 차례.
    pub headers: Vec<(String, String)>,
}

impl Head {
    /// 머리 하나의 값(이름은 소문자로).
    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers.iter().find(|(k, _)| k == name).map(|(_, v)| v.as_str())
    }

    /// 질의 앞까지의 경로.
    pub fn path(&self) -> &str {
        self.target.split_once('?').map_or(self.target.as_str(), |(p, _)| p)
    }
}

/// 요청 머리를 읽는다 — (머리, 머리 뒤에 이미 읽힌 바이트).
pub fn read_head(stream: &mut impl Read) -> io::Result<(Head, Vec<u8>)> {
    let bad = |why: &str| io::Error::new(io::ErrorKind::InvalidData, why.to_string());
    let mut buf = Vec::new();
    let mut chunk = [0u8; 2048];
    let end = loop {
        if let Some(i) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
            break i;
        }
        if buf.len() > MAX_HEAD {
            return Err(bad("요청 머리가 너무 길다"));
        }
        let n = stream.read(&mut chunk)?;
        if n == 0 {
            return Err(bad("요청 머리가 끝나기 전에 닫혔다"));
        }
        buf.extend_from_slice(&chunk[..n]);
    };
    let text = String::from_utf8_lossy(&buf[..end]).into_owned();
    let mut lines = text.split("\r\n");
    let mut first = lines.next().unwrap_or("").split_whitespace();
    let (Some(method), Some(target)) = (first.next(), first.next()) else {
        return Err(bad("요청 줄이 아니다"));
    };
    let headers = lines.filter_map(|l| l.split_once(':')).map(|(k, v)| (k.trim().to_ascii_lowercase(), v.trim().to_string())).collect::<Vec<_>>();
    Ok((Head { method: method.to_string(), target: target.to_string(), headers }, buf[end + 4..].to_vec()))
}

/// `%XX`를 푼다(경로). 잘못된 `%`는 그대로 둔다. 풀린 바이트가 UTF-8이 아니면 대체 글자로.
pub fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        let hex = |c: u8| (c as char).to_digit(16);
        if b[i] == b'%' && i + 2 < b.len() {
            if let (Some(h), Some(l)) = (hex(b[i + 1]), hex(b[i + 2])) {
                out.push((h * 16 + l) as u8);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// 경로 → 뿌리 폴더 안의 파일 자리. `/`는 `index.html`. `..` · 점으로 시작하는 조각(`.git` 등) · 역슬래시는 받지 않는다(`None`).
pub fn file_of(root: &Path, path: &str) -> Option<PathBuf> {
    let path = percent_decode(path);
    let rel = if path == "/" { "index.html" } else { path.trim_start_matches('/') };
    let mut out = root.to_path_buf();
    for seg in rel.split('/') {
        if seg.is_empty() {
            continue;
        }
        if seg.starts_with('.') || seg.contains('\\') || seg.contains('\0') {
            return None;
        }
        out.push(seg);
    }
    Some(out)
}

/// 확장자 → 내용 종류.
pub fn content_type(p: &Path) -> &'static str {
    match p.extension().and_then(|e| e.to_str()).unwrap_or("") {
        "html" => "text/html; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "webp" => "image/webp",
        "woff2" => "font/woff2",
        "woff" => "font/woff",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        "wasm" => "application/wasm",
        "webmanifest" => "application/manifest+json",
        "md" | "txt" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

/// 응답 하나를 쓴다(`Connection: close`). `body`가 `None`이면 머리만(HEAD).
fn respond(stream: &mut TcpStream, status: &str, ctype: &str, len: usize, body: Option<&[u8]>) {
    let head = format!("HTTP/1.1 {status}\r\nContent-Type: {ctype}\r\nContent-Length: {len}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n");
    let _ = stream.write_all(head.as_bytes());
    if let Some(b) = body {
        let _ = stream.write_all(b);
    }
    let _ = stream.flush();
}

/// 글 응답(오류).
fn respond_text(stream: &mut TcpStream, status: &str, text: &str) {
    respond(stream, status, "text/plain; charset=utf-8", text.len(), Some(text.as_bytes()));
}

/// 머리 값에 낱말이 있나(쉼표로 나뉜 목록, 대소문자 무시).
fn has_token(v: Option<&str>, word: &str) -> bool {
    v.is_some_and(|v| v.split(',').any(|t| t.trim().eq_ignore_ascii_case(word)))
}

/// 웹소켓을 열어도 되는 `Origin`인가 — 없거나(브라우저가 아닌 시험 도구), 이 서버의 주소.
pub fn origin_ok(origin: Option<&str>, port: u16) -> bool {
    match origin {
        None => true,
        Some(o) => o == format!("http://127.0.0.1:{port}") || o == format!("http://localhost:{port}"),
    }
}

/// 연결 하나를 처리한다.
fn handle(mut stream: TcpStream, root: &Path, port: u16, in_tx: &Sender<Value>, clients: &Clients) {
    let _ = stream.set_read_timeout(Some(HEAD_WAIT));
    let (head, rest) = match read_head(&mut stream) {
        Ok(h) => h,
        Err(e) => return respond_text(&mut stream, "400 Bad Request", &e.to_string()),
    };
    if head.path() == WS_PATH {
        return upgrade(stream, &head, rest, port, in_tx, clients);
    }
    let is_head = head.method == "HEAD";
    if head.method != "GET" && !is_head {
        return respond_text(&mut stream, "405 Method Not Allowed", "GET만 받는다");
    }
    match file_of(root, head.path()) {
        Some(p) if p.is_file() => match std::fs::read(&p) {
            Ok(b) => respond(&mut stream, "200 OK", content_type(&p), b.len(), if is_head { None } else { Some(&b) }),
            Err(e) => respond_text(&mut stream, "500 Internal Server Error", &e.to_string()),
        },
        _ => respond_text(&mut stream, "404 Not Found", "없는 파일"),
    }
}

/// 웹소켓 손잡이를 받고, 연결이 끊길 때까지 보낼 것 보내기 · 온 것 읽기를 돈다.
fn upgrade(mut stream: TcpStream, head: &Head, rest: Vec<u8>, port: u16, in_tx: &Sender<Value>, clients: &Clients) {
    let key = head.header("sec-websocket-key");
    let ok = head.method == "GET"
        && has_token(head.header("upgrade"), "websocket")
        && has_token(head.header("connection"), "upgrade")
        && head.header("sec-websocket-version") == Some("13");
    let Some(key) = key.filter(|_| ok) else {
        return respond_text(&mut stream, "400 Bad Request", "웹소켓 손잡이가 아니다");
    };
    if !origin_ok(head.header("origin"), port) {
        return respond_text(&mut stream, "403 Forbidden", "이 서버의 페이지만 붙을 수 있다");
    }
    let accept = derive_accept_key(key.as_bytes());
    let reply = format!("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {accept}\r\n\r\n");
    if stream.write_all(reply.as_bytes()).is_err() {
        return;
    }
    let _ = stream.set_nodelay(true);
    if stream.set_read_timeout(Some(POLL)).is_err() {
        return;
    }
    let (out_tx, out_rx) = channel::<Arc<str>>();
    if let Ok(mut c) = clients.lock() {
        c.push(out_tx);
    }
    let mut ws = WebSocket::from_partially_read(stream, rest, Role::Server, None);
    pump(&mut ws, &out_rx, in_tx);
}

/// 연결 하나의 돌기 — 끊기면 돌아온다(보낼 줄은 이 함수가 끝나며 닫히고, 통로가 다음에 보낼 때 목록에서 빠진다).
fn pump(ws: &mut WebSocket<TcpStream>, out_rx: &Receiver<Arc<str>>, in_tx: &Sender<Value>) {
    loop {
        for text in out_rx.try_iter() {
            if ws.send(Message::text(&*text)).is_err() {
                return;
            }
        }
        match ws.read() {
            Ok(Message::Text(t)) => {
                // JSON이 아닌 글은 버린다(뷰는 늘 JSON 객체를 보낸다).
                if let Ok(v) = serde_json::from_str::<Value>(t.as_str()) {
                    if in_tx.send(v).is_err() {
                        return;
                    }
                }
            }
            Ok(_) => {}
            Err(tungstenite::Error::Io(e)) if matches!(e.kind(), io::ErrorKind::WouldBlock | io::ErrorKind::TimedOut) => {}
            Err(_) => return,
        }
    }
}

#[cfg(test)]
mod tests {
    //! 요청 머리 읽기 · 경로 → 파일 · Origin 판별(소켓 왕복은 tests/ws_roundtrip.rs).
    use super::{content_type, file_of, origin_ok, percent_decode, read_head};
    use std::path::Path;

    /// 머리와 그 뒤 바이트를 나눈다.
    #[test]
    fn reads_head() {
        let raw = b"GET /ws?x=1 HTTP/1.1\r\nHost: a\r\nUpgrade: WebSocket\r\n\r\nxyz";
        let (h, rest) = read_head(&mut &raw[..]).unwrap();
        assert_eq!((h.method.as_str(), h.path()), ("GET", "/ws"));
        assert_eq!(h.header("upgrade"), Some("WebSocket"));
        assert_eq!(rest, b"xyz");
        assert!(read_head(&mut &b"GET / HTTP/1.1\r\n"[..]).is_err());
        assert!(read_head(&mut &b"\r\n\r\n"[..]).is_err());
    }

    /// 뿌리 밖 · 숨은 파일로는 가지 않는다.
    #[test]
    fn maps_paths() {
        let r = Path::new("/r");
        assert_eq!(file_of(r, "/"), Some(Path::new("/r/index.html").to_path_buf()));
        assert_eq!(file_of(r, "/host/ws.js"), Some(Path::new("/r/host/ws.js").to_path_buf()));
        assert_eq!(file_of(r, "/fonts/%ED%95%9C.ttf"), Some(Path::new("/r/fonts/한.ttf").to_path_buf()));
        assert_eq!(file_of(r, "/../etc/passwd"), None);
        assert_eq!(file_of(r, "/%2e%2e/etc"), None);
        assert_eq!(file_of(r, "/.git/config"), None);
        assert_eq!(content_type(Path::new("a.js")), "text/javascript; charset=utf-8");
        assert_eq!(percent_decode("100%"), "100%");
        assert_eq!(percent_decode("%zz%4"), "%zz%4");
    }

    /// 이 서버의 페이지만 웹소켓에 붙는다.
    #[test]
    fn checks_origin() {
        assert!(origin_ok(None, 8950));
        assert!(origin_ok(Some("http://127.0.0.1:8950"), 8950));
        assert!(origin_ok(Some("http://localhost:8950"), 8950));
        assert!(!origin_ok(Some("http://127.0.0.1:8951"), 8950));
        assert!(!origin_ok(Some("https://example.com"), 8950));
    }
}
