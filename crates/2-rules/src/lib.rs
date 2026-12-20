//! 2층(규칙) — 마법 · 상태 · 반응 · 유물 · 판 · 피해 · 판단 · 조작(docs/ARCHITECTURE.md 3절). JS `engine/2-rules/*`와 같은 동작이다.
//!
//! - [`content`] 내용 데이터를 세우고(세울 때 검사) 엔진이 쓰는 모양으로 — 효과 종류의 틀(`wiz_base::data::frame`)마다의 동작
//! - [`units`] 개체 세우기(종류마다의 값 · 이번 판의 보정)와 개체마다의 규칙 데이터 표
//! - [`score`] 판 안 셈(쓰러뜨린 수 · 금화 · 이번 웨이브 · 쌓은 돌)
//! - [`status`] 불탐 틱 피해 · 취약 시간 · 나중에 일어날 일(메아리 폭발)
//! - [`reactions`] 원소 반응 찾기와 적용
//! - [`relics`] 유물 줄(피해 · 얻고 잃을 때 · 웨이브 끝)
//! - [`board`] 몸 회로 + 장비 회로, 조각 놓기 · 흐름 · 마법마다 고침 값
//! - [`hit`] 피해 한 번(반응 → 취약 → 유물 → 마력)과 쓰러짐
//! - [`spells`] 시전(화염구 · 번개 · 서리 · 대지) · 폭발 · 마나
//! - [`ai`] 판단(마을 사람 · 늑대 · 멧돼지 · 궁수 · 기사 · 굴)
//! - [`control`] 조작 상태 → 걷기 · 시전 · 쿨타임 대기 · 대지 이어 쌓기 · 시간 배율
//!
//! 모듈의 데이터는 숨기고 그 모듈의 함수로만 바꾼다. 이 크레이트는 wiz-base(0층) · wiz-world(1층)에만 기대고,
//! OS 시계 · 전역 난수 · 파일을 쓰지 않는다. 난수는 [`Core::rand`] 하나(씨앗 난수)다.

pub mod ai;
pub mod blame;
pub mod board;
pub mod content;
pub mod control;
pub mod hit;
pub mod progress_content;
pub mod reactions;
pub mod relics;
pub mod score;
pub mod spells;
pub mod status;
pub mod units;
pub mod weave;

use serde::Serialize;
use std::rc::Rc;
use wiz_base::events::Events;
use wiz_base::rand::Rand;
use wiz_world::actors::{ActorId, Actors};
use wiz_world::grid::Grid;
use wiz_world::missiles::{MissileId, Missiles};
use wiz_world::path::Path;
use wiz_world::WorldEvent;

pub use content::Content;

/// 알림 사건의 값(JS `emit(E, 'notice', { id, … })`). 알림마다 붙는 값이 달라 모두 있으면 적는다.
#[derive(Debug, Clone, PartialEq, Serialize, Default)]
pub struct Notice {
    /// 알림 이름(뷰가 글로 바꾼다).
    pub id: &'static str,
    /// 날짜(`night`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub day: Option<u32>,
    /// 보스 밤인가(`night`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub boss: Option<bool>,
    /// 웨이브 번호(1부터 — `wave`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub n: Option<i64>,
    /// 나오는 쪽(`wave`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub from: Option<String>,
    /// 종류(`boss`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub kind: Option<String>,
    /// 알림 글 이름들(`den_cleared`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub msg: Option<Vec<&'static str>>,
    /// 모르는 시험 명령(`debug_unknown`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub op: Option<String>,
    /// 일을 넣지 못한 까닭(`cant_assign`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub why: Option<&'static str>,
}

impl Notice {
    /// 값이 없는 알림.
    pub fn of(id: &'static str) -> Notice {
        Notice { id, ..Notice::default() }
    }
}

