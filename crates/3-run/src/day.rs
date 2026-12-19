//! 낮 — 결과 화면(유물 후보 · 다음 밤 미리보기 · 활동 고르기), 활동(오펜스 · 연구 · 훈련 · 휴식), 준비, 오펜스의 끝과 장비.
//! JS `engine/3-run/day.js`. 활동은 데이터의 `kind`(틀 `frame::ACTIVITY_KINDS`)로 갈린다.

use crate::game::Game;
use crate::meta::{gain_equip, set_load_equip};
use crate::mission::{scale_wizard_hp, Phase, RelOffer, RunMode, ShopKind};
use crate::night::{new_world, set_phase, WorldKind};
use crate::shop::{open_board, piece_offers};
use crate::view::{Card, NightPreview};
use crate::RunOnly;
use wiz_rules::spells::{add_base_mana, fill_mana, sync_board};
use wiz_rules::{Ev, Notice};

// 낮의 수치(유물 후보 · 연구 · 훈련 · 장비)는 data/rules.json `day` · `offense` · `units.ally_step_pct`.

/// 결과 화면(JS `showDayEnd`).
pub fn show_day_end(g: &mut Game) {
    set_phase(g, Phase::Dayend);
    let Some(run) = g.run.as_ref() else { return };
    let n = (g.st.g.c.rules().day.relic_choices + f64::from(run.relic_bonus)) as usize;
    let offer = relic_choices(g, n);
    let Some(run) = g.run.as_mut() else { return };
    run.rel_offer = Some(offer);
    run.relic_bonus = 0;
    let day = run.day;
    g.emit(RunOnly::DayEnd { day });
}

/// 가지지 않은 유물 가운데 `n`개를 섞어 고른다(JS `relicChoices`).
fn relic_choices(g: &mut Game, n: usize) -> Vec<RelOffer> {
    let c = g.st.g.c.clone();
    let owned = g.st.g.relics.list();
    let mut pool: Vec<String> = c.relic_ids().filter(|id| !owned.iter().any(|o| o == id)).map(str::to_string).collect();
    for k in (1..pool.len()).rev() {
        let j = (g.st.g.rand.next() * (k as f64 + 1.0)) as usize;
        pool.swap(k, j);
    }
    pool.into_iter().take(n).map(|id| RelOffer { id, taken: false }).collect()
}

/// 다음 밤 미리보기(JS `nightPreview`): 웨이브 수 · 적마다 수 · 우두머리 · 마지막 밤.
pub fn night_preview(g: &Game) -> Option<NightPreview> {
    let run = g.run.as_ref()?;
    let nt = g.st.g.c.night(&run.m.mission(), run.day + 1, false);
    let mut tot: Vec<(String, f64)> = Vec::new();
    for w in &nt.waves {
        for (t, c) in &w.list {
            match tot.iter_mut().find(|(k, _)| k == t) {
                Some(p) => p.1 += c,
                None => tot.push((t.clone(), *c)),
            }
        }
    }
    Some(NightPreview { day: run.day + 1, waves: nt.waves.len(), totals: tot, boss: nt.boss, last: f64::from(run.day + 1) == run.m.days })
}

/// 유물 후보 `i`를 받는다(JS `takeRelic`). 줄이 차 있으면 `slot` 칸과 바꾼다.
pub fn take_relic(g: &mut Game, i: Option<i64>, slot: Option<i64>) {
    let c = g.st.g.c.clone();
    let Some(run) = g.run.as_ref() else { return };
    let Some(offers) = run.rel_offer.as_ref() else { return };
    let Some(o) = i.filter(|i| *i >= 0).and_then(|i| offers.get(i as usize)) else { return };
    if o.taken || offers.iter().any(|x| x.taken) {
        return;
    }
    let id = o.id.clone();
    let list = g.st.g.relics.list();
    let full = list.len() >= c.relic_slots();
    let slot_ok = slot.filter(|s| *s >= 0).map(|s| s as usize).filter(|s| *s < list.len());
    if full && slot_ok.is_none() {
        return;
    }
    let ks = g.st.g.relics.give(&c, &id, if full { slot_ok } else { None });
    for k in ks {
        scale_wizard_hp(g, k);
    }
    if let Some(o) = g.run.as_mut().and_then(|r| r.rel_offer.as_mut()).and_then(|v| v.get_mut(i.unwrap_or(0) as usize)) {
        o.taken = true;
    }
    g.emit(RunOnly::RelicTaken { id });
    g.dirty.screen = true;
}

