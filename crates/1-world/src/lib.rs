//! 1층(세계) — 칸 세계 · 개체 · 길찾기 · 날아가는 것(docs/ARCHITECTURE.md 3절). JS `engine/1-world/*`와 같은 동작이다.
//!
//! - [`grid`] 88×88칸: 칸마다 높이 · 재질 · 손상(맨 위 블록 체력) · 나무. 부수기 · 쌓기 · 바뀐 칸 목록, 세계 짓기
//! - [`actors`] 개체: 자리 · 움직임 · 밀림 · 반지름 · 체력 · 쿨타임 · 느림. 블록 밀어내기 · 서로 밀어내기 · 시야
//! - [`path`] 길찾기(A*, 8방향) · 도망 지도 · 목표로 가는 걸음 · 어슬렁
//! - [`missiles`] 날아가는 것(화염구 · 화살): 자리 · 속도 · 맞음 검사
//!
//! 모듈의 데이터는 숨기고 그 모듈의 함수로만 바꾼다. 이 크레이트는 wiz-base(0층)에만 기대고, OS 시계 · 전역 난수 · 파일을 쓰지 않는다.
//! 세계 배치는 [`load_world`]로 글자를 받아 세울 때 검사한다.

pub mod actors;
pub mod grid;
pub mod missiles;
pub mod path;

use wiz_base::data::world::{self, World};
use wiz_base::data::DataError;

/// 1층이 내는 사건(JS `emit`의 `break` · `tree_fall` · `tree_hit` · `vanish`). 위층은 자기 사건 타입에 `From<WorldEvent>`를 붙여 같은 줄에 모은다.
#[derive(Debug, Clone, PartialEq)]
pub enum WorldEvent {
    /// 기둥 `k`의 블록 `n`개가 부서짐 — 재질 `mat`, 남은 높이 `h`.
    Break {
        /// 칸 번호.
        k: usize,
        /// 부서진 블록의 재질.
        mat: u8,
        /// 부서진 블록 수.
        n: u32,
        /// 남은 높이.
        h: u8,
    },
    /// 나무 `k`가 쓰러짐.
    TreeFall {
        /// 칸 번호.
        k: usize,
    },
    /// 나무 `k`가 맞고 흔들림.
    TreeHit {
        /// 칸 번호.
        k: usize,
    },
    /// 쓰러진 지 오래된 개체가 사라짐.
    Vanish {
        /// 개체 번호.
        id: actors::ActorId,
        /// 사라진 자리 x.
        x: f64,
        /// 사라진 자리 z.
        z: f64,
    },
}

/// `data/world.json`의 글자에서 세계 배치를 세우고 검사한다(세계 한 변 [`grid::WM`] m 안에 드는지까지).
pub fn load_world(src: &str) -> Result<World, DataError> {
    world::build(src, grid::WM as u32)
}
