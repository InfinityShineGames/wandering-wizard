//! 칸 세계 — 88×88칸(한 칸 0.5 m). 칸마다 높이 · 재질 · 맨 위 블록 체력(손상) · 나무 체력. JS `engine/1-world/grid.js`.
//!
//! 이 모듈의 데이터([`Grid`])는 이 모듈의 함수로만 바꾼다. 바뀐 칸은 모아 두었다가 [`Grid::take_cells`]로 나간다(메시지 `changed.cells`).
//! 칸 값의 담는 폭은 JS의 타입 배열과 같다: 높이 · 재질 · 맨 위 체력은 0~255(`Uint8Array`), 나무는 -128~127(`Int8Array`).
//! 소수 피해를 넣으면 JS처럼 담을 때 소수점 아래를 버린다.

use crate::WorldEvent;
use wiz_base::data::rules::WorldRule;
use wiz_base::data::world::{Door, House, World};
use wiz_base::events::Events;
use wiz_base::math::{clamp, max};
use wiz_base::rand::Rand;

// 틀: 칸 세계의 크기 — 칸 번호 k = i + j×G가 메시지(changed.cells) · 뷰 조각 · 뷰의 칸 판별과 맞물린 형식이라 코드에 둔다(JS와 같은 값).
/// 칸 한 변(m).
pub const C: f64 = 0.5;
/// 한 줄의 칸 수.
pub const G: usize = 88;
/// 세계 한 변(m) = `G * C`.
pub const WM: f64 = 44.0;

/// 칸 수(`G * G`).
const N: usize = G * G;
/// `G`(부호 있는 계산용).
const GI: i64 = G as i64;

// 세계 짓기(JS `buildWorld`)의 수치(나무 수 · 확률 · 폐허 · 집 둘레 · 뒷문 너비 · 나무 체력)는 data/rules.json `world`([`WorldRule`]).
/// 나무 체력이 내려갈 수 있는 바닥(JS `Math.max(-100, …)`). 틀: 나무 체력을 담는 Int8 범위 안쪽.
const TREE_FLOOR: f64 = -100.0;

/// JS `Uint8Array`에 담을 때의 변환(ToUint8: NaN · 무한은 0, 소수점 아래를 버리고 256으로 나눈 나머지).
pub(crate) fn to_u8(v: f64) -> u8 {
    if v.is_finite() {
        v.trunc().rem_euclid(256.0) as u8
    } else {
        0
    }
}

/// JS `Int8Array`에 담을 때의 변환(ToInt8).
fn to_i8(v: f64) -> i8 {
    to_u8(v) as i8
}

/// 바뀐 칸 하나(JS `takeCells`의 `[k, 높이, 재질, 맨 위 체력, 나무 체력(0 이상), 다시 섰나]`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Cell {
    /// 칸 번호.
    pub k: usize,
    /// 높이(블록 수).
    pub h: u8,
    /// 재질 번호.
    pub mat: u8,
    /// 맨 위 블록 체력.
    pub top_hp: u8,
    /// 나무 체력(0이면 나무 없음).
    pub tree: u8,
    /// 무너졌다 다시 선 기둥인가(뷰가 솟는 연출에 쓴다).
    pub rise: bool,
}

/// 바뀐 칸 목록(JS `takeCells`의 `{ all, cells }`). `all`이면 세계 전체(빈 칸 빼고)다.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Cells {
    /// 전체인가.
    pub all: bool,
    /// 칸들 — 전체면 번호 차례, 아니면 처음 바뀐 차례.
    pub cells: Vec<Cell>,
}

/// 칸 번호 — (x, z)가 든 칸(세계 밖이면 가장자리 칸). JS `kOf`. 한 축이 수가 아니면 그 축을 0으로 본다(JS는 번호가 NaN이 된다).
pub fn k_of(x: f64, z: f64) -> usize {
    let top = (G - 1) as f64;
    clamp((x / C).floor(), 0.0, top) as usize + clamp((z / C).floor(), 0.0, top) as usize * G
}

/// 칸 `k`의 가운데 x(JS `cx`).
pub fn cx(k: usize) -> f64 {
    ((k % G) as f64 + 0.5) * C
}

/// 칸 `k`의 가운데 z(JS `cz`).
pub fn cz(k: usize) -> f64 {
    ((k / G) as f64 + 0.5) * C
}

