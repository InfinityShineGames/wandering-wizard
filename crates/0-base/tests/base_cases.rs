//! 씨앗 난수 · 틱 시계 · hypot이 JS와 같다(`base_cases.json`, `tools/gen-expr-cases.mjs`가 뽑음).

mod common;

use common::{f64_of, same};
use serde_json::Value as J;
use wiz_base::clock::Clock;
use wiz_base::math::hypot;
use wiz_base::rand::Rand;

/// 기대값 파일.
fn file() -> J {
    serde_json::from_str(include_str!("base_cases.json")).expect("base_cases.json")
}

/// 씨앗마다 u32 수열과 next · int · range · pick이 비트까지 같다.
#[test]
fn rand_matches_js() {
    let f = file();
    for r in f["rand"].as_array().expect("rand") {
        let seed = r["seed"].as_u64().expect("seed") as u32;
        let mut a = Rand::new(seed);
        let want: Vec<u64> = r["u32"].as_array().expect("u32").iter().map(|x| x.as_u64().expect("u32")).collect();
        let got: Vec<u64> = (0..want.len()).map(|_| u64::from(a.u32())).collect();
        assert_eq!(got, want, "씨앗 {seed}의 u32");
        let mut b = Rand::new(seed);
        for op in r["ops"].as_array().expect("ops") {
            let (name, arg, out) = (op[0].as_str().expect("이름"), &op[1], &op[2]);
            match name {
                "next" => assert_eq!(b.next().to_bits(), f64_of(out).to_bits(), "씨앗 {seed} next"),
                "int" => assert_eq!(b.int(arg.as_u64().expect("n") as usize) as u64, out.as_u64().expect("int"), "씨앗 {seed} int"),
                "range" => {
                    let (x, y) = (arg[0].as_f64().expect("a"), arg[1].as_f64().expect("b"));
                    assert_eq!(b.range(x, y).to_bits(), f64_of(out).to_bits(), "씨앗 {seed} range");
                }
                "pick" => {
                    let list: Vec<usize> = (0..arg.as_u64().expect("n") as usize).collect();
                    assert_eq!(b.pick(&list).copied(), Some(out.as_u64().expect("pick") as usize), "씨앗 {seed} pick");
                }
                "u32" => assert_eq!(u64::from(b.u32()), out.as_u64().expect("u32"), "씨앗 {seed} u32"),
                _ => panic!("모르는 동작 {name}"),
            }
        }
    }
}

/// 시계의 걸음마다 민 틱 · 틱 번호 · 누적 몫이 비트까지 같다.
#[test]
fn clock_matches_js() {
    let f = file();
    for seq in f["clock"].as_array().expect("clock") {
        let mut c = Clock::new();
        for s in seq.as_array().expect("걸음들") {
            c.set_scale(f64_of(&s["scale"]));
            let n = c.advance(f64_of(&s["real"]), s["max"].as_u64().expect("max") as u32);
            assert_eq!(u64::from(n), s["n"].as_u64().expect("n"), "{s}");
            assert_eq!(c.tick(), s["tick"].as_u64().expect("tick"), "{s}");
            assert_eq!(c.acc().to_bits(), f64_of(&s["acc"]).to_bits(), "{s}");
        }
    }
}

/// hypot이 V8의 Math.hypot과 같다(비트, 아니면 상대 1e-12).
#[test]
fn hypot_matches_js() {
    let f = file();
    let list = f["hypot"].as_array().expect("hypot");
    let mut exact = 0;
    for h in list {
        let (x, z, want) = (f64_of(&h["x"]), f64_of(&h["z"]), f64_of(&h["out"]));
        let got = hypot(x, z);
        assert!(same(got, want), "hypot({x:e}, {z:e}): JS {want:e} Rust {got:e}");
        exact += usize::from(got.to_bits() == want.to_bits() || (got.is_nan() && want.is_nan()));
    }
    assert_eq!(exact, list.len(), "비트가 다른 경우가 있음");
}
