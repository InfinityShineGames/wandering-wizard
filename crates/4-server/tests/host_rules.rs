//! host 규칙 — JS `host/page.js`와 같은 차례로 미는가(메모리 통로 · 가짜 엔진, 현실 시간 대신 정한 dt로 프레임을 부른다).
//!
//! - `hello` → `full` 다음에 칸 전체의 `surface`
//! - 흐르는 중: 두 틱마다 `tick`(dt 1/60이면 두 프레임에 하나), 시간 배율 0이면 6프레임마다
//! - 멈춤: 사건 · 바뀐 것이 없으면 `tick`을 보내지 않는다. 명령 뒤 사건이 있으면 바로 `tick`
//! - 조작 상태: 누른 순간(`first`)의 지점 · mode · armed를 다음 처리까지 들고 넘긴다
//! - 판 밖 값: 바뀌면 파일에 쓰고, 다시 세울 때 그 파일을 넣는다
//! - 데이터 검사: 틀린 데이터는 세울 때 멈춘다

mod common;

use serde_json::{json, Value};
use wiz_server::engine::{Engine, GameData};
use wiz_server::host::{Host, SaveFile};
use wiz_server::link::memory::{memory_link, MemoryEnd};
use wiz_server::link::Link;
use wiz_server::stub::StubEngine;
use wiz_server::view3d::View3d;

/// 프레임 하나의 현실 시간(1/60초).
const F: f64 = 1.0 / 60.0;

/// 가짜 엔진 host와 뷰 쪽 끝.
fn rig(save: Option<SaveFile>) -> (Host<StubEngine, MemoryEnd>, MemoryEnd) {
    let d = common::data();
    let meta = save.as_ref().and_then(|s| s.load().unwrap());
    let e = StubEngine::build(&d, 5, meta.as_ref(), None).unwrap();
    let (eng, view) = memory_link();
    (Host::new(e, eng, View3d::new(d.world(), common::surface()), save), view)
}

/// 뷰가 받은 메시지들의 `t`.
fn kinds(v: &[Value]) -> Vec<&str> {
    v.iter().map(|m| m["t"].as_str().unwrap_or("?")).collect()
}

/// `hello` → `full`(칸 전체) → `surface`(all).
#[test]
fn hello_sends_full_then_surface() {
    let (mut h, mut v) = rig(None);
    v.send(&json!({"t": "command", "cmd": "hello"}));
    h.frame(0.0);
    let got = v.recv();
    let k = kinds(&got);
    assert_eq!(&k[..2], ["full", "surface"], "받은 차례: {k:?}");
    let full = &got[0];
    assert!(full["content"]["spells"].is_object() && full["content"]["world"].is_object(), "내용 데이터 12파일이 실림");
    let cells = full["world"]["cells"].as_array().unwrap();
    assert!(!cells.is_empty());
    assert_eq!(got[1]["all"], true);
    assert_eq!(got[1]["cols"].as_array().unwrap().len(), cells.len());
}

/// 흐르는 중: dt 1/60이면 두 프레임에 tick 하나, 틱 번호는 2씩.
#[test]
fn tick_every_two_ticks() {
    let (mut h, mut v) = rig(None);
    v.send(&json!({"t": "command", "cmd": "hello"}));
    h.frame(0.0);
    v.recv();
    let mut ticks = Vec::new();
    for _ in 0..12 {
        h.frame(F);
        for m in v.recv() {
            if m["t"] == "tick" {
                ticks.push(m["tick"].as_u64().unwrap());
            }
        }
    }
    assert_eq!(ticks, [2, 4, 6, 8, 10, 12]);
    // 한 프레임이 길면(멈췄다 돌아옴) 0.05초까지만 민다 — 3틱.
    h.frame(10.0);
    let t: Vec<u64> = v.recv().iter().filter(|m| m["t"] == "tick").map(|m| m["tick"].as_u64().unwrap()).collect();
    assert_eq!(t, [15]);
}

/// 시간 배율 0(가만히 있음): 틱은 흐르지 않고, tick은 6프레임마다.
#[test]
fn frozen_sends_every_six_frames() {
    let (mut h, mut v) = rig(None);
    v.send(&json!({"t": "control", "ts": 0.0}));
    let mut sent = Vec::new();
    for i in 0..18 {
        h.frame(F);
        if v.recv().iter().any(|m| m["t"] == "tick") {
            sent.push(i);
        }
    }
    // 처음 프레임은 칸 전체(changed)가 나가며 tick도 함께 나간다.
    assert_eq!(sent, [0, 6, 12]);
    assert_eq!(h.engine().tick_no(), 0);
}