/// 칸 세계.
#[derive(Debug, Clone, PartialEq)]
pub struct Grid {
    /// 높이(블록 수).
    hgt: Vec<u8>,
    /// 재질 번호.
    vtype: Vec<u8>,
    /// 맨 위 블록 체력.
    top_hp: Vec<u8>,
    /// 막혔나(1: 기둥이나 나무가 있음).
    blk: Vec<u8>,
    /// 나무 체력(0 이하면 없음).
    tree: Vec<i8>,
    /// 재질 번호 → 맨 위 블록 체력(재질이 없으면 0).
    mats: [u8; 256],
    /// 바뀐 칸들(처음 바뀐 차례 — JS `Set`의 차례).
    changed: Vec<usize>,
    /// 칸마다 `changed`에 있나.
    in_changed: Vec<bool>,
    /// 다시 선 칸인가(늘 `changed` 안 — 비울 때 `changed`를 따라 비운다).
    rise: Vec<bool>,
    /// 다음 [`Grid::take_cells`]가 전체를 내보내나.
    all: bool,
}

/// 저장할 칸 세계 — 칸마다의 값(바뀐 칸 목록은 빼고 — 복원하면 세계 전체를 다시 보낸다. JS `saveGrid`).
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct GridSave {
    /// 높이.
    hgt: Vec<u8>,
    /// 재질.
    vtype: Vec<u8>,
    /// 맨 위 블록 체력.
    top_hp: Vec<u8>,
    /// 막힘.
    blk: Vec<u8>,
    /// 나무 체력.
    tree: Vec<i8>,
}

impl Grid {
    /// 저장할 값(JS `saveGrid`).
    pub fn save(&self) -> GridSave {
        GridSave { hgt: self.hgt.clone(), vtype: self.vtype.clone(), top_hp: self.top_hp.clone(), blk: self.blk.clone(), tree: self.tree.clone() }
    }

    /// 저장한 값으로 되살린다 — 다음 [`Grid::take_cells`]는 전체(JS `loadGrid`). 칸 수가 다르면 거짓(아무것도 바꾸지 않는다).
    pub fn load(&mut self, s: &GridSave) -> bool {
        if [s.hgt.len(), s.vtype.len(), s.top_hp.len(), s.blk.len(), s.tree.len()].iter().any(|&n| n != N) {
            return false;
        }
        self.hgt.copy_from_slice(&s.hgt);
        self.vtype.copy_from_slice(&s.vtype);
        self.top_hp.copy_from_slice(&s.top_hp);
        self.blk.copy_from_slice(&s.blk);
        self.tree.copy_from_slice(&s.tree);
        self.clear_changed();
        self.rise.fill(false);
        self.all = true;
        true
    }

    /// 빈 세계(JS `createGrid(mats)`) — 재질 표는 세계 배치의 `materials`.
    pub fn new(world: &World) -> Grid {
        let mut mats = [0u8; 256];
        for (id, m) in world.materials() {
            mats[usize::from(*id)] = m.hp;
        }
        Grid {
            hgt: vec![0; N],
            vtype: vec![0; N],
            top_hp: vec![0; N],
            blk: vec![0; N],
            tree: vec![0; N],
            mats,
            changed: Vec::new(),
            in_changed: vec![false; N],
            rise: vec![false; N],
            all: true,
        }
    }

    /// 재질 `t`의 맨 위 블록 체력(JS `hpOf`).
    fn hp_of(&self, t: u8) -> u8 {
        self.mats[usize::from(t)]
    }

    /// 칸 `k`를 바뀐 칸에 더한다(JS `touch`).
    fn touch(&mut self, k: usize) {
        if !self.in_changed[k] {
            self.in_changed[k] = true;
            self.changed.push(k);
        }
    }

    /// 막힘을 다시 정한다(JS `setBlk`).
    fn set_blk(&mut self, k: usize) {
        self.blk[k] = u8::from(self.hgt[k] > 0 || self.tree[k] > 0);
    }

    /// 바뀐 칸 표시를 모두 지운다.
    fn clear_changed(&mut self) {
        for &k in &self.changed {
            self.in_changed[k] = false;
            self.rise[k] = false;
        }
        self.changed.clear();
    }

    /// 모두 비운다 — 새 세계(JS `clearGrid`).
    pub fn clear(&mut self) {
        self.hgt.fill(0);
        self.vtype.fill(0);
        self.top_hp.fill(0);
        self.blk.fill(0);
        self.tree.fill(0);
        self.clear_changed();
        self.all = true;
    }

