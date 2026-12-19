//! 현장 작업과 전투 직전 배치. 입력 전체를 검증한 후에만 격자와 개체를 바꾼다.
use crate::{progress::now_of, Game};
use serde_json::Value;
use wiz_rules::progress_content::Line;
use wiz_world::grid::{cx, cz, G};

/// JSON 칸 번호가 지도 안인지 확인한다.
fn cell(v: &Value) -> Option<usize> {
    let k = usize::try_from(v.as_u64()?).ok()?;
    (k < G * G).then_some(k)
}
/// 개체 둘레 여유를 둔다.
fn near(k: usize, x: f64, z: f64) -> bool {
    (cx(k) - x).abs() < 1. && (cz(k) - z).abs() < 1.
}
/// 가로 또는 세로로 놓을 칸. 행 경계를 넘는 배치를 거절한다.
fn footprint(g: &Game, l: &Line, k: usize, vertical: bool, reserved: &[(usize, u8, u8)]) -> Option<Vec<usize>> {
    (0..l.length)
        .map(|i| {
            let d = i as isize - (l.length / 2) as isize;
            let t = k.checked_add_signed(if vertical { d * G as isize } else { d })?;
            if t >= G * G
                || (!vertical && t / G != k / G)
                || g.st.grid.blocked(t)
                || reserved.iter().any(|r| r.0 == t)
                || g.st.actors.list().iter().any(|a| !a.dead() && near(t, a.x(), a.z()))
            {
                None
            } else {
                Some(t)
            }
        })
        .collect()
}
/// 중심에서 도로를 따라 양쪽을 교대로 탐색한다.
fn auto_site(g: &Game, l: &Line, reserved: &[(usize, u8, u8)]) -> Option<Vec<usize>> {
    let mid = G / 2;
    for d in 0..mid {
        for i in [mid - d, mid + d] {
            for (k, vertical) in [(mid + i * G, false), (i + mid * G, true)] {
                if let Some(v) = footprint(g, l, k, vertical, reserved) {
                    return Some(v);
                }
            }
        }
    }
    None
}
/// 현재 시작하는 일정만 한 번씩 처리한다. 보너스는 명령이 지정하지 않는다.
pub(crate) fn work(g: &mut Game, cmd: &Value) -> Option<Vec<String>> {
    let s = &g.meta.prog;
    let p = g.st.g.c.prog();
    let now = now_of(p, &s.clock);
    let c = s.plan.as_ref()?.cells.get(now as usize).cloned().flatten().unwrap_or_default();
    let mut jobs = vec![];
    for x in [c.wiz, c.town].into_iter().flatten() {
        if x.first && !jobs.contains(&x.id) {
            jobs.push(x.id);
        }
    }
    resolve_field(g, cmd, &jobs)
}
/// 일정과 자유 행동이 같은 현장 입력을 검증한다.
pub(crate) fn resolve_field(g: &mut Game, cmd: &Value, jobs: &[String]) -> Option<Vec<String>> {
    let p = g.st.g.c.prog();
    if !cmd["at"].is_null() && cmd["at"].as_f64() != Some(now_of(p, &g.meta.prog.clock)) {
        return None;
    }
    let mut sites = vec![];
    let mut bonuses = vec![];
    for (i, id) in jobs.iter().enumerate() {
        let input = &cmd["work"][i];
        let a = p.action(id)?;
        let Some(f) = &a.field else { continue };
        if let Some(l) = &f.line {
            if g.world.kind != "village" {
                return None;
            }
            let cells = if let Some(v) = input.get("k") { footprint(g, l, cell(v)?, input["vertical"] == true, &sites)? } else { auto_site(g, l, &sites)? };
            sites.extend(cells.into_iter().map(|k| (k, l.mat, l.height)));
        }
        if let (Some(order), Some(hits)) = (&f.order, input["hits"].as_array()) {
            if hits.len() == order.len() && hits.iter().zip(order).all(|(v, n)| v.as_u64() == Some(*n as u64)) {
                bonuses.push(f.bonus.clone()?);
            }
        }
    }
    if sites.is_empty() {
        return Some(bonuses);
    }
    let v = g.meta.prog.villages.get_mut(&g.meta.prog.at)?;
    for (k, mat, h) in sites {
        g.st.grid.set_col(k, mat, h, true);
        v.built.push((k, mat, h));
    }
    Some(bonuses)
}
/// 배치 대상과 목적지, 개체 간격을 검증한다.
fn placements(g: &Game, moves: &Value) -> Option<Vec<(u32, usize)>> {
    let mut out = vec![];
    for m in moves.as_array()? {
        let id = u32::try_from(m["id"].as_u64()?).ok()?;
        let k = cell(&m["k"])?;
        let a = g.st.actors.get(id)?;
        if a.dead() || a.kind() != g.st.g.c.base().missions().night.townsfolk.as_str() || k % G == 0 || k % G == G - 1 || !(G..G * (G - 1)).contains(&k) {
            return None;
        }
        for j in [k - G, k, k + G] {
            for t in j - 1..=j + 1 {
                if g.st.grid.blocked(t) {
                    return None;
                }
            }
        }
        if g.st.actors.list().iter().any(|e| e.id() != id && !e.dead() && near(k, e.x(), e.z()))
            || out.iter().any(|&(other, t)| id == other || near(k, cx(t), cz(t)))
        {
            return None;
        }
        out.push((id, k));
    }
    Some(out)
}
/// 자리를 바꾸지 않는 주민에게도 지시할 수 있다.
fn directives(g: &Game, cmd: &Value) -> Option<Vec<(u32, String)>> {
    let mut out = vec![];
    let Some(items) = cmd.get("orders") else { return Some(out) };
    for item in items.as_array()? {
        let id = u32::try_from(item["id"].as_u64()?).ok()?;
        let order = item["order"].as_str()?;
        let a = g.st.actors.get(id)?;
        if a.dead()
            || a.kind() != g.st.g.c.base().missions().night.townsfolk.as_str()
            || out.iter().any(|(i, _)| *i == id)
            || !g.st.g.c.prog().orders.iter().any(|o| o.id == order)
        {
            return None;
        }
        out.push((id, order.to_owned()));
    }
    Some(out)
}
/// 확정한 주민 위치와 지시를 한꺼번에 적용한다.
pub(crate) fn deploy(g: &mut Game, cmd: &Value) -> bool {
    let Some(all) = placements(g, &cmd["moves"]) else { return false };
    let Some(orders) = directives(g, cmd) else { return false };
    for (id, order) in orders {
        g.st.g.units.assign_directive(id, order);
    }
    for (id, k) in all {
        if let Some(a) = g.st.actors.get_mut(id) {
            a.set_pos(cx(k), cz(k));
        }
    }
    true
}
