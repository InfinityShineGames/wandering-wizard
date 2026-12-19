//! 진행 데이터(PROGRESSION.md §9.1) — `data/places · requests · actions · offers · knowledge · progress.json`을 세우고 검사한다.
//! JS `engine/2-rules/progress-content.js`의 `buildProgress`. 틀리면 「파일 · 항목 · 까닭」으로 멈춘다(기본값 없음).

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

/// 마을별 지형 변경.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Terrain {
    /// 배치 난수 씨앗.
    pub seed: u32,
    /// 나무 수 상한.
    pub trees: u32,
    /// 기존 폐허 뒤에 추가할 배치.
    #[serde(default)]
    pub ruins: Vec<wiz_base::data::world::Ruin>,
}
/// 전리품 및 경유 보상.
#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
pub struct Item {
    /// 물건 종류.
    #[serde(rename = "type")]
    pub ty: String,
    /// 물건 이름표.
    pub key: String,
    /// 의뢰 결과 조건.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub result: Option<String>,
}
/// 굴 경비 구성.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Guards {
    /// 적 종류.
    pub enemy: String,
    /// 마릿수.
    pub count: u32,
}
/// 경유 선택지.
#[derive(Debug, Clone, PartialEq, Deserialize, Serialize)]
pub struct Stop {
    /// 사건 이름표.
    pub id: String,
    /// 화면 이름.
    pub name: String,
    /// 결과 안내.
    pub desc: String,
    /// 소요 시간.
    pub span: u32,
    /// 비용.
    pub price: u32,
    /// 평판 사건.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rep: Option<String>,
    /// 지급할 물건.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub item: Option<Item>,
    /// 한 번만 가능한가.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub once: Option<bool>,
}
use serde_json::Value as J;
use wiz_base::data::world::World;
use wiz_base::data::{self, check_expr, DataError, DataErrorKind, Formula, Named};
use wiz_base::expr::{Env, Value};

/// 진행 파일들(JS `PROGRESS_FILES` — content.js의 `FILES` 끝에 붙는다).
pub const PROGRESS_FILES: [&str; 6] = ["places", "requests", "actions", "offers", "knowledge", "progress"];
/// 장소 종류.
const PLACE_KINDS: [&str; 3] = ["village", "shop", "school"];
/// 의뢰 목표.
const GOALS: [&str; 2] = ["guard", "raze"];
/// 끝 조건.
const END_ON: [&str; 3] = ["root", "survive", "targets"];
/// 슬롯.
const SLOT_KINDS: [&str; 3] = ["wiz", "town", "both"];
/// 일 효과의 틀(코드).
pub const ACTION_EFFECTS: [&str; 9] = ["train_self", "scout", "train_folk", "fortify", "read_book", "watch", "rest", "strike_root", "raze"];
/// 파는 물건 종류.
const SELL_TYPES: [&str; 4] = ["rune", "gem", "equip", "book"];
/// 앎.
const GRANTS: [&str; 2] = ["attack_time", "news"];
/// 앎의 원인 종류.
const FROM: [&str; 3] = ["action", "grown", "relic"];
/// 장소 열림 식이 읽는 값.
pub const PLACE_VARS: [&str; 3] = ["fame", "infamy", "tut"];
/// 의뢰 조건 식이 읽는 값.
pub const REQUEST_VARS: [&str; 4] = ["fame", "infamy", "tut", "trust"];
/// 일 · 파는 것 조건 식이 읽는 값.
pub const ACTION_VARS: [&str; 3] = ["fame", "infamy", "trust"];

/// 오류 하나.
fn bad<T>(at: impl Into<String>, why: impl Into<String>) -> Result<T, DataError> {
    Err(DataError { at: at.into(), kind: DataErrorKind::Format, why: why.into() })
}
/// 참조 오류 하나.
fn noref<T>(at: impl Into<String>, why: impl Into<String>) -> Result<T, DataError> {
    Err(DataError { at: at.into(), kind: DataErrorKind::NoRef, why: why.into() })
}
/// 틀 오류 하나.
fn unknown<T>(at: impl Into<String>, why: impl Into<String>) -> Result<T, DataError> {
    Err(DataError { at: at.into(), kind: DataErrorKind::UnknownKind, why: why.into() })
}
/// 파일 하나를 읽는다.
fn read<T: serde::de::DeserializeOwned>(name: &str, src: &str) -> Result<T, DataError> {
    serde_json::from_str(src).or_else(|e| bad(name, format!("형식이 맞지 않음 — {e}")))
}
/// JS 참거짓(데이터의 0/1 · 참거짓).
fn truthy(v: &Option<J>) -> bool {
    match v {
        None | Some(J::Null) => false,
        Some(J::Bool(b)) => *b,
        Some(J::Number(n)) => n.as_f64().is_some_and(|x| x != 0.0),
        Some(J::String(s)) => !s.is_empty(),
        Some(_) => true,
    }
}

