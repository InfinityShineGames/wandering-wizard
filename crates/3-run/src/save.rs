//! 판 안 저장 — 저장 자리에서 엔진 데이터 전부를 모은다(docs/SAVE.md). JS `engine/3-run/save.js`의 짝.
//!
//! 모듈마다 자기 데이터의 저장 모양을 내고(칸 세계 [`GridSave`] · 길찾기 [`PathSave`] · 판 [`BoardSave`], 나머지는 serde로 그대로),
//! 여기서는 묶기만 한다. 저장의 모양은 `{ v, engine, summary, state }`이고, `state`의 안은 이 엔진만 읽는다(`engine: "rust"`).

use crate::game::{Game, Timer, WorldInfo};
use crate::mission::Run;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use wiz_base::rand::Rand;
use wiz_rules::board::{Board, BoardSave};
use wiz_rules::control::Control;
use wiz_rules::relics::Relics;
use wiz_rules::score::Score;
use wiz_rules::spells::Wiz;
use wiz_rules::status::Later;
use wiz_rules::units::{UnitMods, Units};
use wiz_rules::Flying;
use wiz_world::actors::{ActorId, Actors};
use wiz_world::grid::GridSave;
use wiz_world::path::PathSave;

/// 저장 모양의 판.
pub const SAVE_V: u32 = 1;
/// 이 엔진의 이름(다른 엔진의 저장은 읽지 않는다).
pub const SAVE_ENGINE: &str = "rust";

/// 로비의 이어하기 버튼에 쓰는 요약(JS `summaryOf` — 메시지 `meta.saved`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Summary {
    /// 의뢰 이름표.
    pub mi: String,
    /// 의뢰 이름.
    pub name: String,
    /// 날짜.
    pub day: u32,
    /// 의뢰의 기한(날).
    pub days: f64,
    /// 방식(`defense` | `offense`).
    pub mode: String,
    /// 화면 단계.
    pub phase: String,
    /// 웨이브 번호(-1: 아직).
    pub wave: i64,
}

impl Summary {
    /// 런의 요약.
    fn of(run: &Run) -> Summary {
        Summary {
            mi: run.mi.clone(),
            name: run.m.name.clone(),
            day: run.day,
            days: run.m.days,
            mode: run.mode.name().to_string(),
            phase: run.phase.name().to_string(),
            wave: run.wave,
        }
    }
}

/// 엔진 데이터 전부(JS `snapshot`의 `state`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub(crate) struct SaveState {
    /// 틱 번호.
    tick: u64,
    /// 씨앗 난수.
    rand: Rand,
    /// 세계의 종류와 번호.
    world: WorldInfo,
    /// 런 번호.
    run_serial: u64,
    /// 마법사가 쓰러진 뒤 남은 시간.
    wiz_down: f64,
    /// 칸 세계.
    grid: GridSave,
    /// 개체들.
    actors: Actors,
    /// 개체마다의 규칙 데이터(JS는 개체에 붙어 있어 `actors`에 들어간다).
    units: Units,
    /// 날아가는 것들.
    missiles: Flying,
    /// 길찾기(도망 지도).
    path: PathSave,
    /// 마법사.
    player: Option<ActorId>,
    /// 런.
    run: Run,
    /// 판.
    board: BoardSave,
    /// 유물.
    relics: Relics,
    /// 판 안 셈.
    score: Score,
    /// 마법사 자원.
    wiz: Wiz,
    /// 이번 판의 개체 보정.
    unit: UnitMods,
    /// 조작 상태.
    ctl: Control,
    /// 나중에 일어날 일(게임 시간).
    later: Later,
    /// 늦게 일어날 일(현실 시간).
    timers: Vec<(f64, Timer)>,
    /// 이번 싸움에서 해친 것.
    blame: Option<wiz_rules::blame::Blame>,
    /// 관계표.
    sides: wiz_rules::units::Sides,
    /// 굴인가.
    den: bool,
    /// 의뢰의 진행(세계 시계 · 마을 · 계획 — 판 안 저장이 기준).
    prog: crate::progress::PState,
}

/// 저장 하나(JS `{ v, engine, summary, state }`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub(crate) struct RunSave {
    /// 모양의 판.
    v: u32,
    /// 엔진 이름.
    engine: String,
    /// 요약.
    pub(crate) summary: Summary,
    /// 엔진 데이터.
    state: SaveState,
}

