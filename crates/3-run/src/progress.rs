//! 비선형 진행(PROGRESSION.md) — 세계 시계 · 평판 · 장소 · 마을 · 들어온 의뢰 · 칸 일정 · 아는 것 · 마을 혼자 싸움 · 의뢰 안의 하루.
//! JS `engine/3-run/{worldclock, reputation, places, villages, requests, schedule, info, alone, requestday, progress}.js`를 한 모듈로 옮겼다.
//! 진행 상태([`PState`])는 판 밖(meta.prog)에 영구로 남고, 저장하는 JSON 모양은 JS와 같다(칸 이름 · 빈 칸의 null까지).

use serde::{Deserialize, Serialize};
use serde_json::{json, Map, Value};
use std::collections::BTreeMap;
use wiz_base::expr::Value as X;
use wiz_base::math::hypot;
use wiz_rules::progress_content::{num, truth, Prog};

/// 세계 시계(JS `createClock`).
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Clock {
    /// 날짜(1부터).
    pub day: f64,
    /// 하루의 칸(0부터).
    pub slot: f64,
}

/// 평판(JS `createRep`).
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Rep {
    /// 명성.
    pub fame: f64,
    /// 악명.
    pub infamy: f64,
}

/// 장소 열림(JS `createPlaces`).
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct Places {
    /// 열린 장소.
    pub open: BTreeMap<String, bool>,
}

/// 마을 하나(JS `{ trust, grown, damage, budget }`).
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct Village {
    /// 확정한 시설의 칸, 재질, 높이.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub built: Vec<(usize, u8, u8)>,
    /// 신뢰도.
    pub trust: f64,
    /// 키운 것.
    pub grown: BTreeMap<String, f64>,
    /// 피해.
    pub damage: BTreeMap<String, f64>,
    /// 이번 의뢰의 마을 예산.
    pub budget: f64,
}

/// 들어온 의뢰 하나.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Incoming {
    /// 의뢰.
    pub id: String,
    /// 이 날까지.
    pub until: f64,
}

/// 진행 중인 의뢰(JS `R.active` + `setupDay`가 붙이는 칸).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Active {
    /// 의뢰.
    pub id: String,
    /// 받은 날.
    pub start: f64,
    /// 기한.
    pub deadline: f64,
    /// 공격 칸(흐른 칸 번호).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub attacks: Option<Vec<f64>>,
    /// 이번 의뢰에서 한 일.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub did: Option<BTreeMap<String, bool>>,
    /// 기다리는 것: `choice` | `fight` | 없음.
    #[serde(default, skip_serializing_if = "skip_pending", deserialize_with = "some_opt")]
    pub pending: Option<Option<String>>,
    /// 돌아가기로 끊은 칸.
    #[serde(default, skip_serializing_if = "skip_pending", deserialize_with = "some_opt")]
    pub cut: Option<Option<f64>>,
}

/// 칸이 있으면(null이어도) `Some` — 없을 때만 `None`(serde는 null을 바깥 `None`으로 읽는다).
fn some_opt<'de, D: serde::Deserializer<'de>, T: Deserialize<'de>>(d: D) -> Result<Option<Option<T>>, D::Error> {
    Option::<T>::deserialize(d).map(Some)
}

/// `setupDay` 전이면 칸이 없다(JS에 키가 없음).
fn skip_pending<T>(v: &Option<Option<T>>) -> bool {
    v.is_none()
}

/// 들어온 의뢰 · 진행 중 · 끝낸 수(JS `createRequests`).
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct Requests {
    /// 들어온 의뢰.
    pub incoming: Vec<Incoming>,
    /// 진행 중.
    pub active: Option<Active>,
    /// 끝낸 수.
    pub done: BTreeMap<String, f64>,
    /// 오늘 사라진 의뢰(처음 사라질 때 생긴다).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub gone: Option<BTreeMap<String, f64>>,
}

/// 칸 하나에 넣은 일(둘 다 쓰는 일은 두 슬롯에 같은 값).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Slot {
    /// 일.
    pub id: String,
    /// 그 일의 첫 칸인가.
    pub first: bool,
}

/// 칸 하나(JS `{ wiz, town }`).
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct Cell {
    /// 마법사 슬롯.
    pub wiz: Option<Slot>,
    /// 마을 슬롯.
    pub town: Option<Slot>,
}