// ---------- 파일 모양 ----------

/// `places.json`.
#[derive(Debug, Clone, Deserialize)]
struct PlacesFile {
    /// 시작 장소.
    start: String,
    /// 장소들.
    places: Vec<PlaceDef>,
}
/// `PlaceDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct PlaceDef {
    /// 시설 번호.
    house: Option<usize>,
    /// 적 표시 거리.
    sight: Option<f64>,
    /// 지형
    #[serde(default)]
    terrain: Option<Terrain>,
    /// 이름표.
    id: String,
    /// 보이는 이름.
    name: String,
    /// 종류.
    kind: String,
    /// 겉모습(뷰).
    #[serde(default)]
    look: Option<String>,
    /// 지도 자리.
    pos: Vec<f64>,
    /// 열림 조건.
    open: Formula,
}
/// `requests.json`.
#[derive(Debug, Clone, Deserialize)]
struct RequestsFile {
    /// 탐색 사건, 의뢰와 지역별 습격.
    #[serde(default)]
    roam: serde_json::Value,
    /// 의뢰들.
    requests: Vec<RequestDef>,
}
/// `RequestDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct RequestDef {
    /// 굴 경비
    #[serde(default)]
    guards: Option<Guards>,
    /// 등장 적 교체
    #[serde(default)]
    replace: BTreeMap<String, String>,
    /// 최초 보상
    #[serde(default)]
    loot: Vec<Item>,
    /// 이름표.
    id: String,
    /// 보이는 이름.
    name: String,
    /// 장소.
    place: String,
    /// 조건.
    cond: Formula,
    /// 목표.
    goal: String,
    /// 세기.
    power: f64,
    /// 기다리는 날.
    wait: f64,
    /// 기한.
    days: f64,
    /// 공격 때를 아나.
    tell: Option<J>,
    /// 끝 조건.
    ends: Vec<EndDef>,
    /// 다시 들어오나.
    repeat: Option<J>,
    /// 보상.
    reward: f64,
    /// 열린 일.
    #[serde(default)]
    opens: Option<Vec<String>>,
    /// 튜토리얼인가.
    #[serde(default)]
    tutorial: Option<J>,
    /// 목표물 집.
    #[serde(default)]
    targets: Option<Vec<usize>>,
}
/// `EndDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct EndDef {
    /// 끝 조건 종류.
    on: String,
    /// 결과 이름.
    result: String,
}
/// 주민 행동 지시.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Directive {
    /// 같은 대형을 묶는 키.
    pub id: String,
    /// 전투 성향 보정.
    pub bias: f64,
    /// 집결 반경(m). 0이면 자유 이동.
    pub radius: f64,
}
/// `actions.json`.
#[derive(Debug, Clone, Deserialize)]
struct ActionsFile {
    /// 주민 지시.
    orders: Vec<Directive>,
    /// 주민 지휘에 필요한 신뢰.
    #[serde(rename = "deployTrust")]
    deploy_trust: u32,
    /// 일들.
    actions: Vec<ActionDef>,
}
/// `ActionDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct ActionDef {
    /// 직접 실행.
    field: Option<Field>,
    /// 이름표.
    id: String,
    /// 보이는 이름.
    name: String,
    /// 슬롯.
    slots: String,
    /// 칸 수.
    span: f64,
    /// 비용.
    cost: CostDef,
    /// 조건.
    cond: Formula,
    /// 효과.
    effect: Vec<EffectDef>,
}
/// `CostDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct CostDef {
    /// 마법사 돈.
    #[serde(default)]
    gold: Option<f64>,
    /// 마을 예산.
    #[serde(default)]
    budget: Option<f64>,
}
/// `EffectDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct EffectDef {
    /// 종류.
    kind: String,
    /// 값.
    value: Formula,
}
/// `offers.json`.
#[derive(Debug, Clone, Deserialize)]
struct OffersFile {
    /// 내놓는 곳들.
    offers: Vec<OfferDef>,
}
/// `OfferDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct OfferDef {
    /// 장소.
    place: String,
    /// 파는 것.
    sell: Vec<SellDef>,
    /// 가르치는 것.
    teach: Vec<TeachDef>,
}
/// `SellDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct SellDef {
    /// 물건 종류.
    #[serde(rename = "type")]
    ty: String,
    /// 이름.
    key: String,
    /// 값.
    price: f64,
    /// 조건.
    cond: Formula,
}
/// `TeachDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct TeachDef {
    /// 마법.
    spell: String,
    /// 값.
    price: f64,
    /// 칸 수.
    span: f64,
    /// 숙련 한계.
    cap: f64,
    /// 조건.
    cond: Formula,
}
/// `knowledge.json`.
#[derive(Debug, Clone, Deserialize)]
struct KnowledgeFile {
    /// 원인들.
    sources: Vec<SourceDef>,
}
/// `SourceDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct SourceDef {
    /// 이름표.
    id: String,
    /// 원인.
    from: String,
    /// 알게 하는 것.
    grants: Vec<String>,
}
/// `progress.json`.
#[derive(Debug, Clone, Deserialize)]
struct ProgressFile {
    /// 시계.
    clock: ClockDef,
    /// 이동.
    travel: TravelDef,
    /// 평판 일.
    rep: Named<RepDef>,
    /// 결과.
    results: Named<ResultDef>,
    /// 신뢰도 일.
    trust: Named<f64>,
    /// 마을 예산.
    budget: Formula,
    /// 마법서 · 숙련.
    spells: SpellsDef,
    /// 공격.
    attack: AttackDef,
    /// 마을 혼자 싸움.
    alone: AloneDef,
    /// 마을 사람 수.
    folk: f64,
    /// 부수기.
    raze: RazeDef,
}
/// `ClockDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct ClockDef {
    /// 슬롯.
    slots: Vec<String>,
}
/// `TravelDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct TravelDef {
    /// 경유 선택지.
    #[serde(default)]
    events: Vec<Stop>,
    /// 한 칸의 지도 거리.
    per_slot: f64,
}
/// `AttackDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct AttackDef {
    /// 칸 무게.
    weights: Vec<f64>,
}
/// `AloneDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct AloneDef {
    /// 방어.
    defense: Formula,
    /// 공격.
    attack: Formula,
    /// 쓰러진 마을 사람.
    lost: Formula,
    /// 무너짐.
    broken: Formula,
}
/// `RazeDef` 모양.
#[derive(Debug, Clone, Deserialize)]
struct RazeDef {
    /// 무너짐.
    broken: f64,
    /// 경비 수.
    guards: Formula,
    /// 궁수 수.
    archers: Formula,
}

