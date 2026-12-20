//! `data/*.json`의 모양(serde). 값 · 표는 그대로, 식은 [`Formula`], 효과는 「종류(글자) + 값 + 조건」.
//!
//! 이름으로 찾는 표는 [`Named`] — 파일에 적힌 차례를 지킨다(JS `Object.entries`의 차례와 같게, 난수로 고를 때 차례가 결과를 정한다).
//! 효과 종류가 틀(`super::frame`)에 있는지 · 식이 읽는 이름 · 참조는 serde가 아니라 세울 때 검사(`super::build`)가 본다.

use crate::expr::{Env, EvalError, Expr, ParseError, Value};
use serde::de::{self, Deserializer, MapAccess, Visitor};
use serde::Deserialize;
use std::fmt;
use std::marker::PhantomData;

/// 이름 → 값 표. 파일에 적힌 차례를 지킨다.
#[derive(Debug, Clone, PartialEq)]
pub struct Named<T>(Vec<(String, T)>);

impl<T> Named<T> {
    /// 이름으로 찾는다.
    pub fn get(&self, id: &str) -> Option<&T> {
        self.0.iter().find(|(k, _)| k == id).map(|(_, v)| v)
    }

    /// 이름이 있는가.
    pub fn contains(&self, id: &str) -> bool {
        self.get(id).is_some()
    }

    /// (이름, 값)을 파일 차례로.
    pub fn iter(&self) -> impl Iterator<Item = (&str, &T)> {
        self.0.iter().map(|(k, v)| (k.as_str(), v))
    }

    /// 이름들을 파일 차례로.
    pub fn keys(&self) -> impl Iterator<Item = &str> {
        self.0.iter().map(|(k, _)| k.as_str())
    }

    /// 항목 수.
    pub fn len(&self) -> usize {
        self.0.len()
    }

    /// 비었는가.
    pub fn is_empty(&self) -> bool {
        self.0.is_empty()
    }
}

/// serde_json 오류 글에서 「 at line N column M」을 뗀다(항목 안의 줄 · 칸은 파일의 줄 · 칸이 아니다).
pub(crate) fn strip_location(e: &serde_json::Error) -> String {
    let s = e.to_string();
    let tail = format!(" at line {} column {}", e.line(), e.column());
    s.strip_suffix(&tail).map(str::to_string).unwrap_or(s)
}

impl<'de, T: de::DeserializeOwned> Deserialize<'de> for Named<T> {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        /// 항목을 하나씩 따로 읽어, 틀리면 항목 이름을 오류 글 앞에 붙이는 방문자.
        struct V<T>(PhantomData<T>);
        impl<'de, T: de::DeserializeOwned> Visitor<'de> for V<T> {
            type Value = Named<T>;
            fn expecting(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
                f.write_str("이름 → 값 객체")
            }
            fn visit_map<A: MapAccess<'de>>(self, mut m: A) -> Result<Named<T>, A::Error> {
                let mut out: Vec<(String, T)> = Vec::new();
                while let Some((k, raw)) = m.next_entry::<String, Box<serde_json::value::RawValue>>()? {
                    if out.iter().any(|(x, _)| *x == k) {
                        return Err(de::Error::custom(format!("{k}: 이름이 두 번 나옴")));
                    }
                    let v = serde_json::from_str::<T>(raw.get()).map_err(|e| de::Error::custom(format!("{k}: {}", strip_location(&e))))?;
                    out.push((k, v));
                }
                Ok(Named(out))
            }
        }
        d.deserialize_map(V(PhantomData))
    }
}

/// 데이터의 식 하나 — 원래 글자와 파싱 결과. 파싱이 틀려도 읽기는 계속하고, 세울 때 검사가 위치와 함께 알린다.
#[derive(Debug, Clone, PartialEq)]
pub struct Formula {
    /// 원래 글자(수로 적혔으면 그 수의 글자).
    src: String,
    /// 파싱 결과.
    parsed: Result<Expr, ParseError>,
}

impl Formula {
    /// 원래 글자.
    pub fn src(&self) -> &str {
        &self.src
    }

    /// 파싱한 식. 세울 때 검사를 지난 데이터에서는 늘 `Ok`.
    pub fn expr(&self) -> Result<&Expr, &ParseError> {
        self.parsed.as_ref()
    }

    /// 식이 읽는 이름들(파싱이 틀렸으면 빈 목록).
    pub fn names(&self) -> &[String] {
        self.parsed.as_ref().map(|e| e.names()).unwrap_or(&[])
    }

    /// 계산한다. 파싱이 틀린 식이면 [`EvalError::Type`](세울 때 검사를 지난 데이터에서는 생기지 않는다).
    pub fn eval<E: Env + ?Sized>(&self, env: &E) -> Result<Value, EvalError> {
        match &self.parsed {
            Ok(e) => e.eval(env),
            Err(p) => Err(EvalError::Type(format!("파싱하지 못한 식 '{}' — {p}", self.src))),
        }
    }

