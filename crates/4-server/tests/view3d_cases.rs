//! 3D 뷰 조각이 JS `host/view3d.js`와 비트까지 같은 겉면을 내는가 — 기대값은 `node tools/gen-view3d-cases.mjs`로 뽑은 파일(시험 중에 고치지 않는다).
//!
//! - 밝기 지문: 모든 칸 × 층 0~63 × (보통 · 상함)의 밝기를 JS와 같은 차례로 FNV-1a 32 · 합에 넣어 비교한다.
//! - 장면: JS 1-world로 지은 칸 목록마다 겉면 메시지 전체를 비교한다(수는 f64 비트로).

use serde_json::Value;
use wiz_server::view3d::{cells_of, Surface, View3d};

/// 기대값 파일.
const CASES: &str = include_str!("view3d_cases.json");
/// 레포의 `data/world.json`(재질 표).
const WORLD: &str = include_str!("../../../data/world.json");
/// 레포의 `view/look.json`(겉면 밝기).
const LOOK: &str = include_str!("../../../view/look.json");

/// 레포의 재질 표 · 겉면 밝기로 세운 뷰 조각.
fn view3d() -> View3d {
    let world = wiz_world::load_world(WORLD).unwrap_or_else(|e| panic!("{e}"));
    View3d::new(&world, Surface::from_look(LOOK).unwrap_or_else(|e| panic!("{e}")))
}

/// 기대값 파일을 읽는다.
fn cases() -> Value {
    serde_json::from_str(CASES).expect("view3d_cases.json이 JSON이 아님")
}

/// 두 JSON이 같은가 — 수는 f64 비트로(정수 1과 실수 1.0은 JS에서 같은 수이므로 같다고 본다), 나머지는 모양 그대로. 다르면 자리를 돌려준다.
fn diff(a: &Value, b: &Value, at: &str) -> Option<String> {
    match (a, b) {
        (Value::Number(x), Value::Number(y)) => {
            let (x, y) = (x.as_f64().unwrap_or(f64::NAN), y.as_f64().unwrap_or(f64::NAN));
            (x.to_bits() != y.to_bits()).then(|| format!("{at}: {x} ≠ {y}"))
        }
        (Value::Array(x), Value::Array(y)) => {
            if x.len() != y.len() {
                return Some(format!("{at}: 길이 {} ≠ {}", x.len(), y.len()));
            }
            x.iter().zip(y).enumerate().find_map(|(i, (p, q))| diff(p, q, &format!("{at}[{i}]")))
        }
        (Value::Object(x), Value::Object(y)) => {
            if x.len() != y.len() {
                return Some(format!("{at}: 키 수 {} ≠ {}", x.len(), y.len()));
            }
            x.iter().find_map(|(k, p)| match y.get(k) {
                Some(q) => diff(p, q, &format!("{at}.{k}")),
                None => Some(format!("{at}.{k}: 기대값에 없음")),
            })
        }
        _ => (a != b).then(|| format!("{at}: {a} ≠ {b}")),
    }
}

/// 모든 칸 · 층의 밝기가 JS와 같다(지문 비교).
#[test]
fn shade_fingerprint_matches_js() {
    let v3 = view3d();
    let c = cases();
    let s = &c["shade"];
    let (cells, layers) = (s["cells"].as_u64().unwrap() as usize, s["layers"].as_u64().unwrap() as u32);
    let (mut fnv, mut sum) = (0x811c_9dc5_u32, 0_i64);
    let mut feed = |v: f64| {
        // JS `Math.round(v * 1000)` — 보내는 밝기는 이미 소수 셋째 자리라 정수에 딱 맞는다.
        let x = (v * 1000.0).round() as i64;
        sum += x;
        for b in [(x & 255) as u32, ((x >> 8) & 255) as u32] {
            fnv ^= b;
            fnv = fnv.wrapping_mul(0x0100_0193);
        }
    };
    for k in 0..cells {
        for l in 0..layers {
            feed(v3.block_shade(k, l, false));
            feed(v3.block_shade(k, l, true));
        }
    }
    assert_eq!(format!("{fnv:08x}"), s["fnv32"].as_str().unwrap(), "밝기 지문이 JS와 다름");
    assert_eq!(sum, s["sum"].as_i64().unwrap(), "밝기 합이 JS와 다름");
}

/// 장면마다 겉면 메시지 전체가 JS와 같다.
#[test]
fn surfaces_match_js() {
    let v3 = view3d();
    let c = cases();
    let list = c["cases"].as_array().expect("cases가 없음");
    assert!(list.len() >= 4, "장면이 모자람");
    for case in list {
        let name = case["name"].as_str().unwrap_or("?");
        let cells = cells_of(&case["cells"]).unwrap_or_else(|e| panic!("{name}: {e}"));
        let got = v3.surface(&cells, case["all"].as_bool().unwrap());
        if let Some(d) = diff(&got, &case["surface"], name) {
            panic!("겉면이 JS와 다름 — {d}");
        }
    }
}