/// 2층(과 1층)이 내는 사건 — JSON `{ t, tick, … }`의 `t`와 값(틱 번호는 메시지를 만들 때 붙인다). 이름 · 칸은 JS와 같다.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "t", rename_all = "snake_case")]
pub enum Ev {
    /// 개체가 나타남.
    Spawn {
        /// 개체 번호.
        id: ActorId,
        /// 종류.
        kind: String,
    },
    /// 동료를 부름.
    Summon {
        /// 개체 번호.
        id: ActorId,
        /// 자리 x.
        x: f64,
        /// 자리 z.
        z: f64,
    },
    /// 알림.
    Notice(Notice),
    /// 화염구가 날아감.
    Ball {
        /// 날아가는 것 번호.
        id: MissileId,
    },
    /// 화염구가 터짐.
    Explode {
        /// x.
        x: f64,
        /// z.
        z: f64,
        /// 높이.
        y: f64,
        /// 반지름.
        r: f64,
    },
    /// 블록이 갈라짐(폭발이 블록을 부숨).
    Crack {
        /// x.
        x: f64,
        /// z.
        z: f64,
    },
    /// 번개.
    Zap {
        /// 가리킨 x.
        x: f64,
        /// 가리킨 z.
        z: f64,
        /// 마법사 자리.
        from: [f64; 2],
        /// 맞은 것들 [번호, x, z].
        hits: Vec<(ActorId, f64, f64)>,
        /// 아무도 없을 때 땅 높이.
        #[serde(skip_serializing_if = "Option::is_none")]
        h: Option<u8>,
    },
    /// 서리.
    Frost {
        /// x.
        x: f64,
        /// z.
        z: f64,
        /// 반지름.
        r: f64,
    },
    /// 돌 기둥을 세움.
    Raise {
        /// 칸 번호.
        k: usize,
    },
    /// 대지가 벽을 부숨.
    Smash {
        /// 칸 번호.
        k: usize,
    },
    /// 대지 한 번.
    Earth {
        /// `raise` | `break`.
        mode: &'static str,
    },
    /// 마법을 씀(빌드 판 번쩍임).
    Cast {
        /// 마법 이름.
        spell: String,
    },
    /// 맞음(떠오르는 숫자).
    Dmg {
        /// 개체 번호.
        id: ActorId,
        /// x.
        x: f64,
        /// z.
        z: f64,
        /// 피해.
        v: f64,
        /// 반응 · 취약 · 유물이 곱한 몫.
        mul: f64,
        /// `wiz` | `enemy` | `ally`.
        who: &'static str,
        /// 작은 틱 피해(숫자를 띄우지 않음).
        #[serde(skip_serializing_if = "Option::is_none")]
        quiet: Option<u8>,
    },
    /// 원소 반응.
    Reaction {
        /// 반응 이름.
        id: String,
        /// x.
        x: f64,
        /// z.
        z: f64,
    },
    /// 유물이 걸림.
    Relic {
        /// 유물 이름.
        id: String,
        /// 더한 값.
        #[serde(skip_serializing_if = "Option::is_none")]
        add: Option<f64>,
        /// 곱한 값.
        #[serde(skip_serializing_if = "Option::is_none")]
        mul: Option<f64>,
    },
    /// 폭발 반응.
    Blast {
        /// x.
        x: f64,
        /// z.
        z: f64,
        /// 반지름.
        #[serde(skip_serializing_if = "Option::is_none")]
        r: Option<f64>,
        /// 반응 이름.
        id: String,
    },
    /// 쓰러짐.
    Die {
        /// 개체 번호.
        id: ActorId,
        /// x.
        x: f64,
        /// z.
        z: f64,
        /// 종류.
        kind: String,
    },
    /// 공격(누가 누구를 어떻게).
    Attack {
        /// 공격한 개체.
        id: ActorId,
        /// 대상.
        tgt: ActorId,
        /// 대상 x.
        x: f64,
        /// 대상 z.
        z: f64,
        /// `swing` | `bite` | `gore` | `shoot`.
        style: &'static str,
        /// 쏜 화살 번호.
        #[serde(skip_serializing_if = "Option::is_none")]
        arrow: Option<MissileId>,
    },
    /// 돌진이 벽에 부딪힘.
    Ram {
        /// 개체 번호.
        id: ActorId,
        /// x.
        x: f64,
        /// z.
        z: f64,
    },
    /// 블록이 부서짐(1층).
    Break {
        /// 칸 번호.
        k: usize,
        /// 재질.
        mat: u8,
        /// 부서진 수.
        n: u32,
        /// 남은 높이.
        h: u8,
    },
    /// 나무가 쓰러짐(1층).
    TreeFall {
        /// 칸 번호.
        k: usize,
    },
    /// 나무가 맞음(1층).
    TreeHit {
        /// 칸 번호.
        k: usize,
    },
    /// 쓰러진 개체가 사라짐(1층).
    Vanish {
        /// 개체 번호.
        id: ActorId,
        /// x.
        x: f64,
        /// z.
        z: f64,
    },
}

impl From<WorldEvent> for Ev {
    fn from(e: WorldEvent) -> Ev {
        match e {
            WorldEvent::Break { k, mat, n, h } => Ev::Break { k, mat, n, h },
            WorldEvent::TreeFall { k } => Ev::TreeFall { k },
            WorldEvent::TreeHit { k } => Ev::TreeHit { k },
            WorldEvent::Vanish { id, x, z } => Ev::Vanish { id, x, z },
        }
    }
}

/// 사건 줄의 종류가 받아야 하는 것 — 2층 사건과 1층 사건(위층은 자기 사건 타입에 둘 다 `From`을 붙인다).
pub trait Sink: From<Ev> + From<WorldEvent> {}
impl<T: From<Ev> + From<WorldEvent>> Sink for T {}