    /// 계산해서 수를 얻는다.
    pub fn eval_num<E: Env + ?Sized>(&self, env: &E) -> Result<f64, EvalError> {
        match &self.parsed {
            Ok(e) => e.eval_num(env),
            Err(p) => Err(EvalError::Type(format!("파싱하지 못한 식 '{}' — {p}", self.src))),
        }
    }
}

impl<'de> Deserialize<'de> for Formula {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        /// 글자(식) 또는 수를 받는 방문자.
        struct V;
        impl Visitor<'_> for V {
            type Value = Formula;
            fn expecting(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
                f.write_str("식 글자 또는 수")
            }
            fn visit_str<E: de::Error>(self, s: &str) -> Result<Formula, E> {
                Ok(Formula { src: s.to_string(), parsed: Expr::parse(s) })
            }
            fn visit_f64<E: de::Error>(self, v: f64) -> Result<Formula, E> {
                let e = Expr::num(v);
                Ok(Formula { src: e.src().to_string(), parsed: Ok(e) })
            }
            fn visit_i64<E: de::Error>(self, v: i64) -> Result<Formula, E> {
                self.visit_f64(v as f64)
            }
            fn visit_u64<E: de::Error>(self, v: u64) -> Result<Formula, E> {
                self.visit_f64(v as f64)
            }
        }
        d.deserialize_any(V)
    }
}

/// 칸 하나의 (x, y).
pub type Cell = [i32; 2];

/// `spells.json` — 마법.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct SpellsFile {
    /// 위상·지연·한 박의 통과량·저장량을 지닌 중립 룬.
    pub nodes: Vec<serde_json::Value>,
    /// 마법 단계의 최대.
    pub max_level: u32,
    /// 마법들.
    pub spells: Named<Spell>,
}

/// 마법 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Spell {
    /// 예전 저장에서 이미 배운 투사 주문의 최초 배치와 경로.
    pub circuit: Option<serde_json::Value>,
    /// 기록할 때 관측하는 연소 여부.
    pub hot: Option<bool>,
    /// 보이는 이름.
    pub name: String,
    /// 마법 종류(효과 조건의 `kind`).
    pub kind: String,
    /// 마나.
    pub cost: f64,
    /// 쿨타임(초).
    pub cd: f64,
    /// 해금 값(없으면 처음부터).
    pub unlock: Option<u32>,
    /// 설명.
    pub desc: Option<String>,
    /// 능력치 이름 → 식(`lv`를 읽는다).
    pub stats: Named<Formula>,
    /// 세우는 블록의 재질 번호(대지 — `world.json`의 재질).
    pub mat: Option<u8>,
}

/// `enemies.json` — 적.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct EnemiesFile {
    /// 적들.
    pub enemies: Named<Enemy>,
}

/// 적 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Enemy {
    /// 보이는 이름.
    pub name: String,
    /// 체력.
    pub hp: f64,
    /// 빠르기.
    pub speed: f64,
    /// 공격력.
    pub atk: f64,
    /// 몸 반지름.
    pub r: f64,
    /// 몸 크기 배율(뷰).
    pub bs: f64,
    /// 뼈대 이름(뷰).
    pub rig: String,
    /// 판단 종류.
    pub ai: String,
    /// 쓰러뜨리면 주는 금화.
    pub gold: u32,
    /// 사거리.
    pub range: f64,
    /// 움직이지 않는가.
    #[serde(default)]
    pub fixed: bool,
    /// 보스인가.
    #[serde(default)]
    pub boss: bool,
    /// 내보내는 적(굴 — 이 적의 이름).
    pub spawn: Option<String>,
    /// 내보내는 간격(초).
    pub spawn_every: Option<f64>,
    /// 둘레에 둘 수 있는 새끼 수의 최대(`lv`를 읽는다).
    pub spawn_cap: Option<Formula>,
}

/// `allies.json` — 동료.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct AlliesFile {
    /// 동료들.
    pub allies: Named<Ally>,
}

/// 동료 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Ally {
    /// 보이는 이름.
    pub name: String,
    /// 체력.
    pub hp: f64,
    /// 공격력.
    pub atk: f64,
    /// 사거리.
    pub range: f64,
    /// 빠르기.
    pub speed: f64,
    /// 뼈대 이름(뷰).
    pub rig: String,
    /// 판단 종류.
    pub ai: String,
    /// 해금 값.
    pub unlock: Option<u32>,
    /// 설명.
    pub desc: Option<String>,
    /// 몸 반지름.
    pub r: f64,
    /// 쓰러뜨리면 주는 금화.
    pub gold: u32,
    /// 움직이지 않는가.
    #[serde(default)]
    pub fixed: bool,
    /// 보스인가.
    #[serde(default)]
    pub boss: bool,
    /// 내보내는 적.
    pub spawn: Option<String>,
    /// 내보내는 간격(초).
    pub spawn_every: Option<f64>,
    /// 새끼 수의 최대(`lv`).
    pub spawn_cap: Option<Formula>,
}

