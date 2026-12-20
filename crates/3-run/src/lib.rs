//! 3층(진행) — 밤 · 낮 · 상점 · 의뢰 · 판 밖 · 단계와 엔진 입구(docs/ARCHITECTURE.md 3 · 4절). JS `engine/3-run/*`와 같은 동작이다.
//!
//! - [`game`] 엔진 입구 [`Game`]: command(메뉴) · control(싸움 중 조작 상태) · 틱을 받고 full · changed · tick 메시지를 낸다
//! - [`night`] 세계 짓기(마을 · 굴), 웨이브 · 출현 · 밤의 끝
//! - [`day`] 결과 화면(유물 후보 · 다음 밤 미리보기 · 활동), 활동(오펜스 · 연구 · 훈련 · 휴식), 준비, 장비
//! - [`shop`] 웨이브 상점 · 연구 · 준비, 새로고침 · 합치기 · 가방
//! - [`mission`] 의뢰(런) 시작 · 끝 · 보상, 런의 상태
//! - [`meta`] 판 밖(금화 · 강화 · 해금 · 장비 · 장착) — 저장할 모양(serde)만. 파일에 쓰는 것은 4-server
//! - [`save`] 판 안 저장(docs/SAVE.md) — 저장 자리의 엔진 데이터 전부, 이어하기
//! - [`view`] 메시지의 모양(JSON — 칸 이름 · 모양은 JS가 내는 것과 같다)
//!
//! 이 크레이트는 아래 세 층에만 기대고, OS 시계 · 전역 난수 · 파일을 쓰지 않는다. 시간은 진입점이 미는 틱과 현실 시간 `dt`로만 들어온다.

pub mod day;
mod encounter;
mod field;
pub mod game;
mod journey;
pub mod meta;
pub mod mission;
pub mod night;
mod outing;
pub mod progress;
pub mod quest;
mod roam;
pub mod save;
pub mod shop;
mod story;
pub mod view;
mod weave;
mod world;

use serde::Serialize;
use wiz_rules::board::PieceType;
use wiz_rules::Ev;
use wiz_world::WorldEvent;

pub use game::Game;

/// 3층만 내는 사건(JS `emit(G.E, …)` — 이름 · 칸은 JS와 같다).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "t", rename_all = "snake_case")]
pub enum RunOnly {
    /// 밤을 지켜 결과 화면.
    DayEnd {
        /// 날짜.
        day: u32,
    },
    /// 유물을 받음.
    RelicTaken {
        /// 유물 이름.
        id: String,
    },
    /// 장비를 얻음.
    Found {
        /// 장비 이름.
        id: String,
    },
    /// 유물이 웨이브 끝에 준 금화.
    Interest {
        /// 금화.
        v: f64,
    },
    /// 판을 여는 화면.
    OpenBoard,
    /// 같은 조각을 사서 합침.
    Merged {
        /// 종류.
        #[serde(rename = "type")]
        ty: PieceType,
        /// 이름.
        key: String,
        /// 합친 뒤 단계.
        lv: u32,
    },
    /// 조각을 삼.
    Bought {
        /// 종류.
        #[serde(rename = "type")]
        ty: PieceType,
        /// 이름.
        key: String,
    },
    /// 조각을 놓음.
    Placed {
        /// 조각 번호.
        uid: u32,
    },
    /// 의뢰 시작.
    RunStart {
        /// 의뢰 이름표.
        mission: String,
    },
    /// 상점 마을에서 삼(룬 · 젬 · 마법서 · 장비 — JS `bought`).
    #[serde(rename = "bought")]
    BoughtItem {
        /// 종류.
        #[serde(rename = "type")]
        ty: String,
        /// 이름.
        key: String,
    },
    /// 길 위의 사건을 마침.
    RoadStop {
        /// 이름.
        name: String,
        /// 결과.
        desc: String,
    },
    /// 다른 장소로 감.
    Traveled {
        /// 간 곳.
        to: String,
        /// 쓴 칸 수.
        slots: f64,
    },
    /// 마법을 배움 · 숙련이 오름.
    Learned {
        /// 마법.
        spell: String,
        /// 숙련.
        mastery: f64,
    },
    /// 마을 혼자 싸움.
    Alone {
        /// 공격.
        attack: f64,
        /// 방어.
        defense: f64,
        /// 쓰러진 마을 사람.
        lost: f64,
        /// 무너진 목책.
        broken: f64,
    },
    /// 싸움에서 마법사 손으로 해친 것 · 살린 마을 사람.
    Blame {
        /// 탄 집.
        houses: f64,
        /// 쓰러진 사람.
        people: f64,
        /// 살린 마을 사람.
        saved: f64,
    },
    /// 마법사가 싸운 싸움이 끝남.
    FightOver {
        /// 쓰러진 마을 사람.
        lost: f64,
    },
    /// 의뢰 끝.
    RunEnd {
        /// 완료인가.
        win: bool,
    },
    /// 판 밖 강화 · 해금을 삼.
    MetaBought {
        /// 이름.
        id: String,
    },
}

/// 엔진의 사건 하나 — 2층(과 1층) 사건 또는 3층 사건. JSON은 `{ t, … }`(틱 번호는 메시지에서 붙인다).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(untagged)]
pub enum RunEv {
    /// 2층 · 1층.
    Rules(Ev),
    /// 3층.
    Run(RunOnly),
}

impl From<Ev> for RunEv {
    fn from(e: Ev) -> RunEv {
        RunEv::Rules(e)
    }
}

impl From<WorldEvent> for RunEv {
    fn from(e: WorldEvent) -> RunEv {
        RunEv::Rules(Ev::from(e))
    }
}

impl From<RunOnly> for RunEv {
    fn from(e: RunOnly) -> RunEv {
        RunEv::Run(e)
    }
}