    /// 칸 `k`를 재질 `t`, 높이 `h` 기둥으로(JS `setCol`). `rise`면 다시 선 기둥으로 표시한다.
    pub fn set_col(&mut self, k: usize, t: u8, h: u8, rise: bool) {
        self.vtype[k] = t;
        self.hgt[k] = h;
        self.top_hp[k] = self.hp_of(t);
        self.set_blk(k);
        self.touch(k);
        if rise {
            self.rise[k] = true;
        }
    }

    /// (x, z)가 막혔나 — 세계 밖은 막힘(JS `solidAt`: 밖이면 9, 아니면 막힘 값. JS는 참거짓으로만 쓴다).
    pub fn solid_at(&self, x: f64, z: f64) -> bool {
        let (i, j) = ((x / C).floor(), (z / C).floor());
        if i < 0.0 || j < 0.0 || i >= G as f64 || j >= G as f64 {
            return true;
        }
        // 한 축이 NaN이면 JS는 범위 검사를 지나 undefined(거짓)를 읽는다.
        if i.is_nan() || j.is_nan() {
            return false;
        }
        self.blk[i as usize + j as usize * G] != 0
    }

    /// 칸 `k`가 막혔나(JS `blocked`).
    pub fn blocked(&self, k: usize) -> bool {
        self.blk[k] != 0
    }

    /// 칸 `k`의 높이(JS `height`).
    pub fn height(&self, k: usize) -> u8 {
        self.hgt[k]
    }

    /// 칸 `k`의 재질(JS `material`).
    pub fn material(&self, k: usize) -> u8 {
        self.vtype[k]
    }

    /// 칸 `k`의 맨 위 블록 체력.
    pub fn top_hp(&self, k: usize) -> u8 {
        self.top_hp[k]
    }

    /// 칸 `k`에 나무가 있나(JS `treeAt`).
    pub fn tree_at(&self, k: usize) -> bool {
        self.tree[k] > 0
    }

    /// 칸 `k`의 나무 체력(0 이하면 없음).
    pub fn tree_hp(&self, k: usize) -> i8 {
        self.tree[k]
    }

    /// 기둥 `k`에 피해 `n`. 맨 위 블록부터 체력을 깎고, 부서진 블록 수를 돌려준다(JS `dmgCol`). 부서지면 [`WorldEvent::Break`].
    pub fn dmg_col<T: From<WorldEvent>>(&mut self, ev: &mut Events<T>, k: usize, n: f64) -> u32 {
        let mut n = n;
        let mut rem = 0u32;
        let t = self.vtype[k];
        let full = self.hp_of(t);
        while n > 0.0 && self.hgt[k] > 0 {
            let top = f64::from(self.top_hp[k]);
            if top <= n {
                n -= top;
                self.hgt[k] -= 1;
                self.top_hp[k] = full;
                rem += 1;
            } else {
                self.top_hp[k] = to_u8(top - n);
                n = 0.0;
            }
        }
        if rem > 0 || n == 0.0 {
            self.touch(k);
        }
        if self.hgt[k] == 0 {
            self.set_blk(k);
        }
        if rem > 0 {
            ev.emit(WorldEvent::Break { k, mat: t, n: rem, h: self.hgt[k] });
        }
        rem
    }

    /// 칸 `k`에 체력 `hp`인 나무를 심는다 — 막혔으면 그대로(JS `addTree`).
    pub fn add_tree(&mut self, k: usize, hp: f64) {
        if self.blk[k] != 0 {
            return;
        }
        self.tree[k] = to_i8(hp);
        self.set_blk(k);
        self.touch(k);
    }

    /// 나무 `k`에 피해 `d`. 쓰러지면 [`WorldEvent::TreeFall`], 아니면 [`WorldEvent::TreeHit`](JS `dmgTree`).
    pub fn dmg_tree<T: From<WorldEvent>>(&mut self, ev: &mut Events<T>, k: usize, d: f64) {
        if self.tree[k] <= 0 {
            return;
        }
        self.tree[k] = to_i8(max(TREE_FLOOR, f64::from(self.tree[k]) - d));
        self.touch(k);
        if self.tree[k] <= 0 {
            self.tree[k] = 0;
            self.set_blk(k);
            ev.emit(WorldEvent::TreeFall { k });
        } else {
            ev.emit(WorldEvent::TreeHit { k });
        }
    }

