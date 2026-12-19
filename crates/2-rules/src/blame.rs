//! 누가 해쳤나(PROGRESSION.md §3.2 악명) — 마법사 손으로 부서진 집 · 쓰러진 사람을 싸움마다 센다. JS `engine/2-rules/blame.js`.
//! 세는 곳: 화염구 · 대지 부수기가 블록을 부술 때([`blame_block`]), 마법사 피해(불탐 틱 포함)로 사람이 쓰러질 때([`blame_person`]).
//! 싸움이 끝나면 3층이 이 수를 평판(악명) · 마을 신뢰도의 일로 넘긴다.

use crate::Core;
use wiz_world::grid::house_of;

/// 이번 싸움에서 해친 것(JS `{ houses, people }`).
#[derive(Debug, Clone, PartialEq, Default, serde::Serialize, serde::Deserialize)]
pub struct Blame {
    /// 마법사 손으로 블록이 부서진 집 번호(집마다 한 번).
    pub houses: Vec<u32>,
    /// 마법사 피해로 쓰러진 사람 수.
    pub people: u32,
}

/// 마법사가 칸 `k`의 블록(재질 `mat`)을 부쉈다: 집이면 그 집을 한 번만 센다.
pub fn blame_block<E>(g: &mut Core<E>, k: usize, mat: u8) {
    if g.den {
        return;
    }
    let c = g.c.clone();
    let Some(b) = g.blame.as_mut() else { return };
    let houses = c.world().houses();
    let Some(n) = house_of(houses, k) else { return };
    if houses[n].mat != mat || b.houses.contains(&(n as u32)) {
        return;
    }
    b.houses.push(n as u32);
}

/// 마법사 피해로 사람이 쓰러졌다.
pub fn blame_person<E>(g: &mut Core<E>) {
    if let Some(b) = g.blame.as_mut() {
        b.people += 1;
    }
}
