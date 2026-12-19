//! 씨앗 난수(mulberry32). JS `engine/0-base/rand.js`와 같은 정수 계산으로 비트까지 같은 수열을 낸다.
//!
//! 상태는 `u32` 하나. [`Rand::next`]는 `u32 / 2^32`로 `[0, 1)` 수를 낸다.

/// 씨앗 하나에서 정해진 수열을 내는 난수기.
#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub struct Rand {
    /// 지금 상태(JS의 `this.s`).
    s: u32,
}

impl Rand {
    /// 씨앗으로 만든다(JS `new Rand(seed)` — `seed >>> 0`을 부르는 쪽이 `u32`로 넘긴다).
    pub fn new(seed: u32) -> Self {
        Rand { s: seed }
    }

    /// 지금 상태(JS `r.s` — 진행의 씨앗처럼 상태를 밖에 담아 두는 곳이 읽는다).
    pub fn state(&self) -> u32 {
        self.s
    }

    /// 다음 `u32`.
    pub fn u32(&mut self) -> u32 {
        self.s = self.s.wrapping_add(0x6d2b_79f5);
        let mut t = self.s;
        t = (t ^ (t >> 15)).wrapping_mul(t | 1);
        t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
        t ^ (t >> 14)
    }

    /// `[0, 1)` — `u32 / 2^32`.
    #[allow(clippy::should_implement_trait)] // JS와 같은 이름. 끝이 없는 수열이라 Iterator로 두지 않는다.
    pub fn next(&mut self) -> f64 {
        f64::from(self.u32()) / 4_294_967_296.0
    }

    /// `[a, b)` — `a + (b - a) * next()`.
    pub fn range(&mut self, a: f64, b: f64) -> f64 {
        a + (b - a) * self.next()
    }

    /// `0 … n-1` — `floor(next() * n)`. `n`이 0이면 0.
    pub fn int(&mut self, n: usize) -> usize {
        (self.next() * n as f64).floor() as usize
    }

    /// 목록에서 하나. 빈 목록이면 `None`(JS는 `undefined`). 빈 목록에서도 수열은 하나 나아간다(JS와 같게).
    pub fn pick<'a, T>(&mut self, list: &'a [T]) -> Option<&'a T> {
        let i = self.int(list.len());
        list.get(i)
    }
}

#[cfg(test)]
mod tests {
    //! 씨앗 42의 수열을 JS 값으로 고정한다.
    use super::Rand;

    /// 씨앗 42의 첫 다섯 u32(JS `new Rand(42)`로 얻은 값).
    #[test]
    fn seed_42_first_five() {
        let mut r = Rand::new(42);
        let got: Vec<u32> = (0..5).map(|_| r.u32()).collect();
        assert_eq!(got, [2_581_720_956, 1_925_393_290, 3_661_312_704, 2_876_485_805, 750_819_978]);
    }

    /// next · int · pick이 u32 하나씩 쓴다.
    #[test]
    fn derived_use_one_step() {
        let mut a = Rand::new(42);
        let mut b = Rand::new(42);
        assert_eq!(a.next(), f64::from(b.u32()) / 4_294_967_296.0);
        assert_eq!(a.int(10), (f64::from(b.u32()) / 4_294_967_296.0 * 10.0).floor() as usize);
        let empty: [u8; 0] = [];
        assert_eq!(a.pick(&empty), None);
        b.u32();
        assert_eq!(a.u32(), b.u32());
    }
}