/// 칸 일정(JS `createSchedule` — cells는 빈 칸이 null인 배열).
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize)]
pub struct Plan {
    /// 흐른 칸 번호 → 칸.
    pub cells: Vec<Option<Cell>>,
    /// (JS의 남은 칸 — 쓰지 않음).
    #[serde(rename = "busyWiz")]
    pub busy_wiz: f64,
    /// (JS의 남은 칸 — 쓰지 않음).
    #[serde(rename = "busyTown")]
    pub busy_town: f64,
}

/// 진행 상태(JS `createProgress`의 `S` + 씨앗).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PState {
    /// 자유 여정. 이전 판은 첫 진입 전까지 필드를 생략한다.
    #[serde(default, skip_serializing_if = "Value::is_null")]
    pub roam: Value,
    /// 세계 시계.
    pub clock: Clock,
    /// 평판.
    pub rep: Rep,
    /// 장소 열림.
    pub places: Places,
    /// 마을들.
    pub villages: BTreeMap<String, Village>,
    /// 의뢰.
    pub req: Requests,
    /// 지금 있는 곳.
    pub at: String,
    /// 튜토리얼을 끝냈나(0/1).
    pub tut: f64,
    /// 의뢰 안의 칸 일정.
    pub plan: Option<Plan>,
    /// 진행의 씨앗 난수 상태.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub seed: Option<u32>,
}

// ---------- 시계 ----------

/// 흐른 칸 수(JS `nowOf`).
pub fn now_of(p: &Prog, k: &Clock) -> f64 {
    (k.day - 1.0) * p.slots.len() as f64 + k.slot
}
/// `n`칸 넘긴다(JS `advance`).
pub fn advance(p: &Prog, k: &mut Clock, n: f64) {
    let s = p.slots.len() as f64;
    let mut i = 0.0;
    while i < n {
        k.slot += 1.0;
        if k.slot >= s {
            k.slot = 0.0;
            k.day += 1.0;
        }
        i += 1.0;
    }
}
/// 시계 보기(JS `clockView`).
pub fn clock_view(p: &Prog, k: &Clock) -> Value {
    json!({ "day": k.day, "slot": k.slot, "name": p.slots.get(k.slot as usize).cloned() })
}

// ---------- 평판 ----------

/// 더한다(0 아래로는 안 감).
fn rep_add(rep: &mut Rep, fame: f64, infamy: f64, n: f64) {
    rep.fame = (rep.fame + fame * n).max(0.0);
    rep.infamy = (rep.infamy + infamy * n).max(0.0);
}
/// 평판 일 하나(JS `repEvent`).
pub fn rep_event(p: &Prog, rep: &mut Rep, kind: &str, n: f64) {
    if let Some(d) = p.rep.get(kind) {
        rep_add(rep, d.fame, d.infamy, n);
    }
}

// ---------- 장소 ----------

/// 장소 열림 식이 읽는 값.
fn place_env(s: &PState) -> Vec<(&'static str, X)> {
    vec![("fame", X::Num(s.rep.fame)), ("infamy", X::Num(s.rep.infamy)), ("tut", X::Num(s.tut))]
}
/// 열렸나.
pub fn is_open(s: &PState, id: &str) -> bool {
    s.places.open.get(id).copied().unwrap_or(false)
}
/// 이동 칸 수(JS `travelSlots`).
pub fn travel_slots(p: &Prog, from: &str, to: &str) -> f64 {
    if from == to {
        return 0.0;
    }
    let (Some(a), Some(b)) = (p.place(from), p.place(to)) else { return 0.0 };
    (hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]) / p.travel).ceil().max(1.0)
}

// ---------- 마을 ----------

/// 신뢰도.
pub fn trust_of(s: &PState, id: &str) -> f64 {
    s.villages.get(id).map_or(0.0, |v| v.trust)
}
/// 신뢰도를 더한다.
pub fn add_trust(s: &mut PState, id: &str, n: f64) {
    if let Some(v) = s.villages.get_mut(id) {
        v.trust = (v.trust + n).max(0.0);
    }
}
/// 키운다.
pub fn grow(s: &mut PState, id: &str, key: &str, n: f64) {
    if let Some(v) = s.villages.get_mut(id) {
        *v.grown.entry(key.to_string()).or_insert(0.0) += n;
    }
}
/// 다친다.
pub fn hurt_village(s: &mut PState, id: &str, key: &str, n: f64) {
    if let Some(v) = s.villages.get_mut(id) {
        *v.damage.entry(key.to_string()).or_insert(0.0) += n;
    }
}
/// 마을 보기(JS `villageView`).
fn village_view(v: &Village) -> Value {
    json!({ "trust": v.trust, "grown": v.grown, "damage": v.damage, "budget": v.budget })
}

