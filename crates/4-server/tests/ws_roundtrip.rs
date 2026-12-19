//! 웹소켓 통로 왕복 — 실제 소켓으로 서버를 띄우고(포트 0), 가짜 엔진을 현실 시간으로 민다.
//!
//! 접속 → `hello` 명령 → `full`(+ `surface`) 받기 → `control` 보내기 → 그 조작이 실린 `tick` 받기.
//! 같은 포트의 정적 파일 서빙(페이지 · 숨은 파일 막기)과 다른 사이트 `Origin`의 웹소켓 거절도 본다.

mod common;

use serde_json::{json, Value};
use std::io::{Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};
use tungstenite::Message;
use wiz_server::engine::Engine;
use wiz_server::host::Host;
use wiz_server::link::ws;
use wiz_server::stub::StubEngine;
use wiz_server::view3d::View3d;

/// 서버를 띄우고 host를 스레드에서 돌린다 — (주소, 멈춤 깃발).
fn start() -> (SocketAddr, Arc<AtomicBool>) {
    let d = common::data();
    let e = StubEngine::build(&d, 5, None, None).unwrap();
    let link = ws::serve(TcpListener::bind("127.0.0.1:0").unwrap(), common::root()).unwrap();
    let addr = link.addr();
    let stop = Arc::new(AtomicBool::new(false));
    let s2 = Arc::clone(&stop);
    let w = d.world().clone();
    std::thread::spawn(move || Host::new(e, link, View3d::new(&w, common::surface()), None).run(&s2));
    (addr, stop)
}

/// HTTP 요청 하나의 응답 전체.
fn get(addr: SocketAddr, path: &str) -> String {
    let mut s = TcpStream::connect(addr).unwrap();
    write!(s, "GET {path} HTTP/1.1\r\nHost: x\r\n\r\n").unwrap();
    let mut out = Vec::new();
    s.read_to_end(&mut out).unwrap();
    String::from_utf8_lossy(&out).into_owned()
}

/// 조건에 맞는 메시지가 올 때까지 읽는다(5초 안).
fn wait_for(ws: &mut tungstenite::WebSocket<TcpStream>, what: &str, ok: impl Fn(&Value) -> bool) -> Value {
    let end = Instant::now() + Duration::from_secs(5);
    while Instant::now() < end {
        match ws.read() {
            Ok(Message::Text(t)) => {
                let v: Value = serde_json::from_str(t.as_str()).unwrap();
                if ok(&v) {
                    return v;
                }
            }
            Ok(_) => {}
            Err(tungstenite::Error::Io(e)) if matches!(e.kind(), std::io::ErrorKind::WouldBlock | std::io::ErrorKind::TimedOut) => {}
            Err(e) => panic!("{what}: 연결이 끊김 — {e}"),
        }
    }
    panic!("{what}: 5초 안에 오지 않음");
}

/// 접속 → hello → full · surface → control → 그 조작이 실린 tick.
#[test]
fn websocket_roundtrip() {
    let (addr, stop) = start();
    let stream = TcpStream::connect(addr).unwrap();
    stream.set_read_timeout(Some(Duration::from_millis(200))).unwrap();
    let (mut ws, resp) = tungstenite::client(format!("ws://{addr}/ws"), stream).unwrap();
    assert_eq!(resp.status().as_u16(), 101);
    ws.send(Message::text(json!({"t": "command", "cmd": "hello"}).to_string())).unwrap();
    let full = wait_for(&mut ws, "full", |m| m["t"] == "full");
    assert!(full["content"]["spells"].is_object());
    let n = full["world"]["cells"].as_array().unwrap().len();
    let surf = wait_for(&mut ws, "surface", |m| m["t"] == "surface" && m["all"] == true);
    assert_eq!(surf["cols"].as_array().unwrap().len(), n);
    ws.send(Message::text(json!({"t": "control", "aim": {"x": 7.25, "z": 1.0}, "first": true, "mode": "cast", "armed": 0}).to_string())).unwrap();
    let t = wait_for(&mut ws, "조작이 실린 tick", |m| m["t"] == "tick" && m["ctl"]["aim"]["x"] == 7.25);
    assert_eq!(t["ctl"]["downMode"], "cast");
    assert!(t["tick"].as_u64().unwrap() > 0, "시계가 틱을 밀었다");
    stop.store(true, Ordering::Relaxed);
}

/// 같은 포트에서 페이지를 내주고, 숨은 파일 · 없는 파일은 404, 다른 사이트의 웹소켓은 403.
#[test]
fn static_files_and_origin() {
    let (addr, stop) = start();
    let page = get(addr, "/index.html?engine=rust");
    assert!(page.starts_with("HTTP/1.1 200 OK"), "{}", &page[..40.min(page.len())]);
    assert!(page.contains("text/html") && page.contains("<!DOCTYPE html>"));
    assert!(get(addr, "/").starts_with("HTTP/1.1 200 OK"));
    assert!(get(addr, "/host/ws.js").contains("text/javascript"));
    assert!(get(addr, "/.git/HEAD").starts_with("HTTP/1.1 404"));
    assert!(get(addr, "/../Cargo.toml").starts_with("HTTP/1.1 404"));
    assert!(get(addr, "/없는.js").starts_with("HTTP/1.1 404"));
    let mut s = TcpStream::connect(addr).unwrap();
    let hs = "GET /ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n";
    write!(s, "{hs}Origin: https://example.com\r\n\r\n").unwrap();
    let mut out = String::new();
    s.read_to_string(&mut out).unwrap();
    assert!(out.starts_with("HTTP/1.1 403"), "{out}");
    stop.store(true, Ordering::Relaxed);
}
