//! 3D 뷰 조각 — 칸 데이터(높이 · 재질 · 맨 위 손상 · 나무)를 블록 겉면으로 바꾼다(docs/ARCHITECTURE.md 1-5). JS `host/view3d.js`와 같은 계산.
//!
//! 엔진은 칸만 알고, 3D 뷰는 이 조각이 만든 겉면(기둥마다 쌓인 블록의 자리와 밝기)을 그린다. 2D 뷰로 바꾸면 2D 조각을 꽂는다.
//! 겉면 한 기둥: `[칸 번호, 재질, 높이, 솟는 중(1/0), 블록마다 밝기…]`. 가까이 가린 기둥을 낮추는 일(시야 자르기)은 카메라를 아는 뷰가 한다.
//! 밝기는 칸 번호와 층으로 만든 해시(`sin`)라, JS와 비트까지 같게 하려고 플랫폼 libm 대신 순수 Rust `libm::sin`을 쓰고 JS `Math.round`를 따라 한다.
//! 밝기의 폭과 상한 블록의 어둡기는 겉모습이라 `view/look.json`의 `surface`([`Surface`])에서 받는다.

use serde::Deserialize;
use serde_json::{json, Value};
use wiz_base::data::world::World;
use wiz_world::grid::Cell;

/// 블록 밝기 해시의 수(JS `hash01`의 `sin(k × 12.9898 + l × 78.233) × 43758.5453`). 틀: 칸 · 층마다 0~1을 내는 흔한 sin 해시.
const HASH: (f64, f64, f64) = (12.9898, 78.233, 43758.5453);

/// 겉면 밝기(`view/look.json`의 `surface`): 블록마다 `shade[0] + 해시(0~1) × shade[1]`, 맨 위 블록이 상했으면 × `hurt`.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
pub struct Surface {
    /// 밝기 `[기본, 폭]`.
    pub shade: [f64; 2],
    /// 상한 맨 위 블록에 곱하는 값.
    pub hurt: f64,
}

impl Surface {
    /// `view/look.json` 글자에서 `surface`를 읽는다. 없거나 모양이 틀리면 까닭을 단 글(기본값 없음).
    pub fn from_look(src: &str) -> Result<Surface, String> {
        /// look.json에서 읽는 칸.
        #[derive(Deserialize)]
        struct Look {
            /// 겉면 밝기.
            surface: Surface,
        }
        serde_json::from_str::<Look>(src).map(|l| l.surface).map_err(|e| format!("겉모습 오류 — view/look.json surface: {e}"))
    }
}

/// JS `Math.round` — 가장 가까운 정수, 반은 +무한 쪽(`floor(x + 0.5)`의 끝자리 오차 없이).
fn js_round(x: f64) -> f64 {
    let r = x.floor();
    if x - r >= 0.5 {
        r + 1.0
    } else {
        r
    }
}

/// 소수 셋째 자리로(JS `Math.round(v * 1000) / 1000` — 틀: 메시지에 싣는 소수 자리).
fn r3(v: f64) -> f64 {
    js_round(v * 1000.0) / 1000.0
}

/// 칸 `k`의 `l`층 해시(0~1 — JS `hash01`).
fn hash01(k: usize, l: u32) -> f64 {
    let s = libm::sin(k as f64 * HASH.0 + f64::from(l) * HASH.1) * HASH.2;
    s - s.floor()
}

/// 3D 뷰 조각 — 재질 번호 → 맨 위 블록의 처음 체력(이보다 낮으면 상한 블록)과 겉면 밝기.
#[derive(Debug, Clone, PartialEq)]
pub struct View3d {
    /// 재질 번호 → 처음 체력(재질이 없으면 0 — 상했다고 보지 않는다).
    full: [u8; 256],
    /// 겉면 밝기.
    look: Surface,
}

impl View3d {
    /// 세계 배치의 재질 표와 겉면 밝기로 만든다(JS `createView3d(data.world.materials, look.surface)`).
    pub fn new(world: &World, look: Surface) -> View3d {
        let mut full = [0u8; 256];
        for (id, m) in world.materials() {
            full[usize::from(*id)] = m.hp;
        }
        View3d { full, look }
    }

