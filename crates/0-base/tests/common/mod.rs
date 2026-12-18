//! 시험들이 함께 쓰는 도구 — 레포의 data/*.json(파일을 열지 않고 include_str!로 넣음), 기대값의 f64 읽기와 비교.
#![allow(dead_code)] // 시험 파일마다 쓰는 도구가 다르다.

use serde_json::Value as J;

/// 레포의 data/*.json — (파일 이름, 글자).
pub const DATA: [(&str, &str); 12] = [
    ("spells", include_str!("../../../../data/spells.json")),
    ("enemies", include_str!("../../../../data/enemies.json")),
    ("allies", include_str!("../../../../data/allies.json")),
    ("meta", include_str!("../../../../data/meta.json")),
    ("missions", include_str!("../../../../data/missions.json")),
    ("reactions", include_str!("../../../../data/reactions.json")),
    ("relics", include_str!("../../../../data/relics.json")),
    ("board", include_str!("../../../../data/board.json")),
    ("pieces", include_str!("../../../../data/pieces.json")),
    ("shop", include_str!("../../../../data/shop.json")),
    ("activities", include_str!("../../../../data/activities.json")),
    ("rules", include_str!("../../../../data/rules.json")),
];

/// 파일 이름 → 글자 찾기(`build`에 넘기는 꼴).
pub fn lookup<'a>(files: &'a [(&'a str, String)]) -> impl Fn(&str) -> Option<&'a str> {
    move |name| files.iter().find(|(n, _)| *n == name).map(|(_, s)| s.as_str())
}

/// 레포 데이터를 고칠 수 있는 사본으로.
pub fn data_copy() -> Vec<(&'static str, String)> {
    DATA.iter().map(|(n, s)| (*n, s.to_string())).collect()
}

/// 기대값의 수 `{num, bits}` → f64(비트에서).
pub fn f64_of(j: &J) -> f64 {
    let hex = j["bits"].as_str().expect("bits가 없음");
    f64::from_bits(u64::from_str_radix(hex, 16).expect("bits가 16진이 아님"))
}

/// 같은 f64인가 — 비트가 같거나(NaN끼리 포함) 상대 1e-12 안(0과 -0은 다름).
pub fn same(a: f64, b: f64) -> bool {
    if a.to_bits() == b.to_bits() || (a.is_nan() && b.is_nan()) {
        return true;
    }
    if !a.is_finite() || !b.is_finite() || a == 0.0 || b == 0.0 {
        return false;
    }
    (a - b).abs() <= 1e-12 * a.abs().max(b.abs())
}
