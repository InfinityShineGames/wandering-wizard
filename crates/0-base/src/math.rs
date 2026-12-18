//! 수학 — 지금 필요한 만큼만: clamp · lerp · JS의 `Math.min` · `Math.max` · `Math.exp` · `Math.atan2` · 땅 위 2D 벡터(x, z)의 길이와 정규화.
//!
//! 값은 JS 게임 코드와 비트까지 같게 계산한다. 길이는 V8의 `Math.hypot`과 같은 방법(가장 큰 값으로 나눠 제곱을 더하고 √ 뒤에 곱함)이다.
//! `exp` · `atan2`는 V8이 쓰는 fdlibm(`src/base/ieee754.cc`)을 같은 계산 순서로 옮겼다 — Rust의 `f64::exp` · `f64::atan2`는 OS의 libm을
//! 불러 마지막 비트가 갈릴 수 있다.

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

/// JS `Math.min(a, b)` — 하나라도 NaN이면 NaN, `-0`이 `+0`보다 작다(Rust `f64::min`은 NaN을 버린다).
pub fn min(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else if a == b {
        // 0과 -0: 부호가 있는 쪽이 작다.
        if a.is_sign_negative() {
            a
        } else {
            b
        }
    } else if a < b {
        a
    } else {
        b
    }
}

/// JS `Math.max(a, b)` — 하나라도 NaN이면 NaN, `+0`이 `-0`보다 크다.
pub fn max(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else if a == b {
        if a.is_sign_negative() {
            b
        } else {
            a
        }
    } else if a > b {
        a
    } else {
        b
    }
}

/// f64의 위 32비트(부호 있음, fdlibm `GET_HIGH_WORD`).
fn hi(x: f64) -> i32 {
    (x.to_bits() >> 32) as u32 as i32
}

/// f64의 아래 32비트(fdlibm `GET_LOW_WORD`).
fn lo(x: f64) -> u32 {
    x.to_bits() as u32
}

/// JS `Math.exp` — V8의 fdlibm `ieee754::exp`와 같은 계산.
#[allow(clippy::excessive_precision, clippy::approx_constant)] // fdlibm의 상수를 글자 그대로 둔다.
pub fn exp(x: f64) -> f64 {
    const HALF: [f64; 2] = [0.5, -0.5];
    const O_THRESHOLD: f64 = 7.09782712893383973096e+02;
    const U_THRESHOLD: f64 = -7.45133219101941108420e+02;
    const LN2_HI: [f64; 2] = [6.93147180369123816490e-01, -6.93147180369123816490e-01];
    const LN2_LO: [f64; 2] = [1.90821492927058770002e-10, -1.90821492927058770002e-10];
    const INVLN2: f64 = 1.44269504088896338700e+00;
    const P1: f64 = 1.66666666666666019037e-01;
    const P2: f64 = -2.77777777770155933842e-03;
    const P3: f64 = 6.61375632143793436117e-05;
    const P4: f64 = -1.65339022054652515390e-06;
    const P5: f64 = 4.13813679705723846039e-08;
    const E: f64 = 2.718281828459045;
    const HUGE: f64 = 1.0e+300;
    const TWOM1000: f64 = 9.33263618503218878990e-302;
    const TWO1023: f64 = 8.988465674311579539e307;

    let mut x = x;
    let (mut hi_part, mut lo_part) = (0.0, 0.0);
    let mut k: i32 = 0;
    let hx_full = hi(x) as u32;
    let xsb = ((hx_full >> 31) & 1) as usize;
    let hx = hx_full & 0x7fff_ffff;

    if hx >= 0x4086_2E42 {
        if hx >= 0x7ff0_0000 {
            if ((hx & 0xfffff) | lo(x)) != 0 {
                return x + x;
            }
            return if xsb == 0 { x } else { 0.0 };
        }
        if x > O_THRESHOLD {
            return HUGE * HUGE;
        }
        if x < U_THRESHOLD {
            return TWOM1000 * TWOM1000;
        }
    }

    if hx > 0x3fd6_2e42 {
        if hx < 0x3FF0_A2B2 {
            if x == 1.0 {
                return E;
            }
            hi_part = x - LN2_HI[xsb];
            lo_part = LN2_LO[xsb];
            k = 1 - xsb as i32 - xsb as i32;
        } else {
            k = (INVLN2 * x + HALF[xsb]) as i32;
            let t = f64::from(k);
            hi_part = x - t * LN2_HI[0];
            lo_part = t * LN2_LO[0];
        }
        x = hi_part - lo_part;
    } else if hx < 0x3e30_0000 {
        if HUGE + x > 1.0 {
            return 1.0 + x;
        }
    } else {
        k = 0;
    }

    let t = x * x;
    let twopk = if k >= -1021 {
        f64::from_bits(((0x3ff0_0000 + (k << 20)) as u32 as u64) << 32)
    } else {
        f64::from_bits(((0x3ff0_0000 + ((k + 1000) << 20)) as u32 as u64) << 32)
    };
    let c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
    if k == 0 {
        return 1.0 - ((x * c) / (c - 2.0) - x);
    }
    let y = 1.0 - ((lo_part - (x * c) / (2.0 - c)) - hi_part);
    if k >= -1021 {
        if k == 1024 {
            return y * 2.0 * TWO1023;
        }
        y * twopk
    } else {
        y * twopk * TWOM1000
    }
}

