//! 단계 — 엔진의 입구. 지금 어느 화면 단계인가와 단계 사이 옮김, 뷰가 보내는 command(메뉴) · control(싸움 중 조작 상태)을 받고,
//! full · changed · tick 메시지를 만든다(docs/ARCHITECTURE.md 4절). JS `engine/3-run/game.js`.
//!
//! 엔진은 OS 시계 · 난수 · 파일을 쓰지 않는다. 시간은 진입점이 미는 틱(1/60초)과 현실 시간 `dt`로만 들어온다. 데이터 파일 글자와
//! 저장된 판 밖 값은 진입점이 넘긴다. [`Game`]의 칸은 3층의 진행 모듈이 함께 쓴다(JS `G`와 같게) — 밖에는 함수로만 보인다.

use crate::day::start_offense;
use crate::meta::{buy_upgrade, cycle_load_ally, cycle_load_equip, cycle_load_spell, meta_view, unlock, Meta, MetaView};
use crate::mission::{to_map, Phase, Run, ShopKind};
use crate::night::{lose_run, new_world, next_wave, night_end, start_wave, step_wave, WorldKind};
use crate::quest::{abandon_cmd, accept_cmd, assign_cmd, board_open, buy_cmd, choose_cmd, learn_cmd, lobby_view, next_slot, travel_cmd, unassign_cmd};
use crate::save::{restore, snapshot, RunSave};
use crate::shop::{board_lift, board_place, board_rotate, board_sell, shop_next, take_offer, Offer};
use crate::view::{run_view, screen_view, snap, world_view, CellOut, ChangedMsg, EvOut, FullMsg, TickMsg};
use crate::{RunEv, RunOnly};
use serde_json::Value;
use std::rc::Rc;
use wiz_base::clock::DT;
use wiz_base::data::rules::roll;
use wiz_base::data::DataError;
use wiz_rules::ai::{step_ai, MindState};
use wiz_rules::board::{Keyed, PieceType};
use wiz_rules::control::{control as control_step, step_player, Ctl};
use wiz_rules::hit::{hurt, HitInfo};
use wiz_rules::spells::{impact, regen, sync_board};
use wiz_rules::status::step_status;
use wiz_rules::units::spawn_unit;
use wiz_rules::{Content, Cx, Ev, Notice, State};
use wiz_world::actors::{collide, ActorId};
use wiz_world::grid::Cells;
use wiz_world::missiles::BallFly;

/// 늦게 일어날 일(현실 시간으로 센다 — JS `G.timers`).
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub enum Timer {
    /// 첫 웨이브(같은 런 · 같은 밤 계획이고 아직 웨이브 전이면).
    FirstWave {
        /// 런 번호.
        serial: u64,
        /// 밤 계획 번호.
        night: u64,
    },
    /// 다음 웨이브(웨이브 사이 쉼이 끝나면 — 같은 런 · 같은 밤 · 같은 웨이브이고 아직 싸움이면).
    NextWave {
        /// 런 번호.
        serial: u64,
        /// 밤 계획 번호.
        night: u64,
        /// 끝난 웨이브.
        wave: i64,
    },
}

/// 다음 changed에 실을 것(JS `G.dirty`).
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct Dirty {
    /// 세계.
    pub world: bool,
    /// 화면.
    pub screen: bool,
    /// 판.
    pub board: bool,
    /// 판 밖.
    pub meta: bool,
}

/// 세계의 종류와 번호(JS `G.world`).
#[derive(Debug, Clone, Copy, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct WorldInfo {
    /// `none` | `village` | `den`.
    #[serde(serialize_with = "wiz_base::save::text", deserialize_with = "world_kind")]
    pub kind: wiz_base::save::Text,
    /// 새 세계마다 늘어난다.
    pub seq: u32,
}

/// 저장의 세계 종류를 정해진 글자에서 찾는다.
fn world_kind<'de, D: serde::Deserializer<'de>>(d: D) -> Result<&'static str, D::Error> {
    wiz_base::save::intern(d, &["none", "village", "den", "raze"])
}

/// 진입점에 알릴 판 안 저장(JS `takeRunSave`).
#[derive(Debug, Clone, PartialEq)]
pub enum RunSaveOut {
    /// 새 저장 — 진입점이 그대로 파일에 쓴다.
    Save(Value),
    /// 판이 끝났거나 저장을 읽을 수 없음 — 진입점이 파일을 지운다.
    Clear,
}

