//! 개체 세우기 — 내용 데이터(enemies · allies)와 이번 판의 보정([`UnitMods`])으로 개체를 만든다. JS `engine/2-rules/units.js`.
//!
//! 몸(자리 · 움직임 · 체력)은 1층 [`wiz_world::actors`]가, 규칙의 칸(편 · 판단 · 상태 …)은 이 모듈의 [`Units`] 표가 개체 번호로 든다
//! (JS는 한 객체에 모두 붙인다). 표의 한 줄은 [`Unit`](이 모듈) · [`Mind`](판단 — [`crate::ai`]) · [`Status`](상태 — [`crate::status`]).

use crate::ai::Mind;
use crate::content::AiKind;
use crate::status::Status;
use crate::{Cx, Ev, Sink};
use std::collections::BTreeMap;
use std::f64::consts::PI;
use wiz_base::data::rules::roll;
use wiz_world::actors::{collide, Actor, ActorBase, ActorId, Actors};
use wiz_world::grid::WM;

/// 마법사의 종류 이름(JS `PLAYER`).
pub const PLAYER: &str = "wizard";

// 개체 세우기의 수치는 data/rules.json `wizard` · `units`(JS `spawnUnit`과 같은 칸).

/// 편.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub enum Team {
    /// 마법사.
    Player,
    /// 적.
    Enemy,
    /// 동료(마을 사람 포함).
    Ally,
}

impl Team {
    /// 메시지의 이름.
    pub fn name(self) -> &'static str {
        match self {
            Team::Player => "player",
            Team::Enemy => "enemy",
            Team::Ally => "ally",
        }
    }
}

/// 이번 판의 개체 보정(JS `G.unit`) — 3층이 의뢰를 시작할 때와 밤마다 정한다.
#[derive(Debug, Clone, Copy, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct UnitMods {
    /// 마법사 최대 체력.
    pub wiz_max_hp: f64,
    /// 마을 사람(판단 villager) 체력 배율(`units.town_hp` 식).
    pub town_mul: f64,
    /// 적 체력 배율.
    pub enemy_hp_mul: f64,
    /// 의뢰 단계(굴의 새끼 수 식).
    pub lv: f64,
}

impl UnitMods {
    /// 판 밖의 값(JS `createGame`): 강화 0의 최대 체력 · 마을 사람 배율, 적 체력 배율 1, 단계 1(틀).
    pub fn start(s: &crate::content::Start) -> Self {
        UnitMods { wiz_max_hp: s.max_hp, town_mul: s.town_mul, enemy_hp_mul: 1.0, lv: 1.0 }
    }
}

/// 개체 하나의 규칙 값(종류와 판에서 정해짐) — 편 · 판단 종류 · 빠르기 · 공격력 …, 마법사의 시전 몸짓 · 목적지.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Unit {
    /// 편.
    team: Team,
    /// 판단 종류(마법사는 없음).
    ai: Option<AiKind>,
    /// 빠르기.
    speed: f64,
    /// 공격력.
    #[serde(with = "wiz_base::save::fnum")]
    atk: f64,
    /// 사거리.
    range: f64,
    /// 쓰러뜨리면 주는 금화.
    gold: f64,
    /// 보스인가.
    boss: bool,
    /// 용기(마을 사람).
    courage: f64,
    /// 걷는 빠르기(마을 사람).
    walk: f64,
    /// 시전 몸짓이 남은 시간(마법사).
    cast_t: f64,
    /// 누른 목적지(마법사).
    dest: Option<[f64; 2]>,
}

