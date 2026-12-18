//! 데이터만 바꾸는 시험 — 옮긴 수를 레포 data의 사본에서만 바꿨을 때 Rust 엔진이 JS 엔진과 같은 결과로 바뀌는가
//! (`variant_cases.json`, `tools/gen-variant-cases.mjs`가 뽑음 — 정의는 `tools/variants.mjs`). 레포의 data는 그대로다.
//!
//! 정의마다: 사본에 `changes`(파일 · 칸 경로 · 새 값)를 적용해 적힌 입력 줄을 밀고 메시지마다 지문을 JS의 것과 비교하고,
//! 바꾸기 전 데이터로도 밀어 줄 전체 지문이 JS의 것과 같은지, 그리고 바꾼 줄과 다른지(데이터가 결과를 바꿨는지) 본다.

mod replay;

use replay::{fnv, replay, Msg, DATA};
use serde_json::Value as J;

/// 기대값 파일.
fn cases() -> J {
    serde_json::from_str(include_str!("variant_cases.json")).expect("variant_cases.json")
}

/// 레포 data의 사본에 바꿀 것을 적용한다(JS `applyChanges`). 없는 칸이면 시험이 멈춘다.
fn changed_data(changes: &J) -> Vec<(&'static str, String)> {
    let mut out = Vec::new();
    for (name, src) in DATA {
        let mut v: J = serde_json::from_str(src).expect("데이터 JSON");
        for c in changes.as_array().expect("changes").iter().filter(|c| c["file"] == name) {
            let path = c["path"].as_array().expect("path");
            let mut o = &mut v;
            for k in path {
                o = o.get_mut(k.as_str().expect("칸 이름")).unwrap_or_else(|| panic!("{name}.{path:?}: 없는 칸"));
            }
            *o = c["value"].clone();
        }
        out.push((name, serde_json::to_string(&v).expect("데이터 글자")));
    }
    out
}

/// 메시지 줄 전체의 지문(JS `streamPrint`).
fn stream_print(got: &[Msg]) -> String {
    fnv(&got.iter().map(|m| format!("{}:{}:{}:{}", m.step, m.tick, m.t, fnv(&m.canon))).collect::<Vec<_>>().join("\n"))
}

/// 정의마다 바꾼 데이터의 메시지가 JS와 같고, 바꾸기 전 데이터의 줄도 JS와 같으며, 둘이 다르다.
#[test]
fn changed_data_matches_js() {
    let file = cases();
    let list = file["variants"].as_array().expect("variants");
    assert!(list.len() >= 4, "정의가 모자람");
    for v in list {
        let name = v["name"].as_str().unwrap_or("");
        let d = changed_data(&v["changes"]);
        let got = replay(|n: &str| d.iter().find(|(k, _)| *k == n).map(|(_, s)| s.as_str()), v);
        let exp = v["changed"]["out"].as_array().expect("out");
        for (i, e) in exp.iter().enumerate() {
            let Some(m) = got.get(i) else { panic!("{name}: 메시지가 {}개에서 끊김(JS {}개)", got.len(), exp.len()) };
            let ok =
                e["t"] == m.t.as_str() && e["tick"].as_u64() == Some(m.tick) && e["step"].as_u64() == Some(m.step as u64) && e["h"] == fnv(&m.canon).as_str();
            assert!(ok, "{name}: 바꾼 데이터에서 {i}번째 메시지부터 다름 — JS {e}\n  Rust: 입력 {} 틱 {} {} {}", m.step, m.tick, m.t, m.canon);
        }
        assert_eq!(got.len(), exp.len(), "{name}: 메시지 수");
        let base = replay(|n: &str| DATA.iter().find(|(k, _)| *k == n).map(|(_, s)| *s), v);
        let (pb, pc) = (stream_print(&base), stream_print(&got));
        assert_eq!(pb, v["base"]["print"].as_str().unwrap_or(""), "{name}: 바꾸기 전 데이터의 줄이 JS와 다름");
        assert_ne!(pb, pc, "{name}: 데이터를 바꿨는데 줄이 그대로");
        println!("{name}: {} → {} (메시지 {} → {}, 두 엔진 같음)", v["base"]["obs"], v["changed"]["obs"], base.len(), got.len());
    }
}