/// 엔진 — 규칙의 상태와 진행(JS `createGame`의 `G`와 그 입구 함수들).
#[derive(Debug)]
pub struct Game {
    /// 처음부터 시작할 때 다시 쓸 최초 난수 씨앗.
    seed: u32,
    /// 규칙의 상태(2층).
    pub(crate) st: State<RunEv>,
    /// 내용 데이터 글자를 읽은 JSON(파일 이름 차례 — full 메시지의 `content`).
    pub(crate) data: Keyed<Value>,
    /// 판 밖.
    pub(crate) meta: Meta,
    /// 런(판 밖이면 없음).
    pub(crate) run: Option<Run>,
    /// 런 번호.
    pub(crate) run_serial: u64,
    /// 세계.
    pub(crate) world: WorldInfo,
    /// 다음 changed에 실을 것.
    pub(crate) dirty: Dirty,
    /// 늦게 일어날 일 (남은 시간, 일).
    pub(crate) timers: Vec<(f64, Timer)>,
    /// 멈춤 창.
    pub(crate) user_pause: bool,
    /// 저장할 판 밖 값이 바뀌었나.
    pub(crate) save_dirty: bool,
    /// 틱 번호.
    pub(crate) tick: u64,
    /// 출발하는 의뢰(메인화면).
    pub(crate) departing: Option<Value>,
    /// 판 안 저장 자리를 지났나 — 그 걸음 끝에 [`Game::saved`]를 새로 찍는다.
    pub(crate) run_dirty: bool,
    /// 마지막 판 안 저장(없으면 이어할 판이 없다).
    pub(crate) saved: Option<RunSave>,
    /// 진입점에 아직 알리지 않은 판 안 저장의 변화.
    pub(crate) saved_out: Option<RunSaveOut>,
}

/// 명령의 수 하나(없거나 수가 아니면 `None`).
fn num(c: &Value, k: &str) -> Option<f64> {
    c.get(k).and_then(Value::as_f64)
}

/// 명령의 정수 하나.
fn int(c: &Value, k: &str) -> Option<i64> {
    num(c, k).map(|v| v as i64)
}

/// 명령의 글자 하나.
fn text<'a>(c: &'a Value, k: &str) -> Option<&'a str> {
    c.get(k).and_then(Value::as_str)
}

/// JS 참거짓(명령의 값).
fn truthy(v: Option<&Value>) -> bool {
    match v {
        None | Some(Value::Null) => false,
        Some(Value::Bool(b)) => *b,
        Some(Value::Number(n)) => n.as_f64().is_some_and(|x| x != 0.0 && !x.is_nan()),
        Some(Value::String(s)) => !s.is_empty(),
        Some(_) => true,
    }
}

