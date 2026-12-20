//! 의뢰 — 런 하나 = 마을 하나의 의뢰. 시작(장착을 판으로) · 날짜 · 끝(완료 · 실패) · 보상. JS `engine/3-run/mission.js`.
//!
//! 런의 상태([`Run`] — JS `G.run`)는 3층의 진행 모듈(밤 · 낮 · 상점 · 의뢰)이 함께 쓰는 객체다(JS와 같게). 칸은 크레이트 안에서만 보이고,
//! 위층(진입점)은 메시지로만 읽는다.

use crate::day::drop_equip;
use crate::game::Game;
use crate::meta::{add_gold, keyed, PieceRec};
use crate::shop::Offer;
use crate::view::Card;
use crate::RunOnly;
use serde::Serialize;
use wiz_base::data::night::NightPlan;
use wiz_base::data::Mission;
use wiz_rules::board::{Board, Keyed, Load, PieceType, SIDE_KEYS};
use wiz_rules::spells::{sync_board, Wiz, WizStats};
use wiz_rules::units::UnitMods;

// 판 밖 강화가 런에 주는 값(마법사 최대 체력 · 마나 · 회복 · 마력, 마을 사람 체력 배율, 열린 몸 칸)은 data/rules.json의 강화 식.

/// 화면 단계(JS `run.phase`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub enum Phase {
    /// 시작(첫 밤 전).
    Start,
    /// 의뢰 계획(칸마다 일을 넣음).
    Plan,
    /// 소식을 듣고 고름.
    Choice,
    /// 싸움.
    Fight,
    /// 방어전 직전 주민 배치.
    Deploy,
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
            Phase::Plan => "plan",
            Phase::Choice => "choice",
            Phase::Fight => "fight",
            Phase::Deploy => "deploy",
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
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub enum RunMode {
    /// 마을 지키기.
    Defense,
    /// 늑대 굴 치기(원흉 치기).
    Offense,
    /// 부수러 간 마을(부수기 의뢰).
    Raze,
}

impl RunMode {
    /// 메시지의 이름.
    pub fn name(self) -> &'static str {
        match self {
            RunMode::Defense => "defense",
            RunMode::Offense => "offense",
            RunMode::Raze => "raze",
        }
    }
}

/// 상점의 종류.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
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
#[derive(Debug, Clone, PartialEq, Serialize, serde::Deserialize)]
pub struct AllyRun {
    /// 종류.
    pub kind: String,
    /// 단계.
    pub lv: u32,
}

/// 유물 후보 하나.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct RelOffer {
    /// 유물 이름.
    pub id: String,
    /// 받았나.
    pub taken: bool,
}

/// 런의 의뢰(JS `run.M` — 들어온 의뢰에서 만든 싸움 값).
#[derive(Debug, Clone, PartialEq, Serialize, serde::Deserialize)]
pub struct RunReq {
    /// 의뢰 이름표.
    pub id: String,
    /// 보이는 이름.
    pub name: String,
    /// 세기(밤 식의 `lv`).
    pub lv: f64,
    /// 기한(날).
    pub days: f64,
    /// 마을 사람 수.
    pub villagers: f64,
    /// 멧돼지가 나오나.
    pub boar: bool,
    /// 보상.
    pub reward: f64,
    /// `guard` | `raze`.
    pub goal: String,
    /// 부수기 목표물 집 번호.
    pub targets: Option<Vec<usize>>,
}

impl RunReq {
    /// 밤 계산에 넘기는 의뢰 모양.
    pub fn mission(&self) -> Mission {
        Mission {
            name: self.name.clone(),
            look: String::new(),
            days: self.days as u32,
            lv: self.lv as u32,
            villagers: self.villagers as u32,
            reward: self.reward as u32,
            boar: self.boar,
        }
    }
}

