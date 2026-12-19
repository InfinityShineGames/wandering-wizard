//! 유물 줄 — 이번 판 동안 가진 유물(최대 `slots`칸). 모든 마법 피해에 왼쪽 칸부터 더하기 · 곱하기를 차례로 적용한다. JS `engine/2-rules/relics.js`.
//!
//! 유물이 얻고 잃을 때 하는 일(마법사 최대 체력 배율)은 3층이 가진 값(런의 체력 배율)도 바꾸므로, 여기서는 할 일을 돌려주고 3층이 한다.

use crate::content::{Content, RelicEnv, RelicMod};
use crate::{truthy, Ev, Sink};
use wiz_base::events::Events;

/// 유물 줄(JS `createRelics()`).
#[derive(Debug, Clone, PartialEq, Default, serde::Serialize, serde::Deserialize)]
pub struct Relics {
    /// 유물 이름들(왼쪽부터).
    list: Vec<String>,
}

impl Relics {
    /// 유물 이름들(왼쪽부터).
    pub fn list(&self) -> &[String] {
        &self.list
    }
    /// 규칙 `f`를 가진 유물이 있나(JS `hasFlag`).
    pub fn has_flag(&self, c: &Content, f: &str) -> bool {
        self.list.iter().any(|id| c.relic_flag(id) == Some(f))
    }
    /// 가진 유물 가운데 식이 이름 `n`을 읽는 것이 있나(JS `relicsRead`).
    pub fn reads(&self, c: &Content, n: &str) -> bool {
        self.list.iter().any(|id| c.relic_reads(id, n))
    }
    /// 피해 `v`에 유물을 차례로 적용한다(JS `applyRelics`). 걸린 유물마다 `relic` 사건.
    pub fn apply<E: Sink>(&self, c: &Content, ev: &mut Events<E>, v: f64, ctx: &RelicEnv) -> f64 {
        let mut v = v;
        for id in &self.list {
            let Some(m) = c.relic_mod(id, ctx) else { continue };
            let (add, mul) = match m {
                RelicMod::Add(a) => (a, None),
                RelicMod::Mul(x) => (0.0, Some(x)),
            };
            if truthy(add) {
                v += add;
            }
            if let Some(x) = mul.filter(|x| truthy(*x)) {
                v *= x;
            }
            ev.emit(if truthy(add) { Ev::Relic { id: id.clone(), add: Some(add), mul: None } } else { Ev::Relic { id: id.clone(), add: None, mul } });
        }
        v
    }
    /// 유물을 받는다(JS `giveRelic`). `slot`이 있으면 그 칸의 유물과 바꾼다. 마법사 최대 체력에 차례로 곱할 값들을 돌려준다(잃는 유물의 역수 먼저).
    pub fn give(&mut self, c: &Content, id: &str, slot: Option<usize>) -> Vec<f64> {
        let mut out = Vec::new();
        match slot {
            Some(i) if i < self.list.len() => {
                let old = std::mem::replace(&mut self.list[i], id.to_string());
                if let Some(x) = c.relic_max_hp(&old) {
                    out.push(1.0 / x);
                }
            }
            _ => self.list.push(id.to_string()),
        }
        if let Some(x) = c.relic_max_hp(id) {
            out.push(x);
        }
        out
    }
    /// `i`번과 `j`번 칸을 바꾼다(JS `moveRelic`). 칸이 없으면 거짓.
    pub fn swap(&mut self, i: i64, j: i64) -> bool {
        let n = self.list.len() as i64;
        if i < 0 || j < 0 || i >= n || j >= n {
            return false;
        }
        self.list.swap(i as usize, j as usize);
        true
    }
    /// `i`번 칸 유물을 판다(JS `sellRelic`). (판 값 = 가격의 절반, 마법사 최대 체력에 곱할 값). 없으면 `None`.
    pub fn sell(&mut self, c: &Content, i: i64) -> Option<(f64, Option<f64>)> {
        if i < 0 || i as usize >= self.list.len() {
            return None;
        }
        let id = self.list.remove(i as usize);
        let k = c.relic_max_hp(&id).map(|x| 1.0 / x);
        let price = c.relic(&id).map_or(0.0, |r| f64::from(r.price));
        Some((c.relic_sell(price), k))
    }
    /// 웨이브가 끝날 때 유물이 주는 금화 목록(JS `waveEndGold` — 0 · NaN은 뺀다).
    pub fn wave_end_gold(&self, c: &Content, ctx: &RelicEnv) -> Vec<f64> {
        self.list.iter().filter_map(|id| c.relic_wave_gold(id, ctx)).filter(|g| truthy(*g)).collect()
    }
    /// 비운다(새 판).
    pub fn clear(&mut self) {
        self.list.clear();
    }
}
