//! 메시지의 모양 — full · changed · tick(docs/ARCHITECTURE.md 4절). 칸 이름 · 모양은 JS `engine/3-run/game.js`가 내는 것과 같다
//! (같은 뷰가 둘 다 받는다). 수의 글자 모양(3과 3.0)만 다를 수 있다 — JSON의 수로는 같다.

use crate::game::Game;
use crate::mission::{AllyRun, Over, Phase};
use crate::shop::{offer_list, OfferItem};
use crate::RunEv;
use serde::ser::{Error as _, SerializeMap, Serializer};
use serde::Serialize;
use serde_json::Value;
use wiz_base::events::Event;
use wiz_base::math::round;
use wiz_rules::board::{BoardView, Keyed, PieceType};
use wiz_rules::content::Stats;
use wiz_rules::units::Team;
use wiz_world::actors::Actor;

/// 수를 소수 셋째 자리로(JS `round(v, 3)`).
pub fn r3(v: f64) -> f64 {
    round(v * 1000.0) / 1000.0 // 틀: 메시지에 싣는 소수 자리
}

/// 훈련 후보 하나(JS `{ kind: 'spell' | 'ally' | 'mana', … }`).
#[derive(Debug, Clone, PartialEq, Serialize, serde::Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum Card {
    /// 마법 다음 단계.
    Spell {
        /// 마법.
        id: String,
        /// 다음 단계.
        lv: u32,
        /// 지금 능력치.
        from: Stats,
        /// 다음 능력치.
        to: Stats,
    },
    /// 동료 다음 단계.
    Ally {
        /// 동료 종류.
        id: String,
        /// 다음 단계.
        lv: u32,
        /// 오르는 몫(%).
        pct: f64,
    },
    /// 마나 단련.
    Mana {
        /// 더하는 최대 마나.
        v: f64,
    },
}

/// 다음 밤 미리보기(JS `nightPreview`).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct NightPreview {
    /// 날짜.
    pub day: u32,
    /// 웨이브 수.
    pub waves: usize,
    /// [적, 수].
    pub totals: Vec<(String, f64)>,
    /// 우두머리가 나오나.
    pub boss: bool,
    /// 마지막 밤인가.
    pub last: bool,
}

/// 움직이는 것 하나(JS `actorView`).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActorView {
    /// 번호.
    pub id: u32,
    /// 종류.
    pub kind: String,
    /// 편.
    pub team: &'static str,
    /// x.
    pub x: f64,
    /// z.
    pub z: f64,
    /// 바라봄.
    pub face: f64,
    /// 걷는 빠르기.
    pub mv: f64,
    /// 체력.
    pub hp: f64,
    /// 최대 체력.
    pub maxhp: f64,
    /// 나타난 정도.
    pub grow: f64,
    /// 쓰러짐.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dead: Option<u8>,
    /// 쓰러진 뒤 시간.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dead_t: Option<f64>,
    /// 머리 위 글.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub label: Option<&'static str>,
    /// 보스.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub boss: Option<u8>,
    /// 불탐.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub burn: Option<u8>,
    /// 느림.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub slow: Option<u8>,
    /// 마법사.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub wiz: Option<u8>,
    /// 목적지.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dest: Option<[f64; 2]>,
    /// 시전 몸짓.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cast_t: Option<f64>,
}

/// 개체 하나의 메시지 모양.
pub fn actor_view(g: &Game, e: &Actor) -> ActorView {
    let id = e.id();
    let u = g.st.g.units.get(id);
    let me = Some(id) == g.st.g.player;
    let unit = u.filter(|_| me);
    ActorView {
        id,
        kind: e.kind().to_string(),
        team: u.map_or(Team::Ally, |u| u.team()).name(),
        x: r3(e.x()),
        z: r3(e.z()),
        face: r3(e.face()),
        mv: r3(e.mv()),
        hp: r3(e.hp()),
        maxhp: r3(e.max_hp()),
        grow: r3(e.grow()),
        dead: e.dead().then_some(1),
        dead_t: e.dead().then(|| r3(e.dead_t())),
        label: g.st.g.units.mind(id).map(|m| m.label()).filter(|l| !l.is_empty()),
        boss: u.is_some_and(|u| u.boss()).then_some(1),
        burn: g.st.g.units.status(id).is_some_and(|s| s.burning()).then_some(1),
        slow: (e.slow() > 0.0).then_some(1),
        wiz: me.then_some(1),
        dest: unit.and_then(|u| u.dest()).map(|[x, z]| [r3(x), r3(z)]),
        cast_t: unit.map(|u| u.cast_t()).filter(|t| *t > 0.0).map(r3),
    }
}