/// 유물 두 칸을 바꾼다(JS `swapRelics`).
pub fn swap_relics(g: &mut Game, i: i64, j: i64) {
    if g.st.g.relics.swap(i, j) {
        g.dirty.screen = true;
    }
}

/// 유물을 판다(JS `sellRelicAt`).
pub fn sell_relic_at(g: &mut Game, i: i64) {
    let c = g.st.g.c.clone();
    if let Some((v, k)) = g.st.g.relics.sell(&c, i) {
        if let Some(k) = k {
            scale_wizard_hp(g, k);
        }
        if v != 0.0 && !v.is_nan() {
            g.st.g.score.add_purse(v);
        }
    }
    g.dirty.screen = true;
}

/// 활동을 고른다(JS `doActivity` — 활동 데이터의 kind로 갈림).
pub fn do_activity(g: &mut Game, id: &str) {
    let c = g.st.g.c.clone();
    let Some(a) = c.base().activities().activities.iter().find(|a| a.id == id) else { return };
    let Some(run) = g.run.as_mut() else { return };
    run.act = Some(id.to_string());
    match a.kind.as_str() {
        "offense" => start_offense(g),
        "research" => {
            run.shop_kind = ShopKind::Research;
            let rr = &c.rules().day.research;
            run.free_left = rr.free as i64;
            let offers = piece_offers(g, rr.offers as usize, true);
            if let Some(run) = g.run.as_mut() {
                run.offers = Some(offers);
            }
            set_phase(g, Phase::Shop);
            open_board(g);
        }
        "training" => {
            let cards = training_cards(g);
            if let Some(run) = g.run.as_mut() {
                run.cards = cards;
            }
            set_phase(g, Phase::Pick);
        }
        "rest" => {
            run.hp = None;
            run.villagers = run.m.villagers;
            g.emit(Ev::Notice(Notice::of("rested")));
            prep(g);
        }
        _ => {}
    }
}

/// 훈련 후보(JS `trainingCards`): 마법마다 다음 단계, 동료 다음 단계, 둘 다 없으면 마나 단련.
fn training_cards(g: &Game) -> Vec<Card> {
    let c = &g.st.g.c;
    let mut cs = Vec::new();
    if let Some(b) = g.st.g.board.as_ref() {
        for id in b.order() {
            let Some(l) = b.level(id) else { continue };
            if l < c.spell_max() {
                cs.push(Card::Spell { id: id.clone(), lv: l + 1, from: c.stats(id, f64::from(l)), to: c.stats(id, f64::from(l + 1)) });
            }
        }
    }
    if let Some(a) = g.run.as_ref().and_then(|r| r.ally.as_ref()) {
        cs.push(Card::Ally { id: a.kind.clone(), lv: a.lv + 1, pct: c.rules().units.ally_step_pct });
    }
    if cs.is_empty() {
        cs.push(Card::Mana { v: c.rules().day.train_mana });
    }
    cs
}

/// 훈련 후보 `i`를 고른다(JS `train`).
pub fn train(g: &mut Game, i: i64) {
    let Some(run) = g.run.as_mut() else { return };
    let Some(card) = (if i >= 0 { run.cards.get(i as usize).cloned() } else { None }) else { return };
    if run.phase != Phase::Pick {
        return;
    }
    match card {
        Card::Spell { id, .. } => {
            if let Some(b) = g.st.g.board.as_mut() {
                b.level_up(&id);
            }
        }
        Card::Ally { .. } => {
            if let Some(a) = run.ally.as_mut() {
                a.lv += 1;
            }
        }
        Card::Mana { v } => add_base_mana(&mut g.st.g, v),
    }
    g.dirty.board = true;
    prep(g);
}

/// 낮의 끝: 판을 고치고 밤을 맞는다(JS `prep`).
pub fn prep(g: &mut Game) {
    let Some(run) = g.run.as_mut() else { return };
    run.shop_kind = ShopKind::Prep;
    run.free_left = -1;
    run.offers = Some(Vec::new());
    set_phase(g, Phase::Shop);
    open_board(g);
}

