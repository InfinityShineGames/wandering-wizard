//! 실제 엔진(wiz-run)을 host에 끼워 민다 — 메모리 통로, 정한 dt.
//!
//! `hello` → 로비 화면의 `full` → 의뢰 받기 → 계획 → 공격 칸의 싸움(대기를 누르는 동안 흐름) → `tick`, 칸 메시지마다 `surface`. 판 밖 값은 강화를 사면 파일에 남고,
//! 그 파일로 다시 세우면 강화가 그대로다.

mod common;

use serde_json::{json, Value};
use wiz_run::game::Game;
use wiz_server::engine::Engine;
use wiz_server::host::{Host, SaveFile};
use wiz_server::link::memory::{memory_link, MemoryEnd};
use wiz_server::link::Link;
use wiz_server::view3d::View3d;

/// 실제 엔진 host와 뷰 쪽 끝.
fn rig(save: &SaveFile) -> (Host<Game, MemoryEnd>, MemoryEnd) {
    let d = common::data();
    let meta = save.load().unwrap();
    let e = <Game as Engine>::build(&d, 7, meta.as_ref(), None).unwrap();
    let (eng, view) = memory_link();
    (Host::new(e, eng, View3d::new(d.world(), common::surface()), Some(save.clone())), view)
}

/// 받은 메시지 가운데 마지막 화면 이름.
fn screen(v: &[Value]) -> Option<String> {
    v.iter().rev().find_map(|m| m["screen"]["name"].as_str().map(str::to_string))
}

/// 로비 → 밤 → tick · surface.
#[test]
fn lobby_to_night() {
    let dir = std::env::temp_dir().join(format!("wiz-server-run-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    let save = SaveFile::new(dir.join("meta.json"));
    let (mut h, mut v) = rig(&save);
    v.send(&json!({"t": "command", "cmd": "hello"}));
    h.frame(0.0);
    let got = v.recv();
    assert_eq!(got[0]["t"], "full");
    assert_eq!(screen(&got).as_deref(), Some("map"), "처음은 로비");
    assert!(got[0]["content"]["spells"].is_object());
    v.send(&json!({"t": "command", "cmd": "visit"}));
    h.frame(0.0);
    let lobby = v.recv();
    assert!(lobby.iter().any(|m| m["world"]["kind"] == "village"));
    assert!(lobby.iter().any(|m| m["t"] == "surface"));
    let people = lobby.iter().find(|m| m["t"] == "tick").unwrap()["actors"].as_array().unwrap();
    assert!(people.len() > 1);
    v.send(&json!({"t": "command", "cmd": "accept", "id": "tut_oak"}));
    h.frame(1.0 / 60.0);
    let got = v.recv();
    assert_eq!(screen(&got).as_deref(), Some("plan"), "의뢰를 받으면 계획");
    // 공격 칸까지 칸을 넘기면 싸움(튜토리얼의 공격 칸은 진행의 씨앗으로 정해진다)
    let mut got = Vec::new();
    for _ in 0..4 {
        v.send(&json!({"t": "command", "cmd": "next_slot"}));
        h.frame(1.0 / 60.0);
        got.extend(v.recv());
    }
    assert_eq!(screen(&got).as_deref(), Some("fight"), "공격 칸이면 싸움");
    assert!(!got.iter().any(|m| m["t"] == "surface" || m["world"].is_object()), "방어전 전환은 마을을 교체하지 않는다");
    let battle = got.iter().rev().find(|m| m["t"] == "tick").unwrap()["actors"].as_array().unwrap();
    for a in people {
        assert!(battle.iter().any(|b| a["id"] == b["id"] && a["x"] == b["x"] && a["z"] == b["z"]));
    }
    // 가만히 있으면 세계가 멈춘다(시간 배율 0 — tick은 6프레임마다 같은 번호). 대기를 누르고 있으면 흐른다.
    let mut ticks = Vec::new();
    for _ in 0..60 {
        v.send(&json!({"t": "control", "aim": null, "mouse": false, "press": false, "first": false, "mode": null, "armed": -1, "move": [0, 0], "wait": true}));
        h.frame(1.0 / 60.0);
        ticks.extend(v.recv().iter().filter(|m| m["t"] == "tick").map(|m| m["tick"].as_u64().unwrap()));
    }
    assert!(ticks.len() >= 20 && ticks.windows(2).all(|w| w[1] >= w[0]) && ticks[ticks.len() - 1] >= 30, "대기 동안 틱이 흐른다: {ticks:?}");
    let _ = std::fs::remove_dir_all(&dir);
}

/// 강화를 사면 파일에 남고, 다시 세우면 그대로다.
#[test]
fn upgrade_survives_restart() {
    let dir = std::env::temp_dir().join(format!("wiz-server-up-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("meta.json");
    std::fs::write(&path, r#"{"gold":300}"#).unwrap();
    let save = SaveFile::new(&path);
    let (mut h, mut v) = rig(&save);
    v.send(&json!({"t": "command", "cmd": "meta_upgrade", "id": "hp"}));
    h.frame(0.0);
    let saved: Value = serde_json::from_str(&std::fs::read_to_string(&path).unwrap()).unwrap();
    assert_eq!(saved["lv"]["hp"], 1.0);
    let gold = saved["gold"].as_f64().unwrap();
    assert!(gold < 300.0);
    let (mut h2, mut v2) = rig(&save);
    v2.send(&json!({"t": "command", "cmd": "hello"}));
    h2.frame(0.0);
    let full = &v2.recv()[0];
    assert_eq!(full["meta"]["gold"].as_f64(), Some(gold));
    let hp = full["meta"]["upgrades"].as_array().unwrap().iter().find(|u| u["id"] == "hp").unwrap();
    assert_eq!(hp["lv"], 1.0);
    let _ = std::fs::remove_dir_all(&dir);
}