/// 싸움 화면의 머리글(JS `hudView`).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Hud {
    /// 마법사 체력.
    pub hp: f64,
    /// 마법사 최대 체력.
    pub maxhp: f64,
    /// 마나.
    pub mana: f64,
    /// 최대 마나.
    pub max_mana: f64,
    /// 살아 있는 마을 사람 수.
    pub nv: usize,
    /// 남은 적 수(나올 것 포함).
    pub ne: usize,
    /// 이번 판 금화.
    pub purse: f64,
    /// 웨이브 번호.
    pub wave: i64,
    /// 웨이브 수.
    pub waves: usize,
    /// 방식.
    pub mode: &'static str,
    /// 날짜.
    pub day: u32,
    /// 기한(날).
    pub days: f64,
    /// 의뢰 이름표.
    pub mi: String,
    /// 시전 차례 번호.
    pub cast_seq: u32,
}

/// 머리글(런이 없으면 `None`).
pub fn hud_view(g: &Game) -> Option<Hud> {
    let run = g.run.as_ref()?;
    let (mut nv, mut ne) = (0, 0);
    for e in g.st.actors.list().iter().filter(|e| !e.dead()) {
        if g.st.g.units.is_villager(e.id()) {
            nv += 1;
        } else if g.st.g.units.foe(g.st.g.sides, e.id()) {
            ne += 1;
        }
    }
    ne += run.queue.len();
    let p = g.st.g.player.and_then(|p| g.st.actors.get(p));
    let w = &g.st.g.wiz;
    Some(Hud {
        hp: p.map_or(0.0, |p| r3(p.hp())),
        maxhp: p.map_or(1.0, |p| r3(p.max_hp())),
        mana: r3(w.mana()),
        max_mana: w.max_mana(),
        nv,
        ne,
        purse: g.st.g.score.purse(),
        wave: run.wave,
        waves: run.night.as_ref().map_or(0, |n| n.waves.len()),
        mode: run.mode.name(),
        day: run.day,
        days: run.m.days,
        mi: run.mi.clone(),
        cast_seq: w.cast_seq(),
    })
}

/// 런 요약(JS `runView`).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct RunView {
    /// 의뢰 이름표.
    pub mi: String,
    /// 날짜.
    pub day: u32,
    /// 기한(날).
    pub days: f64,
    /// 방식.
    pub mode: &'static str,
    /// 웨이브 번호.
    pub wave: i64,
    /// 유물 줄.
    pub relics: Vec<String>,
    /// 동료.
    pub ally: Option<AllyRun>,
    /// 이번 판 금화.
    pub purse: f64,
}

/// 런 요약(런이 없으면 `None`).
pub fn run_view(g: &Game) -> Option<RunView> {
    let run = g.run.as_ref()?;
    Some(RunView {
        mi: run.mi.clone(),
        day: run.day,
        days: run.m.days,
        mode: run.mode.name(),
        wave: run.wave,
        relics: g.st.g.relics.list().to_vec(),
        ally: run.ally.clone(),
        purse: g.st.g.score.purse(),
    })
}

/// 상점 품목 한 줄의 메시지 모양.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(untagged)]
pub enum OfferView {
    /// 가방의 조각.
    Bagged {
        /// `bagged`.
        #[serde(rename = "type")]
        ty: &'static str,
        /// 조각 번호.
        uid: u32,
    },
    /// 품목.
    Item {
        /// 종류.
        #[serde(rename = "type")]
        ty: PieceType,
        /// 이름.
        key: String,
        /// 값.
        price: f64,
        /// 팔렸나.
        sold: bool,
    },
}

/// 유물 후보 하나.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct RelOfferView {
    /// 유물.
    pub id: String,
    /// 받았나.
    pub taken: bool,
}