/// 화살이 맞을 때의 값 — 공격력과 쏜 개체.
#[derive(Debug, Clone, Copy, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct ArrowHit {
    /// 공격력.
    pub atk: f64,
    /// 쏜 개체.
    pub src: ActorId,
}

/// 날아가는 것들 — 화염구는 마법 수치, 화살은 [`ArrowHit`]를 붙인다.
pub type Flying = Missiles<spells::SpellP, ArrowHit>;

/// 규칙의 상태(JS `G`에서 2층이 쓰는 칸) 가운데 세계(칸 · 개체 · 날아가는 것 · 길찾기)를 뺀 것. 칸마다 그 모듈의 객체다.
#[derive(Debug)]
pub struct Core<E> {
    /// 내용 데이터(세운 뒤 바뀌지 않음).
    pub c: Rc<Content>,
    /// 씨앗 난수(엔진의 유일한 난수).
    pub rand: Rand,
    /// 사건 줄.
    pub ev: Events<E>,
    /// 마법사(없으면 판 밖).
    pub player: Option<ActorId>,
    /// 개체마다의 규칙 데이터.
    pub units: units::Units,
    /// 이번 판의 개체 보정.
    pub unit: units::UnitMods,
    /// 조작 상태.
    pub ctl: control::Control,
    /// 판(판 밖이면 없음).
    pub board: Option<board::Board>,
    /// 유물 줄.
    pub relics: relics::Relics,
    /// 판 안 셈.
    pub score: score::Score,
    /// 마법사 자원.
    pub wiz: spells::Wiz,
    /// 나중에 일어날 일.
    pub later: status::Later,
    /// 의뢰 중인가(JS `inRun`).
    pub in_run: bool,
    /// 마법사가 쓰러진 뒤 의뢰가 끝나기까지 남은 시간(0이면 없음 — 3층이 센다).
    pub wiz_down: f64,
    /// 지금 세계의 관계표(JS `G.world.sides`).
    pub sides: units::Sides,
    /// 이번 싸움에서 마법사 손으로 해친 것(JS `G.blame` — 싸움 밖이면 없음).
    pub blame: Option<blame::Blame>,
    /// 지금 세계가 굴인가(굴에는 집이 없다 — 해친 집을 세지 않는다).
    pub den: bool,
}

/// 규칙의 상태 전체 — 세계 + [`Core`]. 피해 · 폭발처럼 날아가는 것을 밀다가 부르는 규칙은 [`Cx`]로 받는다.
#[derive(Debug)]
pub struct State<E> {
    /// 칸 세계.
    pub grid: Grid,
    /// 개체들.
    pub actors: Actors,
    /// 날아가는 것들.
    pub missiles: Flying,
    /// 길찾기 작업 공간.
    pub path: Path,
    /// 나머지.
    pub g: Core<E>,
}

/// 칸 세계 · 개체 · 나머지를 함께 빌린 것 — 날아가는 것을 미는 동안(맞음 함수 안)에도 부를 수 있는 규칙이 받는다.
#[derive(Debug)]
pub struct Cx<'a, E> {
    /// 칸 세계.
    pub grid: &'a mut Grid,
    /// 개체들.
    pub actors: &'a mut Actors,
    /// 나머지.
    pub g: &'a mut Core<E>,
}

impl<E> State<E> {
    /// 새 상태(JS `createGame`의 규칙 칸들, 판 밖). 마법사 자원 · 개체 보정은 판 밖의 값(모든 강화를 0으로 계산한 것 — [`Content::start`]).
    pub fn new(c: Rc<Content>, seed: u32) -> State<E> {
        let grid = Grid::new(c.world());
        let s = c.start();
        State {
            grid,
            actors: Actors::new(),
            missiles: Missiles::new(),
            path: Path::new(),
            g: Core {
                c,
                rand: Rand::new(seed),
                ev: Events::new(),
                player: None,
                units: units::Units::default(),
                unit: units::UnitMods::start(&s),
                ctl: control::Control::new(),
                board: None,
                relics: relics::Relics::default(),
                score: score::Score::default(),
                wiz: spells::Wiz::new(spells::WizStats { max_mana: s.max_mana, regen: s.regen, power: s.power }),
                later: status::Later::default(),
                in_run: false,
                wiz_down: 0.0,
                sides: units::Sides::Wild,
                blame: None,
                den: false,
            },
        }
    }

    /// 칸 세계 · 개체 · 나머지를 함께 빌린다.
    pub fn cx(&mut self) -> Cx<'_, E> {
        Cx { grid: &mut self.grid, actors: &mut self.actors, g: &mut self.g }
    }
}

/// JS 수의 참거짓(0 · NaN이 아니면 참).
pub(crate) fn truthy(v: f64) -> bool {
    v != 0.0 && !v.is_nan()
}

/// JS `v || d` — `v`가 0 · NaN이면 `d`.
pub(crate) fn or(v: f64, d: f64) -> f64 {
    if truthy(v) {
        v
    } else {
        d
    }
}