/// 끝 화면(JS `run.over`).
#[derive(Debug, Clone, PartialEq, Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Over {
    /// 첫 성공 보상.
    #[serde(default)]
    pub gifts: Vec<wiz_rules::progress_content::Item>,
    /// 완료인가.
    pub win: bool,
    /// 결과 이름(data/progress.json results).
    pub result: String,
    /// 의뢰 이름.
    pub req_name: String,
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
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Run {
    /// 몇 번째 런인가(늦게 일어날 일이 같은 런인지 본다 — JS `G.run === run`).
    pub(crate) serial: u64,
    /// 의뢰 이름표.
    pub(crate) mi: String,
    /// 의뢰(싸움 값).
    pub(crate) m: RunReq,
    /// 싸움 전 마을 사람 수(쓰러진 수를 센다).
    pub(crate) before: f64,
    /// 웨이브 사이 쉬는 중인가(다음 웨이브를 걸었나).
    pub(crate) next_wave_t: f64,
    /// 날짜.
    pub(crate) day: u32,
    /// 이 밤의 계획.
    pub(crate) night: Option<NightPlan>,
    /// 몇 번째 밤 계획인가(JS `run.night === night`).
    pub(crate) night_seq: u64,
    /// 판이 쓰는 몸 열린 칸 수 — 런을 시작할 때의 판 밖 강화로 정한다(이어하기 · 장비를 껴도 이 값으로 판을 짓는다. docs/SAVE.md).
    pub(crate) open: f64,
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
    #[serde(serialize_with = "msg_out", deserialize_with = "msg_in")]
    pub(crate) found_msg: Option<Vec<wiz_base::save::Text>>,
    /// 끝 화면.
    pub(crate) over: Option<Over>,
    /// 고른 활동.
    pub(crate) act: Option<String>,
}

/// 장비 화면의 알림 글을 저장에 쓴다.
fn msg_out<S: serde::Serializer>(v: &Option<Vec<wiz_base::save::Text>>, s: S) -> Result<S::Ok, S::Error> {
    v.serialize(s)
}