/// 멈추면 tick을 보내지 않고, 명령 뒤 사건이 있으면 바로 보낸다.
#[test]
fn paused_and_command_events() {
    let (mut h, mut v) = rig(None);
    h.frame(F);
    v.recv();
    v.send(&json!({"t": "command", "cmd": "pause", "on": true}));
    h.frame(F);
    let got = v.recv();
    assert_eq!(kinds(&got), ["changed", "tick"], "멈춤 → 화면이 바뀜 → tick");
    for _ in 0..10 {
        h.frame(F);
    }
    assert!(v.recv().is_empty(), "멈춘 동안 보낼 것이 없다");
    v.send(&json!({"t": "command", "cmd": "reroll"}));
    h.frame(0.0);
    let got = v.recv();
    assert_eq!(kinds(&got), ["tick"]);
    assert_eq!(got[0]["events"][0]["cmd"], "reroll");
}

/// 누른 순간의 지점 · mode · armed는 다음 처리에 한 번 넘기고, 그 뒤 first · down은 지운다(mode · armed는 남는다).
#[test]
fn control_keeps_first_press() {
    let (mut h, mut v) = rig(None);
    v.send(&json!({"t": "control", "aim": {"x": 1.5, "z": 2.0}, "first": true, "down": null, "mode": "cast", "armed": 2}));
    v.send(&json!({"t": "control", "aim": {"x": 3.0, "z": 4.0}, "first": false, "mode": "move", "armed": -1}));
    h.frame(F);
    let c = h.engine().last_control().clone();
    assert_eq!((c["first"].clone(), c["down"]["x"].clone(), c["downMode"].clone(), c["downArmed"].clone()), (json!(true), json!(1.5), json!("cast"), json!(2)));
    assert_eq!(c["aim"]["x"], 3.0, "조작 상태는 마지막 것");
    h.frame(F);
    let c = h.engine().last_control().clone();
    assert_eq!((c["first"].clone(), c["down"].clone(), c["downMode"].clone()), (json!(false), Value::Null, json!("cast")));
}

/// 판 밖 값: 바뀌면 파일에 쓰고, 다시 세우면 그 값에서 잇는다.
#[test]
fn save_file_roundtrip() {
    let dir = std::env::temp_dir().join(format!("wiz-server-save-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    let path = dir.join("sub").join("meta.json");
    let (mut h, mut v) = rig(Some(SaveFile::new(&path)));
    v.send(&json!({"t": "command", "cmd": "meta_upgrade", "id": "hp"}));
    v.send(&json!({"t": "command", "cmd": "meta_upgrade", "id": "hp"}));
    h.frame(0.0);
    let saved: Value = serde_json::from_str(&std::fs::read_to_string(&path).unwrap()).unwrap();
    assert_eq!(saved["stub_commands"], 2);
    let (mut h2, mut v2) = rig(Some(SaveFile::new(&path)));
    v2.send(&json!({"t": "command", "cmd": "again"}));
    h2.frame(0.0);
    let saved: Value = serde_json::from_str(&std::fs::read_to_string(&path).unwrap()).unwrap();
    assert_eq!(saved["stub_commands"], 3);
    // 망가진 저장 파일은 덮어쓰지 않고 멈춘다.
    std::fs::write(&path, "{ 망가짐").unwrap();
    assert!(SaveFile::new(&path).load().unwrap_err().contains("JSON이 아님"));
    assert_eq!(SaveFile::new(dir.join("없음.json")).load().unwrap(), None);
    let _ = std::fs::remove_dir_all(&dir);
}

/// 틀린 데이터는 세울 때 「데이터 오류 — 위치: 까닭」으로 멈춘다(내용 검사 · 세계 배치 검사 · 빠진 파일).
#[test]
fn bad_data_stops() {
    let base = || common::DATA.iter().map(|(n, s)| (n.to_string(), s.to_string())).collect::<Vec<_>>();
    let mut d = base();
    d.retain(|(n, _)| n != "relics");
    assert!(GameData::from_texts(d).unwrap_err().contains("relics"));
    let mut d = base();
    let w = d.iter_mut().find(|(n, _)| n == "world").unwrap();
    assert!(w.1.contains("\"mat\":"));
    w.1 = w.1.replacen("\"mat\":", "\"mat\": 9", 1);
    let e = GameData::from_texts(d).unwrap_err();
    assert!(e.starts_with("데이터 오류 — world"), "{e}");
    assert!(GameData::load(std::path::Path::new("/없는/폴더")).is_err());
    assert!(GameData::load(&common::root()).is_ok());
}
