//! 의뢰 흐름 — 진행([`crate::progress`])과 싸움 엔진(밤 · 의뢰)을 잇는다(PROGRESSION.md §2). JS `engine/3-run/quest.js`.
//! 로비: 이동 · 의뢰 받기 · 상점 마을에서 사기 · 학교에서 배우기. 의뢰 안: 계획(칸마다 일) → 다음 칸 → (공격 칸이면 싸움 · 소식) → 끝 조건.

use crate::day::start_offense;
use crate::game::Game;
use crate::journey;
use crate::mission::{end_run, start_run, Phase, RunReq};
use crate::night::{set_phase, start_night, start_raze};
use crate::progress::{self as pg, Attack, WizEffect};
use crate::shop::open_board;
use crate::RunOnly;
use serde_json::{json, Map, Value};
use wiz_base::expr::Value as X;
use wiz_base::rand::Rand;
use wiz_rules::progress_content::{truth, Sell};
use wiz_rules::spells::sync_board;
use wiz_rules::units::live_townsfolk;
use wiz_rules::{Ev, Notice};

/// 진행이 바뀜: 판 밖 저장 · 화면 · 판 밖 메시지(JS `progChanged`).
fn changed(g: &mut Game) {
    g.save_dirty = true;
    g.dirty.meta = true;
    g.dirty.screen = true;
}
/// 파는 것 · 배움 조건이 읽는 값(JS `env`).
fn env(g: &Game) -> Vec<(&'static str, X)> {
    let s = &g.meta.prog;
    vec![("fame", X::Num(s.rep.fame)), ("infamy", X::Num(s.rep.infamy)), ("trust", X::Num(pg::trust_of(s, &s.at)))]
}
/// 이미 가졌나(장비 · 마법서 — JS `owned`).
fn owned(g: &Game, s: &Sell) -> bool {
    if crate::weave::owned(g, &s.key, false) {
        return true;
    }
    match s.ty.as_str() {
        "equip" => g.meta.equip().iter().any(|k| k == &s.key),
        "book" => g.meta.books.get(&s.key).copied().unwrap_or(false),
        _ => false,
    }
}

/// 로비 보기(JS `lobbyView`).
pub fn lobby_view(g: &Game) -> Value {
    let c = g.st.g.c.clone();
    let p = c.prog();
    let s = &g.meta.prog;
    let mut v = pg::progress_view(p, s, &g.meta.relics);
    if s.roam.is_object() {
        v["roam"] = s.roam.clone();
        v["roam"]["forecast"] = crate::world::forecast(g);
    }
    let e = env(g);
    if let Some(o) = v.as_object_mut() {
        let mut encounters = Map::new();
        for place in &p.places {
            if pg::is_open(s, &place.id) {
                encounters.insert(place.id.clone(), json!(journey::encounter(p, &g.meta, &place.id)));
            }
        }
        let mut rewards = Map::new();
        for id in o["here"].as_array().into_iter().flatten().filter_map(Value::as_str) {
            rewards.insert(id.to_owned(), json!(journey::remaining(p, &g.meta, id)));
        }
        o.insert("encounters".into(), Value::Object(encounters));
        o.insert("rewards".into(), Value::Object(rewards));
        o.insert("collection".into(), json!(journey::collection(&g.meta)));
        o.insert("kind".into(), json!(p.place(&s.at).map(|x| x.kind.clone())));
        if let Some(of) = p.offers_at(&s.at) {
            let sell: Vec<Value> = of
                .sell
                .iter()
                .enumerate()
                .map(|(i, x)| json!({ "i": i, "type": x.ty, "key": x.key, "price": x.price, "ok": truth(&x.cond, &e), "owned": owned(g, x) }))
                .collect();
            let teach: Vec<Value> = of
                .teach
                .iter()
                .enumerate()
                .map(|(i, t)| json!({ "i": i, "spell": t.spell, "price": t.price, "span": t.span, "cap": t.cap, "ok": truth(&t.cond, &e), "mastery": g.meta.mastery(&t.spell) }))
                .collect();
            let mut m = Map::new();
            m.insert("sell".into(), Value::Array(sell));
            m.insert("teach".into(), Value::Array(teach));
            o.insert("offers".into(), Value::Object(m));
        }
    }
    v
}

