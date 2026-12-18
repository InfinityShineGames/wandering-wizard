//! math의 exp · atan2 · min · max가 V8의 Math와 비트까지 같다(`math_cases.json`, `tools/gen-world-cases.mjs`가 뽑음).

mod common;

use serde_json::Value as J;
use wiz_base::math::{atan2, exp, max, min};

/// 기대값 파일.
fn file() -> J {
    serde_json::from_str(include_str!("math_cases.json")).expect("math_cases.json")
}

/// 수 하나 — JSON 수 또는 `{"bits": 16진}`.
fn num(j: &J) -> f64 {
    match j.as_f64() {
        Some(v) => v,
        None => common::f64_of(j),
    }
}

/// 비트가 같은가(NaN끼리는 같음).
fn eq(a: f64, b: f64) -> bool {
    a.to_bits() == b.to_bits() || (a.is_nan() && b.is_nan())
}

/// exp · atan2 · min · max.
#[test]
fn math_matches_v8() {
    let f = file();
    let exps = f["exp"].as_array().expect("exp");
    for c in exps {
        let (x, want) = (num(&c[0]), num(&c[1]));
        assert!(eq(exp(x), want), "exp({x:e}): V8 {want:e} Rust {:e}", exp(x));
    }
    let atans = f["atan2"].as_array().expect("atan2");
    for c in atans {
        let (y, x, want) = (num(&c[0]), num(&c[1]), num(&c[2]));
        assert!(eq(atan2(y, x), want), "atan2({y:e}, {x:e}): V8 {want:e} Rust {:e}", atan2(y, x));
    }
    let mm = f["minmax"].as_array().expect("minmax");
    for c in mm {
        let (a, b) = (num(&c[0]), num(&c[1]));
        assert!(eq(min(a, b), num(&c[2])) && eq(max(a, b), num(&c[3])), "min/max({a:e}, {b:e})");
    }
    assert!(exps.len() > 1000 && atans.len() > 1000 && mm.len() >= 400);
}
