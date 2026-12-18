//! 게임 프로그램 — `sh run.sh rust [포트]`. 데이터를 읽어 검사하고, 엔진을 세우고, `127.0.0.1:<포트>`에서 페이지와 `/ws`를 내주고,
//! 브라우저를 `?engine=rust`로 연 뒤 시계로 엔진을 민다. 지금 엔진 자리에는 가짜 엔진(stub)이 선다 — wiz-run이 생기면 바꾼다.

use std::net::TcpListener;
use std::process::exit;
use std::sync::atomic::AtomicBool;
use wiz_server::engine::{Engine, GameData};
use wiz_server::host::{open_browser, Host};
use wiz_server::link::ws;
use wiz_server::stub::StubEngine;
use wiz_server::view3d::View3d;

/// 오류 글을 쓰고 멈춘다.
fn die(code: i32, msg: &str) -> ! {
    eprintln!("{msg}");
    exit(code)
}

fn main() {
    let raw: Vec<String> = std::env::args().skip(1).collect();
    let a = wiz_server::args::parse(&raw).unwrap_or_else(|e| die(2, &e));
    let root = a.root.canonicalize().unwrap_or_else(|e| die(1, &format!("뿌리 폴더 {}를 찾지 못함 — {e}", a.root.display())));
    let data = GameData::load(&root).unwrap_or_else(|e| die(1, &e));
    let save = wiz_server::host::SaveFile::new(a.save.clone().unwrap_or_else(|| root.join(wiz_server::args::DEFAULT_SAVE)));
    let meta = save.load().unwrap_or_else(|e| die(1, &e));
    // 씨앗: 주지 않으면 현실 시각에서(JS의 `Math.random()` 자리).
    let seed = a
        .seed
        .unwrap_or_else(|| std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.subsec_nanos() ^ d.as_secs() as u32).unwrap_or(1));
    let engine = StubEngine::build(&data, seed, meta.as_ref()).unwrap_or_else(|e| die(1, &e));
    let listener = TcpListener::bind(("127.0.0.1", a.port)).unwrap_or_else(|e| die(1, &format!("127.0.0.1:{}을 열지 못함 — {e}", a.port)));
    let link = ws::serve(listener, root.clone()).unwrap_or_else(|e| die(1, &format!("서버를 띄우지 못함 — {e}")));
    let url = format!("http://127.0.0.1:{}/index.html?engine=rust", a.port);
    println!("방랑 마법사(Rust): {url}  (끄려면 Ctrl+C)");
    println!("엔진: 가짜(stub) — wiz-run이 아직 없다 · 씨앗 {seed} · 판 밖 저장 {}", save.path().display());
    if !a.no_open && open_browser(&url).is_none() {
        println!("브라우저를 열지 못함 — 주소를 직접 연다");
    }
    let mut host = Host::new(engine, link, View3d::new(data.world()), Some(save));
    host.run(&AtomicBool::new(false));
}