// ---------- 로비 ----------

/// 로비에서만 보유 유물을 바꾼다.
pub fn toggle_relic(g: &mut Game, key: &str) {
    if g.run.is_some() || g.saved.is_some() || !journey::collection(&g.meta).iter().any(|k| k == key) {
        return;
    }
    let m = &mut g.meta;
    m.collection.get_or_insert_with(|| m.relics.clone());
    if let Some(i) = m.relics.iter().position(|k| k == key) {
        m.relics.remove(i);
    } else if m.relics.len() < g.st.g.c.relic_slots() {
        m.relics.push(key.to_owned());
    }
    changed(g);
}
/// 이동(JS `travelCmd`).
pub fn travel_cmd(g: &mut Game, to: &str, stop: Option<&str>) {
    if g.run.is_some() || g.saved.is_some() {
        return;
    }
    let c = g.st.g.c.clone();
    let event = if let Some(id) = stop.filter(|s| !s.is_empty()) {
        let Some(e) = journey::encounter(c.prog(), &g.meta, to).filter(|e| e.id == id && g.meta.gold() >= f64::from(e.price)) else {
            g.emit(Ev::Notice(Notice::of("cant_go")));
            return;
        };
        Some(e)
    } else {
        None
    };
    let moved = g.meta.prog.at != to;
    let n = if g.meta.prog.roam.is_object() { crate::world::travel_free(g, to) } else { pg::travel(c.prog(), &mut g.meta.prog, to) };
    if n < 0.0 {
        g.emit(Ev::Notice(Notice::of("cant_go")));
        return;
    }
    if let Some(e) = event {
        g.meta.spend(f64::from(e.price));
        if let Some(i) = &e.item {
            journey::grant(&mut g.meta, i, c.relic_slots());
        }
        if let Some(k) = &e.rep {
            pg::world_event(c.prog(), &mut g.meta.prog, k, 1., None, None);
        }
        if e.once == Some(true) {
            g.meta.encounters.get_or_insert_default().push(e.id.clone());
        }
        crate::world::advance(g, e.span as usize, true);
        g.emit(RunOnly::RoadStop { name: e.name.clone(), desc: e.desc.clone() });
    }
    if moved && g.world.kind == "village" {
        crate::night::move_village(g);
    }
    g.emit(RunOnly::Traveled { to: to.to_string(), slots: n + event.map_or(0., |e| f64::from(e.span)) });
    changed(g);
}
/// 의뢰 받기(JS `acceptCmd`).
pub fn accept_cmd(g: &mut Game, id: &str) {
    if g.run.is_some() {
        return;
    }
    let c = g.st.g.c.clone();
    let p = c.prog();
    let mut rnd = Rand::new(g.meta.prog.seed.unwrap_or(0));
    let ok = pg::accept_request(p, &mut g.meta.prog, id, &mut rnd);
    g.meta.prog.seed = Some(rnd.state());
    if !ok {
        g.emit(Ev::Notice(Notice::of("cant_accept")));
        return;
    }
    let Some(q) = p.request(id) else { return };
    let grown = g.meta.prog.villages.get(&q.place).and_then(|v| v.grown.get("folk").copied()).unwrap_or(0.0);
    start_run(
        g,
        RunReq {
            id: id.to_string(),
            name: q.name.clone(),
            lv: q.power,
            days: q.days,
            villagers: p.folk + if q.goal == "raze" { 0.0 } else { grown },
            boar: q.power >= 3.0,
            reward: q.reward,
            goal: q.goal.clone(),
            targets: q.targets.clone(),
        },
    );
    changed(g);
    set_phase(g, Phase::Plan);
}
/// 상점 마을에서 산다(JS `buyCmd`).
pub fn buy_cmd(g: &mut Game, i: i64) {
    if g.run.is_some() || g.saved.is_some() || i < 0 {
        return;
    }
    let c = g.st.g.c.clone();
    let Some(s) = c.prog().offers_at(&g.meta.prog.at).and_then(|o| o.sell.get(i as usize)).cloned() else { return };
    if !truth(&s.cond, &env(g)) || owned(g, &s) || g.meta.gold() < s.price {
        return;
    }
    g.meta.spend(s.price);
    match s.ty.as_str() {
        "equip" => g.meta.add_equip(&s.key),
        "book" => {
            g.meta.books.set(&s.key, true);
        }
        _ => g.meta.pieces.push(crate::meta::PieceRec { ty: s.ty.clone(), key: s.key.clone(), lv: 1.0, x: None, y: None, rot: None }),
    }
    g.emit(RunOnly::BoughtItem { ty: s.ty.clone(), key: s.key.clone() });
    changed(g);
}
/// 학교에서 배운다(JS `learnCmd`).
pub fn learn_cmd(g: &mut Game, i: i64) {
    if g.run.is_some() || g.saved.is_some() || i < 0 {
        return;
    }
    let c = g.st.g.c.clone();
    let Some(t) = c.prog().offers_at(&g.meta.prog.at).and_then(|o| o.teach.get(i as usize)).cloned() else { return };
    if !truth(&t.cond, &env(g)) || g.meta.gold() < t.price {
        return;
    }
    let now = g.meta.mastery(&t.spell);
    if g.meta.unlocked(&t.spell) && now >= t.cap {
        return;
    }
    g.meta.spend(t.price);
    crate::world::pass_time(g, t.span as usize);
    g.meta.set_unlocked(&t.spell);
    let m = t.cap.min(now + 1.0);
    g.meta.mastery.insert(t.spell.clone(), m);
    g.emit(RunOnly::Learned { spell: t.spell.clone(), mastery: m });
    changed(g);
}