// ---------- 일정 ----------

/// 칸을 만들며 꺼낸다(JS `cell`).
fn cell(pl: &mut Plan, i: usize) -> &mut Cell {
    if pl.cells.len() <= i {
        pl.cells.resize(i + 1, None);
    }
    pl.cells[i].get_or_insert_with(Cell::default)
}
/// 슬롯 하나.
fn slot_of<'a>(c: &'a Cell, who: &str) -> &'a Option<Slot> {
    if who == "wiz" {
        &c.wiz
    } else {
        &c.town
    }
}
/// 슬롯 하나(바꿀 수 있게).
fn slot_mut<'a>(c: &'a mut Cell, who: &str) -> &'a mut Option<Slot> {
    if who == "wiz" {
        &mut c.wiz
    } else {
        &mut c.town
    }
}
/// 일이 쓰는 슬롯.
fn need_of(slots: &str) -> Vec<&'static str> {
    match slots {
        "both" => vec!["wiz", "town"],
        "wiz" => vec!["wiz"],
        _ => vec!["town"],
    }
}
/// 넣은 일(JS `planned`).
fn planned(pl: &Plan, i: f64) -> Value {
    let c = (i >= 0.0).then(|| pl.cells.get(i as usize).and_then(Option::as_ref)).flatten();
    match c {
        Some(c) => json!({ "wiz": c.wiz, "town": c.town }),
        None => json!({ "wiz": null, "town": null }),
    }
}
/// 일을 넣는다(JS `assign`). 넣을 수 없으면 까닭.
fn assign(p: &Prog, pl: &mut Plan, now: f64, at: f64, id: &str) -> Option<&'static str> {
    let Some(a) = p.action(id) else { return Some("no_action") };
    if at < now {
        return Some("past");
    }
    let need = need_of(&a.slots);
    let (at, span) = (at as usize, a.span as usize);
    for i in at..at + span {
        for w in &need {
            if slot_of(cell(pl, i), w).is_some() {
                return Some("busy");
            }
        }
    }
    for i in at..at + span {
        for w in &need {
            *slot_mut(cell(pl, i), w) = Some(Slot { id: id.to_string(), first: i == at });
        }
    }
    None
}
/// 시작 전 일정을 한 번만 취소하고 돌려줄 금화를 반환한다(JS `cancelAction`).
pub fn cancel_action(p: &Prog, state: &mut PState, at: f64, who: &str) -> Option<f64> {
    let now = now_of(p, &state.clock);
    if at.fract() != 0.0 || at < now || !matches!(who, "wiz" | "town") {
        return None;
    }
    let place = &p.request(&state.req.active.as_ref()?.id)?.place;
    let village = state.villages.get_mut(place)?;
    let pl = state.plan.as_mut()?;
    let at = at as usize;
    let c = pl.cells.get(at)?.as_ref()?;
    let x = slot_of(c, who).clone()?;
    let a = p.action(&x.id)?;
    let need = need_of(&a.slots);
    let mut s = at;
    let same = |pl: &Plan, i: usize| pl.cells.get(i).and_then(Option::as_ref).and_then(|c| slot_of(c, who).as_ref()).is_some_and(|y| y.id == x.id);
    let first = |pl: &Plan, i: usize| pl.cells.get(i).and_then(Option::as_ref).and_then(|c| slot_of(c, who).as_ref()).is_some_and(|y| y.first);
    while s > 0 && same(pl, s - 1) && !first(pl, s) {
        s -= 1;
    }
    if s < now as usize || !first(pl, s) {
        return None;
    }
    for i in s..s + a.span as usize {
        for w in &need {
            if let Some(Some(c)) = pl.cells.get_mut(i) {
                let sl = slot_mut(c, w);
                if sl.as_ref().is_some_and(|y| y.id == x.id) {
                    *sl = None;
                }
            }
        }
    }
    village.budget += a.budget;
    Some(a.gold)
}
/// 마을 밖에서 하는 일(JS `AWAY`).
const AWAY: [&str; 3] = ["scout", "strike_root", "raze"];
/// 마법사가 이 칸에 마을 밖에 있나(JS `wizAway`).
fn wiz_away(p: &Prog, pl: &Plan, i: f64) -> bool {
    let c = (i >= 0.0).then(|| pl.cells.get(i as usize).and_then(Option::as_ref)).flatten();
    c.and_then(|c| c.wiz.as_ref()).and_then(|w| p.action(&w.id)).is_some_and(|a| a.effect.iter().any(|e| AWAY.contains(&e.kind.as_str())))
}