impl Unit {
    /// 편.
    pub fn team(&self) -> Team {
        self.team
    }
    /// 판단 종류.
    pub fn ai(&self) -> Option<AiKind> {
        self.ai
    }
    /// 빠르기.
    pub fn speed(&self) -> f64 {
        self.speed
    }
    /// 공격력.
    pub fn atk(&self) -> f64 {
        self.atk
    }
    /// 사거리.
    pub fn range(&self) -> f64 {
        self.range
    }
    /// 금화.
    pub fn gold(&self) -> f64 {
        self.gold
    }
    /// 보스인가.
    pub fn boss(&self) -> bool {
        self.boss
    }
    /// 용기.
    pub fn courage(&self) -> f64 {
        self.courage
    }
    /// 걷는 빠르기.
    pub fn walk(&self) -> f64 {
        self.walk
    }
    /// 시전 몸짓이 남은 시간.
    pub fn cast_t(&self) -> f64 {
        self.cast_t
    }
    /// 목적지.
    pub fn dest(&self) -> Option<[f64; 2]> {
        self.dest
    }
    /// 마을 사람인가(판단 종류 `villager`).
    pub fn is_villager(&self) -> bool {
        self.ai == Some(AiKind::Villager)
    }
    /// 공격력에 곱한다(동료 단계 — 3층).
    pub fn scale_atk(&mut self, k: f64) {
        self.atk *= k;
    }
    /// 시전 몸짓 시간.
    pub(crate) fn set_cast_t(&mut self, t: f64) {
        self.cast_t = t;
    }
    /// 목적지.
    pub(crate) fn set_dest(&mut self, d: Option<[f64; 2]>) {
        self.dest = d;
    }
}

/// 표의 한 줄.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
struct Rec {
    /// 규칙 값.
    unit: Unit,
    /// 판단 데이터.
    mind: Mind,
    /// 상태(불탐 · 취약).
    status: Status,
}

/// 개체마다의 규칙 데이터 표(개체 번호 → 한 줄). 개체 목록이 번호 차례라 표의 차례도 같다.
#[derive(Debug, Clone, PartialEq, Default, serde::Serialize, serde::Deserialize)]
pub struct Units {
    /// 줄들.
    map: BTreeMap<ActorId, Rec>,
}

impl Units {
    /// 규칙 값.
    pub fn get(&self, id: ActorId) -> Option<&Unit> {
        self.map.get(&id).map(|r| &r.unit)
    }
    /// 규칙 값(바꾸기).
    pub fn get_mut(&mut self, id: ActorId) -> Option<&mut Unit> {
        self.map.get_mut(&id).map(|r| &mut r.unit)
    }
    /// 판단 데이터.
    pub fn mind(&self, id: ActorId) -> Option<&Mind> {
        self.map.get(&id).map(|r| &r.mind)
    }
    /// 판단 데이터(바꾸기 — 판단 모듈의 함수로만).
    pub(crate) fn mind_mut(&mut self, id: ActorId) -> Option<&mut Mind> {
        self.map.get_mut(&id).map(|r| &mut r.mind)
    }
    /// 상태.
    pub fn status(&self, id: ActorId) -> Option<&Status> {
        self.map.get(&id).map(|r| &r.status)
    }
    /// 상태(바꾸기 — 상태 모듈의 함수로만).
    pub(crate) fn status_mut(&mut self, id: ActorId) -> Option<&mut Status> {
        self.map.get_mut(&id).map(|r| &mut r.status)
    }
    /// 굴이 새끼를 내보내기까지의 시간을 정한다(3층이 굴을 세울 때).
    pub fn set_spawn_timer(&mut self, id: ActorId, t: f64) {
        if let Some(m) = self.mind_mut(id) {
            m.set_spawn_timer(t);
        }
    }
    /// 상태를 불탐(시간 · 초당 피해)만 있는 것으로 바꾼다(시험 명령 — JS `a.st = { burn, dps }`).
    pub fn set_burn_only(&mut self, id: ActorId, burn: f64, dps: f64) {
        if let Some(st) = self.status_mut(id) {
            *st = Status::default();
            st.ignite(burn, dps);
        }
    }
    /// 모두 비운다(새 세계 — 개체 목록을 비울 때 함께).
    pub fn clear(&mut self) {
        self.map.clear();
    }
    /// 개체 목록에 없는 줄을 지운다(치운 개체).
    pub fn prune(&mut self, actors: &Actors) {
        self.map.retain(|id, _| actors.get(*id).is_some());
    }
    /// 적인가(JS `isEnemy` — 표에 없으면 거짓).
    pub fn is_enemy(&self, id: ActorId) -> bool {
        self.get(id).is_some_and(|u| u.team == Team::Enemy)
    }
    /// 마을 사람인가.
    pub fn is_villager(&self, id: ActorId) -> bool {
        self.get(id).is_some_and(Unit::is_villager)
    }
}