/// 평판 일 하나의 값.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
pub struct RepDef {
    /// 명성에 더함.
    pub fame: f64,
    /// 악명에 더함.
    pub infamy: f64,
}
/// 의뢰 결과 하나.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
pub struct ResultDef {
    /// 명성.
    pub fame: f64,
    /// 악명.
    pub infamy: f64,
    /// 그 마을 신뢰도.
    pub trust: f64,
    /// 성공인가(0/1).
    pub ok: f64,
}
/// 마법서 · 숙련.
#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
pub struct SpellsDef {
    /// 마법서 배움 칸.
    pub learn: f64,
    /// 책으로만 오르는 숙련의 한계.
    pub book_cap: f64,
    /// 한 번 읽을 때 오르는 숙련.
    pub book_step: f64,
}

// ---------- 세운 모양 ----------

/// 장소.
#[derive(Debug, Clone, PartialEq)]
pub struct Place {
    /// 지형
    pub terrain: Option<Terrain>,
    /// 이름표.
    pub id: String,
    /// 보이는 이름.
    pub name: String,
    /// `village` | `shop` | `school`.
    pub kind: String,
    /// 지도 자리.
    pub pos: [f64; 2],
    /// 열림 조건.
    pub open: Formula,
}
/// 일 효과 하나.
#[derive(Debug, Clone, PartialEq)]
pub struct Effect {
    /// 틀 이름.
    pub kind: String,
    /// 값(식 — trust · lv).
    pub value: Formula,
}
/// 일.
#[derive(Debug, Clone, PartialEq)]
pub struct Action {
    /// 직접 실행.
    pub field: Option<Field>,
    /// 이름표.
    pub id: String,
    /// `wiz` | `town` | `both`.
    pub slots: String,
    /// 드는 칸 수.
    pub span: u32,
    /// 마법사 돈.
    pub gold: f64,
    /// 마을 예산.
    pub budget: f64,
    /// 할 수 있는 조건.
    pub cond: Formula,
    /// 효과들.
    pub effect: Vec<Effect>,
}
/// 끝 조건 하나.
#[derive(Debug, Clone, PartialEq)]
pub struct End {
    /// `root` | `survive` | `targets`.
    pub on: String,
    /// 결과 이름.
    pub result: String,
}
/// 의뢰.
#[derive(Debug, Clone, PartialEq)]
pub struct Request {
    /// 굴 경비
    pub guards: Option<Guards>,
    /// 등장 적 교체
    pub replace: BTreeMap<String, String>,
    /// 최초 보상
    pub loot: Vec<Item>,
    /// 이름표.
    pub id: String,
    /// 보이는 이름.
    pub name: String,
    /// 마을.
    pub place: String,
    /// 들어오는 조건.
    pub cond: Formula,
    /// `guard` | `raze`.
    pub goal: String,
    /// 세기.
    pub power: f64,
    /// 들어온 뒤 기다리는 날.
    pub wait: f64,
    /// 기한(날).
    pub days: f64,
    /// 공격 때를 처음부터 아는가.
    pub tell: bool,
    /// 끝 조건들.
    pub ends: Vec<End>,
    /// 끝낸 뒤 다시 들어오나.
    pub repeat: bool,
    /// 열린 일(튜토리얼).
    pub opens: Option<Vec<String>>,
    /// 보상.
    pub reward: f64,
    /// 튜토리얼인가.
    pub tutorial: bool,
    /// 부수기 목표물 집 번호.
    pub targets: Option<Vec<usize>>,
}
/// 파는 것 하나.
#[derive(Debug, Clone, PartialEq)]
pub struct Sell {
    /// 종류.
    pub ty: String,
    /// 이름.
    pub key: String,
    /// 값.
    pub price: f64,
    /// 조건.
    pub cond: Formula,
}
/// 가르치는 것 하나.
#[derive(Debug, Clone, PartialEq)]
pub struct Teach {
    /// 마법.
    pub spell: String,
    /// 값.
    pub price: f64,
    /// 드는 칸.
    pub span: f64,
    /// 숙련 한계.
    pub cap: f64,
    /// 조건.
    pub cond: Formula,
}
/// 내놓는 곳.
#[derive(Debug, Clone, PartialEq)]
pub struct Offers {
    /// 파는 것.
    pub sell: Vec<Sell>,
    /// 가르치는 것.
    pub teach: Vec<Teach>,
}
/// 아는 것의 원인.
#[derive(Debug, Clone, PartialEq)]
pub struct Source {
    /// `action` | `grown` | `relic`.
    pub kind: String,
    /// 그 이름.
    pub key: String,
    /// 알게 하는 것.
    pub grants: Vec<String>,
}
/// 마을 혼자 싸움.
#[derive(Debug, Clone, PartialEq)]
pub struct Alone {
    /// 방어.
    pub defense: Formula,
    /// 공격.
    pub attack: Formula,
    /// 쓰러진 마을 사람.
    pub lost: Formula,
    /// 무너진 목책.
    pub broken: Formula,
}
/// 부수기 싸움.
#[derive(Debug, Clone, PartialEq)]
pub struct Raze {
    /// 목표물이 부서졌다고 보는 몫.
    pub broken: f64,
    /// 경비 수(식 power).
    pub guards: Formula,
    /// 궁수 수(식 power).
    pub archers: Formula,
}