// ---------- 아는 것 ----------

/// 그 일을 했나 · 키운 것 · 가진 유물(JS `hasFor`).
struct Has<'a> {
    /// 이번 의뢰에서 한 일.
    did: Option<&'a BTreeMap<String, bool>>,
    /// 키운 것 − 피해 [목책, 마을 사람, 파수].
    grown: [f64; 3],
    /// 가진 유물.
    relics: &'a [String],
}
impl Has<'_> {
    /// 키운 것 하나.
    fn grown(&self, k: &str) -> f64 {
        match k {
            "wall" => self.grown[0],
            "folk" => self.grown[1],
            "watch" => self.grown[2],
            _ => 0.0,
        }
    }
}
/// 아는가(JS `knows`).
fn knows(p: &Prog, grant: &str, has: &Has, tell: bool) -> bool {
    if grant == "attack_time" && tell {
        return true;
    }
    for s in &p.knowledge {
        if !s.grants.iter().any(|g| g == grant) {
            continue;
        }
        if s.kind == "action" && has.did.is_some_and(|d| d.get(&s.key).copied().unwrap_or(false)) {
            return true;
        }
        if s.kind == "grown" && has.grown(&s.key) > 0.0 {
            return true;
        }
        if s.kind == "relic" && has.relics.iter().any(|r| r == &s.key) {
            return true;
        }
    }
    false
}

// ---------- 의뢰 안의 하루 ----------

/// 진행 중인 의뢰의 마을.
fn village_of<'a>(p: &'a Prog, s: &PState) -> Option<&'a str> {
    let a = s.req.active.as_ref()?;
    p.request(&a.id).map(|q| q.place.as_str())
}
/// 키운 것 − 피해(JS `strength`) — [목책, 마을 사람, 파수].
fn strength(s: &PState, place: &str) -> [f64; 3] {
    let Some(v) = s.villages.get(place) else { return [0.0; 3] };
    let g = |k: &str| v.grown.get(k).copied().unwrap_or(0.0);
    let d = |k: &str| v.damage.get(k).copied().unwrap_or(0.0);
    [(g("wall") - d("wall")).max(0.0), (g("folk") - d("folk")).max(0.0), g("watch")]
}
/// 아는 것의 원인(JS `hasFor`).
fn has_for<'a>(p: &Prog, s: &'a PState, relics: &'a [String]) -> Has<'a> {
    let place = village_of(p, s).unwrap_or("");
    Has { did: s.req.active.as_ref().and_then(|a| a.did.as_ref()), grown: strength(s, place), relics }
}
/// 의뢰를 받은 직후: 공격 칸 · 일정 · 한 일 기록(JS `setupDay`).
fn setup_day(p: &Prog, s: &mut PState, rnd: &mut wiz_base::rand::Rand) {
    let n = p.attack_w.len() as f64;
    let tot: f64 = p.attack_w.iter().sum();
    let Some(a) = s.req.active.as_mut() else { return };
    let Some(q) = p.request(&a.id) else { return };
    let mut attacks = Vec::new();
    if q.goal == "guard" {
        let mut d = 0.0;
        while d < q.days {
            let mut r = rnd.next() * tot;
            let mut k = 0usize;
            while r >= p.attack_w[k] {
                r -= p.attack_w[k];
                k += 1;
            }
            attacks.push((a.start - 1.0 + d) * n + k as f64);
            d += 1.0;
        }
    }
    a.attacks = Some(attacks);
    a.did = Some(BTreeMap::new());
    a.pending = Some(None);
    a.cut = Some(None);
    s.plan = Some(Plan::default());
}
/// 일을 넣을 수 있나 · 넣는다(JS `assignAction`). 성공이면 낼 금화, 실패면 까닭.
pub fn assign_action(p: &Prog, s: &mut PState, at: f64, id: &str, gold: f64) -> Result<f64, &'static str> {
    let Some(a) = s.req.active.as_ref() else { return Err("no_request") };
    let Some(act) = p.action(id) else { return Err("no_action") };
    let Some(q) = p.request(&a.id) else { return Err("no_request") };
    let place = q.place.clone();
    if q.opens.as_ref().is_some_and(|o| !o.iter().any(|x| x == id)) {
        return Err("closed");
    }
    if act.effect.iter().any(|e| e.kind == "strike_root") && !q.ends.iter().any(|e| e.on == "root") {
        return Err("no_root");
    }
    if act.effect.iter().any(|e| e.kind == "raze") && q.goal != "raze" {
        return Err("no_target");
    }
    let env = [("fame", X::Num(s.rep.fame)), ("infamy", X::Num(s.rep.infamy)), ("trust", X::Num(trust_of(s, &place)))];
    if !truth(&act.cond, &env) {
        return Err("cond");
    }
    if at.fract() != 0.0 || at + f64::from(act.span) > a.deadline * p.slots.len() as f64 {
        return Err("deadline");
    }
    if gold < act.gold {
        return Err("gold");
    }
    if s.villages.get(&place).map_or(0.0, |v| v.budget) < act.budget {
        return Err("budget");
    }
    let now = now_of(p, &s.clock);
    let Some(pl) = s.plan.as_mut() else { return Err("no_request") };
    if let Some(why) = assign(p, pl, now, at, id) {
        return Err(why);
    }
    if let Some(v) = s.villages.get_mut(&place) {
        if v.budget >= act.budget {
            v.budget -= act.budget;
        }
    }
    Ok(act.gold)
}