// ---------- 의뢰 안 ----------

/// 계획 단계인가.
fn in_plan(g: &Game) -> bool {
    g.run.as_ref().is_some_and(|r| r.phase == Phase::Plan)
}
/// 칸에 일을 넣는다(JS `assignCmd`).
pub fn assign_cmd(g: &mut Game, at: f64, id: &str) {
    if !in_plan(g) {
        return;
    }
    let c = g.st.g.c.clone();
    let gold = g.meta.gold();
    match pg::assign_action(c.prog(), &mut g.meta.prog, at, id, gold) {
        Err(why) => g.emit(Ev::Notice(Notice { why: Some(why), ..Notice::of("cant_assign") })),
        Ok(cost) => {
            g.meta.spend(cost);
            if g.world.kind != "village" && c.prog().action(id).and_then(|a| a.field.as_ref()).is_some_and(|f| f.line.is_some()) {
                crate::night::new_world(g, crate::night::WorldKind::Village);
            }
            changed(g);
        }
    }
}
/// 칸에서 일을 뺀다(JS `unassignCmd`).
pub fn unassign_cmd(g: &mut Game, at: f64, who: &str) {
    if !in_plan(g) {
        return;
    }
    let c = g.st.g.c.clone();
    if let Some(refund) = pg::cancel_action(c.prog(), &mut g.meta.prog, at, who) {
        crate::meta::add_gold(&mut g.meta, refund);
        changed(g);
    }
}
/// 판 고치기(JS `boardOpen`).
pub fn board_open(g: &mut Game) {
    if !in_plan(g) {
        return;
    }
    let Some(run) = g.run.as_mut() else { return };
    run.shop_kind = crate::mission::ShopKind::Prep;
    run.free_left = -1;
    run.offers = Some(Vec::new());
    set_phase(g, Phase::Shop);
    open_board(g);
}
/// 칸 하나를 진행한다(JS `nextSlot`).
pub fn next_slot(g: &mut Game, cmd: &Value) {
    if !in_plan(g) {
        return;
    }
    let c = g.st.g.c.clone();
    let relics = g.meta.relics.clone();
    let Some(bonuses) = crate::field::work(g, cmd) else {
        g.emit(Ev::Notice(Notice::of("invalid_site")));
        return;
    };
    let r = pg::start_slot(c.prog(), &mut g.meta.prog, &relics);
    apply_effects(g, bonuses, &r.effects);
    changed(g);
    if !in_plan(g) {
        return; // 원흉 치기 · 습격으로 싸움이 시작됨
    }
    match r.attack {
        Some(Attack::Wizard) => {
            fight_now(g, cmd["prepare"] == true);
            return;
        }
        Some(Attack::Choice) => {
            set_phase(g, Phase::Choice);
            g.emit(Ev::Notice(Notice::of("news")));
            return;
        }
        Some(Attack::Alone) => {
            if let Some(a) = r.alone {
                g.emit(RunOnly::Alone { attack: a.attack, defense: a.defense, lost: a.lost, broken: a.broken });
            }
        }
        None => {}
    }
    finish_slot(g);
}
/// 소식을 듣고 고른다(JS `chooseCmd`).
pub fn choose_cmd(g: &mut Game, back: bool, prepare: bool) {
    if !g.run.as_ref().is_some_and(|r| r.phase == Phase::Choice) {
        return;
    }
    let c = g.st.g.c.clone();
    let Some((attack, alone)) = pg::choose_return(c.prog(), &mut g.meta.prog, back) else { return };
    changed(g);
    if attack == Attack::Wizard {
        set_phase(g, Phase::Plan);
        fight_now(g, prepare);
        return;
    }
    if let Some(a) = alone {
        g.emit(RunOnly::Alone { attack: a.attack, defense: a.defense, lost: a.lost, broken: a.broken });
    }
    set_phase(g, Phase::Plan);
    finish_slot(g);
}
/// 공격 칸: 마법사가 싸운다(JS `fightNow`).
fn fight_now(g: &mut Game, prepare: bool) {
    let c = g.st.g.c.clone();
    let p = c.prog();
    let s = &g.meta.prog;
    let Some(a) = s.req.active.as_ref() else { return };
    let Some(q) = p.request(&a.id) else { return };
    let v = s.villages.get(&q.place).cloned().unwrap_or_default();
    let day = s.clock.day - a.start + 1.0;
    let n = (p.folk + v.grown.get("folk").copied().unwrap_or(0.0) - v.damage.get("folk").copied().unwrap_or(0.0)).max(1.0);
    let Some(run) = g.run.as_mut() else { return };
    run.day = day as u32;
    run.villagers = n;
    run.before = n;
    start_night(g, prepare);
}
/// 싸움이 끝날 때마다: 해친 것 · 살린 마을 사람을 평판 · 신뢰도로(JS `settle`).
fn settle(g: &mut Game, saved: f64) {
    let c = g.st.g.c.clone();
    let p = c.prog();
    let Some(a) = g.meta.prog.req.active.as_ref() else { return };
    let place = if g.world.kind == "village" { p.request(&a.id).map(|q| q.place.clone()) } else { None };
    let b = g.st.g.blame.clone();
    let (houses, people) = b.as_ref().map_or((0.0, 0.0), |b| (b.houses.len() as f64, f64::from(b.people)));
    if houses != 0.0 {
        pg::world_event(p, &mut g.meta.prog, "house_burned", houses, place.as_deref(), Some("harm_house"));
    }
    if people != 0.0 {
        pg::world_event(p, &mut g.meta.prog, "person_down", people, place.as_deref(), Some("harm_person"));
    }
    if saved != 0.0 {
        pg::world_event(p, &mut g.meta.prog, "villager_saved", saved, None, None);
    }
    if b.is_some() && (houses != 0.0 || people != 0.0 || saved != 0.0) {
        g.emit(RunOnly::Blame { houses, people, saved });
    }
    g.st.g.blame = None;
}
/// 마법사가 싸운 싸움이 끝남(JS `afterFight` — 밤의 끝이 부른다).
pub fn after_fight(g: &mut Game) {
    let hp = g.st.g.player.and_then(|p| g.st.actors.get(p)).map(|p| p.hp());
    let live = live_townsfolk(&g.st.actors, &g.st.g.units) as f64;
    let Some(run) = g.run.as_mut() else { return };
    run.hp = hp;
    let lost = (run.before - live).max(0.0);
    settle(g, live);
    let c = g.st.g.c.clone();
    pg::fight_outcome(c.prog(), &mut g.meta.prog, lost, 0.0);
    changed(g);
    set_phase(g, Phase::Plan);
    g.emit(RunOnly::FightOver { lost });
    finish_slot(g);
}
/// 부수기: 목표물을 다 부숨(JS `razeWon`).
pub fn raze_won(g: &mut Game) {
    let hp = g.st.g.player.and_then(|p| g.st.actors.get(p)).map(|p| p.hp());
    if let Some(run) = g.run.as_mut() {
        run.hp = hp;
    }
    settle(g, 0.0);
    let c = g.st.g.c.clone();
    let r = pg::reach_end(c.prog(), &mut g.meta.prog, "targets");
    changed(g);
    g.emit(Ev::Notice(Notice::of("razed")));
    if let Some((res, gold)) = r {
        end_run(g, true, &res, gold);
        return;
    }
    set_phase(g, Phase::Plan);
    finish_slot(g);
}
/// 원흉을 쓰러뜨림(JS `afterRoot`).
pub fn after_root(g: &mut Game) {
    let hp = g.st.g.player.and_then(|p| g.st.actors.get(p)).map(|p| p.hp());
    if let Some(run) = g.run.as_mut() {
        run.hp = hp;
    }
    settle(g, 0.0);
    let c = g.st.g.c.clone();
    let r = pg::reach_end(c.prog(), &mut g.meta.prog, "root");
    changed(g);
    if let Some((res, gold)) = r {
        end_run(g, true, &res, gold);
        return;
    }
    set_phase(g, Phase::Plan);
    finish_slot(g);
}
/// 싸움에서 짐: 의뢰 실패(JS `failRequest`). 의뢰 보상(실패라 0).
pub fn fail_request(g: &mut Game) -> f64 {
    settle(g, 0.0);
    let c = g.st.g.c.clone();
    let r = pg::end_active(c.prog(), &mut g.meta.prog, "failed");
    changed(g);
    r
}
/// 칸을 끝낸다(JS `finishSlot`).
fn finish_slot(g: &mut Game) {
    let c = g.st.g.c.clone();
    let r = pg::end_slot(c.prog(), &mut g.meta.prog);
    changed(g);
    if let Some((res, gold)) = r {
        let ok = c.prog().results.get(&res).is_some_and(|x| x.ok != 0.0);
        end_run(g, ok, &res, gold);
    } else if g.world.kind != "village" {
        let s = &g.meta.prog;
        let now = pg::now_of(c.prog(), &s.clock) as usize;
        if let Some(Some(cell)) = s.plan.as_ref().and_then(|pl| pl.cells.get(now)) {
            if [&cell.wiz, &cell.town]
                .into_iter()
                .flatten()
                .any(|x| x.first && c.prog().action(&x.id).and_then(|a| a.field.as_ref()).is_some_and(|f| f.line.is_some()))
            {
                crate::night::new_world(g, crate::night::WorldKind::Village);
            }
        }
    }
}
/// 의뢰를 버린다(JS `abandonCmd`).
pub fn abandon_cmd(g: &mut Game) {
    if g.run.is_none() || g.meta.prog.req.active.is_none() {
        return;
    }
    let c = g.st.g.c.clone();
    pg::end_active(c.prog(), &mut g.meta.prog, "abandoned");
    changed(g);
    end_run(g, false, "abandoned", 0.0);
}

