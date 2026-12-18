//! 수학 — 지금 필요한 만큼만: clamp · lerp · 땅 위 2D 벡터(x, z)의 길이와 정규화.
//!
//! 값은 JS 게임 코드와 비트까지 같게 계산한다. 길이는 V8의 `Math.hypot`과 같은 방법(가장 큰 값으로 나눠 제곱을 더하고 √ 뒤에 곱함)이다.

/// `v`를 `[a, b]` 안으로(JS `v<a?a:v>b?b:v` — NaN은 그대로 지나간다).
pub fn clamp(v: f64, a: f64, b: f64) -> f64 {
    if v < a {
        a
    } else if v > b {
        b
    } else {
        v
    }
}

/// `a`에서 `b`로 `t`만큼(JS `a + (b - a) * t`).
pub fn lerp(a: f64, b: f64, t: f64) -> f64 {
    a + (b - a) * t
}

/// 두 수의 `Math.hypot` — V8과 같은 계산 순서(무한이 있으면 무한, NaN이 있으면 NaN, 모두 0이면 0).
pub fn hypot(x: f64, z: f64) -> f64 {
    let (ax, az) = (x.abs(), z.abs());
    if x.is_nan() || z.is_nan() {
        // 무한이 함께 있으면 무한이 이긴다(V8과 같게).
        return if ax == f64::INFINITY || az == f64::INFINITY { f64::INFINITY } else { f64::NAN };
    }
    let max = if az > ax { az } else { ax };
    if max == f64::INFINITY {
        return f64::INFINITY;
    }
    if max == 0.0 {
        return 0.0;
    }
    // V8은 카한 합을 쓴다. 두 값에서는 첫 보정이 늘 0이라 그냥 더한 것과 같다.
    let (nx, nz) = (ax / max, az / max);
    let sum = nx * nx + nz * nz;
    sum.sqrt() * max
}

/// 땅 위의 2D 벡터(세계 좌표 x, z).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Vec2 {
    /// 동서 좌표.
    pub x: f64,
    /// 남북 좌표.
    pub z: f64,
}

impl Vec2 {
    /// (x, z)로 만든다.
    pub fn new(x: f64, z: f64) -> Self {
        Vec2 { x, z }
    }

    /// 길이(`Math.hypot(x, z)`).
    pub fn len(self) -> f64 {
        hypot(self.x, self.z)
    }

    /// 길이 1로 — JS의 `dx/d, dz/d`. 길이가 0이거나 수가 아니면 `None`(얼마 이하를 0으로 볼지는 부르는 쪽이 정한다).
    pub fn norm(self) -> Option<Vec2> {
        let d = self.len();
        if d > 0.0 && d.is_finite() {
            Some(Vec2 { x: self.x / d, z: self.z / d })
        } else {
            None
        }
    }
}

#[cfg(test)]
mod tests {
    //! 경계 경우(여러 값은 tests/base_cases.rs가 JS의 Math.hypot과 비교).
    use super::{clamp, hypot, lerp, Vec2};

    /// clamp · lerp의 경계.
    #[test]
    fn clamp_lerp() {
        assert_eq!(clamp(-1.0, 0.0, 1.0), 0.0);
        assert_eq!(clamp(2.0, 0.0, 1.0), 1.0);
        assert!(clamp(f64::NAN, 0.0, 1.0).is_nan());
        assert_eq!(lerp(2.0, 4.0, 0.25), 2.5);
    }

    /// hypot의 특수값과 정규화.
    #[test]
    fn hypot_norm() {
        assert_eq!(hypot(3.0, 4.0), 5.0);
        assert_eq!(hypot(f64::NAN, f64::NEG_INFINITY), f64::INFINITY);
        assert!(hypot(f64::NAN, 1.0).is_nan());
        assert_eq!(hypot(-0.0, 0.0), 0.0);
        assert_eq!(Vec2::new(0.0, 0.0).norm(), None);
        assert_eq!(Vec2::new(0.0, -2.0).norm(), Some(Vec2::new(0.0, -1.0)));
    }
}