/// 세운 진행 데이터(JS `C.PROG`).
#[derive(Debug, Clone, PartialEq)]
pub struct Prog {
    /// 자유 여정 공용 데이터.
    pub roam: serde_json::Value,
    /// 주민 지시.
    pub orders: Vec<Directive>,
    /// 주민 배치 신뢰 조건.
    pub deploy_trust: u32,
    /// 길 위 사건.
    pub events: Vec<Stop>,
    /// 시작 장소.
    pub start: String,
    /// 장소(파일 차례).
    pub places: Vec<Place>,
    /// 일.
    pub actions: Vec<Action>,
    /// 의뢰(파일 차례).
    pub requests: Vec<Request>,
    /// 튜토리얼 의뢰.
    pub tutorial: String,
    /// 내놓는 곳(장소 → 목록, 파일 차례).
    pub offers: Vec<(String, Offers)>,
    /// 아는 것의 원인.
    pub knowledge: Vec<Source>,
    /// 하루의 칸 이름.
    pub slots: Vec<String>,
    /// 이동 한 칸의 지도 거리.
    pub travel: f64,
    /// 평판 일.
    pub rep: Named<RepDef>,
    /// 의뢰 결과.
    pub results: Named<ResultDef>,
    /// 신뢰도 일.
    pub trust: Named<f64>,
    /// 마을 예산 식(trust).
    pub budget: Formula,
    /// 마법서 · 숙련.
    pub spells: SpellsDef,
    /// 공격 칸 무게.
    pub attack_w: Vec<f64>,
    /// 마을 혼자 싸움.
    pub alone: Alone,
    /// 처음 마을 사람 수.
    pub folk: f64,
    /// 부수기.
    pub raze: Raze,
}