impl Game {
    /// 새 엔진(JS `createGame(data, { seed, meta, run })`). `file`은 파일 이름(`spells` … `world`) → 글자, `meta`는 저장된 판 밖 값,
    /// `run`은 저장된 판(docs/SAVE.md — 이 엔진의 것이 아니거나 읽을 수 없으면 버리고 진입점에 지우라고 알린다).
    pub fn new<'a>(file: impl Fn(&str) -> Option<&'a str>, seed: u32, meta: Option<&Value>, run: Option<&Value>) -> Result<Game, DataError> {
        let c = Rc::new(Content::build(&file)?);
        let mut data = Keyed::default();
        for f in wiz_base::data::FILES.iter().chain([&wiz_base::data::world::FILE]).chain(wiz_rules::progress_content::PROGRESS_FILES.iter()) {
            let v = file(f).and_then(|s| serde_json::from_str(s).ok()).unwrap_or(Value::Null);
            data.set(f, v);
        }
        Ok(Self::initial(c, data, seed, meta, run))
    }

    /// 첫 실행과 새 게임이 공유하는 초기 상태.
    fn initial(c: Rc<Content>, data: Keyed<Value>, seed: u32, meta: Option<&Value>, run: Option<&Value>) -> Game {
        let meta = Meta::normalize(&c, meta);
        let mut g = Game {
            seed,
            st: State::new(c, seed),
            data,
            meta,
            run: None,
            run_serial: 0,
            world: WorldInfo { kind: "none", seq: 0 },
            dirty: Dirty { world: true, screen: true, board: true, meta: true },
            timers: Vec::new(),
            user_pause: false,
            save_dirty: false,
            tick: 0,
            departing: None,
            run_dirty: false,
            saved: None,
            saved_out: None,
        };
        if let Some(v) = run {
            g.saved = RunSave::read(&g, v);
            if g.saved.is_none() {
                g.saved_out = Some(RunSaveOut::Clear);
            }
        }
        crate::story::advance_story(&mut g);
        g
    }

    /// 사건 하나를 더한다.
    pub(crate) fn emit(&mut self, e: impl Into<RunEv>) {
        self.st.g.ev.emit(e.into());
    }

    /// 내용 데이터 파일 하나(JSON).
    pub(crate) fn content_raw(&self, f: &str) -> Option<&Value> {
        self.data.get(f)
    }

    /// 지금 단계가 `ph`인가.
    fn in_phase(&self, ph: Phase) -> bool {
        self.run.as_ref().is_some_and(|r| r.phase == ph)
    }

    /// 메뉴 명령 하나(JS `command`). 모르는 명령이면 거짓.
    pub fn command(&mut self, c: &Value) -> bool {
        let Some(cmd) = text(c, "cmd") else { return false };
        if self.meta.weave.is_some() && matches!(cmd, "load_spell" | "load_equip" | "board_open" | "board_place" | "board_lift" | "board_sell" | "board_rotate")
        {
            return true;
        }
        if self.meta.studying() && !matches!(cmd, "new_game" | "visit" | "pause" | "inscribe") {
            return true;
        }
        let s = &self.meta.prog;
        if s.roam.is_object() && (cmd == "accept" || (crate::world::busy(s) && matches!(cmd, "travel" | "learn" | "buy"))) {
            return true;
        }
        match cmd {
            "roam" => crate::world::journey_command(self, c),
            "outing" => crate::outing::outing(self, c),
            "retreat" => crate::encounter::retreat(self),
            "give_up" if self.meta.prog.roam["battle"].is_object() => crate::encounter::retreat(self),
            "pause" => self.user_pause = truthy(c.get("on")),
            "new_game" => {
                if c["confirm"] != true {
                    return true;
                }
                let seq = self.world.seq;
                *self = Self::initial(self.st.g.c.clone(), std::mem::take(&mut self.data), self.seed, None, None);
                if c["training"] == true {
                    self.meta.lesson = Some(serde_json::json!({"stage":"tower"}));
                }
                self.world.seq = seq;
                self.saved_out = Some(RunSaveOut::Clear);
                self.save_dirty = true;
                new_world(self, WorldKind::Village);
            }
            "weave" => {
                self.dirty.meta = true;
                if self.in_phase(Phase::Plan) || self.in_phase(Phase::Shop) || (self.run.is_none() && self.saved.is_none()) {
                    crate::weave::apply(self, c);
                }
            }
            "inscribe" => {
                if let Some(data) = self.data.get("spells") {
                    let lesson = &data["lesson"];
                    if lesson["spell"].as_str().is_some_and(|id| self.st.g.c.spell(id).is_some()) && self.meta.inscribe(lesson, &c["circuit"]) {
                        self.save_dirty = true;
                        self.dirty.meta = true;
                    }
                }
            }
            "visit" => {
                if self.run.is_some() || self.world.kind != "none" {
                    return true;
                }
                crate::save::preview_village(self);
                new_world(self, WorldKind::Village);
            }
            "travel" => travel_cmd(self, text(c, "to").unwrap_or(""), text(c, "stop")),
            "toggle_relic" => crate::quest::toggle_relic(self, text(c, "key").unwrap_or("")),
            "accept" => accept_cmd(self, text(c, "id").unwrap_or("")),
            "buy" => buy_cmd(self, int(c, "i").unwrap_or(-1)),
            "learn" => learn_cmd(self, int(c, "i").unwrap_or(-1)),
            "assign" => assign_cmd(self, num(c, "at").unwrap_or(f64::NAN), text(c, "id").unwrap_or("")),
            "unassign" => unassign_cmd(self, num(c, "at").unwrap_or(f64::NAN), text(c, "who").unwrap_or("")),
            "board_open" => board_open(self),
            "next_slot" => next_slot(self, c),
            "deploy" if self.in_phase(Phase::Deploy) => {
                if crate::field::deploy(self, c) {
                    crate::night::launch(self);
                } else {
                    self.emit(wiz_rules::Ev::Notice(wiz_rules::Notice::of("invalid_site")));
                }
            }
            "deploy" => {}
            "choose" => choose_cmd(self, truthy(c.get("back")), c["prepare"] == true),
            "give_up" => abandon_cmd(self),
            "to_map" => to_map(self),
            "meta_upgrade" | "meta_unlock" => {
                let id = text(c, "id").unwrap_or("");
                let cc = self.st.g.c.clone();
                let ok = if cmd == "meta_upgrade" { buy_upgrade(&cc, &mut self.meta, id) } else { unlock(&cc, &mut self.meta, id) };
                if ok {
                    self.save_dirty = true;
                    self.emit(RunOnly::MetaBought { id: id.to_string() });
                }
                self.dirty.meta = true;
            }
            "load_spell" => {
                let cc = self.st.g.c.clone();
                cycle_load_spell(&cc, &mut self.meta, text(c, "side").unwrap_or(""));
                self.save_dirty = true;
                self.dirty.meta = true;
            }
            "load_ally" => {
                let cc = self.st.g.c.clone();
                cycle_load_ally(&cc, &mut self.meta);
                self.save_dirty = true;
                self.dirty.meta = true;
            }
            "load_equip" => {
                let cc = self.st.g.c.clone();
                cycle_load_equip(&cc, &mut self.meta, text(c, "side").unwrap_or(""));
                self.save_dirty = true;
                self.dirty.meta = true;
            }
            "reroll" if self.in_phase(Phase::Shop) => crate::shop::reroll(self),
            "offer" if self.in_phase(Phase::Shop) => take_offer(self, int(c, "i")),
            "board_place" if self.in_phase(Phase::Shop) => board_place(self, int(c, "x").unwrap_or(i64::MIN) as i32, int(c, "y").unwrap_or(i64::MIN) as i32),
            "board_rotate" if self.in_phase(Phase::Shop) => board_rotate(self, int(c, "uid").unwrap_or(-1) as u32),
            "board_lift" if self.in_phase(Phase::Shop) => board_lift(self, int(c, "uid").unwrap_or(-1) as u32),
            "board_sell" if self.in_phase(Phase::Shop) => board_sell(self, int(c, "uid").unwrap_or(-1) as u32),
            "shop_next" if self.in_phase(Phase::Shop) => shop_next(self),
            "resume" => {
                if let (None, Some(s)) = (&self.run, self.saved.clone()) {
                    restore(self, &s);
                }
            }
            "abandon" => {
                if let (None, Some(s)) = (&self.run, self.saved.clone()) {
                    if restore(self, &s) {
                        if self.meta.prog.roam["battle"].is_object() {
                            crate::encounter::retreat(self);
                        } else {
                            abandon_cmd(self);
                            to_map(self);
                        }
                    }
                }
            }
            "debug" => self.debug(c),
            "reroll" | "offer" | "board_place" | "board_rotate" | "board_lift" | "board_sell" | "shop_next" => {}
            _ => return false,
        }
        if matches!(cmd, "roam" | "outing") {
            self.save_dirty = true;
            self.dirty.meta = true;
            self.dirty.screen = true;
        }
        // 싸움 밖 명령은 모두 저장 자리(사기 · 팔기 · 고르기는 되돌릴 수 없게 — docs/SAVE.md)
        if self.run.is_some() && cmd != "pause" && cmd != "resume" {
            self.run_dirty = true;
        }
        self.save_if_dirty();
        true
    }

    /// 저장 자리를 지났으면 그 걸음 끝의 엔진 데이터를 마지막 저장으로 찍는다(판이 끝난 뒤는 찍지 않는다 — [`end_run`]이 지움).
    fn save_if_dirty(&mut self) {
        if !self.run_dirty {
            return;
        }
        self.run_dirty = false;
        if self.run.as_ref().is_some_and(|r| !matches!(r.phase, Phase::Win | Phase::Lose)) {
            if let Some(s) = snapshot(self) {
                self.saved_out = Some(RunSaveOut::Save(s.to_value()));
                self.saved = Some(s);
            }
        }
    }

    /// 판이 끝났다: 보상은 판 밖에 더했으므로 판 안 저장을 지운다(JS `endRun`).
    pub(crate) fn clear_run_save(&mut self) {
        self.saved = None;
        self.run_dirty = false;
        self.saved_out = Some(RunSaveOut::Clear);
    }

    /// 판 안 저장의 변화(JS `takeRunSave`): 저장 자리 뒤면 새 저장, 판이 끝났으면 지움, 아니면 `None`.
    pub fn take_run_save(&mut self) -> Option<RunSaveOut> {
        self.saved_out.take()
    }

    /// meta 메시지: 판 밖 요약, 로비(판 없음)에서 저장된 판이 있으면 그 요약(`saved`).
    fn meta_msg(&self) -> MetaView {
        let mut m = meta_view(&self.st.g.c, &self.meta);
        m.lobby = lobby_view(self);
        if self.run.is_none() {
            m.saved = self.saved.as_ref().map(|s| s.summary.clone());
        }
        m
    }

    /// 싸움 중 현실 시간 `dt`마다 조작 상태를 적용한다(JS `control` — 흐를 때만 부른다).
    pub fn control(&mut self, ctl: Option<&Ctl>, dt: f64) {
        if self.run.is_some() && self.st.g.player.is_some() {
            control_step(&mut self.st, ctl, dt);
        }
    }

    /// 현실 시간 `dt`마다(멈춰도 — JS `realTime`): 늦게 일어날 일(첫 웨이브 · 쓰러진 뒤 끝).
    pub fn real_time(&mut self, dt: f64) {
        let mut i = self.timers.len();
        while i > 0 {
            i -= 1;
            if i >= self.timers.len() {
                continue;
            }
            self.timers[i].0 -= dt;
            if self.timers[i].0 <= 0.0 {
                let (_, t) = self.timers.remove(i);
                match t {
                    Timer::FirstWave { serial, night } => {
                        let go = self
                            .run
                            .as_ref()
                            .is_some_and(|r| r.serial == serial && r.night_seq == night && r.mode == crate::mission::RunMode::Defense && r.wave < 0);
                        if go {
                            start_wave(self, 0);
                        }
                    }
                    Timer::NextWave { serial, night, wave } => next_wave(self, serial, night, wave),
                }
            }
        }
        if self.st.g.wiz_down > 0.0 {
            self.st.g.wiz_down -= dt;
            if self.st.g.wiz_down <= 0.0 {
                self.st.g.wiz_down = 0.0;
                lose_run(self);
            }
        }
        self.save_if_dirty();
    }

    /// 세계가 흐르는가(싸움 중이고 멈춤 창이 없음 — JS `running`).
    pub fn running(&self) -> bool {
        self.in_phase(Phase::Fight) && !self.user_pause
    }

    /// 시간 배율(JS `timeScale`).
    pub fn time_scale(&self) -> f64 {
        self.st.g.ctl.time_scale()
    }

    /// 틱 번호.
    pub fn tick_no(&self) -> u64 {
        self.tick
    }

    /// 틱 하나(게임 시간 1/60초 — JS `tick`).
    pub fn tick(&mut self) {
        self.tick += 1;
        self.st.g.ev.set_tick(self.tick);
        self.step(DT);
        self.save_if_dirty();
    }

    /// 틱 하나의 차례(JS `step`).
    fn step(&mut self, dt: f64) {
        let st = &mut self.st;
        let c = st.g.c.clone();
        let r = c.rules();
        regen(st, dt);
        st.actors.reset_intent(dt);
        step_status(&mut st.cx(), dt);
        step_player(st, dt);
        let ft = st.path.flee_t() - dt;
        st.path.set_flee_t(ft);
        if ft <= 0.0 {
            st.path.set_flee_t(r.ai.flee.every);
            let any_flee = st.actors.list().iter().any(|e| !e.dead() && st.g.units.mind(e.id()).is_some_and(|m| m.state() == MindState::Flee));
            if any_flee {
                let side = if st.g.sides == wiz_rules::units::Sides::Raze { wiz_rules::units::Team::Town } else { wiz_rules::units::Team::Ally };
                let threats: Vec<(f64, f64)> = st
                    .actors
                    .list()
                    .iter()
                    .filter(|w| st.g.units.team_of(w.id()).is_some_and(|t| st.g.sides.sees(side, t)) && !w.dead())
                    .map(|w| (w.x(), w.z()))
                    .collect();
                st.path.build_flee(&st.grid, threats, &r.ai.flee);
            }
        }
        step_ai(st, dt);
        st.actors.separate(st.g.player, r.wizard.push_give);
        st.actors.integrate(&st.grid, dt, &r.actors);
        st.actors.sweep_dead(&mut st.g.ev, st.g.player, r.actors.vanish_after);
        st.g.units.prune(&st.actors);
        let player = st.g.player;
        let State { grid, actors, missiles, g, .. } = st;
        let fly = BallFly { ball: &r.missiles.ball, tree_top: r.world.trees.height };
        missiles.step_balls(grid, actors, player, dt, fly, |h, b, x, z, y, target| {
            impact(&mut Cx { grid: h.grid, actors: h.actors, g }, x, z, y, b.data(), target, b.trav());
        });
        // 화살은 쏜 개체가 위협으로 보는 개체에 맞는다(JS `(e, a) => hostile(G, a.src, e)`)
        let teams: Vec<(ActorId, wiz_rules::units::Team)> = actors.list().iter().filter_map(|e| g.units.team_of(e.id()).map(|t| (e.id(), t))).collect();
        let sides = g.sides;
        let team = |id: ActorId| teams.iter().find(|(k, _)| *k == id).map(|(_, t)| *t);
        missiles.step_arrows(
            grid,
            actors,
            dt,
            &r.missiles.arrow,
            |e, a| matches!((team(a.src), team(e.id())), (Some(x), Some(y)) if sides.sees(x, y)),
            |h, a, e| {
                // 화살이 맞음(JS ai.js `arrowHit`) — 피해 배율 · 미는 힘은 궁수의 것(data/rules.json ai.archer)
                let (hit, ar) = (*a.data(), &r.ai.archer);
                let d = hit.atk * roll(&mut g.rand, ar.dmg);
                let (ux, uz) = a.dir();
                hurt(&mut Cx { grid: h.grid, actors: h.actors, g }, e, d, Some(hit.src), ux * ar.knock, uz * ar.knock, None);
            },
        );
        step_wave(self, dt);
    }

    /// 칸 목록을 메시지 모양으로.
    fn cells_out(c: Cells) -> (bool, Vec<CellOut>) {
        (c.all, c.cells.into_iter().map(|x| (x.k, x.h, x.mat, x.top_hp, x.tree, u8::from(x.rise))).collect())
    }

    /// `full` 메시지(JS `full`). 바뀐 것 표시를 모두 지운다.
    pub fn full(&mut self) -> FullMsg {
        self.st.grid.take_cells();
        self.st.grid.mark_all();
        let (_, cells) = Self::cells_out(self.st.grid.take_cells());
        self.dirty = Dirty::default();
        let c = self.st.g.c.clone();
        let mut world = world_view(self);
        world.cells = Some(cells);
        FullMsg {
            t: "full",
            tick: self.tick,
            content: self.data.clone(),
            meta: self.meta_msg(),
            world,
            board: self.st.g.board.as_ref().map(|b| b.view(&c)),
            screen: screen_view(self),
            run: run_view(self),
            snap: snap(self),
        }
    }

    /// 바뀐 것만(없으면 `None` — JS `changed`).
    pub fn changed(&mut self) -> Option<ChangedMsg> {
        let d = self.dirty;
        let c = self.st.g.c.clone();
        let mut out = ChangedMsg { t: "changed", world: None, cells: None, cells_all: None, board: None, screen: None, run: None, meta: None };
        let mut any = false;
        if d.world {
            out.world = Some(world_view(self));
            any = true;
        }
        if self.st.grid.has_pending() {
            let (all, cells) = Self::cells_out(self.st.grid.take_cells());
            out.cells = Some(cells);
            out.cells_all = Some(all);
            any = true;
        }
        if d.board {
            out.board = Some(self.st.g.board.as_ref().map(|b| b.view(&c)));
            any = true;
        }
        if d.screen || d.board {
            out.screen = Some(screen_view(self));
            out.run = Some(run_view(self));
            any = true;
        }
        if d.meta {
            out.meta = Some(self.meta_msg());
            any = true;
        }
        self.dirty = Dirty::default();
        any.then_some(out)
    }

    /// `tick` 메시지(JS `tickMsg`) — 쌓인 사건을 꺼낸다.
    pub fn tick_msg(&mut self) -> TickMsg {
        let s = snap(self);
        TickMsg { t: "tick", tick: self.tick, snap: s, events: self.st.g.ev.take().into_iter().map(EvOut).collect() }
    }

    /// 쌓인 사건이 있나.
    pub fn has_events(&self) -> bool {
        !self.st.g.ev.list().is_empty()
    }

    /// 쌓인 사건을 꺼낸다(메시지 모양).
    pub fn take_events(&mut self) -> Vec<EvOut> {
        self.st.g.ev.take().into_iter().map(EvOut).collect()
    }

    /// 저장할 판 밖 값(바뀌었을 때만 — JS `takeSave`). 파일에 쓰는 것은 진입점의 몫이다.
    pub fn take_save(&mut self) -> Option<Meta> {
        if !self.save_dirty {
            return None;
        }
        self.save_dirty = false;
        self.dirty.meta = true;
        Some(self.meta.clone())
    }

    /// 시험 · 장면 도구용: 엔진 안의 값 하나(JS `state`의 경로 — 장면 파일의 `observe: 'state.<경로>'`). 아는 경로만, 모르면 null.
    pub fn debug_state(&self, path: &str) -> Value {
        let run = self.run.as_ref();
        match path {
            "run.night" => run.and_then(|r| r.night.as_ref()).map_or(Value::Null, |n| {
                let waves: Vec<Value> = n.waves.iter().map(|w| serde_json::json!({ "list": w.list, "from": w.from })).collect();
                serde_json::json!({ "waves": waves, "hpMul": n.hp_mul, "boss": n.boss })
            }),
            "run.weak" => run.map_or(Value::Null, |r| Value::Bool(r.weak)),
            "run.relicBonus" => run.map_or(Value::Null, |r| Value::from(r.relic_bonus)),
            "run.phase" => run.map_or(Value::Null, |r| Value::from(r.phase.name())),
            "run.day" => run.map_or(Value::Null, |r| Value::from(r.day)),
            "run.wave" => run.map_or(Value::Null, |r| Value::from(r.wave)),
            "run.found" => run.map_or(Value::Null, |r| Value::from(r.found.clone())),
            "A.list.length" => Value::from(self.st.actors.len()),
            "score.purse" => Value::from(self.st.g.score.purse()),
            "tick" => Value::from(self.tick),
            _ => Value::Null,
        }
    }

    /// 적을 모두 쓰러진 것으로(쓰러짐 처리 없이 — JS 시험 명령의 `killAll`).
    fn kill_all(&mut self) {
        let sides = self.st.g.sides;
        let ids: Vec<ActorId> = self.st.actors.list().iter().filter(|e| self.st.g.units.foe(sides, e.id())).map(|e| e.id()).collect();
        for id in ids {
            if let Some(a) = self.st.actors.get_mut(id) {
                a.set_dead(true);
            }
        }
        if let Some(r) = self.run.as_mut() {
            r.queue.clear();
        }
    }

    /// 시험 · 장면용 명령(뷰의 메뉴에는 없다 — JS `debug`).
    fn debug(&mut self, c: &Value) {
        let op = text(c, "op").unwrap_or("");
        let has_run = self.run.is_some();
        match op {
            "shop" if has_run => {
                self.kill_all();
                if let Some(p) = num(c, "purse") {
                    self.st.g.score.set_purse(p);
                }
                let offers: Vec<Offer> = c.get("offers").filter(|o| truthy(Some(o))).and_then(|o| serde_json::from_value(o.clone()).ok()).unwrap_or_default();
                if let Some(r) = self.run.as_mut() {
                    r.shop_kind = ShopKind::Prep;
                    r.free_left = -1;
                    r.offers = Some(offers);
                    r.phase = Phase::Shop;
                }
                self.dirty.screen = true;
            }
            "gold" => {
                let v = num(c, "v").unwrap_or(f64::NAN);
                self.meta.set_gold(v);
                self.dirty.meta = true;
                self.dirty.screen = true;
            }
            "rep" => {
                let cc = self.st.g.c.clone();
                let p = &mut self.meta.prog;
                if let Some(f) = num(c, "fame") {
                    p.rep.fame = f;
                }
                if let Some(f) = num(c, "infamy") {
                    p.rep.infamy = f;
                }
                crate::progress::refresh(cc.prog(), p);
                self.dirty.meta = true;
                self.dirty.screen = true;
            }
            "break_house" => {
                let cc = self.st.g.c.clone();
                let n = int(c, "n").unwrap_or(-1);
                let houses = cc.world().houses();
                let Some(h) = (n >= 0).then(|| houses.get(n as usize)).flatten() else { return };
                let blame = truthy(c.get("blame"));
                for k in 0..wiz_world::grid::G * wiz_world::grid::G {
                    if wiz_world::grid::house_of(houses, k) == Some(n as usize) && self.st.grid.material(k) == h.mat && self.st.grid.height(k) > 0 {
                        self.st.grid.dmg_col(&mut self.st.g.ev, k, 99.0);
                        if blame {
                            wiz_rules::blame::blame_block(&mut self.st.g, k, h.mat);
                        }
                    }
                }
            }
            "offense" if has_run => {
                self.kill_all();
                start_offense(self);
            }
            "purse" => {
                self.st.g.score.set_purse(num(c, "v").unwrap_or(f64::NAN));
                self.dirty.screen = true;
            }
            "spawn_near" => {
                let Some(p) = self.st.g.player.and_then(|p| self.st.actors.get(p)) else { return };
                let (px, pz) = (p.x(), p.z());
                let n = num(c, "n").filter(|n| *n != 0.0).unwrap_or(1.0);
                let kind = text(c, "kind").unwrap_or("").to_string();
                let mut i = 0.0;
                while i < n {
                    // 틀: 시험 명령의 자리(마법사 옆 2 m, 0.6 m 간격, 1.5 m 앞) — 뷰의 메뉴에 없는 장면용 값
                    let a = spawn_unit(&mut self.st.cx(), &kind, px + 2.0 + i * 0.6, pz + 1.5, None, true);
                    if let Some(hp) = num(c, "hp").filter(|h| *h != 0.0) {
                        if let Some(e) = self.st.actors.get_mut(a) {
                            e.set_max_hp(hp);
                            e.set_hp(hp);
                        }
                    }
                    i += 1.0;
                }
            }
            "spawn" => {
                let kind = text(c, "kind").unwrap_or("").to_string();
                let a = spawn_unit(&mut self.st.cx(), &kind, num(c, "x").unwrap_or(f64::NAN), num(c, "z").unwrap_or(f64::NAN), None, true);
                if let Some(hp) = num(c, "hp").filter(|h| *h != 0.0) {
                    if let Some(e) = self.st.actors.get_mut(a) {
                        e.set_max_hp(hp);
                        e.set_hp(hp);
                    }
                }
                if let Some(b) = num(c, "burn").filter(|b| *b != 0.0) {
                    let dps = num(c, "dps").filter(|d| *d != 0.0).unwrap_or(self.st.g.c.burn().dps);
                    self.st.g.units.set_burn_only(a, b, dps);
                }
                if let Some(s) = num(c, "slow").filter(|s| *s != 0.0) {
                    if let Some(e) = self.st.actors.get_mut(a) {
                        e.set_slow(s);
                    }
                }
                if truthy(c.get("collide")) {
                    if let Some(e) = self.st.actors.get_mut(a) {
                        collide(&self.st.grid, e);
                    }
                }
            }
            "night_end" if !self.in_phase(Phase::Fight) => {}
            "night_end" => {
                self.kill_all();
                if let Some(r) = self.run.as_mut() {
                    r.wave = r.night.as_ref().map_or(0, |n| n.waves.len() as i64) - 1;
                }
                night_end(self);
            }
            "hand_to_bag" => {
                if let Some(b) = self.st.g.board.as_mut() {
                    b.hand_to_bag();
                }
                self.dirty.board = true;
            }
            "kill_enemies" => {
                let sides = self.st.g.sides;
                let ids: Vec<ActorId> = self.st.actors.list().iter().filter(|e| self.st.g.units.foe(sides, e.id())).map(|e| e.id()).collect();
                let pl = self.st.g.player;
                for id in ids {
                    if let Some(e) = self.st.actors.get_mut(id) {
                        e.set_grow(1.0);
                    }
                    hurt(&mut self.st.cx(), id, 9999.0, pl, 0.0, 0.0, Some(&HitInfo::of("fire")));
                }
            }
            "place" => {
                let cc = self.st.g.c.clone();
                let Some(ty) = text(c, "type").and_then(PieceType::of) else { return };
                let Some(b) = self.st.g.board.as_mut() else { return };
                b.hold_new(ty, text(c, "key").unwrap_or(""));
                b.set_hand(num(c, "lv").filter(|v| *v != 0.0).unwrap_or(1.0) as u32, num(c, "rot").unwrap_or(0.0) as u32);
                if b.place(&cc, int(c, "x").unwrap_or(i64::MIN) as i32, int(c, "y").unwrap_or(i64::MIN) as i32).is_none() {
                    b.drop_hand();
                    self.emit(Ev::Notice(Notice::of("no_fit")));
                }
                sync_board(&mut self.st.g);
                self.dirty.board = true;
            }
            "world" if has_run => new_world(
                self,
                match text(c, "kind") {
                    Some("den") => WorldKind::Den,
                    Some("raze") => WorldKind::Raze,
                    _ => WorldKind::Village,
                },
            ),
            _ => self.emit(Ev::Notice(Notice { op: Some(op.to_string()), ..Notice::of("debug_unknown") })),
        }
    }
}
