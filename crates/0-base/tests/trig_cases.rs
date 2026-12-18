//! wiz-base math의 sin · cos · pow · round가 V8(node 22)과 비트까지 같다(`trig_cases.json`, `tools/gen-trig-cases.mjs`가 뽑음).
//!
//! 입력은 도구와 같은 씨앗 난수 규칙으로 만들고, 결과 f64 비트의 FNV-1a 64 지문과 앞 40개 표본을 비교한다.

use serde_json::Value as J;
use wiz_base::math::{cos, pow, round, sin};
use wiz_base::rand::Rand;

/// FNV-1a 64(f64 비트, 작은 바이트부터).
struct Fnv(u64);

impl Fnv {
    /// 수 하나를 더한다.
    fn add(&mut self, x: f64) {
        let b = x.to_bits();
        for s in (0..64).step_by(8) {
            self.0 ^= (b >> s) & 255;
            self.0 = self.0.wrapping_mul(0x100000001b3);
        }
    }
    /// 16진 지문.
    fn hex(&self) -> String {
        format!("{:016x}", self.0)
    }
}

/// 16진 비트 → f64.
fn f(j: &J) -> f64 {
    f64::from_bits(u64::from_str_radix(j.as_str().expect("16진"), 16).expect("16진"))
}

/// 지문과 표본이 JS와 같다.
#[test]
fn trig_matches_v8() {
    let e: J = serde_json::from_str(include_str!("trig_cases.json")).expect("trig_cases.json");
    let mut r = Rand::new(e["seed"].as_u64().expect("seed") as u32);
    let mut h = [Fnv(0xcbf29ce484222325), Fnv(0xcbf29ce484222325), Fnv(0xcbf29ce484222325), Fnv(0xcbf29ce484222325)];
    for i in 0..e["n"].as_u64().expect("n") {
        let a = (r.next() * 2.0 - 1.0) * (if i % 2 == 1 { 8.0 } else { 100.0 });
        let b = r.next() * 3.0;
        let y = (r.next() * 2.0 - 1.0) * 12.0;
        let q = (r.next() * 2.0 - 1.0) * 2000.0;
        let (s, c, p, o) = (sin(a), cos(a), pow(b, y), round(q) / 1000.0);
        if let Some(t) = e["samples"].get(i as usize) {
            assert_eq!(a.to_bits(), f(&t[0]).to_bits(), "입력 {i}");
            assert_eq!(s.to_bits(), f(&t[1]).to_bits(), "sin({a})");
            assert_eq!(c.to_bits(), f(&t[2]).to_bits(), "cos({a})");
            assert_eq!(p.to_bits(), f(&t[5]).to_bits(), "pow({b}, {y})");
        }
        h[0].add(s);
        h[1].add(c);
        h[2].add(p);
        h[3].add(o);
    }
    for (k, x) in ["sin", "cos", "pow", "round"].iter().zip(&h) {
        assert_eq!(x.hex(), e[*k].as_str().expect("지문"), "{k} 지문");
    }
}

/// JS Math.round의 경계: 0.5는 위로, -0.5는 -0, 0.49999999999999994는 0.
#[test]
fn round_edges() {
    assert_eq!(round(0.5), 1.0);
    assert_eq!(round(-0.5).to_bits(), (-0.0f64).to_bits());
    assert_eq!(round(0.499_999_999_999_999_94), 0.0);
    assert_eq!(round(-2.5), -2.0);
    assert_eq!(round(2.4999), 2.0);
}