/// fdlibm `atan` — [`atan2`]가 쓴다.
#[allow(clippy::excessive_precision, clippy::approx_constant)]
fn atan(x: f64) -> f64 {
    const ATANHI: [f64; 4] = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00];
    const ATANLO: [f64; 4] = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
    const AT: [f64; 11] = [
        3.33333333333329318027e-01,
        -1.99999999998764832476e-01,
        1.42857142725034663711e-01,
        -1.11111104054623557880e-01,
        9.09088713343650656196e-02,
        -7.69187620504482999495e-02,
        6.66107313738753120669e-02,
        -5.83357013379057348645e-02,
        4.97687799461593236017e-02,
        -3.65315727442169155270e-02,
        1.62858201153657823623e-02,
    ];
    const HUGE: f64 = 1.0e300;

    let mut x = x;
    let hx = hi(x);
    let ix = hx & 0x7fff_ffff;
    let id: i32;
    if ix >= 0x4410_0000 {
        if ix > 0x7ff0_0000 || (ix == 0x7ff0_0000 && lo(x) != 0) {
            return x + x;
        }
        return if hx > 0 { ATANHI[3] + ATANLO[3] } else { -ATANHI[3] - ATANLO[3] };
    }
    if ix < 0x3fdc_0000 {
        if ix < 0x3e40_0000 && HUGE + x > 1.0 {
            return x;
        }
        id = -1;
    } else {
        x = x.abs();
        if ix < 0x3ff3_0000 {
            if ix < 0x3fe6_0000 {
                id = 0;
                x = (2.0 * x - 1.0) / (2.0 + x);
            } else {
                id = 1;
                x = (x - 1.0) / (x + 1.0);
            }
        } else if ix < 0x4003_8000 {
            id = 2;
            x = (x - 1.5) / (1.0 + 1.5 * x);
        } else {
            id = 3;
            x = -1.0 / x;
        }
    }
    let z = x * x;
    let w = z * z;
    let s1 = z * (AT[0] + w * (AT[2] + w * (AT[4] + w * (AT[6] + w * (AT[8] + w * AT[10])))));
    let s2 = w * (AT[1] + w * (AT[3] + w * (AT[5] + w * (AT[7] + w * AT[9]))));
    if id < 0 {
        return x - x * (s1 + s2);
    }
    let i = id as usize;
    let z = ATANHI[i] - ((x * (s1 + s2) - ATANLO[i]) - x);
    if hx < 0 {
        -z
    } else {
        z
    }
}

/// JS `Math.atan2(y, x)` — V8의 fdlibm `ieee754::atan2`와 같은 계산.
#[allow(clippy::excessive_precision, clippy::approx_constant)]
pub fn atan2(y: f64, x: f64) -> f64 {
    const TINY: f64 = 1.0e-300;
    const PI_O_4: f64 = 7.8539816339744827900E-01;
    const PI_O_2: f64 = 1.5707963267948965580E+00;
    const PI: f64 = 3.1415926535897931160E+00;
    const PI_LO: f64 = 1.2246467991473531772E-16;

    let (hx, lx) = (hi(x), lo(x));
    let ix = hx & 0x7fff_ffff;
    let (hy, ly) = (hi(y), lo(y));
    let iy = hy & 0x7fff_ffff;
    let nan_x = (ix as u32 | ((lx | lx.wrapping_neg()) >> 31)) > 0x7ff0_0000;
    let nan_y = (iy as u32 | ((ly | ly.wrapping_neg()) >> 31)) > 0x7ff0_0000;
    if nan_x || nan_y {
        return x + y;
    }
    if (hx.wrapping_sub(0x3ff0_0000) as u32 | lx) == 0 {
        return atan(y);
    }
    let mut m = ((hy >> 31) & 1) | ((hx >> 30) & 2);

    if (iy as u32 | ly) == 0 {
        return match m {
            0 | 1 => y,
            2 => PI + TINY,
            _ => -PI - TINY,
        };
    }
    if (ix as u32 | lx) == 0 {
        return if hy < 0 { -PI_O_2 - TINY } else { PI_O_2 + TINY };
    }
    if ix == 0x7ff0_0000 {
        if iy == 0x7ff0_0000 {
            return match m {
                0 => PI_O_4 + TINY,
                1 => -PI_O_4 - TINY,
                2 => 3.0 * PI_O_4 + TINY,
                _ => -3.0 * PI_O_4 - TINY,
            };
        }
        return match m {
            0 => 0.0,
            1 => -0.0,
            2 => PI + TINY,
            _ => -PI - TINY,
        };
    }
    if iy == 0x7ff0_0000 {
        return if hy < 0 { -PI_O_2 - TINY } else { PI_O_2 + TINY };
    }
    let k = (iy - ix) >> 20;
    let z = if k > 60 {
        m &= 1;
        PI_O_2 + 0.5 * PI_LO
    } else if hx < 0 && k < -60 {
        0.0
    } else {
        atan((y / x).abs())
    };
    match m {
        0 => z,
        1 => -z,
        2 => PI - (z - PI_LO),
        _ => (z - PI_LO) - PI,
    }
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