impl Prog {
    /// 장소.
    pub fn place(&self, id: &str) -> Option<&Place> {
        self.places.iter().find(|p| p.id == id)
    }
    /// 일.
    pub fn action(&self, id: &str) -> Option<&Action> {
        self.actions.iter().find(|a| a.id == id)
    }
    /// 의뢰.
    pub fn request(&self, id: &str) -> Option<&Request> {
        self.requests.iter().find(|r| r.id == id)
    }
    /// 내놓는 곳.
    pub fn offers_at(&self, place: &str) -> Option<&Offers> {
        self.offers.iter().find(|(p, _)| p == place).map(|(_, o)| o)
    }
    /// 마을 예산(trust).
    pub fn budget_of(&self, trust: f64) -> f64 {
        num(&self.budget, &[("trust", Value::Num(trust))])
    }
}

/// 식을 수로(계산하지 못하면 NaN).
pub fn num<E: Env + ?Sized>(f: &Formula, env: &E) -> f64 {
    match f.eval(env) {
        Ok(Value::Num(v)) => v,
        _ => f64::NAN,
    }
}
/// 식의 참거짓.
pub fn truth<E: Env + ?Sized>(f: &Formula, env: &E) -> bool {
    f.eval(env).is_ok_and(|v| v.truth())
}

/// 이름 검사에 쓰는 이미 세운 내용.
pub struct Ctx<'a> {
    /// 11개 파일.
    pub base: &'a data::Content,
    /// 세계 배치.
    pub world: &'a World,
}