/// 일정과 자유 행동이 공유하는 보너스와 마법사 효과.
pub(crate) fn apply_effects(g: &mut Game, bonuses: Vec<String>, effects: &[WizEffect]) {
    let at = g.meta.prog.at.clone();
    for kind in bonuses {
        match kind.as_str() {
            "trust" => pg::add_trust(&mut g.meta.prog, &at, 1.0),
            "folk" => pg::grow(&mut g.meta.prog, &at, "folk", 1.0),
            _ => wizard_effect(g, &WizEffect { kind, v: 1.0, action: String::new() }),
        }
    }
    for e in effects {
        wizard_effect(g, e);
    }
}
/// 전투 판을 만들지 않고 현재 장착한 마법을 한 번씩 고른다.
fn equipped(g: &Game) -> Vec<String> {
    let c = &g.st.g.c;
    let known = crate::meta::known_spells(c, &g.meta);
    let mut ids = vec![];
    for id in g.meta.load().spells.values().flatten().filter(|id| known.contains(id)) {
        if !ids.contains(id) {
            ids.push(id.clone());
        }
    }
    if ids.is_empty() {
        for (_, id) in c.base().meta().start_load.spells.iter() {
            if let Some(id) = id {
                if !ids.contains(id) {
                    ids.push(id.clone());
                }
            }
        }
    }
    ids
}
/// 마법사 쪽 일 효과(JS `wizardEffect`).
fn wizard_effect(g: &mut Game, e: &WizEffect) {
    let c = g.st.g.c.clone();
    let cap = c.prog().spells.book_cap;
    match e.kind.as_str() {
        "rest" => {
            if let Some(run) = g.run.as_mut() {
                run.hp = None;
            } else if let Some(s) = g.meta.prog.roam.as_object_mut() {
                s.remove("hp");
                s.remove("mana");
            }
        }
        "train_self" => {
            let order: Vec<String> = g.st.g.board.as_ref().map(|b| b.order().to_vec()).unwrap_or_else(|| equipped(g));
            for id in order {
                let m = g.meta.mastery(&id);
                if m < cap {
                    g.meta.mastery.insert(id.clone(), m + 1.0);
                    if let Some(b) = g.st.g.board.as_mut() {
                        b.set_level(&id, (1.0 + m + 1.0) as u32);
                    }
                }
            }
            if g.st.g.board.is_some() {
                sync_board(&mut g.st.g);
                g.dirty.board = true;
            }
        }
        "read_book" => {
            let books: Vec<String> = g.meta.books.0.iter().map(|(k, _)| k.clone()).collect();
            if let Some(learn) = books.iter().find(|id| c.spell(id).is_some_and(|s| s.unlock.is_some_and(|u| u != 0)) && !g.meta.unlocked(id)).cloned() {
                g.meta.set_unlocked(&learn);
                let m = g.meta.mastery(&learn);
                g.emit(RunOnly::Learned { spell: learn, mastery: m });
                return;
            }
            if let Some(up) = books.iter().find(|id| g.meta.mastery(id) < cap).cloned() {
                let m = cap.min(g.meta.mastery(&up) + c.prog().spells.book_step);
                g.meta.mastery.insert(up.clone(), m);
                if g.st.g.board.as_ref().and_then(|b| b.level(&up)).is_some_and(|l| l != 0) {
                    if let Some(b) = g.st.g.board.as_mut() {
                        b.set_level(&up, (1.0 + m) as u32);
                    }
                    sync_board(&mut g.st.g);
                    g.dirty.board = true;
                }
                g.emit(RunOnly::Learned { spell: up, mastery: m });
            }
        }
        "strike_root" => start_offense(g),
        "raze" => start_raze(g),
        _ => {}
    }
}