impl RunSave {
    /// 진입점이 넘긴 값을 읽는다 — 이 엔진 · 이 판의 저장이고 의뢰가 내용 데이터에 있을 때만(JS `validSave`).
    pub(crate) fn read(g: &Game, v: &Value) -> Option<RunSave> {
        let s: RunSave = serde_json::from_value(v.clone()).ok()?;
        (s.v == SAVE_V && s.engine == SAVE_ENGINE && g.st.g.c.prog().request(&s.state.run.mi).is_some()).then_some(s)
    }

    /// 진입점에 넘길 값.
    pub(crate) fn to_value(&self) -> Value {
        serde_json::to_value(self).unwrap_or(Value::Null)
    }
}

/// 저장할 값(런이 있을 때만 — JS `snapshot`).
pub(crate) fn snapshot(g: &Game) -> Option<RunSave> {
    let run = g.run.as_ref()?;
    let st = &g.st;
    Some(RunSave {
        v: SAVE_V,
        engine: SAVE_ENGINE.to_string(),
        summary: Summary::of(run),
        state: SaveState {
            tick: g.tick,
            rand: st.g.rand.clone(),
            world: g.world,
            run_serial: g.run_serial,
            wiz_down: st.g.wiz_down,
            grid: st.grid.save(),
            actors: st.actors.clone(),
            units: st.g.units.clone(),
            missiles: st.missiles.clone(),
            path: st.path.save(),
            player: st.g.player,
            run: run.clone(),
            board: st.g.board.as_ref()?.save(),
            relics: st.g.relics.clone(),
            score: st.g.score.clone(),
            wiz: st.g.wiz.clone(),
            unit: st.g.unit,
            ctl: st.g.ctl.clone(),
            later: st.g.later.clone(),
            timers: g.timers.clone(),
            blame: st.g.blame.clone(),
            sides: st.g.sides,
            den: st.g.den,
            prog: g.meta.prog.clone(),
        },
    })
}

/// 새로 접속한 로비에서 저장한 마을의 지형과 주민을 꺼낸다. 전투 상태와 난수는 이어하기 때 복원한다.
pub(crate) fn preview_village(g: &mut Game) {
    let Some(save) = &g.saved else { return };
    let st = &save.state;
    if st.world.kind != "village" || st.prog.at != g.meta.prog.at || st.player.is_none() || !g.st.grid.load(&st.grid) {
        return;
    }
    g.st.actors = st.actors.clone();
    g.st.g.units = st.units.clone();
    g.st.g.player = st.player;
    g.st.g.unit = st.unit;
    g.world = st.world;
    g.dirty.world = true;
}

/// 저장한 판을 엔진에 되살린다(로비에서만 부른다 — JS `restore`). 세계 · 판 · 화면을 통째로 다시 보내게 표시한다.
/// 저장이 이 엔진의 모양과 맞지 않으면(칸 수 · 의뢰) 거짓이고 아무것도 바꾸지 않는다.
pub(crate) fn restore(g: &mut Game, s: &RunSave) -> bool {
    let st = &s.state;
    let c = g.st.g.c.clone();
    if c.prog().request(&st.run.mi).is_none() {
        return false;
    }
    let mut path = g.st.path.clone();
    if !path.load(&st.path) || !g.st.grid.load(&st.grid) {
        return false;
    }
    g.st.path = path;
    let run = st.run.clone();
    g.tick = st.tick;
    g.st.g.rand = st.rand.clone();
    g.world = st.world;
    g.run_serial = st.run_serial;
    g.st.g.wiz_down = st.wiz_down;
    g.st.actors = st.actors.clone();
    g.st.g.units = st.units.clone();
    g.st.missiles = st.missiles.clone();
    g.st.g.player = st.player;
    g.st.g.board = Some(Board::load(&c, &st.board, run.open));
    g.run = Some(run);
    g.st.g.relics = st.relics.clone();
    g.st.g.score = st.score.clone();
    g.st.g.wiz = st.wiz.clone();
    g.st.g.unit = st.unit;
    g.st.g.ctl = st.ctl.clone();
    g.st.g.later = st.later.clone();
    g.timers = st.timers.clone();
    g.st.g.blame = st.blame.clone();
    g.st.g.sides = st.sides;
    g.st.g.den = st.den;
    g.meta.prog = st.prog.clone();
    g.st.g.in_run = true;
    g.user_pause = false;
    g.departing = None;
    g.run_dirty = false;
    g.dirty = crate::game::Dirty { world: true, screen: true, board: true, meta: true };
    true
}

#[cfg(test)]
#[path = "save_tests.rs"]
mod tests;