/// 적인가 — 개체로(JS `isEnemy(e)`).
pub fn is_enemy(units: &Units, e: &Actor) -> bool {
    units.is_enemy(e.id())
}

/// `kind` 개체를 (x, z)에 세운다(JS `spawnUnit`). `hp`가 없으면 가득. `instant`면 바로 다 자란 채로. 번호를 돌려준다. `spawn` 사건.
pub fn spawn_unit<E: Sink>(cx: &mut Cx<'_, E>, kind: &str, x: f64, z: f64, hp: Option<f64>, instant: bool) -> ActorId {
    let g = &mut *cx.g;
    let c = g.c.clone();
    let (ru, rw) = (&c.rules().units, &c.rules().wizard);
    let face = g.rand.next() * PI * 2.0;
    let think = g.rand.next() * ru.think0;
    let grow = if instant { 1.0 } else { 0.0 };
    let u = g.unit;
    let (unit, base) = if kind == PLAYER {
        let unit = Unit {
            team: Team::Player,
            ai: None,
            speed: rw.speed,
            atk: f64::NAN,
            range: 0.0,
            gold: 0.0,
            boss: false,
            courage: 0.0,
            walk: 0.0,
            cast_t: 0.0,
            dest: None,
        };
        (unit, ActorBase { r: rw.r, hp: u.wiz_max_hp, max_hp: u.wiz_max_hp, grow, fixed: false })
    } else {
        let Some(d) = c.unit_def(kind) else {
            // 세울 때 검사가 이름을 보았으므로 생기지 않는다(JS는 여기서 멈춘다).
            return 0;
        };
        let town = d.ai == AiKind::Villager;
        let enemy = d.team == Team::Enemy;
        let max_hp = d.hp * (if town { u.town_mul } else { 1.0 }) * (if enemy { u.enemy_hp_mul } else { 1.0 });
        let speed = d.speed * (if enemy { roll(&mut g.rand, ru.enemy_speed) } else { 1.0 });
        let mut unit = Unit {
            team: d.team,
            ai: Some(d.ai),
            speed,
            atk: d.atk,
            range: d.range,
            gold: d.gold,
            boss: d.boss,
            courage: 0.0,
            walk: 0.0,
            cast_t: 0.0,
            dest: None,
        };
        if town {
            let t = &ru.townsfolk;
            unit.courage = roll(&mut g.rand, t.courage);
            unit.atk = roll(&mut g.rand, t.atk);
            unit.walk = roll(&mut g.rand, t.walk);
        }
        (unit, ActorBase { r: d.r, hp: max_hp, max_hp, grow, fixed: d.fixed })
    };
    let id = cx.actors.add(kind, x, z, &base);
    if let Some(e) = cx.actors.get_mut(id) {
        e.set_face(face);
        if let Some(h) = hp {
            e.set_hp(h);
        }
    }
    cx.g.units.map.insert(id, Rec { unit, mind: Mind::new(think), status: Status::default() });
    cx.g.ev.emit(Ev::Spawn { id, kind: kind.to_string() });
    id
}

/// 동료를 마법사 곁에 부른다(JS `spawnAlly`). `summon` 사건.
pub fn spawn_ally<E: Sink>(cx: &mut Cx<'_, E>, kind: &str) -> ActorId {
    // 틀: 마법사가 없으면(시험) 세계 가운데. 흩는 폭은 data/rules.json units.summon_spread
    let (ax, az) = cx.g.player.and_then(|p| cx.actors.get(p)).map_or((WM / 2.0, WM / 2.0), |p| (p.x(), p.z()));
    let spread = cx.g.c.rules().units.summon_spread;
    let x = ax + (cx.g.rand.next() - 0.5) * spread;
    let z = az + (cx.g.rand.next() - 0.5) * spread;
    let id = spawn_unit(cx, kind, x, z, None, false);
    if let Some(e) = cx.actors.get_mut(id) {
        collide(cx.grid, e);
        let (x, z) = (e.x(), e.z());
        cx.g.ev.emit(Ev::Summon { id, x, z });
    }
    id
}

/// 살아 있는 마을 사람 수(JS `liveTownsfolk`).
pub fn live_townsfolk(actors: &Actors, units: &Units) -> usize {
    actors.list().iter().filter(|e| !e.dead() && units.is_villager(e.id())).count()
}
