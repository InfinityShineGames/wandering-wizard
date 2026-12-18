//! 원소 반응 — 대상의 상태(불탐 · 느림)와 맞힌 마법 종류로 반응(과부하 · 증기 · 초전도)을 찾는다. JS `engine/2-rules/reactions.js`.
//!
//! 반응의 `on`(대상의 상태)은 상태의 틀 이름(`burn` · `chill`), `kind`는 틀 `frame::REACTION_KINDS`(`blast` · `mult` · `vuln`)다.

use crate::units::Units;
use wiz_base::data::Reaction;
use wiz_world::actors::Actor;

/// 대상 `e`가 반응의 재료 상태(`on`)인가.
fn has_on(on: &str, e: &Actor, units: &Units) -> bool {
    match on {
        "burn" => units.status(e.id()).is_some_and(|s| s.burning()),
        "chill" => e.slow() > 0.0,
        _ => false,
    }
}

/// 맞은 대상 `e`에 마법 종류 `kind`가 닿을 때 일어나는 반응(JS `findReaction` — 없으면 `None`).
pub fn find_reaction<'a>(reactions: &'a [Reaction], kind: &str, e: &Actor, units: &Units) -> Option<&'a Reaction> {
    reactions.iter().find(|x| x.by == kind && has_on(&x.on, e, units))
}

/// 반응을 대상의 상태에 적용한다(취약을 붙이고, 재료 상태를 지운다 — JS `applyReaction`). 피해 곱(`mult`)을 돌려준다.
pub fn apply_reaction(x: &Reaction, e: &mut Actor, units: &mut Units) -> f64 {
    let mut mul = 1.0;
    let id = e.id();
    if x.kind == "mult" {
        mul = x.k;
    } else if x.kind == "vuln" {
        if let Some(st) = units.status_mut(id) {
            st.make_vulnerable(x.t.unwrap_or(f64::NAN), x.k);
        }
    }
    if x.consume {
        if x.on == "burn" {
            if let Some(st) = units.status_mut(id) {
                st.douse();
            }
        } else if x.on == "chill" {
            e.set_slow(0.0);
        }
    }
    mul
}