    /// 다음 [`Grid::take_cells`]가 전체를 내보내게 한다(JS `g.all = true` — 엔진 입구의 `full` 메시지).
    pub fn mark_all(&mut self) {
        self.all = true;
    }

    /// 내보낼 칸이 있나(JS `g.all || g.changed.size`).
    pub fn has_pending(&self) -> bool {
        self.all || !self.changed.is_empty()
    }

    /// 바뀐 칸 목록을 꺼내고 표시를 지운다(JS `takeCells`). 처음 한 번(과 [`Grid::clear`] 뒤)은 전체.
    pub fn take_cells(&mut self) -> Cells {
        let one = |g: &Grid, k: usize| Cell { k, h: g.hgt[k], mat: g.vtype[k], top_hp: g.top_hp[k], tree: g.tree[k].max(0) as u8, rise: g.rise[k] };
        let cells = if self.all {
            (0..N).filter(|&k| self.hgt[k] > 0 || self.tree[k] > 0).map(|k| one(self, k)).collect()
        } else {
            self.changed.iter().map(|&k| one(self, k)).collect()
        };
        let all = self.all;
        self.all = false;
        self.clear_changed();
        Cells { all, cells }
    }

    /// 세계를 짓는다: 집 · 폐허 · 나무(JS `buildWorld`). `rnd`는 늘 같은 씨앗(마을 모양이 매번 같게). `village`가 거짓이면 집이 없다.
    /// `rw`: data/rules.json `world`.
    pub fn build_world(&mut self, rnd: &mut Rand, w: &World, rw: &WorldRule, village: bool) {
        self.build_layout(rnd, w, rw, village, &[]);
    }
    /// 공통 지형 뒤에 해당 장소의 폐허를 같은 난수 순서로 배치한다.
    pub fn build_layout(&mut self, rnd: &mut Rand, w: &World, rw: &WorldRule, village: bool, extra: &[wiz_base::data::world::Ruin]) {
        let mut res = vec![false; N];
        if village {
            for h in w.houses() {
                let (x0, x1, y0, y1) = house_box(h);
                let m = rw.house_clear as i64;
                for j in y0 - m..=y1 + m {
                    for i in x0 - m..=x1 + m {
                        if i >= 0 && j >= 0 && i < GI && j < GI {
                            res[(i + j * GI) as usize] = true;
                        }
                    }
                }
                house_walls(h, rw.back_door_w, |k| self.set_col(k, h.mat, h.height, false));
            }
        }
        let ru = &rw.ruin;
        for r in w.ruins().iter().chain(extra) {
            for j in 2 * r.b0 as usize..=2 * r.b1 as usize + 1 {
                for i in 2 * r.a0 as usize..=2 * r.a1 as usize + 1 {
                    res[i + j * G] = true;
                    let p = rnd.next();
                    if p > ru.gap {
                        let h = to_u8(ru.h[0] + f64::from((rnd.next() * ru.h[1]) as i32));
                        self.set_col(i + j * G, r.mat, h, false);
                    }
                }
            }
        }
        // 나무: 1 m 칸 (i, j)를 고르고, 틀: 그 안의 0.5 m 칸 넷 가운데 하나. mid(틀)는 세계 가운데(1 m 격자).
        let tr = &rw.trees;
        let mid = WM / 2.0;
        let (mut n, mut t) = (0.0, 0.0);
        while t < tr.tries && n < tr.max {
            t += 1.0;
            let i = tr.edge + f64::from((rnd.next() * (WM - 2.0 * tr.edge)) as i32);
            let j = tr.edge + f64::from((rnd.next() * (WM - 2.0 * tr.edge)) as i32);
            if (i - mid).abs() <= tr.road || (j - mid).abs() <= tr.road {
                continue;
            }
            let di = if rnd.next() < 0.5 { 0.0 } else { 1.0 };
            let dj = if rnd.next() < 0.5 { 0.0 } else { 1.0 };
            let k = (2.0 * i + di) as usize + (2.0 * j + dj) as usize * G;
            if res[k] || self.blk[k] != 0 {
                continue;
            }
            let e = (i - mid).abs().max((j - mid).abs()) / mid;
            if e < tr.inner {
                continue;
            }
            if rnd.next() < tr.p[0] + e * e * tr.p[1] {
                self.add_tree(k, tr.hp);
                n += 1.0;
            }
        }
    }