/// 오펜스(JS `startOffense`): 늑대 굴로 쳐들어가는 짧은 싸움.
pub fn start_offense(g: &mut Game) {
    let Some(run) = g.run.as_mut() else { return };
    run.mode = RunMode::Offense;
    run.wave = -1;
    run.queue.clear();
    let hp_mul = match run.night.as_ref() {
        Some(n) => n.hp_mul,
        None => g.st.g.c.night(&run.m.mission(), run.day.max(1), false).hp_mul, // 밤 전에 원흉을 치면 그날의 계획으로
    };
    g.st.g.unit.enemy_hp_mul = hp_mul;
    new_world(g, WorldKind::Den);
    fill_mana(&mut g.st.g);
    set_phase(g, Phase::Fight);
    g.emit(Ev::Notice(Notice::of("offense")));
}

/// 굴을 깬 뒤의 알림 글(다음 밤이 약함 · 유물 후보 더함).
pub(crate) const DEN_MSG: [&str; 2] = ["weak_next", "relic_plus"];

/// 굴과 둘레 늑대를 다 쓰러뜨림(JS `offenseWon`): 다음 밤이 약해지고 유물 후보가 하나 늘고, 장비가 나올 수 있다.
pub fn offense_won(g: &mut Game) {
    let c = g.st.g.c.clone();
    let ro = &c.rules().offense;
    // 의뢰의 원흉 치기(JS `if (G.run.M.goal)`): 장비가 떨어질 수 있고, 진행이 끝 조건을 본다
    if g.run.is_some() {
        let eq = if g.st.g.rand.next() < ro.equip_p { drop_equip(g) } else { None };
        if let Some(id) = eq {
            g.emit(RunOnly::Found { id });
        }
        crate::quest::after_root(g);
        return;
    }
    let hp = g.st.g.player.and_then(|p| g.st.actors.get(p)).map(|p| p.hp());
    let Some(run) = g.run.as_mut() else { return };
    run.hp = hp;
    run.weak = true;
    run.relic_bonus = ro.relic_bonus as u32;
    let start0 = g.st.g.c.base().meta().start_equip.first().cloned();
    let roll = g.st.g.rand.next() < ro.equip_p;
    let eq = if roll || !g.meta.equip().iter().any(|k| Some(k) != start0.as_ref()) { drop_equip(g) } else { None };
    let msg = DEN_MSG.to_vec();
    if let Some(eq) = eq {
        if let Some(run) = g.run.as_mut() {
            run.found_id = Some(eq.clone());
            run.found_msg = Some(msg);
        }
        set_phase(g, Phase::Found);
        g.emit(RunOnly::Found { id: eq });
    } else {
        g.emit(Ev::Notice(Notice { msg: Some(msg), ..Notice::of("den_cleared") }));
        prep(g);
    }
}

/// 장비가 떨어진다(가진 것이 다면 금화 10 — JS `dropEquip`).
pub fn drop_equip(g: &mut Game) -> Option<String> {
    let c = g.st.g.c.clone();
    let Some(id) = gain_equip(&c, &mut g.meta, &mut g.st.g.rand) else {
        g.st.g.score.add_purse(g.st.g.c.rules().day.equip_gold);
        return None;
    };
    g.save_dirty = true;
    if let Some(run) = g.run.as_mut() {
        run.found.push(id.clone());
    }
    Some(id)
}

/// 얻은 장비를 지금 낀다(JS `wearFound`).
pub fn wear_found(g: &mut Game) {
    let c = g.st.g.c.clone();
    let Some(id) = g.run.as_ref().and_then(|r| r.found_id.clone()) else { return };
    let Some(e) = c.base().board().equips.get(&id) else { return };
    let side = e.side.clone();
    if let Some(b) = g.st.g.board.as_mut() {
        b.set_equip(&side, &id);
    }
    set_load_equip(&mut g.meta, &side, &id);
    g.save_dirty = true;
    let open = g.run.as_ref().map_or(0.0, |r| r.open);
    if let Some(b) = g.st.g.board.as_mut() {
        b.build(&c, open);
    }
    sync_board(&mut g.st.g);
    if g.st.g.board.as_ref().is_some_and(|b| !b.bag().is_empty()) {
        g.emit(Ev::Notice(Notice::of("to_bag")));
    }
    if let Some(run) = g.run.as_mut() {
        run.found_id = None;
    }
    g.dirty.board = true;
    prep(g);
}

/// 장비를 끼지 않고 넘긴다(JS `skipFound`).
pub fn skip_found(g: &mut Game) {
    if let Some(run) = g.run.as_mut() {
        run.found_id = None;
    }
    prep(g);
}
