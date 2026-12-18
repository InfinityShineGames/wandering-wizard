//! 사건 — 엔진 안에서 생긴 순간의 일(피해 · 폭발 · 블록 부서짐 · 알림 …). JS `engine/0-base/events.js`와 같은 규칙:
//! 사건마다 생긴 틱 번호를 달고, 내보낸 뒤 비운다([`Events::take`]).
//!
//! 사건의 종류는 위층이 정한다(`T`). 아래층은 자기 사건 타입을 두고, 위층은 그것을 담는 타입에 `From`을 붙여 같은 줄에 모은다.

/// 사건 하나 — 생긴 틱 번호와 그 종류의 값.
#[derive(Debug, Clone, PartialEq)]
pub struct Event<T> {
    /// 생긴 틱 번호(JS `tick`).
    pub tick: u64,
    /// 종류와 값(JS `t`와 나머지 칸).
    pub what: T,
}

/// 사건 줄과 지금 틱 번호(JS `createEvents()`의 `{ list, tick }`).
#[derive(Debug, Clone, PartialEq)]
pub struct Events<T> {
    /// 아직 내보내지 않은 사건들(생긴 차례).
    list: Vec<Event<T>>,
    /// 새 사건에 달 틱 번호.
    tick: u64,
}

impl<T> Default for Events<T> {
    fn default() -> Self {
        Self::new()
    }
}

impl<T> Events<T> {
    /// 빈 줄, 틱 0.
    pub fn new() -> Self {
        Events { list: Vec::new(), tick: 0 }
    }

    /// 사건 하나를 더한다(JS `emit`). 아래층의 사건 타입을 그대로 넘길 수 있다.
    pub fn emit(&mut self, what: impl Into<T>) {
        self.list.push(Event { tick: self.tick, what: what.into() });
    }

    /// 새 사건에 달 틱 번호를 바꾼다(JS `setTick`).
    pub fn set_tick(&mut self, tick: u64) {
        self.tick = tick;
    }

    /// 지금 틱 번호.
    pub fn tick(&self) -> u64 {
        self.tick
    }

    /// 쌓인 사건(생긴 차례로 읽기만).
    pub fn list(&self) -> &[Event<T>] {
        &self.list
    }

    /// 쌓인 사건을 꺼내고 비운다(JS `take`).
    pub fn take(&mut self) -> Vec<Event<T>> {
        std::mem::take(&mut self.list)
    }
}

#[cfg(test)]
mod tests {
    //! 틱 번호를 달고, 꺼내면 빈다.
    use super::{Event, Events};

    /// emit · set_tick · take.
    #[test]
    fn emit_take() {
        let mut e: Events<u32> = Events::new();
        e.emit(1u32);
        e.set_tick(5);
        e.emit(2u32);
        assert_eq!(e.take(), [Event { tick: 0, what: 1 }, Event { tick: 5, what: 2 }]);
        assert!(e.take().is_empty());
        assert_eq!(e.tick(), 5);
    }
}
