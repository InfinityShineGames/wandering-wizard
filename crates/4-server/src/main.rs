//! 게임 프로그램 — `sh run.sh rust [포트]`. 데이터를 읽어 검사하고, 엔진(wiz-run)을 세우고, `127.0.0.1:<포트>`에서 페이지와 `/ws`를 내주고,
//! 브라우저를 `?engine=rust`로 연 뒤 시계로 엔진을 민다. `--engine stub`이면 가짜 엔진으로 띄운다(진입점 · 통로만 볼 때).

use std::net::TcpListener;
use std::process::exit;
use std::sync::atomic::AtomicBool;
use wiz_run::game::Game;
use wiz_server::args::Args;
use wiz_server::engine::{Engine, GameData};
use wiz_server::host::{open_browser, Host, SaveFile};
use wiz_server::link::ws;
use wiz_server::stub::StubEngine;
use wiz_server::view3d::{Surface, View3d};

/// 오류 글을 쓰고 멈춘다.
fn die(code: i32, msg: &str) -> ! {
    eprintln!("{msg}");
    exit(code)
}

/// 엔진 `E`를 세워 서버와 시계를 돌린다(돌아오지 않는다).
fn serve<E: Engine>(a: &Args, name: &str) {
    let root = a.root.canonicalize().unwrap_or_else(|e| die(1, &format!("뿌리 폴더 {}를 찾지 못함 — {e}", a.root.display())));
    let data = GameData::load(&root).unwrap_or_else(|e| die(1, &e));
    let look_path = root.join("view").join("look.json");
    let look = std::fs::read_to_string(&look_path).map_err(|e| format!("겉모습 오류 — {} 읽기 실패 ({e})", look_path.display()));
    let surface = look.and_then(|s| Surface::from_look(&s)).unwrap_or_else(|e| die(1, &e));
    let save = SaveFile::new(a.save.clone().unwrap_or_else(|| root.join(wiz_server::args::DEFAULT_SAVE)));
    let meta = save.load().unwrap_or_else(|e| die(1, &e));
    let run_save = SaveFile::new(save.path().with_file_name(wiz_server::args::RUN_SAVE_NAME));
    let run = run_save.load_or_drop();
    // 씨앗: 주지 않으면 현실 시각에서(JS의 `Math.random()` 자리).
    let seed = a
        .seed
        .unwrap_or_else(|| std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.subsec_nanos() ^ d.as_secs() as u32).unwrap_or(1));
    let engine = E::build(&data, seed, meta.as_ref(), run.as_ref()).unwrap_or_else(|e| die(1, &e));
    let listener = TcpListener::bind(("127.0.0.1", a.port)).unwrap_or_else(|e| die(1, &format!("127.0.0.1:{}을 열지 못함 — {e}", a.port)));
    let link = ws::serve(listener, root.clone()).unwrap_or_else(|e| die(1, &format!("서버를 띄우지 못함 — {e}")));
    let url = format!("http://127.0.0.1:{}/index.html?engine=rust", a.port);
    println!("방랑 마법사(Rust): {url}  (끄려면 Ctrl+C)");
    println!("엔진: {name} · 씨앗 {seed} · 판 밖 저장 {} · 판 안 저장 {}", save.path().display(), run_save.path().display());
    if !a.no_open && open_browser(&url).is_none() {
        println!("브라우저를 열지 못함 — 주소를 직접 연다");
    }
    let mut host = Host::new(engine, link, View3d::new(data.world(), surface), Some(save)).with_run_save(run_save);
    host.run(&AtomicBool::new(false));
}

fn main() {
    let raw: Vec<String> = std::env::args().skip(1).collect();
    let a = wiz_server::args::parse(&raw).unwrap_or_else(|e| die(2, &e));
    if a.stub {
        serve::<StubEngine>(&a, "가짜(stub)");
    } else {
        serve::<Game>(&a, "wiz-run");
    }
}
