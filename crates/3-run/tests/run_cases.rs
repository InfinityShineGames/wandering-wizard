//! 3-run이 JS `engine/3-run`(main ec44362)과 같은 메시지 줄을 낸다(`run_cases.json`, `tools/gen-run-cases.mjs`가 뽑음).
//!
//! 장면마다 적힌 입력 줄(메뉴 명령 · 조작 상태 · 현실 프레임)을 host와 같은 차례로 밀고, 엔진이 내는 메시지(full · changed · tick · save)마다
//! 정규 JSON(키 정렬, 수는 f64 비트 16진)의 FNV-1a 64 지문을 JS의 것과 비교한다. 수는 비트까지 같아야 한다.
//! 갈리면 처음 갈린 메시지의 차례 · 입력 · 틱 · 종류와 Rust 쪽 정규 JSON을 보인다(JS 쪽은 `node tools/gen-run-cases.mjs --dump <파일>`).
//! 전체 줄을 보려면 `cargo test -p wiz-run --test run_cases -- --ignored --nocapture`(도구의 --dump와 같은 모양).

mod replay;

use replay::{fnv, replay, replay_with, DATA};
use serde_json::Value as J;
use wiz_run::Game;

/// 레포 데이터의 파일 하나.
fn repo(n: &str) -> Option<&'static str> {
    DATA.iter().find(|(k, _)| *k == n).map(|(_, s)| *s)
}

/// 기대값 파일.
fn cases() -> J {
    serde_json::from_str(include_str!("run_cases.json")).expect("run_cases.json")
}

/// 장면마다 메시지 줄이 JS와 같다.
#[test]
fn messages_match_js() {
    let file = cases();
    for sc in file["scenes"].as_array().expect("scenes") {
        let name = sc["name"].as_str().unwrap_or("");
        let got = replay(repo, sc);
        let exp = sc["out"].as_array().expect("out");
        for (i, e) in exp.iter().enumerate() {
            let Some(m) = got.get(i) else { panic!("{name}: 메시지가 {}개에서 끊김(JS {}개) — 다음 JS: {e}", got.len(), exp.len()) };
            let ok =
                e["t"] == m.t.as_str() && e["tick"].as_u64() == Some(m.tick) && e["step"].as_u64() == Some(m.step as u64) && e["h"] == fnv(&m.canon).as_str();
            assert!(ok, "{name}: {i}번째 메시지부터 다름 — JS {e}\n  Rust: 입력 {} 틱 {} {} {}", m.step, m.tick, m.t, m.canon);
        }
        assert_eq!(got.len(), exp.len(), "{name}: 메시지 수");
        println!("{name}: 메시지 {} · 틱 {} 같음", got.len(), sc["ticks"]);
    }
}

/// 전체 줄을 도구의 --dump와 같은 모양으로 보인다(갈린 곳을 diff로 찾을 때).
#[test]
#[ignore = "도구: 줄을 보일 때만 돌린다"]
fn dump() {
    let file = cases();
    for sc in file["scenes"].as_array().expect("scenes") {
        let name = sc["name"].as_str().unwrap_or("");
        for (i, m) in replay(repo, sc).iter().enumerate() {
            println!("{name} {i} s{} k{} {} {}", m.step, m.tick, m.t, m.canon);
        }
    }
}

/// 장면들에서 나온 판 안 저장이 모두 다시 읽히고 이어진다 — NaN · 무한을 가진 수가 글자로 저장되는지(docs/SAVE.md),
/// 저장 모양이 엔진 데이터와 맞는지를 여러 자리(밤 · 웨이브 · 상점 · 결과 · 오펜스)에서 본다.
#[test]
fn run_saves_read_back() {
    let file = cases();
    let mut n = 0;
    for sc in file["scenes"].as_array().expect("scenes") {
        let name = sc["name"].as_str().unwrap_or("");
        let mut saves = Vec::new();
        replay_with(repo, sc, &mut |v| saves.push(v.clone()));
        for (i, s) in saves.iter().enumerate() {
            let mut g = Game::new(repo, 1, Some(&sc["meta"]), Some(s)).expect("엔진");
            assert_eq!(g.take_run_save(), None, "{name}: {i}번째 저장을 읽지 못함 — {}", s["summary"]);
            g.command(&serde_json::json!({ "cmd": "resume" }));
            assert_eq!(g.debug_state("run.phase"), s["summary"]["phase"], "{name}: {i}번째 저장을 이어함");
        }
        n += saves.len();
    }
    assert!(n > 0, "저장이 나온다");
    println!("판 안 저장 {n}개를 다시 읽음");
}