/// `meta.json` — 판 밖 강화와 시작 장비.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct MetaFile {
    /// 강화들(차례대로).
    pub upgrades: Vec<Upgrade>,
    /// 처음 가진 장비 이름들.
    pub start_equip: Vec<String>,
    /// 처음 장착(마법 네 쪽 · 동료 · 장비 네 쪽).
    pub start_load: StartLoad,
}

/// 처음 장착.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct StartLoad {
    /// 쪽 → 마법 이름(빈 쪽은 null).
    pub spells: Named<Option<String>>,
    /// 동료(없으면 null).
    #[serde(default)]
    pub ally: Option<String>,
    /// 쪽 → 장비 이름(빈 쪽은 null).
    pub equip: Named<Option<String>>,
}

/// 판 밖 강화 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Upgrade {
    /// 이름표.
    pub id: String,
    /// 보이는 이름.
    pub name: String,
    /// 설명.
    pub desc: String,
    /// 단계의 최대.
    pub max: u32,
    /// 다음 단계 값(`lv`를 읽는다).
    pub cost: Formula,
}

/// `missions.json` — 의뢰와 밤의 웨이브 규칙.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct MissionsFile {
    /// 장들.
    pub chapters: Vec<Chapter>,
    /// 밤의 웨이브 규칙.
    pub night: NightRule,
    /// 오펜스(늑대 굴 치기)의 세계.
    pub offense: Offense,
}

/// 오펜스 — 굴과 지키는 적.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Offense {
    /// 굴(적 이름).
    pub lair: String,
    /// 굴을 지키는 적 이름.
    pub guards: String,
    /// 지키는 적 수.
    pub guard_count: u32,
}

/// 장 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Chapter {
    /// 보이는 이름.
    pub name: String,
    /// UI 재질 이름(뷰).
    pub skin: String,
    /// 의뢰들.
    pub missions: Vec<Mission>,
}

/// 의뢰 하나.
#[derive(Debug, Clone, PartialEq, Deserialize, Default)]
pub struct Mission {
    /// 보이는 이름.
    pub name: String,
    /// 마을 겉모습 이름(뷰).
    pub look: String,
    /// 날 수.
    pub days: u32,
    /// 의뢰 단계(밤 식의 `lv`).
    pub lv: u32,
    /// 마을 사람 수.
    pub villagers: u32,
    /// 끝냈을 때 금화.
    pub reward: u32,
    /// 멧돼지가 나오는 의뢰인가(밤 식의 `boar`).
    #[serde(default)]
    pub boar: bool,
}

/// 밤의 웨이브 규칙 — 모두 식.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct NightRule {
    /// 웨이브 수(`lv`, `day`).
    pub waves: Formula,
    /// 나오는 쪽들.
    pub from: Vec<String>,
    /// 나오는 쪽의 번호(`from`의 길이로 나눈 나머지).
    pub from_index: Formula,
    /// 적 체력 배율(`lv`, `day`).
    pub hp_mul: Formula,
    /// 약해진 밤(오펜스 뒤)의 무리 배율(식의 `k`).
    pub weak_k: f64,
    /// 웨이브마다 나오는 적.
    pub spawns: Vec<Spawn>,
    /// 지키는 마을 사람(동료 이름).
    pub townsfolk: String,
}

/// 웨이브에 나오는 적 하나의 규칙.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Spawn {
    /// 적 이름(`enemies.json`).
    pub enemy: String,
    /// 마릿수 식.
    pub count: Formula,
    /// 나오는 조건(없으면 늘).
    pub when: Option<Formula>,
}

/// `reactions.json` — 반응과 마법이 남기는 표식.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ReactionsFile {
    /// 반응들(차례대로 본다).
    pub reactions: Vec<Reaction>,
    /// 마법 종류 → 표식 이름 → 값.
    pub status: Named<Named<StatusParams>>,
    /// 룬 · ★칸의 「불탐」이 붙일 때 쓰는 불탐 값(마법에 제 불탐이 없을 때).
    pub burn: BurnParams,
}

/// 불탐 값.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct BurnParams {
    /// 시간(초).
    pub t: f64,
    /// 초당 피해.
    pub dps: f64,
}

