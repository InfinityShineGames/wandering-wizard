//! 의뢰 — 런 하나 = 마을 하나의 의뢰. 시작(장착을 판으로) · 날짜 · 끝(완료 · 실패) · 보상. JS `engine/3-run/mission.js`.
//!
//! 런의 상태([`Run`] — JS `G.run`)는 3층의 진행 모듈(밤 · 낮 · 상점 · 의뢰)이 함께 쓰는 객체다(JS와 같게). 칸은 크레이트 안에서만 보이고,
//! 위층(진입점)은 메시지로만 읽는다.

use crate::day::drop_equip;
use crate::game::Game;
use crate::meta::{add_gold, finish_mission, keyed};
use crate::night::start_night;
use crate::shop::Offer;
use crate::view::Card;
use crate::RunOnly;
use serde::Serialize;
use wiz_base::data::night::NightPlan;
use wiz_base::data::Mission;
use wiz_rules::board::{Board, Keyed, Load, SIDE_KEYS};
use wiz_rules::spells::{sync_board, Wiz, WizStats};
use wiz_rules::units::UnitMods;

// 판 밖 강화가 런에 주는 값 — JS와 같은 값(내용물이므로 데이터로 옮길 후보).
/// 마법사 최대 체력 = 100 + 15 × 체력 강화.
const WIZ_HP: (f64, f64) = (100.0, 15.0);
/// 최대 마나 = 100 + 15 × 마나 강화.
const WIZ_MANA: (f64, f64) = (100.0, 15.0);
/// 마나 회복 = 1 + 0.12 × 회복 강화.
const WIZ_REGEN: (f64, f64) = (1.0, 0.12);
/// 마력 = 1 + 0.08 × 마력 강화.
const WIZ_POWER: (f64, f64) = (1.0, 0.08);

/// 화면 단계(JS `run.phase`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Phase {
    /// 시작(첫 밤 전).
    Start,
    /// 싸움.
    Fight,
    /// 상점(웨이브 · 연구 · 준비).
    Shop,
    /// 결과 화면.
    Dayend,
    /// 훈련 고르기.
    Pick,
    /// 장비를 얻음.
    Found,
    /// 의뢰 완료.
    Win,
    /// 의뢰 실패.
    Lose,
}

impl Phase {
    /// 메시지의 이름.
    pub fn name(self) -> &'static str {
        match self {
            Phase::Start => "start",
            Phase::Fight => "fight",
            Phase::Shop => "shop",
            Phase::Dayend => "dayend",
            Phase::Pick => "pick",
            Phase::Found => "found",
            Phase::Win => "win",
            Phase::Lose => "lose",
        }
    }
}

/// 밤의 방식.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RunMode {
    /// 마을 지키기.
    Defense,
    /// 늑대 굴 치기.
    Offense,
}

impl RunMode {
    /// 메시지의 이름.
    pub fn name(self) -> &'static str {
        match self {
            RunMode::Defense => "defense",
            RunMode::Offense => "offense",
        }
    }
}

/// 상점의 종류.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ShopKind {
    /// 웨이브 사이.
    Wave,
    /// 연구(무료 룬).
    Research,
    /// 준비(판만 고침).
    Prep,
}

impl ShopKind {
    /// 메시지의 이름.
    pub fn name(self) -> &'static str {
        match self {
            ShopKind::Wave => "wave",
            ShopKind::Research => "research",
            ShopKind::Prep => "prep",
        }
    }
}

/// 런에 데려온 동료.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct AllyRun {
    /// 종류.
    pub kind: String,
    /// 단계.
    pub lv: u32,
}

/// 유물 후보 하나.
#[derive(Debug, Clone, PartialEq)]
pub struct RelOffer {
    /// 유물 이름.
    pub id: String,
    /// 받았나.
    pub taken: bool,
}

/// 끝 화면(JS `run.over`).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Over {
    /// 완료인가.
    pub win: bool,
    /// 마법사가 살아 있나.
    pub wiz_alive: bool,
    /// 날짜.
    pub day: u32,
    /// 날 수.
    pub days: u32,
    /// 쓰러뜨린 수.
    pub kills: u32,
    /// 받은 금화.
    pub reward: f64,
    /// 의뢰 보상.
    pub mission_reward: f64,
    /// 얻은 장비.
    pub eq: Option<String>,
    /// 다음 의뢰가 있나.
    pub has_next: bool,
}