/// 저장의 장비 화면 알림 글을 [`crate::day::DEN_MSG`]에서 찾는다.
fn msg_in<'de, D: serde::Deserializer<'de>>(d: D) -> Result<Option<Vec<wiz_base::save::Text>>, D::Error> {
    let v: Option<Vec<String>> = serde::Deserialize::deserialize(d)?;
    v.map(|l| {
        l.iter().map(|s| crate::day::DEN_MSG.iter().copied().find(|k| k == s).ok_or_else(|| serde::de::Error::custom(format!("모르는 알림 글: {s}")))).collect()
    })
    .transpose()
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

/// 의뢰를 시작한다(JS `startRun(G, M)`): 장착으로 판을 짓고, 가진 조각을 놓던 자리에 다시 놓는다. 마법 단계는 1 + 숙련.
pub fn start_run(g: &mut Game, m: RunReq) {
    let c = g.st.g.c.clone();
    let meta = &g.meta;
    let l = meta.load().clone();
    g.run_serial += 1;
    let ally = l.ally.clone().filter(|a| meta.unlocked(a)).map(|kind| AllyRun { kind, lv: 1 });
    let shop = c.base().shop();
    let open = c.body_open(|k| meta.lv(k));
    let mi = m.id.clone();
    let mlv = m.lv;
    g.run = Some(Run {
        serial: g.run_serial,
        mi: mi.clone(),
        villagers: m.villagers,
        m,
        before: 0.0,
        next_wave_t: 0.0,
        day: 1,
        night: None,
        night_seq: 0,
        open,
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
    let lv_of = |id: &str| (1.0 + g.meta.mastery(id)) as u32; // 숙련 = 마법 단계 [C읽음]
    let mut slots: Keyed<Option<String>> = Keyed::default();
    let mut levels: Keyed<u32> = Keyed::default();
    let mut order = Vec::new();
    for s in SIDE_KEYS {
        let Some(Some(id)) = l.spells.get(s) else { continue };
        let Some(sp) = c.spell(id) else { continue };
        if (!sp.unlock.is_some_and(|u| u != 0) || g.meta.unlocked(id)) && levels.get(id).is_none() {
            slots.set(s, Some(id.clone()));
            levels.set(id, lv_of(id));
            order.push(id.clone());
        }
    }
    if order.is_empty() {
        for (s, id) in c.base().meta().start_load.spells.iter() {
            let Some(id) = id else { continue };
            if levels.get(id).is_none() {
                slots.set(s, Some(id.clone()));
                levels.set(id, lv_of(id));
                order.push(id.clone());
            }
        }
    }
    let rg = &mut g.st.g;
    rg.board = Some(Board::new(Load { equip: keyed(&l.equip), slots, levels, order }));
    let lv = |k: &str| g.meta.lv(k);
    let rw = &c.rules().wizard;
    let open = g.run.as_ref().map_or(0.0, |r| r.open);
    rg.wiz = Wiz::new(WizStats { max_mana: c.up(&rw.max_mana, lv), regen: c.up(&rw.regen, lv), power: c.up(&rw.power, lv) });
    rg.relics.clear();
    rg.score = Default::default();
    rg.later.clear();
    rg.in_run = true;
    rg.ctl.reset();
    rg.unit = UnitMods { wiz_max_hp: c.up(&rw.max_hp, lv), town_mul: c.up(&c.rules().units.town_hp, lv), enemy_hp_mul: 1.0, lv: mlv };
    if let Some(b) = rg.board.as_mut() {
        b.weave = g.meta.weave.clone();
        b.build(&c, open);
        for pc in &g.meta.pieces {
            let Some(ty) = PieceType::of(&pc.ty) else { continue };
            b.hold_new(ty, &pc.key);
            b.set_hand(pc.lv as u32, pc.rot.unwrap_or(0));
            let placed = match (pc.x, pc.y) {
                (Some(x), Some(y)) => b.place(&c, x, y).is_some(),
                _ => false,
            };
            if !placed {
                b.hand_to_bag();
            }
        }
    }
    let relics = g.meta.relics.clone();
    for id in relics {
        let ks = g.st.g.relics.give(&c, &id, None);
        for k in ks {
            scale_wizard_hp(g, k);
        }
    }
    sync_board(&mut g.st.g);
    g.dirty.board = true;
    g.emit(RunOnly::RunStart { mission: mi });
}

/// 판의 조각을 영구 성장(meta.pieces)에 되돌린다: 놓인 것은 자리째(JS `keepPieces`).
pub fn keep_pieces(g: &mut Game) {
    let Some(b) = g.st.g.board.as_mut() else { return };
    b.hand_to_bag();
    let name = |t: PieceType| if t == PieceType::Rune { "rune" } else { "gem" };
    let mut out: Vec<PieceRec> = b
        .pieces()
        .iter()
        .map(|q| PieceRec { ty: name(q.ty()).into(), key: q.key().into(), lv: f64::from(q.lv()), x: Some(q.x()), y: Some(q.y()), rot: Some(q.rot()) })
        .collect();
    out.extend(b.bag().iter().map(|q| PieceRec { ty: name(q.ty()).into(), key: q.key().into(), lv: f64::from(q.lv()), x: None, y: None, rot: None }));
    g.meta.pieces = out;
}

/// 의뢰 끝(JS `endRun(G, win, r)` — `win`: 성공, `result` · `gold`: 진행이 끝낸 결과와 의뢰 보상). 보상을 판 밖에 더하고 저장할 것으로 표시한다.
pub fn end_run(g: &mut Game, win: bool, result: &str, gold: f64) {
    let Some(run) = g.run.as_mut() else { return };
    if matches!(run.phase, Phase::Win | Phase::Lose) {
        return;
    }
    run.phase = if win { Phase::Win } else { Phase::Lose };
    g.dirty.screen = true;
    let reward = g.st.g.score.gold() + gold;
    add_gold(&mut g.meta, reward);
    keep_pieces(g);
    g.save_dirty = true;
    g.clear_run_save(); // 판이 끝남: 보상은 판 밖에 더했으므로 판 안 저장을 지운다
    let gifts = if win { crate::journey::claim(g, result) } else { Vec::new() };
    let eq = if win { drop_equip(g) } else { None };
    let wiz_alive = g.st.g.player.and_then(|p| g.st.actors.get(p)).is_some_and(|p| !p.dead());
    let kills = g.st.g.score.kills();
    let Some(run) = g.run.as_mut() else { return };
    run.over = Some(Over {
        gifts,
        win,
        result: result.to_string(),
        req_name: run.m.name.clone(),
        wiz_alive,
        day: run.day,
        days: run.m.days as u32,
        kills,
        reward,
        mission_reward: gold,
        eq,
        has_next: false,
    });
    g.emit(RunOnly::RunEnd { win });
}

/// 메인화면으로(판을 버림 — JS `toMap`).
pub fn to_map(g: &mut Game) {
    if g.run.as_ref().is_some_and(|r| !matches!(r.phase, Phase::Win | Phase::Lose)) {
        keep_pieces(g);
    }
    g.run = None;
    g.st.g.in_run = false;
    g.st.g.board = None;
    g.user_pause = false;
    g.timers.clear();
    g.st.g.wiz_down = 0.0;
    g.st.g.later.clear();
    g.dirty.screen = true;
    g.dirty.board = true;
    g.dirty.meta = true;
    if g.world.kind == "village" {
        crate::night::new_world(g, crate::night::WorldKind::Village);
        return;
    }
    g.st.grid.clear();
    g.st.actors.clear();
    g.st.g.units.clear();
    g.st.missiles.clear();
    g.st.g.player = None;
    g.world.kind = "none";
    g.world.seq += 1;
    g.dirty.world = true;
}