/// 반응 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Reaction {
    /// 이름표.
    pub id: String,
    /// 보이는 이름.
    pub name: String,
    /// 적에게 있어야 하는 표식.
    pub on: String,
    /// 일으키는 마법 종류.
    pub by: String,
    /// 반응 종류(틀 `frame::REACTION_KINDS`).
    pub kind: String,
    /// 세기.
    pub k: f64,
    /// 범위.
    pub r: Option<f64>,
    /// 시간(초).
    pub t: Option<f64>,
    /// 표식을 써 버리는가.
    pub consume: bool,
}

/// 표식의 값.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct StatusParams {
    /// 시간(초).
    pub t: Option<f64>,
    /// 초당 피해.
    pub dps: Option<f64>,
}

/// `relics.json` — 유물.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct RelicsFile {
    /// 유물 줄의 칸 수.
    pub slots: u32,
    /// 유물들.
    pub relics: Named<Relic>,
}

/// 유물 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Relic {
    /// 보이는 이름.
    pub name: String,
    /// 값.
    pub price: u32,
    /// 설명.
    pub desc: String,
    /// 가방에서 차지하는 모양.
    pub shape: Option<Vec<Cell>>,
    /// 규칙 이름(틀 `frame::RELIC_FLAGS`).
    pub flag: Option<String>,
    /// 효과들(없으면 빈 목록 — JS `r.effects || []`).
    #[serde(default)]
    pub effects: Vec<RelicEffect>,
}

/// 유물 효과 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct RelicEffect {
    /// 효과 종류(틀 `frame::RELIC_KINDS`).
    pub kind: String,
    /// 값 식.
    pub value: Formula,
    /// 조건 식(없으면 늘).
    pub when: Option<Formula>,
}

/// `board.json` — 몸 회로 · 쪽 · 특수 칸 · 장비.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct BoardFile {
    /// 몸 회로.
    pub body: Body,
    /// 쪽 이름 → 방향.
    pub sides: Named<Cell>,
    /// 쪽 이름 → 보이는 이름.
    pub side_name: Named<String>,
    /// 특수 칸들.
    pub special: Named<Special>,
    /// 장비들.
    pub equips: Named<Equip>,
}

/// 몸 회로.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Body {
    /// 한 변의 칸 수.
    pub size: u32,
    /// 강화로 열리는 칸의 차례.
    #[serde(rename = "OPEN_ORDER")]
    pub open_order: Vec<Cell>,
}

/// 특수 칸 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Special {
    /// 보이는 이름.
    pub name: String,
    /// 설명.
    pub desc: String,
    /// 효과들.
    #[serde(default)]
    pub effects: Vec<PieceEffect>,
}

/// 장비 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Equip {
    /// 보이는 이름.
    pub name: String,
    /// 붙는 쪽(`sides`의 이름).
    pub side: String,
    /// 차지하는 칸들.
    pub cells: Vec<Cell>,
    /// 특수 칸들 (x, y, 특수 칸 이름).
    #[serde(default)]
    pub special: Vec<(i32, i32, String)>,
}

/// `pieces.json` — 룬과 젬.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct PiecesFile {
    /// 룬들.
    pub runes: Named<Piece>,
    /// 젬들.
    pub gems: Named<Piece>,
}

/// 판에 놓는 조각 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Piece {
    /// 보이는 이름.
    pub name: String,
    /// 모양.
    pub shape: Vec<Cell>,
    /// 값.
    pub price: u32,
    /// 단계의 최대.
    pub max: u32,
    /// 설명.
    pub desc: String,
    /// 효과들.
    #[serde(default)]
    pub effects: Vec<PieceEffect>,
}

/// 조각 · 특수 칸의 효과 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct PieceEffect {
    /// 효과 종류(틀 `frame::EFFECT_KINDS`, `global`이면 `frame::GLOBAL_KINDS`).
    pub kind: String,
    /// 값 식(`lv`, `kind`).
    pub value: Option<Formula>,
    /// 조건 식(`lv`, `kind`).
    pub when: Option<Formula>,
    /// 마법 하나가 아니라 판 전체에 거는 효과인가.
    #[serde(default)]
    pub global: bool,
}

/// `shop.json` — 웨이브 상점.
#[derive(Debug, Clone, PartialEq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ShopFile {
    /// 늘어놓는 품목 수.
    pub offers: u32,
    /// 새로고침 첫 값.
    pub reroll_base: u32,
    /// 새로고침마다 오르는 값.
    pub reroll_step: u32,
    /// 웨이브를 끝내면 받는 금화.
    pub wave_bonus: u32,
}

/// `activities.json` — 낮의 활동.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct ActivitiesFile {
    /// 활동들(차례대로).
    pub activities: Vec<Activity>,
}

/// 활동 하나.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Activity {
    /// 이름표.
    pub id: String,
    /// 보이는 이름.
    pub name: String,
    /// 설명.
    pub desc: String,
    /// 활동 종류(틀 `frame::ACTIVITY_KINDS`).
    pub kind: String,
}