/// 런의 상태(JS `G.run`).
#[derive(Debug, Clone, PartialEq)]
pub struct Run {
    /// 몇 번째 런인가(늦게 일어날 일이 같은 런인지 본다 — JS `G.run === run`).
    pub(crate) serial: u64,
    /// 의뢰 번호.
    pub(crate) mi: usize,
    /// 의뢰.
    pub(crate) m: Mission,
    /// 날짜.
    pub(crate) day: u32,
    /// 이 밤의 계획.
    pub(crate) night: Option<NightPlan>,
    /// 몇 번째 밤 계획인가(JS `run.night === night`).
    pub(crate) night_seq: u64,
    /// 방식.
    pub(crate) mode: RunMode,
    /// 웨이브 번호(-1: 아직).
    pub(crate) wave: i64,
    /// 화면 단계.
    pub(crate) phase: Phase,
    /// 나올 적 (종류, 쪽).
    pub(crate) queue: std::collections::VecDeque<(String, String)>,
    /// 다음 출현까지.
    pub(crate) spawn_t: f64,
    /// 마법사 최대 체력 배율(유물).
    pub(crate) hp_k: f64,
    /// 이어 가는 마법사 체력(없으면 가득).
    pub(crate) hp: Option<f64>,
    /// 데려온 동료.
    pub(crate) ally: Option<AllyRun>,
    /// 상점 품목.
    pub(crate) offers: Option<Vec<Offer>>,
    /// 새로고침 값.
    pub(crate) reroll_cost: f64,
    /// 훈련 후보.
    pub(crate) cards: Vec<Card>,
    /// 살아 있는 마을 사람 수(다음 밤).
    pub(crate) villagers: f64,
    /// 다음 밤이 약해졌나(오펜스 뒤).
    pub(crate) weak: bool,
    /// 다음 유물 후보 더함.
    pub(crate) relic_bonus: u32,
    /// 이번 런에 얻은 장비.
    pub(crate) found: Vec<String>,
    /// 무료로 살 수 있는 수(-1: 없음).
    pub(crate) free_left: i64,
    /// 상점 종류.
    pub(crate) shop_kind: ShopKind,
    /// 유물 후보.
    pub(crate) rel_offer: Option<Vec<RelOffer>>,
    /// 얻은 장비(장비 화면).
    pub(crate) found_id: Option<String>,
    /// 장비 화면의 알림 글.
    pub(crate) found_msg: Option<Vec<&'static str>>,
    /// 끝 화면.
    pub(crate) over: Option<Over>,
    /// 고른 활동.
    pub(crate) act: Option<String>,
}

/// 유물이 얻고 잃을 때: 마법사 최대 체력에 `k`를 곱한다(JS `relicApi.scaleWizardHp`).
pub(crate) fn scale_wizard_hp(g: &mut Game, k: f64) {
    let Some(run) = g.run.as_mut() else { return };
    run.hp_k *= k;
    if let Some(p) = g.st.g.player.and_then(|p| g.st.actors.get_mut(p)) {
        p.set_max_hp(wiz_base::math::round(p.max_hp() * k));
        p.set_hp(wiz_base::math::min(p.hp(), p.max_hp()));
    }
}

