//! 밤 웨이브 계산이 JS `game/content.js`의 `night`와 같다 — 모든 의뢰 × 1~6일 × weak 둘(`night_cases.json`, `tools/gen-expr-cases.mjs`가 뽑음).

mod common;

use common::{f64_of, same};
use serde_json::Value as J;
use wiz_base::data::build;

/// 모든 경우의 웨이브 · 마릿수 · 나오는 쪽 · 체력 배율 · 보스가 같다.
#[test]
fn night_matches_js() {
    let c = build(|n| common::DATA.iter().find(|(f, _)| *f == n).map(|(_, s)| *s)).expect("레포 데이터");
    let file: J = serde_json::from_str(include_str!("night_cases.json")).expect("night_cases.json");
    assert!(file["_why"].as_str().is_some_and(|s| !s.is_empty()), "_why가 없음");
    let list = file["cases"].as_array().expect("cases");
    let missions: usize = c.missions().chapters.iter().map(|ch| ch.missions.len()).sum();
    assert_eq!(list.len(), missions * 6 * 2, "의뢰 × 6일 × weak 둘이어야 함");
    let mut bad = Vec::new();
    for k in list {
        let (ci, mi) = (k["mission"][0].as_u64().expect("장") as usize, k["mission"][1].as_u64().expect("의뢰") as usize);
        let m = &c.missions().chapters[ci].missions[mi];
        let day = k["day"].as_u64().expect("날") as u32;
        let weak = k["weak"].as_bool().expect("weak");
        let p = c.night(m, day, weak).expect("밤 계산");
        let tag = format!("{} {day}일 weak={weak}", m.name);
        let waves = k["waves"].as_array().expect("waves");
        if p.waves.len() != waves.len() {
            bad.push(format!("{tag}: 웨이브 수 JS {} Rust {}", waves.len(), p.waves.len()));
            continue;
        }
        for (i, (w, jw)) in p.waves.iter().zip(waves).enumerate() {
            if w.from != jw["from"].as_str().expect("from") {
                bad.push(format!("{tag} 웨이브 {i}: 쪽 JS {} Rust {}", jw["from"], w.from));
            }
            let jl = jw["list"].as_array().expect("list");
            let ok = jl.len() == w.list.len() && w.list.iter().zip(jl).all(|((e, n), j)| e == j[0].as_str().expect("적") && same(*n, f64_of(&j[1])));
            if !ok {
                bad.push(format!("{tag} 웨이브 {i}: JS {jl:?} Rust {:?}", w.list));
            }
        }
        if !same(p.hp_mul, f64_of(&k["hpMul"])) || p.boss != k["boss"].as_bool().expect("boss") {
            bad.push(format!("{tag}: hpMul · boss JS {} {} Rust {} {}", k["hpMul"], k["boss"], p.hp_mul, p.boss));
        }
    }
    assert!(bad.is_empty(), "JS와 다름:\n{}", bad.join("\n"));
}
