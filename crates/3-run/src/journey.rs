//! 이동 중 선택과 의뢰 최초 보상. JS engine/3-run/journey.js와 같은 저장 키를 사용한다.
use crate::{
    game::Game,
    meta::{Meta, PieceRec},
    progress as pg,
};
use wiz_rules::progress_content::{Item, Prog, Stop};

/// 기존 저장에서 장착한 유물도 보유한 것으로 읽는다.
pub fn collection(m: &Meta) -> &[String] {
    m.collection.as_deref().unwrap_or(&m.relics)
}

/// 최초 보상은 결과와 종류를 포함해 구별한다.
fn token(id: &str, item: &Item) -> String {
    serde_json::json!([id, item.result, item.ty, item.key]).to_string()
}
/// 소장품 중복 확인.
fn owned(m: &Meta, i: &Item) -> bool {
    match i.ty.as_str() {
        "equip" => m.equip().contains(&i.key),
        "book" => m.books.get(&i.key).copied().unwrap_or(false),
        "relic" => collection(m).contains(&i.key),
        _ => false,
    }
}
/// 의뢰에서 아직 받을 수 있는 보상.
pub fn remaining<'a>(p: &'a Prog, m: &Meta, id: &str) -> Vec<&'a Item> {
    p.request(id).into_iter().flat_map(|q| &q.loot).filter(|i| !owned(m, i) && !m.claimed.as_ref().is_some_and(|v| v.contains(&token(id, i)))).collect()
}
/// 보관함에 넣고 빈 유물 칸이 있으면 바로 장착한다.
pub fn grant(m: &mut Meta, i: &Item, slots: usize) -> bool {
    if owned(m, i) {
        return false;
    }
    match i.ty.as_str() {
        "equip" => m.add_equip(&i.key),
        "book" => {
            m.books.set(&i.key, true);
        }
        "relic" => {
            m.collection.get_or_insert_with(|| m.relics.clone()).push(i.key.clone());
            if m.relics.len() < slots {
                m.relics.push(i.key.clone());
            }
        }
        "rune" | "gem" => m.pieces.push(PieceRec { ty: i.ty.clone(), key: i.key.clone(), lv: 1., x: None, y: None, rot: None }),
        _ => return false,
    }
    true
}
/// 성공 시 한 번 정산한다.
pub fn claim(g: &mut Game, result: &str) -> Vec<Item> {
    let Some(id) = g.run.as_ref().map(|r| r.mi.clone()) else { return vec![] };
    claim_for(g, &id, result)
}
/// 자유 여정과 기존 의뢰에서 같은 보상 수령 기록을 쓴다.
pub fn claim_for(g: &mut Game, id: &str, result: &str) -> Vec<Item> {
    let mut gifts = vec![];
    let c = &g.st.g.c;
    if let Some(q) = c.prog().request(id) {
        for i in &q.loot {
            if i.result.as_deref() != Some(result) {
                continue;
            }
            let key = token(&q.id, i);
            let keys = g.meta.claimed.get_or_insert_default();
            if keys.contains(&key) {
                continue;
            }
            keys.push(key);
            if grant(&mut g.meta, i, c.relic_slots()) {
                gifts.push(i.clone());
            }
        }
    }
    gifts
}
/// 지도 열기는 난수를 쓰지 않는다. 출발 시각과 목적지 순서로 다시 계산한다.
pub fn encounter<'a>(p: &'a Prog, m: &Meta, to: &str) -> Option<&'a Stop> {
    let s = &m.prog;
    if p.events.is_empty() || s.tut == 0. || s.at == to || !pg::is_open(s, to) {
        return None;
    }
    let pos = p.places.iter().position(|a| a.id == to)?;
    let index = pg::now_of(p, &s.clock) as usize + pg::travel_slots(p, &s.at, to) as usize + pos;
    let e = &p.events[index % p.events.len()];
    if e.once == Some(true) && m.encounters.as_ref().is_some_and(|v| v.contains(&e.id)) {
        None
    } else {
        Some(e)
    }
}
