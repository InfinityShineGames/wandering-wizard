//! 보유한 몸 칸·장비·부품과 경로를 모두 확인한 뒤 한 번에 저장한다.
use crate::game::Game;
use crate::meta::keyed;
use serde_json::{json, Value};
use std::collections::BTreeMap;
use wiz_rules::board::{Keyed, Load, SIDE_KEYS};
use wiz_rules::spells::sync_board;
use wiz_rules::weave::solve;

/// 장비를 벗어도 남는 룬은 중복 구매할 수 없다.
pub(crate) fn owned(g: &Game, key: &str, in_run: bool) -> bool {
    if g.meta.weave.is_none() {
        return false;
    }
    let Some(data) = g.data.get("spells") else { return false };
    let parts = &data["kit"]["parts"];
    let rune = &parts[key];
    rune.is_string()
        && (g.meta.pieces.iter().any(|p| parts[&p.key] == *rune)
            || (in_run && g.st.g.board.as_ref().is_some_and(|b| b.bag().iter().chain(b.pieces()).any(|p| parts[p.key()] == *rune))))
}

/// 비행 속도나 피해는 클라이언트에서 받지 않는다.
pub(crate) fn apply(g: &mut Game, cmd: &Value) -> Option<()> {
    let c = g.st.g.c.clone();
    let kit = &g.data.get("spells")?["kit"];
    let gear: BTreeMap<String, Option<String>> = serde_json::from_value(cmd["gear"].clone()).ok()?;
    let order: Vec<String> = serde_json::from_value(cmd["order"].clone()).ok()?;
    if gear.len() != 4 || order.is_empty() || order.len() > c.rules().load.max_spells as usize {
        return None;
    }
    let m = &mut g.meta;
    let mut open = kit["body"].as_str()?.to_string();
    open.extend(kit["growth"].as_str()?.chars().take(2 * m.lv("body") as usize));
    let mut parts = kit["base"].as_str()?.to_string();
    for side in SIDE_KEYS {
        if let Some(id) = gear.get(side)? {
            if !m.equip().contains(id) || c.base().board().equips.get(id)?.side != side {
                return None;
            }
            open.push_str(kit["gear"][id][0].as_str()?);
            parts.push_str(kit["gear"][id][1].as_str()?);
        }
    }
    for pc in &m.pieces {
        parts.push_str(kit["parts"][&pc.key].as_str().unwrap_or(""));
    }
    if let Some(b) = &g.st.g.board {
        for pc in b.bag().iter().chain(b.pieces()) {
            parts.push_str(kit["parts"][pc.key()].as_str().unwrap_or(""));
        }
    }
    let w = &cmd["weave"];
    let board = w["board"].as_str()?;
    if board.len() != 12 {
        return None;
    }
    for (pos, v) in board.bytes().enumerate() {
        if v == b'.' {
            continue;
        }
        if !open.contains(char::from(b'a' + pos as u8)) || !parts.contains(char::from(v)) || board.as_bytes()[..pos].contains(&v) {
            return None;
        }
    }
    let mut routes = serde_json::Map::new();
    for (id, path) in w["routes"].as_object()? {
        let def = c.spell(id)?;
        if def.circuit.is_none() || solve(&c, board, path)?.at(10.).hot != def.hot? {
            return None;
        }
        routes.insert(id.clone(), json!({"sources":path["sources"],"links":path["links"]}));
    }
    if routes.is_empty() {
        return None;
    }
    let mut levels = Keyed::default();
    let mut slots = Keyed::default();
    for (i, id) in order.iter().enumerate() {
        let def = c.spell(id)?;
        if levels.get(id).is_some() || if def.circuit.is_some() { !routes.contains_key(id) } else { def.unlock.unwrap_or(0) > 0 && !m.unlocked(id) } {
            return None;
        }
        slots.set(SIDE_KEYS[i], Some(id.clone()));
        levels.set(id, g.st.g.board.as_ref().and_then(|b| b.level(id)).unwrap_or(1 + m.mastery(id) as u32));
    }
    m.load.equip = gear;
    for (i, s) in SIDE_KEYS.iter().enumerate() {
        m.load.spells.insert(s.to_string(), order.get(i).cloned());
    }
    for id in routes.keys() {
        m.set_unlocked(id);
        m.books.set(id, true);
    }
    m.weave = Some(json!({"board":board,"routes":routes}));
    if let (Some(b), Some(run)) = (&mut g.st.g.board, &g.run) {
        b.weave = m.weave.clone();
        b.rewire(Load { equip: keyed(&m.load.equip), slots, levels, order });
        b.build(&c, run.open);
        sync_board(&mut g.st.g);
        g.dirty.board = true;
    }
    g.save_dirty = true;
    Some(())
}