/// 지금 화면 단계와 그 화면의 내용(JS `screenView`).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "name", rename_all = "lowercase")]
pub enum Screen {
    /// 메인화면.
    Map {
        /// 로비(JS `lobbyView`).
        lobby: Value,
    },
    /// 의뢰 계획.
    Plan {
        /// 의뢰(싸움 값).
        req: crate::mission::RunReq,
        /// 마법사 금화.
        gold: f64,
        /// 진행 보기.
        prog: Value,
    },
    /// 소식을 듣고 고름.
    Choice {
        /// 의뢰(싸움 값).
        req: crate::mission::RunReq,
        /// 마법사 금화.
        gold: f64,
        /// 진행 보기.
        prog: Value,
    },
    /// 시작(첫 밤 전).
    Start,
    /// 싸움.
    Fight,
    /// 주민 배치.
    Deploy,
    /// 상점.
    #[serde(rename_all = "camelCase")]
    Shop {
        /// 상점 종류.
        kind: &'static str,
        /// 다음 웨이브 번호.
        wave: i64,
        /// 날짜.
        day: u32,
        /// 이번 판 금화.
        purse: f64,
        /// 새로고침 값.
        reroll_cost: f64,
        /// 무료로 살 수 있는 수.
        free_left: i64,
        /// 품목.
        offers: Vec<OfferView>,
    },
    /// 결과 화면.
    #[serde(rename_all = "camelCase")]
    Dayend {
        /// 날짜.
        day: u32,
        /// 이번 판 금화.
        purse: f64,
        /// 유물 후보.
        rel_offer: Vec<RelOfferView>,
        /// 유물 줄.
        relics: Vec<String>,
        /// 다음 밤.
        preview: Option<NightPreview>,
    },
    /// 훈련 고르기.
    Pick {
        /// 후보.
        cards: Vec<Card>,
    },
    /// 장비를 얻음.
    Found {
        /// 장비.
        id: Option<String>,
        /// 알림 글.
        msg: Vec<&'static str>,
    },
    /// 의뢰 끝.
    Over(Over),
}

/// 지금 화면(JS `screenView`).
pub fn screen_view(g: &Game) -> Screen {
    let Some(run) = g.run.as_ref() else { return Screen::Map { lobby: crate::quest::lobby_view(g) } };
    let prog = || crate::progress::progress_view(g.st.g.c.prog(), &g.meta.prog, &g.meta.relics);
    match run.phase {
        Phase::Plan => Screen::Plan { req: run.m.clone(), gold: g.meta.gold(), prog: prog() },
        Phase::Choice => Screen::Choice { req: run.m.clone(), gold: g.meta.gold(), prog: prog() },
        Phase::Fight => Screen::Fight,
        Phase::Deploy => Screen::Deploy,
        Phase::Start => Screen::Start,
        Phase::Shop => Screen::Shop {
            kind: run.shop_kind.name(),
            wave: run.wave + 1,
            day: run.day,
            purse: g.st.g.score.purse(),
            reroll_cost: run.reroll_cost,
            free_left: run.free_left,
            offers: offer_list(g)
                .into_iter()
                .filter_map(|o| match o {
                    OfferItem::Bagged(uid) => Some(OfferView::Bagged { ty: "bagged", uid }),
                    OfferItem::Offer(i) => {
                        run.offers.as_ref().and_then(|v| v.get(i)).map(|o| OfferView::Item { ty: o.ty, key: o.key.clone(), price: o.price, sold: o.sold })
                    }
                })
                .collect(),
        },
        Phase::Dayend => Screen::Dayend {
            day: run.day,
            purse: g.st.g.score.purse(),
            rel_offer: run.rel_offer.as_ref().map_or(Vec::new(), |v| v.iter().map(|o| RelOfferView { id: o.id.clone(), taken: o.taken }).collect()),
            relics: g.st.g.relics.list().to_vec(),
            preview: crate::day::night_preview(g),
        },
        Phase::Pick => Screen::Pick { cards: run.cards.clone() },
        Phase::Found => Screen::Found { id: run.found_id.clone(), msg: run.found_msg.clone().unwrap_or_default() },
        Phase::Win | Phase::Lose => match &run.over {
            Some(o) => Screen::Over(o.clone()),
            None => Screen::Fight,
        },
    }
}

/// 세계 요약(JS `worldView`).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct WorldView {
    /// `none` | `village` | `den`.
    pub kind: &'static str,
    /// 세계 번호.
    pub seq: u32,
    /// 집들(마을일 때 — `data/world.json`의 houses 그대로).
    pub houses: Value,
    /// 부수기 목표물 집 번호(부수러 간 마을일 때만).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub targets: Option<Vec<usize>>,
    /// 칸 전체(full에서만).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cells: Option<Vec<CellOut>>,
}

/// 칸 하나 `[k, 높이, 재질, 맨 위 체력, 나무, 다시 섰나]`.
pub type CellOut = (usize, u8, u8, u8, u8, u8);