/// 마법사 쪽 일 효과 하나(게임이 적용한다).
#[derive(Debug, Clone, PartialEq)]
pub struct WizEffect {
    /// 틀 이름.
    pub kind: String,
    /// 값.
    pub v: f64,
    /// 일.
    pub action: String,
}

/// 공격이 오는 칸의 처리.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Attack {
    /// 마법사가 싸운다.
    Wizard,
    /// 소식을 듣고 고른다.
    Choice,
    /// 마을 혼자 싸운다.
    Alone,
}

/// 마을 혼자 싸움의 결과(JS `aloneFight`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct AloneOut {
    /// 공격.
    pub attack: f64,
    /// 방어.
    pub defense: f64,
    /// 쓰러진 마을 사람.
    pub lost: f64,
    /// 무너진 목책.
    pub broken: f64,
}

/// 칸 하나의 시작(JS `startSlot`의 결과).
#[derive(Debug, Clone, PartialEq)]
pub struct SlotStart {
    /// 마법사 쪽 효과.
    pub effects: Vec<WizEffect>,
    /// 공격.
    pub attack: Option<Attack>,
    /// 마을 혼자 싸움.
    pub alone: Option<AloneOut>,
}

/// 의뢰 일정과 자유 행동의 공통 효과.
pub(crate) fn action_effects(s: &mut PState, place: &str, act: &wiz_rules::progress_content::Action, effects: &mut Vec<WizEffect>) {
    for e in &act.effect {
        let v = num(&e.value, &[("trust", X::Num(trust_of(s, place))), ("lv", X::Num(1.0))]);
        match e.kind.as_str() {
            "fortify" => grow(s, place, "wall", v),
            "train_folk" => grow(s, place, "folk", v),
            "watch" => grow(s, place, "watch", v),
            _ => effects.push(WizEffect { kind: e.kind.clone(), v, action: act.id.clone() }),
        }
    }
}
/// 이 칸을 시작한다(JS `startSlot`).
pub fn start_slot(p: &Prog, s: &mut PState, relics: &[String]) -> SlotStart {
    let mut out = SlotStart { effects: Vec::new(), attack: None, alone: None };
    let Some(place) = village_of(p, s).map(str::to_string) else { return out };
    let now = now_of(p, &s.clock);
    let c = s.plan.as_ref().and_then(|pl| pl.cells.get(now as usize).cloned().flatten()).unwrap_or_default();
    for who in ["wiz", "town"] {
        let Some(x) = slot_of(&c, who).clone() else { continue };
        let Some(act) = p.action(&x.id) else { continue };
        if !x.first || (who == "town" && act.slots == "both") {
            continue;
        }
        if let Some(a) = s.req.active.as_mut() {
            a.did.get_or_insert_with(BTreeMap::new).insert(x.id.clone(), true);
        }
        action_effects(s, &place, act, &mut out.effects);
    }
    let is_attack = s.req.active.as_ref().and_then(|a| a.attacks.as_ref()).is_some_and(|l| l.contains(&now));
    if is_attack {
        let away = s.plan.as_ref().is_some_and(|pl| wiz_away(p, pl, now));
        let attack = if !away {
            Attack::Wizard
        } else if knows(p, "news", &has_for(p, s, relics), false) {
            Attack::Choice
        } else {
            Attack::Alone
        };
        if attack == Attack::Alone {
            out.alone = Some(apply_alone(p, s, now));
        }
        out.attack = Some(attack);
        if let Some(a) = s.req.active.as_mut() {
            a.pending = Some(match attack {
                Attack::Choice => Some("choice".into()),
                Attack::Wizard => Some("fight".into()),
                Attack::Alone => None,
            });
        }
    }
    out
}
/// 마을 혼자 싸움을 적용한다.
fn apply_alone(p: &Prog, s: &mut PState, now: f64) -> AloneOut {
    let Some(a) = s.req.active.as_ref() else { return AloneOut { attack: 0.0, defense: 0.0, lost: 0.0, broken: 0.0 } };
    let Some(q) = p.request(&a.id) else { return AloneOut { attack: 0.0, defense: 0.0, lost: 0.0, broken: 0.0 } };
    let place = q.place.clone();
    let day = (now / p.slots.len() as f64).floor() + 1.0 - a.start + 1.0;
    let v = strength(s, &place);
    let env = [("power", X::Num(q.power)), ("day", X::Num(day)), ("wall", X::Num(v[0])), ("folk", X::Num(v[1])), ("watch", X::Num(v[2]))];
    let attack = num(&p.alone.attack, &env);
    let defense = num(&p.alone.defense, &env);
    let d = [("attack", X::Num(attack)), ("defense", X::Num(defense))];
    let r = AloneOut { attack, defense, lost: num(&p.alone.lost, &d), broken: num(&p.alone.broken, &d) };
    if r.lost != 0.0 && !r.lost.is_nan() {
        hurt_village(s, &place, "folk", r.lost);
    }
    if r.broken != 0.0 && !r.broken.is_nan() {
        hurt_village(s, &place, "wall", r.broken);
    }
    r
}
/// 소식을 듣고 고른다(JS `chooseReturn`).
pub fn choose_return(p: &Prog, s: &mut PState, back: bool) -> Option<(Attack, Option<AloneOut>)> {
    if s.req.active.as_ref().and_then(|a| a.pending.clone().flatten()).as_deref() != Some("choice") {
        return None;
    }
    let now = now_of(p, &s.clock);
    if back {
        if let Some(pl) = s.plan.as_mut() {
            let mut i = now as usize;
            while let Some(Some(c)) = pl.cells.get_mut(i) {
                if i > now as usize && c.wiz.as_ref().is_some_and(|w| w.first) {
                    break;
                }
                let away = c.wiz.as_ref().and_then(|w| p.action(&w.id)).is_some_and(|a| a.effect.iter().any(|e| AWAY.contains(&e.kind.as_str())));
                if !away {
                    break;
                }
                c.wiz = None;
                i += 1;
            }
        }
        if let Some(a) = s.req.active.as_mut() {
            a.cut = Some(Some(now));
            a.pending = Some(Some("fight".into()));
        }
        return Some((Attack::Wizard, None));
    }
    if let Some(a) = s.req.active.as_mut() {
        a.pending = Some(None);
    }
    Some((Attack::Alone, Some(apply_alone(p, s, now))))
}
/// 마법사가 싸운 결과(JS `fightOutcome`).
pub fn fight_outcome(p: &Prog, s: &mut PState, lost: f64, broken: f64) {
    let Some(place) = village_of(p, s).map(str::to_string) else { return };
    if lost != 0.0 {
        hurt_village(s, &place, "folk", lost);
    }
    if broken != 0.0 {
        hurt_village(s, &place, "wall", broken);
    }
    if let Some(a) = s.req.active.as_mut() {
        a.pending = Some(None);
    }
}
/// 마을이 졌나(JS `villageLost`).
fn village_lost(p: &Prog, s: &PState) -> bool {
    let Some(place) = village_of(p, s) else { return false };
    let Some(v) = s.villages.get(place) else { return false };
    v.damage.get("folk").copied().unwrap_or(0.0) >= p.folk + v.grown.get("folk").copied().unwrap_or(0.0)
}
/// 칸을 넘긴다(JS `endSlotResult`).
fn end_slot_result(p: &Prog, s: &mut PState) -> Option<String> {
    let a = s.req.active.as_ref()?;
    if a.pending.clone().flatten().is_some() {
        return None;
    }
    let q = p.request(&a.id)?;
    if village_lost(p, s) {
        return Some("failed".into());
    }
    let deadline = a.deadline;
    let survive = q.ends.iter().find(|e| e.on == "survive").map(|e| e.result.clone());
    advance(p, &mut s.clock, 1.0);
    if s.clock.day > deadline {
        return Some(survive.unwrap_or_else(|| "failed".into()));
    }
    None
}
/// 끝 조건 하나의 결과 이름(JS `endOn`).
fn end_on(p: &Prog, s: &PState, on: &str) -> Option<String> {
    let a = s.req.active.as_ref()?;
    p.request(&a.id)?.ends.iter().find(|e| e.on == on).map(|e| e.result.clone())
}