/// 의뢰 `mi`를 시작한다(JS `startRun`): 장착(마법 네 쪽 · 동료 · 장비)으로 판을 짓고 첫날 밤.
pub fn start_run(g: &mut Game, mi: usize) {
    let c = g.st.g.c.clone();
    let Some(m) = c.missions().get(mi).cloned() else { return };
    let meta = &g.meta;
    let l = meta.load().clone();
    g.run_serial += 1;
    let ally = l.ally.clone().filter(|a| meta.unlocked(a)).map(|kind| AllyRun { kind, lv: 1 });
    let shop = c.base().shop();
    g.run = Some(Run {
        serial: g.run_serial,
        mi,
        villagers: f64::from(m.villagers),
        m,
        day: 1,
        night: None,
        night_seq: 0,
        mode: RunMode::Defense,
        wave: -1,
        phase: Phase::Start,
        queue: Default::default(),
        spawn_t: 0.0,
        hp_k: 1.0,
        hp: None,
        ally,
        offers: None,
        reroll_cost: f64::from(shop.reroll_base),
        cards: Vec::new(),
        weak: false,
        relic_bonus: 0,
        found: Vec::new(),
        free_left: -1,
        shop_kind: ShopKind::Wave,
        rel_offer: None,
        found_id: None,
        found_msg: None,
        over: None,
        act: None,
    });
    let mut slots: Keyed<Option<String>> = Keyed::default();
    let mut levels: Keyed<u32> = Keyed::default();
    let mut order = Vec::new();
    for s in SIDE_KEYS {
        let Some(Some(id)) = l.spells.get(s) else { continue };
        let Some(sp) = c.spell(id) else { continue };
        if (!sp.unlock.is_some_and(|u| u != 0) || g.meta.unlocked(id)) && levels.get(id).is_none() {
            slots.set(s, Some(id.clone()));
            levels.set(id, 1);
            order.push(id.clone());
        }
    }
    if order.is_empty() {
        for (s, id) in c.base().meta().start_load.spells.iter() {
            let Some(id) = id else { continue };
            if levels.get(id).is_none() {
                slots.set(s, Some(id.clone()));
                levels.set(id, 1);
                order.push(id.clone());
            }
        }
    }
    let rg = &mut g.st.g;
    rg.board = Some(Board::new(Load { equip: keyed(&l.equip), slots, levels, order }));
    let lv = |k: &str| g.meta.lv(k);
    rg.wiz = Wiz::new(WizStats {
        max_mana: WIZ_MANA.0 + WIZ_MANA.1 * lv("mana"),
        regen: WIZ_REGEN.0 + WIZ_REGEN.1 * lv("regen"),
        power: WIZ_POWER.0 + WIZ_POWER.1 * lv("power"),
    });
    rg.relics.clear();
    rg.score = Default::default();
    rg.later.clear();
    rg.in_run = true;
    rg.ctl.reset();
    let mlv = g.run.as_ref().map_or(1.0, |r| f64::from(r.m.lv));
    rg.unit = UnitMods { wiz_max_hp: WIZ_HP.0 + WIZ_HP.1 * lv("hp"), town_lv: lv("town"), enemy_hp_mul: 1.0, lv: mlv };
    if let Some(b) = rg.board.as_mut() {
        b.build(&c, lv("body") as u32);
    }
    sync_board(rg);
    g.dirty.board = true;
    g.emit(RunOnly::RunStart { mission: mi });
    start_night(g);
}

/// 의뢰 끝(JS `endRun` — `win`: 완료). 보상을 판 밖에 더하고 저장할 것으로 표시한다.
pub fn end_run(g: &mut Game, win: bool) {
    let Some(run) = g.run.as_mut() else { return };
    if matches!(run.phase, Phase::Win | Phase::Lose) {
        return;
    }
    run.phase = if win { Phase::Win } else { Phase::Lose };
    g.dirty.screen = true;
    let mreward = if win { f64::from(run.m.reward) } else { 0.0 };
    let reward = g.st.g.score.gold() + mreward;
    let mi = run.mi;
    add_gold(&mut g.meta, reward);
    if win {
        finish_mission(&mut g.meta, mi);
    }
    g.save_dirty = true;
    let eq = if win { drop_equip(g) } else { None };
    let wiz_alive = g.st.g.player.and_then(|p| g.st.actors.get(p)).is_some_and(|p| !p.dead());
    let kills = g.st.g.score.kills();
    let n = g.st.g.c.missions().len();
    let Some(run) = g.run.as_mut() else { return };
    run.over = Some(Over { win, wiz_alive, day: run.day, days: run.m.days, kills, reward, mission_reward: mreward, eq, has_next: win && mi + 1 < n });
    g.emit(RunOnly::RunEnd { win });
}

/// 끝 화면의 「다시 도전 / 다음 의뢰」(JS `again`).
pub fn again(g: &mut Game) {
    let Some(run) = g.run.as_ref() else { return };
    let n = g.st.g.c.missions().len();
    let next = if run.phase == Phase::Win && run.mi + 1 < n { run.mi + 1 } else { run.mi };
    start_run(g, next);
}

/// 메인화면으로(판을 버림 — JS `toMap`).
pub fn to_map(g: &mut Game) {
    g.run = None;
    g.st.g.in_run = false;
    g.st.g.board = None;
    g.st.grid.clear();
    g.st.actors.clear();
    g.st.g.units.clear();
    g.st.missiles.clear();
    g.st.g.player = None;
    g.user_pause = false;
    g.world.kind = "none";
    g.world.seq += 1;
    g.dirty.world = true;
    g.dirty.screen = true;
    g.dirty.board = true;
    g.dirty.meta = true;
}