/// 세계 요약.
pub fn world_view(g: &Game) -> WorldView {
    let houses = if g.world.kind == "village" || g.world.kind == "raze" {
        g.content_raw("world").and_then(|w| w.get("houses")).cloned().unwrap_or(Value::Array(Vec::new()))
    } else {
        Value::Array(Vec::new())
    };
    let targets = if g.world.kind == "raze" { g.run.as_ref().map(|r| r.m.targets.clone().unwrap_or_default()) } else { None };
    WorldView { kind: g.world.kind, seq: g.world.seq, houses, targets, cells: None }
}

/// 사건 하나의 메시지 모양(`{ t, tick, … }`).
#[derive(Debug, Clone, PartialEq)]
pub struct EvOut(pub Event<RunEv>);

impl Serialize for EvOut {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        let v = serde_json::to_value(&self.0.what).map_err(S::Error::custom)?;
        let Value::Object(o) = v else { return Err(S::Error::custom("사건이 객체가 아님")) };
        let mut m = s.serialize_map(Some(o.len() + 1))?;
        for (k, v) in &o {
            if k == "t" {
                m.serialize_entry(k, v)?;
                m.serialize_entry("tick", &self.0.tick)?;
            } else {
                m.serialize_entry(k, v)?;
            }
        }
        m.end()
    }
}

/// 움직이는 것들의 모양(full · tick 공통 — JS `snap`).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Snap {
    /// 시간 배율.
    pub ts: f64,
    /// 개체들.
    pub actors: Vec<ActorView>,
    /// 직접 타격 투사체 번호.
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub direct: Vec<u32>,
    /// 투사체 [번호, x, y, z].
    pub balls: Vec<(u32, f64, f64, f64)>,
    /// 화살 [번호, x, y, z, ux, uz].
    pub arrows: Vec<(u32, f64, f64, f64, f64, f64)>,
    /// 머리글.
    pub hud: Option<Hud>,
}

/// 움직이는 것들(JS `snap`).
pub fn snap(g: &Game) -> Snap {
    let m = &g.st.missiles;
    Snap {
        ts: r3(g.st.g.ctl.time_scale()),
        actors: g.st.actors.list().iter().map(|e| actor_view(g, e)).collect(),
        direct: m.balls().iter().filter(|b| b.data().direct).map(|b| b.id()).collect(),
        balls: m.balls().iter().map(|b| (b.id(), r3(b.x()), r3(b.y()), r3(b.z()))).collect(),
        arrows: m.arrows().iter().map(|a| (a.id(), r3(a.x()), r3(a.y()), r3(a.z()), r3(a.dir().0), r3(a.dir().1))).collect(),
        hud: hud_view(g),
    }
}

/// `full` 메시지(뷰가 열릴 때 · 다시 맞출 때).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct FullMsg {
    /// `full`.
    pub t: &'static str,
    /// 틱 번호.
    pub tick: u64,
    /// 내용 데이터(파일 이름 → JSON 그대로).
    pub content: Keyed<Value>,
    /// 판 밖 요약.
    pub meta: crate::meta::MetaView,
    /// 세계(칸 전체 포함).
    pub world: WorldView,
    /// 판.
    pub board: Option<BoardView>,
    /// 화면.
    pub screen: Screen,
    /// 런 요약.
    pub run: Option<RunView>,
    /// 움직이는 것들.
    #[serde(flatten)]
    pub snap: Snap,
}

/// `changed` 메시지(바뀐 것만).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChangedMsg {
    /// `changed`.
    pub t: &'static str,
    /// 세계 요약.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub world: Option<WorldView>,
    /// 바뀐 칸.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cells: Option<Vec<CellOut>>,
    /// 칸 전체인가.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cells_all: Option<bool>,
    /// 판(판 밖이면 null).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub board: Option<Option<BoardView>>,
    /// 화면.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub screen: Option<Screen>,
    /// 런 요약(판 밖이면 null).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub run: Option<Option<RunView>>,
    /// 판 밖 요약.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub meta: Option<crate::meta::MetaView>,
}

/// `tick` 메시지(두 틱마다 · 사건이 있을 때).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct TickMsg {
    /// `tick`.
    pub t: &'static str,
    /// 틱 번호.
    pub tick: u64,
    /// 움직이는 것들.
    #[serde(flatten)]
    pub snap: Snap,
    /// 그동안의 사건.
    pub events: Vec<EvOut>,
}
