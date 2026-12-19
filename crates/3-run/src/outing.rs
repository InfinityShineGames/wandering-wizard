//! 의뢰를 받지 않아도 세계 시계 위에서 일정을 수행한다.
use crate::{field, progress as pg, quest, world, Game};
use serde_json::Value;
use wiz_base::expr::Value as X;
use wiz_rules::{progress_content::truth, Ev, Notice};

/// 현장 검증이 끝나기 전에는 비용과 시간을 쓰지 않는다.
pub(crate) fn outing(g: &mut Game, cmd: &Value) {
    let s = &g.meta.prog;
    let r = &s.roam;
    if s.tut == 0.
        || !r.is_object()
        || g.run.is_some()
        || g.saved.is_some()
        || s.req.active.is_some()
        || !r["node"].is_null()
        || !r["battle"].is_null()
        || !r["threat"].is_null()
    {
        return;
    }
    let Some(id) = cmd["id"].as_str() else { return };
    let c = g.st.g.c.clone();
    let p = c.prog();
    let at = s.at.clone();
    let v = s.villages.get(&at);
    let (Some(a), Some(place), Some(scope)) = (p.action(id), p.place(&at), p.roam["outings"][id].as_str()) else { return };
    if !["*", &at, &place.kind].contains(&scope) || (v.is_none() && a.slots != "wiz") {
        return;
    }
    let env = [("fame", X::Num(s.rep.fame)), ("infamy", X::Num(s.rep.infamy)), ("trust", X::Num(pg::trust_of(s, &at)))];
    let reject = |why| Ev::Notice(Notice { why: Some(why), ..Notice::of("cant_assign") });
    if !truth(&a.cond, &env) {
        g.emit(reject("cond"));
        return;
    }
    if g.meta.gold() < a.gold {
        g.emit(reject("gold"));
        return;
    }
    if v.map_or(0., |v| v.budget) < a.budget {
        g.emit(reject("budget"));
        return;
    }
    let Some(bonuses) = field::resolve_field(g, cmd, std::slice::from_ref(&a.id)) else {
        g.emit(Ev::Notice(Notice::of("invalid_site")));
        return;
    };
    if let Some(v) = g.meta.prog.villages.get_mut(&at) {
        v.budget -= a.budget;
    }
    g.meta.spend(a.gold);
    let mut effects = vec![];
    pg::action_effects(&mut g.meta.prog, &at, a, &mut effects);
    quest::apply_effects(g, bonuses, &effects);
    crate::roam::emit_roam(g, &format!("action:{id}"), 1);
    world::pass_time(g, a.span as usize);
}
