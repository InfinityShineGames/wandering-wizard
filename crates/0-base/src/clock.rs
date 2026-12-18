//! 고정 틱 시계. 엔진은 1초에 [`TICK_HZ`]번 민다. 현실 시간은 누적기에 쌓고, 시간 배율만큼 빠르게 민다.
//!
//! JS `engine/0-base/clock.js`와 같은 규칙이다. 다른 점 하나: 쌓을 시간이 0 이하이거나 수가 아니면(음수 · NaN) 아무것도 하지 않는다
//! (JS는 틱 번호가 줄거나 NaN이 되어 시계가 멈춘다).

/// 1초에 미는 틱 수. 틀: 실행 장치의 박자 — 데이터의 시간은 모두 초라 틱 수와 상관없다.
pub const TICK_HZ: u32 = 60;
/// 틱 하나의 게임 시간(초).
pub const DT: f64 = 1.0 / TICK_HZ as f64;
/// 틀: 한 번에 미는 틱의 기본 최대(JS `advance`의 `maxTicks = 30`) — 멈췄다 돌아온 탭이 몰아서 미는 것을 막는다.
pub const MAX_TICKS: u32 = 30;

/// 틱 번호 · 누적기 · 시간 배율.
#[derive(Debug, Clone, PartialEq)]
pub struct Clock {
    /// 지금까지 민 틱 수.
    tick: u64,
    /// 아직 한 틱이 되지 않은 몫(틱 단위).
    acc: f64,
    /// 시간 배율(현실 1초에 미는 게임 시간의 비율).
    scale: f64,
}

impl Default for Clock {
    fn default() -> Self {
        Self::new()
    }
}

impl Clock {
    /// 틱 0, 누적 0, 배율 1.
    pub fn new() -> Self {
        Clock { tick: 0, acc: 0.0, scale: 1.0 }
    }

    /// 지금 틱 번호.
    pub fn tick(&self) -> u64 {
        self.tick
    }

    /// 아직 한 틱이 되지 않은 몫(틱 단위, 뷰가 두 장 사이를 이어 그릴 때 쓴다).
    pub fn acc(&self) -> f64 {
        self.acc
    }

    /// 지금 시간 배율.
    pub fn scale(&self) -> f64 {
        self.scale
    }

    /// 시간 배율을 바꾼다(JS처럼 범위를 자르지 않는다 — 0~1은 부르는 쪽의 규칙).
    pub fn set_scale(&mut self, scale: f64) {
        self.scale = scale;
    }

    /// 현실로 흐른 초 → 이번에 밀 틱 수. 한 번에 최대 `max_ticks`, 넘으면 남은 몫을 버린다.
    pub fn advance(&mut self, real_sec: f64, max_ticks: u32) -> u32 {
        let add = real_sec * self.scale * f64::from(TICK_HZ);
        // 0 이하 · NaN이면 쌓지 않는다.
        if add.is_nan() || add <= 0.0 {
            return 0;
        }
        self.acc += add;
        let n = self.acc.floor();
        let n = if n > f64::from(max_ticks) {
            self.acc = 0.0;
            max_ticks
        } else {
            self.acc -= n;
            n as u32
        };
        self.tick += u64::from(n);
        n
    }
}

#[cfg(test)]
mod tests {
    //! JS 규칙을 손으로 따라간 값과 비교한다(여러 걸음은 tests/base_cases.rs가 JS 기대값과 비교).
    use super::{Clock, MAX_TICKS};

    /// 1/60초 조금 넘게 두 번 → 틱 둘, 남는 몫은 쌓인다.
    #[test]
    fn accumulates() {
        let mut c = Clock::new();
        assert_eq!(c.advance(0.01, MAX_TICKS), 0);
        assert_eq!(c.advance(0.01, MAX_TICKS), 1);
        assert_eq!(c.tick(), 1);
        assert!((c.acc() - 0.2).abs() < 1e-9);
    }

    /// 오래 멈췄다 돌아오면 최대까지만 밀고 몫은 버린다.
    #[test]
    fn caps_and_drops() {
        let mut c = Clock::new();
        assert_eq!(c.advance(10.0, MAX_TICKS), 30);
        assert_eq!(c.acc(), 0.0);
        assert_eq!(c.tick(), 30);
    }

    /// 배율 0이면 멈추고, 음수 · NaN 시간은 아무것도 하지 않는다.
    #[test]
    fn scale_and_bad_time() {
        let mut c = Clock::new();
        c.set_scale(0.0);
        assert_eq!(c.advance(1.0, MAX_TICKS), 0);
        c.set_scale(0.5);
        assert_eq!(c.advance(-1.0, MAX_TICKS), 0);
        assert_eq!(c.advance(f64::NAN, MAX_TICKS), 0);
        assert_eq!(c.advance(0.1, MAX_TICKS), 3);
        assert_eq!(c.tick(), 3);
    }
}