    /// 칸 `k`의 `l`층 블록 밝기(JS `shadeOf`).
    pub fn shade_of(&self, k: usize, l: u32) -> f64 {
        self.look.shade[0] + hash01(k, l) * self.look.shade[1]
    }

    /// 블록 하나의 보내는 밝기 — 상했으면 `hurt`를 곱하고 소수 셋째 자리로.
    pub fn block_shade(&self, k: usize, l: u32, hurt: bool) -> f64 {
        r3(self.shade_of(k, l) * if hurt { self.look.hurt } else { 1.0 })
    }

    /// 칸들 → `surface` 메시지(JS `surface(cells, all)`).
    pub fn surface(&self, cells: &[Cell], all: bool) -> Value {
        let mut cols = Vec::with_capacity(cells.len());
        let mut trees = Vec::with_capacity(cells.len());
        for c in cells {
            let mut col = vec![json!(c.k), json!(c.mat), json!(c.h), json!(u8::from(c.rise))];
            let hurt_top = c.top_hp < self.full[usize::from(c.mat)];
            for l in 0..u32::from(c.h) {
                col.push(json!(self.block_shade(c.k, l, l + 1 == u32::from(c.h) && hurt_top)));
            }
            cols.push(Value::Array(col));
            trees.push(json!([c.k, c.tree]));
        }
        json!({ "t": "surface", "all": all, "cols": cols, "trees": trees })
    }
}

/// 메시지의 칸 목록 `[[칸, 높이, 재질, 맨 위 체력, 나무 체력, 솟음] …]`을 읽는다(docs/ARCHITECTURE.md 4절). 모양이 틀리면 까닭을 단 글.
pub fn cells_of(v: &Value) -> Result<Vec<Cell>, String> {
    let arr = v.as_array().ok_or("칸 목록이 배열이 아님")?;
    let mut out = Vec::with_capacity(arr.len());
    for (i, c) in arr.iter().enumerate() {
        let f = |j: usize| c.get(j).and_then(Value::as_u64).ok_or_else(|| format!("칸 [{i}]의 {j}번째 값이 0 이상의 정수가 아님"));
        let small = |j: usize| f(j).and_then(|x| u8::try_from(x).map_err(|_| format!("칸 [{i}]의 {j}번째 값이 0~255 밖")));
        let k = usize::try_from(f(0)?).map_err(|_| format!("칸 [{i}]의 번호가 너무 큼"))?;
        out.push(Cell { k, h: small(1)?, mat: small(2)?, top_hp: small(3)?, tree: small(4)?, rise: f(5)? != 0 });
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    //! JS를 손으로 따라간 값(넓은 비교는 tests/view3d_cases.rs가 node로 뽑은 기대값과 한다).
    use super::{cells_of, js_round, r3};
    use serde_json::json;

    /// `Math.round`의 반 · 끝자리.
    #[test]
    fn round_like_js() {
        assert_eq!(js_round(0.5), 1.0);
        assert_eq!(js_round(-0.5), 0.0);
        assert_eq!(js_round(0.499_999_999_999_999_94), 0.0);
        assert_eq!(js_round(2.5), 3.0);
        assert_eq!(r3(0.912_499_9), 0.912);
    }

    /// 칸 목록 읽기 — 틀린 모양은 까닭과 함께 멈춘다.
    #[test]
    fn reads_cells() {
        let c = cells_of(&json!([[3, 2, 1, 0, 0, 1]])).unwrap();
        assert_eq!((c[0].k, c[0].h, c[0].mat, c[0].top_hp, c[0].tree, c[0].rise), (3, 2, 1, 0, 0, true));
        assert!(cells_of(&json!({})).is_err());
        assert!(cells_of(&json!([[1, 2]])).unwrap_err().contains("2번째"));
        assert!(cells_of(&json!([[1, 300, 1, 1, 0, 0]])).unwrap_err().contains("0~255"));
    }
}
