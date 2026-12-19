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
    /// 부수러 간 마을의 사람(마을 사람 · 경비 — 마법사를 위협으로 본다).
    Town,
}

impl Team {
    /// 메시지의 이름.
    pub fn name(self) -> &'static str {
        match self {
            Team::Player => "player",
            Team::Enemy => "enemy",
            Team::Ally => "ally",
            Team::Town => "town",
        }
    }
    /// 사람인가(쓰러뜨리면 악명 — 짐승 · 굴은 아님, JS `isPerson`).
    pub fn person(self) -> bool {
        matches!(self, Team::Ally | Team::Town)
    }
}

/// 관계표(JS `SIDES` — PROGRESSION.md §8 ③-2 B): 세계마다 「누가 누구를 위협으로 보나」.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default, serde::Serialize, serde::Deserialize)]
pub enum Sides {
    /// 짐승이 마을을 친다(지키기 의뢰 · 원흉 치기).
    #[default]
    Wild,
    /// 마법사가 마을을 친다(부수기 의뢰).
    Raze,
}

impl Sides {
    /// 메시지 · 저장의 이름.
    pub fn name(self) -> &'static str {
        match self {
            Sides::Wild => "wild",
            Sides::Raze => "raze",
        }
    }
    /// `a` 편이 `b` 편을 위협으로 보나.
    pub fn sees(self, a: Team, b: Team) -> bool {
        use Team::*;
        match self {
            Sides::Wild => matches!((a, b), (Player, Enemy) | (Ally, Enemy) | (Enemy, Player) | (Enemy, Ally)),
            Sides::Raze => matches!((a, b), (Player, Town) | (Ally, Town) | (Town, Player) | (Town, Ally)),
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
    /// 이번 조우의 우두머리로 삼는다.
    pub fn mark_boss(&mut self) {
        self.boss = true;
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
    /// 배치할 때 검증한 주민 행동 지시를 저장한다.
    pub fn assign_directive(&mut self, id: ActorId, order: String) {
        if let Some(m) = self.mind_mut(id) {
            m.directive = Some(order);
        }
    }
    /// 출현 타이머를 정한다.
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
    /// 전투가 끝나도 기질과 능력은 같은 인물에게 남는다.
    pub fn rest(&mut self, id: ActorId) {
        if let Some(r) = self.map.get_mut(&id) {
            r.unit.dest = None;
            r.unit.cast_t = 0.0;
            r.status = Status::default();
            r.mind.rest();
        }
    }
    /// 개체 목록에 없는 줄을 지운다(치운 개체).
    pub fn prune(&mut self, actors: &Actors) {
        self.map.retain(|id, _| actors.get(*id).is_some());
    }
    /// 편(표에 없으면 없음).
    pub fn team_of(&self, id: ActorId) -> Option<Team> {
        self.get(id).map(|u| u.team)
    }
    /// `a`가 `b`를 위협으로 보나(JS `hostile`).
    pub fn hostile(&self, sides: Sides, a: ActorId, b: ActorId) -> bool {
        match (self.team_of(a), self.team_of(b)) {
            (Some(x), Some(y)) => sides.sees(x, y),
            _ => false,
        }
    }
    /// 마법사에게 맞서는 쪽인가(JS `foe`).
    pub fn foe(&self, sides: Sides, id: ActorId) -> bool {
        self.team_of(id).is_some_and(|t| sides.sees(Team::Player, t))
    }
    /// 사람인가(JS `isPerson`).
    pub fn is_person(&self, id: ActorId) -> bool {
        self.team_of(id).is_some_and(Team::person)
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
    spawn_unit_on(cx, kind, x, z, hp, instant, None)
}

/// [`spawn_unit`]에 편을 정해 세운다(JS `spawnUnit(…, side)` — 부수러 간 마을의 사람은 `Town`).
#[allow(clippy::too_many_arguments)] // JS `spawnUnit(G, kind, x, z, hp, instant, side)`와 같은 인자.
pub fn spawn_unit_on<E: Sink>(cx: &mut Cx<'_, E>, kind: &str, x: f64, z: f64, hp: Option<f64>, instant: bool, side: Option<Team>) -> ActorId {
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
        let team = side.unwrap_or(d.team);
        let enemy = team == Team::Enemy;
        let max_hp = d.hp * (if town { u.town_mul } else { 1.0 }) * (if enemy { u.enemy_hp_mul } else { 1.0 });
        let speed = d.speed * (if enemy { roll(&mut g.rand, ru.enemy_speed) } else { 1.0 });
        let mut unit =
            Unit { team, ai: Some(d.ai), speed, atk: d.atk, range: d.range, gold: d.gold, boss: d.boss, courage: 0.0, walk: 0.0, cast_t: 0.0, dest: None };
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
    actors.list().iter().filter(|e| !e.dead() && units.is_villager(e.id()) && units.team_of(e.id()) == Some(Team::Ally)).count()
}
