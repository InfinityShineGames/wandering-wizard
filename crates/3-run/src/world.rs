//! 자유 여정의 시계와 습격. 마법사가 없는 곳은 마을의 기존 방어 공식을 사용한다.
use crate::{
    progress::{self as pg, PState},
    roam::{emit_roam, roam, update_roam},
    story::advance_story,
    Game,
};
use serde_json::{json, Value};
use wiz_base::expr::Value as X;
use wiz_rules::progress_content::num;

/// 다른 이동을 시작할 수 없는가.
pub(crate) fn busy(s: &PState) -> bool {
    ["threat", "battle", "node"].iter().any(|k| !s.roam[*k].is_null())
}
/// 신뢰에 맞춰 하루 한 번 마을 예산을 정한다.
fn budget(g: &mut Game) {
    let s = &mut g.meta.prog;
    if s.roam["budgetDay"].as_f64() == Some(s.clock.day) {
        return;
    }
    for v in s.villages.values_mut() {
        v.budget = g.st.g.c.prog().budget_of(v.trust).floor();
    }
    s.roam["budgetDay"] = json!(s.clock.day);
}
/// 저장된 횟수 또는 주기.
fn int(v: &Value) -> i64 {
    v.as_f64().unwrap_or_default() as i64
}
/// 방해 및 근원 제거를 반영한 다음 습격.
fn next_raid(s: &PState, q: &Value, day: i64) -> Option<(i64, usize)> {
    let id = q["place"].as_str()?;
    let fact = |prefix: &str| int(&s.roam["facts"][format!("{prefix}:{id}")]);
    let period = int(&q["period"]);
    if period <= 0 || !pg::is_open(s, id) || fact("boss") > 0 {
        return None;
    }
    let due = day + (int(&q["offset"]) + fact("delay") - day).rem_euclid(period);
    let mut delta = 0;
    for m in q["storyModifiers"].as_array().into_iter().flatten() {
        if m["require"].as_str().is_some_and(|k| int(&s.roam["facts"][k]) > 0) && !m["unless"].as_str().is_some_and(|k| int(&s.roam["facts"][k]) > 0) {
            delta += int(&m["delta"]);
        }
    }
    let max = q["enemies"].as_array()?.len() as i64;
    let count = (max - int(&q["reserve"]) - fact("ambush") + delta).clamp(1, max) as usize;
    Some((due, count))
}
/// 현재 지역의 다음 습격 예고.
pub(crate) fn forecast(g: &Game) -> Value {
    let s = &g.meta.prog;
    let p = g.st.g.c.prog();
    if s.roam["threat"].is_object() {
        return Value::Null;
    }
    let today = s.clock.day as i64 + i64::from(s.clock.slot as usize + 1 == p.slots.len());
    let Some(q) = p.roam["raids"].as_array().and_then(|a| a.iter().find(|q| q["place"] == s.at)) else { return Value::Null };
    next_raid(s, q, today).map_or(Value::Null, |(day, count)| json!({"day":day,"count":count,"name":q["name"]}))
}
/// 마을 단독 방어 계산과 피해 기록.
fn delegate(g: &mut Game, q: &Value) {
    let p = g.st.g.c.prog();
    let s = &mut g.meta.prog;
    let Some(id) = q["place"].as_str() else { return };
    let Some(v) = s.villages.get(id) else { return };
    let net = |k: &str| v.grown.get(k).copied().unwrap_or_default() - v.damage.get(k).copied().unwrap_or_default();
    let env = [
        ("power", X::Num(q["power"].as_f64().unwrap_or_default())),
        ("day", X::Num(1.)),
        ("wall", X::Num(net("wall").max(0.))),
        ("folk", X::Num(net("folk").max(0.))),
        ("watch", X::Num(net("watch").max(0.))),
    ];
    let a = &p.alone;
    let d = [("attack", X::Num(num(&a.attack, &env))), ("defense", X::Num(num(&a.defense, &env)))];
    let lost = num(&a.lost, &d).min((p.folk + net("folk") - 1.).max(0.));
    let broken = num(&a.broken, &d).min(net("wall").max(0.));
    if lost > 0. {
        pg::hurt_village(s, id, "folk", lost);
    }
    if broken > 0. {
        pg::hurt_village(s, id, "wall", broken);
    }
    let name = q["name"].as_str().unwrap_or_default();
    if let Some(list) = s.roam["history"].as_array_mut() {
        list.push(json!(format!("{name} · 주민 방어 · 주민 피해 {lost}명 · 목책 피해 {broken}")));
        if list.len() > 12 {
            list.remove(0);
        }
    }
}
/// 현지에서 시간을 보낸다.
pub(crate) fn pass_time(g: &mut Game, n: usize) {
    advance(g, n, false);
}
/// 경과한 모든 칸을 순서대로 처리한다.
pub(crate) fn advance(g: &mut Game, n: usize, away: bool) {
    let c = g.st.g.c.clone();
    let p = c.prog();
    if g.meta.prog.roam.is_null() {
        pg::pass_slots(p, &mut g.meta.prog, n as f64);
        return;
    }
    for _ in 0..n {
        pg::pass_slots(p, &mut g.meta.prog, 1.);
        budget(g);
        update_roam(g);
        advance_story(g);
        if g.meta.prog.clock.slot as usize + 1 != p.slots.len() {
            continue;
        }
        for q in p.roam["raids"].as_array().into_iter().flatten() {
            let s = &mut g.meta.prog;
            let day = s.clock.day as i64;
            let Some((due, count)) = next_raid(s, q, day) else { continue };
            if due != day {
                continue;
            }
            let mut threat = q.clone();
            threat["defense"] = json!(true);
            if let Some(list) = threat["enemies"].as_array_mut() {
                let power = q["power"].as_f64().unwrap_or_default() * count as f64 / (list.len() as f64 - int(&q["reserve"]) as f64);
                list.truncate(count);
                threat["power"] = json!(power);
            }
            if !away && s.roam["node"].is_null() && s.roam["battle"].is_null() && q["place"] == s.at {
                s.roam["threat"] = threat;
            } else {
                delegate(g, &threat);
            }
        }
    }
}
/// 이동 중에는 떠나온 마을도 직접 방어할 수 없다.
pub(crate) fn travel_free(g: &mut Game, to: &str) -> f64 {
    let s = &g.meta.prog;
    let p = g.st.g.c.prog();
    if busy(s) || s.at == to || p.place(to).is_none() || !pg::is_open(s, to) {
        return -1.;
    }
    let n = pg::travel_slots(p, &s.at, to);
    advance(g, n as usize, true);
    g.meta.prog.at = to.to_owned();
    emit_roam(g, &format!("visit:{to}"), 1);
    advance_story(g);
    n
}
/// 자유 여정 진입과 시간 관련 명령.
pub(crate) fn journey_command(g: &mut Game, cmd: &Value) {
    let s = &mut g.meta.prog;
    if s.tut == 0. || g.run.is_some() || g.saved.is_some() || s.req.active.is_some() || g.st.g.c.prog().roam.is_null() {
        return;
    }
    if s.roam.is_null() {
        s.roam = json!({});
        update_roam(g);
        budget(g);
    }
    advance_story(g);
    let s = &mut g.meta.prog;
    if !s.roam["battle"].is_null() {
        return;
    }
    if s.roam["threat"].is_object() && cmd["op"] == "delegate" {
        if let Some(q) = s.roam.as_object_mut().and_then(|m| m.remove("threat")) {
            delegate(g, &q);
        }
    } else if !busy(s) && cmd["op"] == "wait" {
        pass_time(g, 1);
    } else if s.roam["threat"].is_null() || cmd["op"] == "defend" {
        roam(g, cmd);
    }
    advance_story(g);
}
