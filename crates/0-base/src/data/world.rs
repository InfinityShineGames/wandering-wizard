//! `data/world.json` — 세계 배치(집 · 폐허 · 재질). JS `engine/1-world/grid.js`의 `buildWorld` · `rebuildHouses`가 읽는 모양과 같다.
//!
//! 좌표는 1 m 격자다(칸 세계는 0.5 m 칸이라 두 배). 세울 때 검사: 모양 · 재질 번호 · 문 쪽 · 가리키는 재질이 있는가 ·
//! 집 벽과 폐허가 세계(한 변 `size` m) 안에 드는가. 틀리면 「데이터 오류 — 위치: 까닭」.

use super::{fail, strip_location, DataError, DataErrorKind, Named};
use serde::Deserialize;
use serde_json::value::RawValue;

/// 파일 이름(`data/world.json`).
pub const FILE: &str = "world";

/// 재질 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Material {
    /// 보이는 이름.
    pub name: String,
    /// 맨 위 블록의 체력(칸 데이터는 0~255 정수로 담는다).
    pub hp: u8,
}

/// 집의 문이 난 쪽.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Door {
    /// 북(z가 작은 쪽).
    N,
    /// 동(x가 큰 쪽).
    E,
    /// 남(z가 큰 쪽).
    S,
    /// 서(x가 작은 쪽).
    W,
}

impl Door {
    /// 맞은편.
    pub fn back(self) -> Door {
        match self {
            Door::N => Door::S,
            Door::E => Door::W,
            Door::S => Door::N,
            Door::W => Door::E,
        }
    }
}

/// 집 하나 — 1 m 격자의 왼쪽 위 (x, y), 너비 w, 높이 h, 문 쪽, 벽 재질, 벽 높이(블록 수).
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct House {
    /// 왼쪽 x(m).
    pub x: u32,
    /// 위쪽 y(m, 세계의 z).
    pub y: u32,
    /// 너비(m).
    pub w: u32,
    /// 높이(m, z 방향).
    pub h: u32,
    /// 문이 난 쪽.
    pub door: Door,
    /// 벽 재질 번호.
    pub mat: u8,
    /// 벽 높이(블록 수).
    pub height: u8,
}

/// 폐허 하나 — 1 m 격자의 직사각형 (a0, b0) ~ (a1, b1)과 재질.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Ruin {
    /// 왼쪽 x(m).
    pub a0: u32,
    /// 위쪽 y(m).
    pub b0: u32,
    /// 오른쪽 x(m, 포함).
    pub a1: u32,
    /// 아래쪽 y(m, 포함).
    pub b1: u32,
    /// 재질 번호.
    pub mat: u8,
}

/// 검사를 지난 세계 배치. [`build`]로만 만든다.
#[derive(Debug, Clone, PartialEq)]
pub struct World {
    /// 재질 번호 → 재질(파일 차례).
    materials: Vec<(u8, Material)>,
    /// 집들(파일 차례 — 짓는 차례).
    houses: Vec<House>,
    /// 폐허들(파일 차례 — 난수를 쓰는 차례).
    ruins: Vec<Ruin>,
    /// 세계 한 변(m) — 검사한 범위.
    size: u32,
}

impl World {
    /// 재질 번호 → 재질(파일 차례).
    pub fn materials(&self) -> &[(u8, Material)] {
        &self.materials
    }
    /// 재질 하나.
    pub fn material(&self, id: u8) -> Option<&Material> {
        self.materials.iter().find(|(k, _)| *k == id).map(|(_, m)| m)
    }
    /// 집들.
    pub fn houses(&self) -> &[House] {
        &self.houses
    }
    /// 폐허들.
    pub fn ruins(&self) -> &[Ruin] {
        &self.ruins
    }
    /// 검사한 세계 한 변(m).
    pub fn size(&self) -> u32 {
        self.size
    }
}

/// 파일 전체의 모양(항목은 하나씩 따로 읽어 위치를 붙인다).
#[derive(Deserialize)]
struct Raw {
    /// 재질들.
    materials: Named<Material>,
    /// 집들(아직 읽지 않음).
    houses: Vec<Box<RawValue>>,
    /// 폐허들(아직 읽지 않음).
    ruins: Vec<Box<RawValue>>,
}

/// 항목 하나를 타입으로 읽는다.
fn item<T: serde::de::DeserializeOwned>(at: &str, raw: &RawValue) -> Result<T, DataError> {
    serde_json::from_str(raw.get()).or_else(|e| fail(at, DataErrorKind::Format, format!("형식이 맞지 않음 — {}", strip_location(&e))))
}

/// `world.json`의 글자에서 세계 배치를 세우고 검사한다. `size`는 세계 한 변(m) — 칸 세계를 가진 1-world가 넘긴다.
pub fn build(src: &str, size: u32) -> Result<World, DataError> {
    let raw: Raw = serde_json::from_str(src).or_else(|e| fail(FILE, DataErrorKind::Format, format!("형식이 맞지 않음 — {e}")))?;
    let mut materials = Vec::with_capacity(raw.materials.len());
    for (k, m) in raw.materials.iter() {
        match k.parse::<u8>() {
            Ok(id) if id.to_string() == k => materials.push((id, m.clone())),
            _ => return fail(format!("{FILE}.materials.{k}"), DataErrorKind::Format, "재질 번호가 0~255의 정수가 아님"),
        }
    }
    let has = |id: u8| materials.iter().any(|(k, _)| *k == id);
    // 1 m 격자에서 [lo, hi] 범위가 세계 안인가(빈 범위는 짓는 칸이 없으므로 통과).
    let inside = |lo: u32, hi: u64| u64::from(lo) > hi || hi < u64::from(size);
    let mut houses = Vec::with_capacity(raw.houses.len());
    for (i, r) in raw.houses.iter().enumerate() {
        let at = format!("{FILE}.houses[{i}]");
        let h: House = item(&at, r)?;
        if !has(h.mat) {
            return fail(&at, DataErrorKind::NoRef, format!("없는 재질: {}", h.mat));
        }
        let (x1, y1) = (u64::from(h.x) + u64::from(h.w), u64::from(h.y) + u64::from(h.h));
        if h.w > 0 && h.h > 0 && !(inside(h.x, x1 - 1) && inside(h.y, y1 - 1)) {
            return fail(&at, DataErrorKind::Range, format!("세계({size} m) 밖 — x {}~{x1}, y {}~{y1}", h.x, h.y));
        }
        houses.push(h);
    }
    let mut ruins = Vec::with_capacity(raw.ruins.len());
    for (i, r) in raw.ruins.iter().enumerate() {
        let at = format!("{FILE}.ruins[{i}]");
        let g: Ruin = item(&at, r)?;
        if !has(g.mat) {
            return fail(&at, DataErrorKind::NoRef, format!("없는 재질: {}", g.mat));
        }
        if !(inside(g.a0, u64::from(g.a1)) && inside(g.b0, u64::from(g.b1))) {
            return fail(&at, DataErrorKind::Range, format!("세계({size} m) 밖 — ({}, {}) ~ ({}, {})", g.a0, g.b0, g.a1, g.b1));
        }
        ruins.push(g);
    }
    Ok(World { materials, houses, ruins, size })
}