/// 진행 데이터를 세운다(JS `buildProgress`).
pub fn build_progress<'a>(file: &impl Fn(&str) -> Option<&'a str>, cx: &Ctx) -> Result<Prog, DataError> {
    let mut src = Vec::new();
    for f in PROGRESS_FILES {
        match file(f) {
            Some(s) => src.push(s),
            None => return Err(DataError { at: f.into(), kind: DataErrorKind::NoFile, why: "파일이 없음".into() }),
        }
    }
    let pl: PlacesFile = read("places", src[0])?;
    let rq: RequestsFile = read("requests", src[1])?;
    let ac: ActionsFile = read("actions", src[2])?;
    let of: OffersFile = read("offers", src[3])?;
    let kn: KnowledgeFile = read("knowledge", src[4])?;
    let p: ProgressFile = read("progress", src[5])?;
    if p.clock.slots.is_empty() {
        return bad("progress.clock.slots", "칸 이름 목록이 비었음");
    }
    if p.travel.per_slot <= 0.0 || p.travel.per_slot.is_nan() {
        return bad("progress.travel.per_slot", "0보다 커야 함");
    }
    for k in ["failed", "abandoned"] {
        if !p.results.contains(k) {
            return bad("progress.results", format!("{k} 결과가 없음"));
        }
    }
    if p.attack.weights.len() != p.clock.slots.len() {
        return bad("progress.attack.weights", "칸 수와 같은 길이여야 함");
    }
    let av = ["power", "day", "wall", "folk", "watch"];
    check_expr("progress.alone.defense", &p.alone.defense, &av)?;
    check_expr("progress.alone.attack", &p.alone.attack, &av)?;
    check_expr("progress.alone.lost", &p.alone.lost, &["attack", "defense"])?;
    check_expr("progress.alone.broken", &p.alone.broken, &["attack", "defense"])?;
    check_expr("progress.budget", &p.budget, &["trust"])?;
    let base = cx.base;
    let valid = |i: &Item| match i.ty.as_str() {
        "rune" => base.pieces().runes.contains(&i.key),
        "gem" => base.pieces().gems.contains(&i.key),
        "equip" => base.board().equips.contains(&i.key),
        "book" => base.spells().spells.contains(&i.key),
        "relic" => base.relics().relics.contains(&i.key),
        _ => false,
    };
    for (i, e) in p.travel.events.iter().enumerate() {
        if e.id.is_empty()
            || p.travel.events[..i].iter().any(|other| other.id == e.id)
            || e.span == 0
            || e.rep.as_ref().is_some_and(|k| !p.rep.contains(k))
            || e.item.as_ref().is_some_and(|i| !valid(i))
        {
            return bad("progress.travel.events", format!("잘못된 길 위 사건: {}", e.id));
        }
    }
    let mut places: Vec<Place> = Vec::new();
    for (i, d) in pl.places.iter().enumerate() {
        let w = format!("places.places[{i}]");
        if places.iter().any(|x| x.id == d.id) {
            return bad(&w, format!("같은 id가 둘: {}", d.id));
        }
        if !PLACE_KINDS.contains(&d.kind.as_str()) {
            return unknown(&w, format!("모르는 장소 종류: {}", d.kind));
        }
        if d.pos.len() != 2 {
            return bad(&w, "pos는 [x, y]");
        }
        check_expr(&format!("{w}.open"), &d.open, &PLACE_VARS)?;
        let _ = &d.look;
        if d.house.is_some_and(|n| n >= cx.world.houses().len()) || d.sight.is_some_and(|n| n <= 0.) {
            return bad(&w, "잘못된 시설 또는 시야");
        }
        if let Some(t) = &d.terrain {
            let size = cx.world.size();
            if t.trees > size * size || t.ruins.iter().any(|r| r.a0 > r.a1 || r.b0 > r.b1 || r.a1 >= size || r.b1 >= size || cx.world.material(r.mat).is_none())
            {
                return bad(&w, "잘못된 지형");
            }
        }
        places.push(Place {
            terrain: d.terrain.clone(),
            id: d.id.clone(),
            name: d.name.clone(),
            kind: d.kind.clone(),
            pos: [d.pos[0], d.pos[1]],
            open: d.open.clone(),
        });
    }
    if !places.iter().any(|x| x.id == pl.start) {
        return noref("places.start", format!("없는 장소: {}", pl.start));
    }
    // 일
    for (i, o) in ac.orders.iter().enumerate() {
        if o.id.is_empty() || o.radius < 0.0 || ac.orders[..i].iter().any(|a| a.id == o.id) {
            return bad("actions.orders", "주민 지시 오류");
        }
    }
    let mut actions: Vec<Action> = Vec::new();
    for (i, a) in ac.actions.iter().enumerate() {
        let w = format!("actions.actions[{i}]");
        if !SLOT_KINDS.contains(&a.slots.as_str()) {
            return unknown(&w, format!("모르는 슬롯: {}", a.slots));
        }
        if a.span < 1.0 || a.span.is_nan() {
            return bad(&w, "span은 1 이상");
        }
        let mut effect = Vec::new();
        for (j, e) in a.effect.iter().enumerate() {
            if !ACTION_EFFECTS.contains(&e.kind.as_str()) {
                return unknown(format!("{w}.effect[{j}]"), format!("모르는 일 효과: {}", e.kind));
            }
            check_expr(&format!("{w}.effect[{j}]"), &e.value, &["trust", "lv"])?;
            effect.push(Effect { kind: e.kind.clone(), value: e.value.clone() });
        }
        check_expr(&format!("{w}.cond"), &a.cond, &ACTION_VARS)?;
        let _ = &a.name;
        if let Some(f) = &a.field {
            if f.line.is_some() == f.order.is_some() {
                return bad(&w, "건설 또는 수행 순서 중 하나 필요");
            }
            if let Some(l) = &f.line {
                if l.length == 0 || l.length > 2 * cx.world.size() as usize || l.height == 0 || cx.world.material(l.mat).is_none() {
                    return bad(&w, "배치 규격 오류");
                }
            }
            if let Some(order) = &f.order {
                let side = 2 * cx.world.size() as usize;
                if f.marks.iter().any(|(x, z, _)| *x >= side || *z >= side)
                    || order.is_empty()
                    || order.iter().any(|i| *i >= f.marks.len())
                    || !matches!(f.bonus.as_deref(), Some("trust" | "folk" | "train_self" | "read_book"))
                {
                    return bad(&w, "수행 순서 또는 보너스 오류");
                }
            }
        }
        actions.push(Action {
            field: a.field.clone(),
            id: a.id.clone(),
            slots: a.slots.clone(),
            span: a.span as u32,
            gold: a.cost.gold.unwrap_or(0.0),
            budget: a.cost.budget.unwrap_or(0.0),
            cond: a.cond.clone(),
            effect,
        });
    }
    // 의뢰
    let houses = cx.world.houses().len();
    let mut requests: Vec<Request> = Vec::new();
    for (i, r) in rq.requests.iter().enumerate() {
        let w = format!("requests.requests[{i}]");
        if requests.iter().any(|x| x.id == r.id) {
            return bad(&w, format!("같은 id가 둘: {}", r.id));
        }
        if !places.iter().any(|x| x.id == r.place && x.kind == "village") {
            return noref(&w, format!("마을이 아닌 장소: {}", r.place));
        }
        if !GOALS.contains(&r.goal.as_str()) {
            return unknown(&w, format!("모르는 목표: {}", r.goal));
        }
        if r.ends.is_empty() {
            return bad(&w, "끝 조건이 없음");
        }
        for e in &r.ends {
            if !END_ON.contains(&e.on.as_str()) {
                return unknown(&w, format!("모르는 끝 조건: {}", e.on));
            }
            if !p.results.contains(&e.result) {
                return noref(&w, format!("없는 결과: {}", e.result));
            }
        }
        if let Some(o) = &r.opens {
            for id in o {
                if !actions.iter().any(|a| &a.id == id) {
                    return noref(&w, format!("없는 일: {id}"));
                }
            }
        }
        if r.goal == "raze" {
            let Some(t) = r.targets.as_ref().filter(|t| !t.is_empty()) else { return bad(&w, "부수기 의뢰에 targets(목표물 집 번호)가 없음") };
            for &n in t {
                if n >= houses {
                    return noref(&w, format!("없는 집 번호: {n}"));
                }
            }
            if !r.ends.iter().any(|e| e.on == "targets") {
                return bad(&w, "부수기 의뢰에 targets 끝 조건이 없음");
            }
        }
        if r.goal != "raze" && r.ends.iter().any(|e| e.on == "targets") {
            return bad(&w, "targets 끝 조건은 부수기 의뢰에만");
        }
        check_expr(&format!("{w}.cond"), &r.cond, &REQUEST_VARS)?;
        for item in &r.loot {
            if !valid(item) || !r.ends.iter().any(|e| Some(&e.result) == item.result.as_ref() && p.results.get(&e.result).is_some_and(|v| v.ok != 0.)) {
                return bad(&w, format!("잘못된 보상: {}", item.key));
            }
        }
        let enemy = |k: &str| base.enemies().enemies.contains(k);
        if r.guards.as_ref().is_some_and(|g| !enemy(&g.enemy)) || r.replace.iter().any(|(k, v)| !enemy(k) || !enemy(v)) {
            return bad(&w, "없는 적");
        }
        requests.push(Request {
            guards: r.guards.clone(),
            replace: r.replace.clone(),
            loot: r.loot.clone(),
            id: r.id.clone(),
            name: r.name.clone(),
            place: r.place.clone(),
            cond: r.cond.clone(),
            goal: r.goal.clone(),
            power: r.power,
            wait: r.wait,
            days: r.days,
            tell: truthy(&r.tell),
            ends: r.ends.iter().map(|e| End { on: e.on.clone(), result: e.result.clone() }).collect(),
            repeat: truthy(&r.repeat),
            opens: r.opens.clone(),
            reward: r.reward,
            tutorial: truthy(&r.tutorial),
            targets: if r.goal == "raze" { r.targets.clone() } else { None },
        });
    }
    let tut: Vec<&Request> = requests.iter().filter(|r| r.tutorial).collect();
    if tut.len() != 1 {
        return bad("requests", format!("튜토리얼 의뢰는 하나여야 함(지금 {}개)", tut.len()));
    }
    if tut[0].place != pl.start {
        return bad("requests", "튜토리얼 의뢰는 places.start 마을에 있어야 함");
    }
    let tutorial = tut[0].id.clone();
    // 내놓는 곳
    let mut offers: Vec<(String, Offers)> = Vec::new();
    for (i, o) in of.offers.iter().enumerate() {
        let w = format!("offers.offers[{i}]");
        if !places.iter().any(|x| x.id == o.place) {
            return noref(&w, format!("없는 장소: {}", o.place));
        }
        let mut sell = Vec::new();
        for (j, s) in o.sell.iter().enumerate() {
            let ww = format!("{w}.sell[{j}]");
            if !SELL_TYPES.contains(&s.ty.as_str()) {
                return unknown(&ww, format!("모르는 물건 종류: {}", s.ty));
            }
            let has = match s.ty.as_str() {
                "rune" => base.pieces().runes.contains(&s.key),
                "gem" => base.pieces().gems.contains(&s.key),
                "equip" => base.board().equips.contains(&s.key),
                _ => base.spells().spells.contains(&s.key),
            };
            if !has {
                return noref(&ww, format!("없는 {}: {}", s.ty, s.key));
            }
            check_expr(&ww, &s.cond, &ACTION_VARS)?;
            sell.push(Sell { ty: s.ty.clone(), key: s.key.clone(), price: s.price, cond: s.cond.clone() });
        }
        let mut teach = Vec::new();
        for (j, t) in o.teach.iter().enumerate() {
            let ww = format!("{w}.teach[{j}]");
            if !base.spells().spells.contains(&t.spell) {
                return noref(&ww, format!("없는 마법: {}", t.spell));
            }
            check_expr(&ww, &t.cond, &ACTION_VARS)?;
            teach.push(Teach { spell: t.spell.clone(), price: t.price, span: t.span, cap: t.cap, cond: t.cond.clone() });
        }
        if let Some(x) = offers.iter_mut().find(|(p, _)| p == &o.place) {
            x.1 = Offers { sell, teach };
        } else {
            offers.push((o.place.clone(), Offers { sell, teach }));
        }
    }
    // 아는 것의 원인
    let mut knowledge = Vec::new();
    for (i, s) in kn.sources.iter().enumerate() {
        let w = format!("knowledge.sources[{i}]");
        let mut it = s.from.splitn(3, ':');
        let kind = it.next().unwrap_or("").to_string();
        let key = it.next().unwrap_or("").to_string();
        if !FROM.contains(&kind.as_str()) || key.is_empty() {
            return bad(&w, format!("from은 action:<id> | grown:<이름> | relic:<id>: {}", s.from));
        }
        if kind == "action" && !actions.iter().any(|a| a.id == key) {
            return noref(&w, format!("없는 일: {key}"));
        }
        if kind == "relic" && !base.relics().relics.contains(&key) {
            return noref(&w, format!("없는 유물: {key}"));
        }
        for g in &s.grants {
            if !GRANTS.contains(&g.as_str()) {
                return unknown(&w, format!("모르는 앎: {g}"));
            }
        }
        let _ = &s.id;
        knowledge.push(Source { kind, key, grants: s.grants.clone() });
    }
    if !(p.raze.broken > 0.0 && p.raze.broken <= 1.0) {
        return bad("progress.raze.broken", "0보다 크고 1 이하여야 함");
    }
    check_expr("progress.raze.guards", &p.raze.guards, &["power"])?;
    check_expr("progress.raze.archers", &p.raze.archers, &["power"])?;
    Ok(Prog {
        deploy_trust: ac.deploy_trust,
        roam: rq.roam.clone(),
        orders: ac.orders.clone(),
        events: p.travel.events,
        start: pl.start,
        places,
        actions,
        requests,
        tutorial,
        offers,
        knowledge,
        slots: p.clock.slots,
        travel: p.travel.per_slot,
        rep: p.rep,
        results: p.results,
        trust: p.trust,
        budget: p.budget,
        spells: p.spells,
        attack_w: p.attack.weights,
        alone: Alone { defense: p.alone.defense, attack: p.alone.attack, lost: p.alone.lost, broken: p.alone.broken },
        folk: p.folk,
        raze: Raze { broken: p.raze.broken, guards: p.raze.guards, archers: p.raze.archers },
    })
}

/// 일의 현장 수행 데이터.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Field {
    /// 직선 건설.
    pub line: Option<Line>,
    /// 표시 좌표와 글.
    #[serde(default)]
    pub marks: Vec<(usize, usize, String)>,
    /// 목표 순서.
    pub order: Option<Vec<usize>>,
    /// 성공 효과.
    pub bonus: Option<String>,
}
/// 전투 격자 위에 놓는 기둥들.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct Line {
    /// 칸 수.
    pub length: usize,
    /// 재질.
    pub mat: u8,
    /// 기둥 높이.
    pub height: u8,
}