    /// 무너진 집 벽을 다시 세운다(JS `rebuildHouses`). 나무가 있거나 `busy(k)`가 참인 칸(개체가 있음)은 건너뛴다. `rw`: data/rules.json `world`.
    pub fn rebuild_houses(&mut self, w: &World, rw: &WorldRule, mut busy: impl FnMut(usize) -> bool) {
        for h in w.houses() {
            house_walls(h, rw.back_door_w, |k| {
                if self.tree[k] > 0 || busy(k) {
                    return;
                }
                if self.hgt[k] < h.height || self.vtype[k] != h.mat {
                    self.set_col(k, h.mat, h.height, true);
                }
            });
        }
    }

    /// 집 `h`의 벽 칸 가운데 서 있는 블록 수와 처음 블록 수(JS `houseStanding` — 부수기 의뢰의 목표물). `rw`: data/rules.json `world`.
    pub fn house_standing(&self, h: &House, rw: &WorldRule) -> (f64, f64) {
        let (mut now, mut full) = (0.0, 0.0);
        house_walls(h, rw.back_door_w, |k| {
            full += f64::from(h.height);
            if self.vtype[k] == h.mat {
                now += f64::from(self.hgt[k]);
            }
        });
        (now, full)
    }
}

/// 칸 `k`가 들어 있는 집의 번호(JS `houseOf` — 벽 칸 · 안쪽 모두). 없으면 `None`.
pub fn house_of(houses: &[House], k: usize) -> Option<usize> {
    let (i, j) = ((k % G) as i64, (k / G) as i64);
    houses.iter().position(|h| {
        let (x0, x1, y0, y1) = house_box(h);
        i >= x0 && i <= x1 && j >= y0 && j <= y1
    })
}

/// 집의 칸 범위(0.5 m 칸, 포함) `(x0, x1, y0, y1)`. 너비나 높이가 0이면 `x1 < x0`(벽이 없다 — JS와 같게).
fn house_box(h: &House) -> (i64, i64, i64, i64) {
    let (x, y, w, hh) = (i64::from(h.x), i64::from(h.y), i64::from(h.w), i64::from(h.h));
    (2 * x, 2 * (x + w) - 1, 2 * y, 2 * (y + hh) - 1)
}

/// 집 벽의 칸들을 `f(k)`로 돈다 — 문 자리는 뺀다(JS `houseWalls`). 너비 `back_w` m 이상이면 맞은편에도 문.
/// 틀: 1 m 격자를 0.5 m 칸으로(2배), 문은 가운데 두 칸(1 m). 칸이 세계 안인 것은 세울 때 검사([`crate::load_world`])가 맡는다.
fn house_walls(h: &House, back_w: f64, mut f: impl FnMut(usize)) {
    let (x0, x1, y0, y1) = house_box(h);
    let (ccx, ccy) = (x0 + i64::from(h.w), y0 + i64::from(h.h));
    let gap = |i: i64, j: i64, side: Door| {
        let a = ((side == Door::E && i == x1) || (side == Door::W && i == x0)) && (j == ccy - 1 || j == ccy);
        let b = ((side == Door::S && j == y1) || (side == Door::N && j == y0)) && (i == ccx - 1 || i == ccx);
        a || b
    };
    let back = h.door.back();
    for j in y0..=y1 {
        for i in x0..=x1 {
            if i > x0 && i < x1 && j > y0 && j < y1 {
                continue;
            }
            if gap(i, j, h.door) || (f64::from(h.w) >= back_w && gap(i, j, back)) {
                continue;
            }
            f((i + j * GI) as usize);
        }
    }
}

#[cfg(test)]
mod tests {
    //! 타입 배열 변환의 경계(여러 경우는 tests/world_cases.rs가 JS와 비교).
    use super::{to_i8, to_u8};

    /// ToUint8 · ToInt8.
    #[test]
    fn typed_store() {
        assert_eq!(to_u8(1.5), 1);
        assert_eq!(to_u8(-1.0), 255);
        assert_eq!(to_u8(256.0), 0);
        assert_eq!(to_u8(f64::NAN), 0);
        assert_eq!(to_i8(-100.0), -100);
        assert_eq!(to_i8(200.0), -56);
        assert_eq!(to_i8(-0.5), 0);
    }
}