// ---------- 진행 ----------

/// 새 진행(JS `createProgress` — 씨앗은 판 밖 정규화가 붙인다).
pub fn create_progress(p: &Prog) -> PState {
    let villages = p.places.iter().filter(|x| x.kind == "village").map(|x| (x.id.clone(), Village::default())).collect();
    let mut s = PState {
        roam: Value::Null,
        clock: Clock { day: 1.0, slot: 0.0 },
        rep: Rep { fame: 0.0, infamy: 0.0 },
        places: Places::default(),
        villages,
        req: Requests::default(),
        at: p.start.clone(),
        tut: 0.0,
        plan: None,
        seed: None,
    };
    refresh(p, &mut s);
    s
}
/// 장소 열림과 들어온 의뢰를 다시 본다(JS `refresh`).
pub fn refresh(p: &Prog, s: &mut PState) {
    let env = place_env(s);
    for pl in &p.places {
        if !is_open(s, &pl.id) && truth(&pl.open, &env) {
            s.places.open.insert(pl.id.clone(), true);
        }
    }
    let day = s.clock.day;
    // 기한이 지난 의뢰(JS `expire`)
    let gone: Vec<String> = s.req.incoming.iter().filter(|x| x.until < day).map(|x| x.id.clone()).collect();
    for id in gone {
        s.req.gone.get_or_insert_with(BTreeMap::new).insert(id, day);
    }
    s.req.incoming.retain(|x| x.until >= day);
    // 들어오는 의뢰(JS `refreshRequests`)
    s.req.incoming.retain(|x| x.until >= day);
    for q in &p.requests {
        if s.req.active.as_ref().is_some_and(|a| a.id == q.id) {
            continue;
        }
        if s.req.incoming.iter().any(|x| x.id == q.id) {
            continue;
        }
        if s.req.done.get(&q.id).is_some_and(|n| *n != 0.0) && !q.repeat {
            continue;
        }
        if s.req.gone.as_ref().and_then(|g| g.get(&q.id)).is_some_and(|d| *d == day) {
            continue;
        }
        let mut env = place_env(s);
        env.push(("trust", X::Num(trust_of(s, &q.place))));
        if !is_open(s, &q.place) || !truth(&q.cond, &env) {
            continue;
        }
        s.req.incoming.push(Incoming { id: q.id.clone(), until: day + q.wait - 1.0 });
    }
}
/// 칸을 넘긴다(JS `passSlots`).
pub fn pass_slots(p: &Prog, s: &mut PState, n: f64) {
    advance(p, &mut s.clock, n);
    refresh(p, s);
}
/// 다른 장소로 간다(JS `travel`). 쓴 칸 수, 못 가면 -1.
pub fn travel(p: &Prog, s: &mut PState, to: &str) -> f64 {
    if p.place(to).is_none() || !is_open(s, to) || s.req.active.is_some() {
        return -1.0;
    }
    let n = travel_slots(p, &s.at, to);
    s.at = to.to_string();
    pass_slots(p, s, n);
    n
}
/// 지금 있는 마을의 의뢰를 받는다(JS `acceptRequest`).
pub fn accept_request(p: &Prog, s: &mut PState, id: &str, rnd: &mut wiz_base::rand::Rand) -> bool {
    let Some(q) = p.request(id) else { return false };
    if q.place != s.at {
        return false;
    }
    // 다음 날이 되기 전에 수락 기한을 확인한다(JS requests.accept).
    if s.req.active.is_some() {
        return false;
    }
    let Some(i) = s.req.incoming.iter().position(|x| x.id == id) else { return false };
    s.req.incoming.remove(i);
    let day = s.clock.day + if s.clock.slot == 0.0 { 0.0 } else { 1.0 };
    s.req.active = Some(Active { id: id.to_string(), start: day, deadline: day + q.days - 1.0, attacks: None, did: None, pending: None, cut: None });
    if s.clock.slot != 0.0 {
        let n = p.slots.len() as f64 - s.clock.slot;
        pass_slots(p, s, n);
    }
    // 마을 예산(JS villages.startRequest)
    let budget = p.budget_of(trust_of(s, &q.place)).floor();
    if let Some(v) = s.villages.get_mut(&q.place) {
        v.budget = budget;
        v.damage.clear();
    }
    setup_day(p, s, rnd);
    true
}
/// 끝난 의뢰(결과 이름, 금화).
pub type Finished = (String, f64);
/// 칸을 끝낸다(JS `endSlot`).
pub fn end_slot(p: &Prog, s: &mut PState) -> Option<Finished> {
    let Some(r) = end_slot_result(p, s) else {
        refresh(p, s);
        return None;
    };
    let g = finish_request(p, s, &r);
    Some((r, g))
}
/// 끝 조건이 채워졌다(JS `reachEnd`).
pub fn reach_end(p: &Prog, s: &mut PState, on: &str) -> Option<Finished> {
    let r = end_on(p, s, on)?;
    let g = finish_request(p, s, &r);
    Some((r, g))
}
/// 의뢰를 결과로 끝낸다(`abandoned` · `failed` — JS `abandonRequest` · `failActive`).
pub fn end_active(p: &Prog, s: &mut PState, result: &str) -> f64 {
    let Some(a) = s.req.active.as_mut() else { return 0.0 };
    a.pending = Some(None);
    finish_request(p, s, result)
}
/// 진행 중인 의뢰를 끝낸다(JS `finishRequest`). 마법사 돈 보상.
pub fn finish_request(p: &Prog, s: &mut PState, result: &str) -> f64 {
    let Some(a) = s.req.active.take() else { return 0.0 };
    let Some(r) = p.results.get(result).copied() else { return 0.0 };
    if r.ok != 0.0 {
        *s.req.done.entry(a.id.clone()).or_insert(0.0) += 1.0;
    }
    let Some(q) = p.request(&a.id) else { return 0.0 };
    rep_add(&mut s.rep, r.fame, r.infamy, 1.0);
    add_trust(s, &q.place, r.trust);
    if let Some(v) = s.villages.get_mut(&q.place) {
        v.damage.clear();
        v.budget = 0.0;
    }
    if q.tutorial && r.ok != 0.0 {
        s.tut = 1.0;
    }
    s.plan = None;
    refresh(p, s);
    if r.ok != 0.0 {
        q.reward
    } else {
        0.0
    }
}
/// 평판 일(싸움에서 생긴 일 — JS `worldEvent`).
pub fn world_event(p: &Prog, s: &mut PState, kind: &str, n: f64, place: Option<&str>, trust_kind: Option<&str>) {
    rep_event(p, &mut s.rep, kind, n);
    if let (Some(place), Some(tk)) = (place, trust_kind) {
        let t = p.trust.get(tk).copied().unwrap_or(0.0);
        add_trust(s, place, t * n);
    }
}
/// 진행 보기(JS `progressView`).
pub fn progress_view(p: &Prog, s: &PState, relics: &[String]) -> Value {
    let now = now_of(p, &s.clock);
    let a = s.req.active.as_ref();
    let open: Vec<&str> = p.places.iter().filter(|x| is_open(s, &x.id)).map(|x| x.id.as_str()).collect();
    let here: Vec<&str> = s.req.incoming.iter().filter(|x| p.request(&x.id).is_some_and(|q| q.place == s.at)).map(|x| x.id.as_str()).collect();
    let villages: Map<String, Value> = s.villages.iter().map(|(k, v)| (k.clone(), village_view(v))).collect();
    let plan = match (&s.plan, a) {
        (Some(pl), Some(_)) => Value::Array((0..p.slots.len()).map(|k| planned(pl, now + k as f64)).collect()),
        _ => Value::Null,
    };
    let has = has_for(p, s, relics);
    let attacks = match a.and_then(|a| a.attacks.as_ref().map(|l| (a, l))) {
        Some((a, l)) if knows(p, "attack_time", &has, p.request(&a.id).is_some_and(|q| q.tell)) => json!(l.iter().filter(|t| **t >= now).collect::<Vec<_>>()),
        _ => Value::Null,
    };
    let news = a.and_then(|a| a.attacks.as_ref()).is_some() && knows(p, "news", &has, false);
    let travel: Map<String, Value> = open.iter().map(|id| (id.to_string(), json!(travel_slots(p, &s.at, id)))).collect();
    json!({
        "clock": clock_view(p, &s.clock), "rep": { "fame": s.rep.fame, "infamy": s.rep.infamy }, "at": s.at, "tut": s.tut, "open": open, "here": here,
        "req": { "incoming": s.req.incoming, "active": s.req.active, "done": s.req.done },
        "villages": villages, "plan": plan, "attacks": attacks, "news": news, "travel": travel,
    })
}
