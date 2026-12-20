//! 판 밖 — 금화 · 강화 단계(lv) · 해금(unl) · 끝낸 의뢰 수(done) · 가진 장비(equip) · 장착(load: 마법 네 쪽 · 동료 · 장비 네 쪽).
//! 저장할 모양(serde)만 정한다. 실제로 저장소에 쓰는 것은 진입점(4-server)이다. JS `engine/3-run/meta.js`.
//!
//! 판 밖 데이터([`Meta`])는 이 모듈의 함수로만 바꾼다.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;
use wiz_rules::board::{Bb, Board, BoardCell, Keyed, Load, SIDE_KEYS};
use wiz_rules::Content;

/// 장착(마법 네 쪽 · 동료 · 장비 네 쪽).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct LoadOut {
    /// 동료.
    #[serde(default)]
    pub ally: Option<String>,
    /// 쪽 → 마법.
    pub spells: BTreeMap<String, Option<String>>,
    /// 쪽 → 장비.
    pub equip: BTreeMap<String, Option<String>>,
}

/// 판 밖 값(저장하는 모양 — JS `G.meta`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Meta {
    /// 몸과 장비의 공통 배치, 마법별 경로.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(crate) weave: Option<Value>,
    /// 첫 수업 진행 및 마법서에 기록한 회로. 이전 저장에는 없다.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(crate) lesson: Option<Value>,
    /// 영구 수집 및 수령 이력(JS와 동일한 선택 필드).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(crate) claimed: Option<Vec<String>>,
    /// 영구 수집 및 수령 이력(JS와 동일한 선택 필드).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(crate) encounters: Option<Vec<String>>,
    /// 영구 수집 및 수령 이력(JS와 동일한 선택 필드).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(crate) collection: Option<Vec<String>>,
    /// 금화.
    gold: f64,
    /// 강화 이름 → 단계.
    lv: BTreeMap<String, f64>,
    /// 해금한 마법 · 동료.
    unl: BTreeMap<String, bool>,
    /// 끝낸 의뢰 수.
    done: f64,
    /// 가진 장비.
    equip: Vec<String>,
    /// 장착.
    pub(crate) load: LoadOut,
    /// 비선형 진행(세계 시계 · 평판 · 마을 · 의뢰 — PROGRESSION.md).
    pub(crate) prog: crate::progress::PState,
    /// 가진 룬 · 젬(영구 — 놓인 것은 자리째).
    pub(crate) pieces: Vec<PieceRec>,
    /// 가진 마법서(산 차례 — 마법서 읽기가 앞에서부터 고른다).
    pub(crate) books: Keyed<bool>,
    /// 마법마다 숙련.
    pub(crate) mastery: BTreeMap<String, f64>,
    /// 가진 유물(영구 — 아주 귀함).
    pub(crate) relics: Vec<String>,
}

/// 가진 조각 하나(JS `{ type, key, lv, x?, y?, rot? }` — 가방에 있으면 자리가 없다).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PieceRec {
    /// 종류(`rune` | `gem`).
    #[serde(rename = "type")]
    pub ty: String,
    /// 이름.
    pub key: String,
    /// 단계.
    pub lv: f64,
    /// 놓인 자리 x.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub x: Option<i32>,
    /// 놓인 자리 y.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub y: Option<i32>,
    /// 돌림.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub rot: Option<u32>,
}

/// 처음 장착(JS `{ ally: null, ...C.START_LOAD }`).
fn start_load(c: &Content) -> LoadOut {
    let sl = &c.base().meta().start_load;
    LoadOut {
        ally: sl.ally.clone(),
        spells: sl.spells.iter().map(|(k, v)| (k.to_string(), v.clone())).collect(),
        equip: sl.equip.iter().map(|(k, v)| (k.to_string(), v.clone())).collect(),
    }
}

/// 값 하나를 타입으로 — 없거나 모양이 맞지 않으면 `None`.
fn field<T: serde::de::DeserializeOwned>(o: &serde_json::Map<String, Value>, k: &str) -> Option<T> {
    o.get(k).and_then(|v| serde_json::from_value(v.clone()).ok())
}

/// JS `v || 0`.
pub(crate) fn or0(v: f64) -> f64 {
    if v != 0.0 && !v.is_nan() {
        v
    } else {
        0.0
    }
}

/// 교재의 룬 순서대로 같은 열을 따라 발현까지 이었는지 검사한다.
fn matches_lesson(lesson: &Value, circuit: &Value) -> bool {
    let (Some(rows), Some(runes), Some(src)) = (lesson["rows"].as_array(), lesson["runes"].as_str(), circuit["sources"].as_str()) else { return false };
    let Some(col) = rows.first().and_then(Value::as_str).and_then(|row| row.find(src)) else { return false };
    if src.len() != 1 || rows.len() != runes.len() {
        return false;
    }
    let mut board = [b'.'; 12];
    let mut links = serde_json::Map::new();
    let mut prev = None;
    for (row, rune) in rows.iter().zip(runes.bytes()) {
        let Some(cell) = row.as_str().and_then(|s| s.as_bytes().get(col)).copied() else { return false };
        if !(b'a'..=b'l').contains(&cell) {
            return false;
        }
        board[usize::from(cell - b'a')] = rune;
        let name = char::from(cell).to_string();
        if let Some(u) = prev {
            links.insert(u, Value::String(name.clone()));
        }
        prev = Some(name);
    }
    if let Some(u) = prev {
        links.insert(u, Value::from("*"));
    }
    circuit.as_object().is_some_and(|obj| obj.len() == 3)
        && circuit["board"].as_str().is_some_and(|s| s.as_bytes() == board)
        && circuit["links"].as_object() == Some(&links)
}

impl Meta {
    /// 도입부에서 수업을 마칠 때까지 여정 명령을 막는다.
    pub(crate) fn studying(&self) -> bool {
        self.lesson.as_ref().is_some_and(|l| l["stage"] == "tower")
    }

    /// 교재와 일치하는 회로를 한 번만 기록하고 장착한다.
    pub(crate) fn inscribe(&mut self, lesson: &Value, circuit: &Value) -> bool {
        if !self.studying() || !matches_lesson(lesson, circuit) {
            return false;
        }
        let (Some(spell), Some(side)) = (lesson["spell"].as_str(), lesson["side"].as_str()) else { return false };
        self.lesson = Some(serde_json::json!({"stage":"learned","circuit":circuit}));
        self.books.set(spell, true);
        self.set_unlocked(spell);
        self.weave = Some(serde_json::json!({"board":circuit["board"],"routes":{(spell):{"sources":circuit["sources"],"links":circuit["links"]}}}));
        for (s, id) in &mut self.load.spells {
            *id = (s == side).then(|| spell.to_owned());
        }
        true
    }

    /// 저장된 값(없거나 깨졌으면 빈 값)을 받아 빈 칸을 처음 값으로 채운다(JS `normalizeMeta`). 칸마다 모양이 맞지 않으면 그 칸만 처음 값.
    pub fn normalize(c: &Content, raw: Option<&Value>) -> Meta {
        let empty = serde_json::Map::new();
        let o = raw.and_then(Value::as_object).unwrap_or(&empty);
        Meta {
            weave: field(o, "weave"),
            lesson: field(o, "lesson"),
            collection: field(o, "collection"),
            encounters: field(o, "encounters"),
            claimed: field(o, "claimed"),
            gold: field(o, "gold").unwrap_or(0.0),
            lv: field(o, "lv").unwrap_or_default(),
            unl: field(o, "unl").unwrap_or_default(),
            done: field(o, "done").unwrap_or(0.0),
            equip: field(o, "equip").unwrap_or_else(|| c.base().meta().start_equip.clone()),
            load: field(o, "load").unwrap_or_else(|| start_load(c)),
            prog: {
                let mut p: crate::progress::PState = field(o, "prog").unwrap_or_else(|| crate::progress::create_progress(c.prog()));
                if p.seed.is_none() {
                    p.seed = Some(12345); // 틀: 진행의 처음 씨앗(JS normalizeMeta)
                }
                p
            },
            pieces: field(o, "pieces").unwrap_or_default(),
            books: field(o, "books").unwrap_or_default(),
            mastery: field(o, "mastery").unwrap_or_default(),
            relics: field(o, "relics").unwrap_or_default(),
        }
    }
    /// 금화를 정한다(시험 명령).
    pub(crate) fn set_gold(&mut self, v: f64) {
        self.gold = v;
    }
    /// 금화를 쓴다.
    pub(crate) fn spend(&mut self, n: f64) {
        self.gold -= n;
    }
    /// 장비를 얻는다.
    pub(crate) fn add_equip(&mut self, id: &str) {
        self.equip.push(id.to_string());
    }
    /// 마법 · 동료를 연다.
    pub(crate) fn set_unlocked(&mut self, id: &str) {
        self.unl.insert(id.to_string(), true);
    }
    /// 숙련(없으면 0).
    pub fn mastery(&self, id: &str) -> f64 {
        or0(self.mastery.get(id).copied().unwrap_or(0.0))
    }
    /// 금화.
    pub fn gold(&self) -> f64 {
        self.gold
    }
    /// 강화 단계(없으면 0 — JS `m.lv[id] || 0`).
    pub fn lv(&self, id: &str) -> f64 {
        or0(self.lv.get(id).copied().unwrap_or(0.0))
    }
    /// 해금했나.
    pub fn unlocked(&self, id: &str) -> bool {
        self.unl.get(id).copied().unwrap_or(false)
    }
    /// 끝낸 의뢰 수.
    pub fn done(&self) -> f64 {
        self.done
    }
    /// 가진 장비.
    pub fn equip(&self) -> &[String] {
        &self.equip
    }
    /// 장착.
    pub fn load(&self) -> &LoadOut {
        &self.load
    }
}

/// 해금 값이 있나(JS `s.unlock` 참).
fn has_unlock(u: Option<u32>) -> bool {
    u.is_some_and(|u| u != 0)
}

/// 아는 마법(해금이 없거나 해금한 것 — JS `knownSpells`).
pub fn known_spells(c: &Content, m: &Meta) -> Vec<String> {
    c.spell_ids()
        .filter(|id| {
            c.spell(id).is_some_and(|s| {
                if m.weave.is_some() && s.circuit.is_some() {
                    m.weave.as_ref().is_some_and(|w| w["routes"][*id].is_object())
                } else {
                    !has_unlock(s.unlock) || m.unlocked(id)
                }
            })
        })
        .map(str::to_string)
        .collect()
}

/// 아는 동료(해금 값이 있고 해금한 것 — JS `knownAllies`).
pub fn known_allies(c: &Content, m: &Meta) -> Vec<String> {
    c.allies().filter(|(id, u)| has_unlock(*u) && m.unlocked(id)).map(|(id, _)| id.to_string()).collect()
}

/// 살 수 있는 것이 있나(JS `canBuy`).
pub fn can_buy(c: &Content, m: &Meta) -> bool {
    for u in &c.base().meta().upgrades {
        let l = m.lv(&u.id);
        if l < f64::from(u.max) && m.gold >= c.upgrade_cost(&u.cost, l) {
            return true;
        }
    }
    for (id, unlock) in c.allies() {
        if let Some(u) = unlock.filter(|u| *u != 0) {
            if !m.unlocked(id) && m.gold >= f64::from(u) {
                return true;
            }
        }
    }
    false
}

/// 강화 하나를 산다(JS `buyUpgrade`).
pub fn buy_upgrade(c: &Content, m: &mut Meta, id: &str) -> bool {
    let Some(u) = c.base().meta().upgrades.iter().find(|u| u.id == id) else { return false };
    let l = m.lv(id);
    let cost = c.upgrade_cost(&u.cost, l);
    if m.gold < cost || l >= f64::from(u.max) {
        return false;
    }
    m.gold -= cost;
    m.lv.insert(id.to_string(), l + 1.0);
    true
}

/// 동료를 해금한다(값은 내용 데이터의 unlock — JS `unlock`). 마법은 마법서 · 배우기로만 얻는다(PROGRESSION.md §7).
pub fn unlock(c: &Content, m: &mut Meta, id: &str) -> bool {
    let u = c.allies().find(|(k, _)| *k == id).map(|(_, u)| u);
    let Some(Some(u)) = u else { return false };
    if u == 0 || m.unlocked(id) || m.gold < f64::from(u) {
        return false;
    }
    m.gold -= f64::from(u);
    m.unl.insert(id.to_string(), true);
    true
}

/// 목록에서 지금 값의 다음(없으면 처음 — JS `cand[(cand.indexOf(v) + 1) % cand.length]`). 빈 목록이면 `None`.
fn next_of(cand: &[Option<String>], v: &Option<String>) -> Option<Option<String>> {
    if cand.is_empty() {
        return None;
    }
    let i = cand.iter().position(|x| x == v).map_or(0, |i| i + 1);
    Some(cand[i % cand.len()].clone())
}

/// 장착 창: 마법 자리 `s`를 다음 후보로(최대 3개, 하나는 남긴다 — JS `cycleLoadSpell`).
pub fn cycle_load_spell(c: &Content, m: &mut Meta, s: &str) {
    let used: Vec<String> = SIDE_KEYS.iter().filter(|k| **k != s).filter_map(|k| m.load.spells.get(*k).cloned().flatten()).collect();
    let mut uniq = used.clone();
    uniq.sort();
    uniq.dedup();
    let n = uniq.len();
    let known = known_spells(c, m);
    let opts: Vec<Option<String>> =
        std::iter::once(None).chain(known.iter().filter(|id| !used.contains(id)).map(|id| Some(id.clone()))).filter(|o| o.is_some() || n > 0).collect();
    let cand = if n >= c.rules().load.max_spells as usize { vec![None] } else { opts };
    let cur = m.load.spells.get(s).cloned().flatten();
    let next = next_of(&cand, &cur).flatten();
    m.load.spells.insert(s.to_string(), next);
    if !SIDE_KEYS.iter().any(|k| m.load.spells.get(*k).is_some_and(Option::is_some)) {
        m.load.spells.insert(s.to_string(), known.first().cloned());
    }
}

/// 장착 창: 동료를 다음으로(JS `cycleLoadAlly`).
pub fn cycle_load_ally(c: &Content, m: &mut Meta) {
    let o: Vec<Option<String>> = std::iter::once(None).chain(known_allies(c, m).into_iter().map(Some)).collect();
    if let Some(v) = next_of(&o, &m.load.ally) {
        m.load.ally = v;
    }
}

/// 장착 창: 쪽 `s`의 장비를 다음으로(JS `cycleLoadEquip`).
pub fn cycle_load_equip(c: &Content, m: &mut Meta, s: &str) {
    let eqs = &c.base().board().equips;
    let o: Vec<Option<String>> =
        std::iter::once(None).chain(m.equip.iter().filter(|k| eqs.get(k).is_some_and(|e| e.side == s)).map(|k| Some(k.clone()))).collect();
    let cur = m.load.equip.get(s).cloned().flatten();
    if let Some(v) = next_of(&o, &cur) {
        m.load.equip.insert(s.to_string(), v);
    }
}

/// 장착의 쪽 `side` 장비를 정한다.
pub fn set_load_equip(m: &mut Meta, side: &str, id: &str) {
    m.load.equip.insert(side.to_string(), Some(id.to_string()));
}

/// 금화를 더한다.
pub fn add_gold(m: &mut Meta, n: f64) {
    m.gold += n;
}

/// 의뢰 `mi`를 끝냄(JS `finishMission`).
pub fn finish_mission(m: &mut Meta, mi: usize) {
    m.done = wiz_base::math::max(or0(m.done), mi as f64 + 1.0);
}

/// 아직 없는 장비 하나를 얻는다(없으면 `None` — JS `gainEquip`).
pub fn gain_equip(c: &Content, m: &mut Meta, rnd: &mut wiz_base::rand::Rand) -> Option<String> {
    let pool: Vec<&str> = c.base().board().equips.keys().filter(|k| !m.equip.iter().any(|e| e == k)).collect();
    if pool.is_empty() {
        return None;
    }
    let id = pool[(rnd.next() * pool.len() as f64) as usize].to_string();
    m.equip.push(id.clone());
    Some(id)
}

/// 장착을 판의 장착으로(키 차례는 쪽 이름 차례).
pub(crate) fn keyed(m: &BTreeMap<String, Option<String>>) -> Keyed<Option<String>> {
    Keyed(m.iter().map(|(k, v)| (k.clone(), v.clone())).collect())
}

/// 강화 하나의 요약.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct UpgradeView {
    /// 이름.
    pub id: String,
    /// 지금 단계.
    pub lv: f64,
    /// 최대.
    pub max: u32,
    /// 다음 값.
    pub cost: f64,
}

/// 아는 것.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Known {
    /// 마법.
    pub spells: Vec<String>,
    /// 동료.
    pub allies: Vec<String>,
}

/// 몸 회로 미리보기.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Preview {
    /// 칸들.
    pub cells: Vec<BoardCell>,
    /// 둘러싼 상자.
    pub bb: Option<Bb>,
}

/// 메시지로 보낼 판 밖 요약(JS `metaView`).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MetaView {
    /// 몸과 장비의 공통 배치, 마법별 경로.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(crate) weave: Option<Value>,
    /// 첫 수업 진행 및 마법서에 기록한 회로. 이전 저장에는 없다.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(crate) lesson: Option<Value>,
    /// 금화.
    pub gold: f64,
    /// 강화 단계.
    pub lv: BTreeMap<String, f64>,
    /// 해금.
    pub unl: BTreeMap<String, bool>,
    /// 끝낸 의뢰 수.
    pub done: f64,
    /// 가진 장비.
    pub equip: Vec<String>,
    /// 장착.
    pub load: LoadOut,
    /// 가진 룬 · 젬.
    pub pieces: Vec<PieceRec>,
    /// 가진 마법서.
    pub books: Keyed<bool>,
    /// 숙련.
    pub mastery: BTreeMap<String, f64>,
    /// 가진 유물.
    pub relics: Vec<String>,
    /// 강화들.
    pub upgrades: Vec<UpgradeView>,
    /// 아는 것.
    pub known: Known,
    /// 살 수 있는 것이 있나.
    pub can_buy: bool,
    /// 마법 수의 최대.
    pub max_spells: usize,
    /// 몸 회로 미리보기.
    pub preview: Preview,
    /// 로비(장소 · 의뢰 · 이동 · 파는 것 — JS `lobbyView`).
    pub lobby: Value,
    /// 이어할 판의 요약(로비에서 판 안 저장이 있을 때만 — docs/SAVE.md).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub saved: Option<crate::save::Summary>,
}

/// 판 밖 요약(JS `metaView`).
pub fn meta_view(c: &Content, m: &Meta) -> MetaView {
    let mut b = Board::new(Load { equip: keyed(&m.load.equip), slots: keyed(&m.load.spells), levels: Keyed::default(), order: Vec::new() });
    b.weave = m.weave.clone();
    b.build(c, c.body_open(|k| m.lv(k)));
    MetaView {
        weave: m.weave.clone(),
        lesson: m.lesson.clone(),
        gold: m.gold,
        lv: m.lv.clone(),
        unl: m.unl.clone(),
        done: or0(m.done),
        equip: m.equip.clone(),
        load: m.load.clone(),
        pieces: m.pieces.clone(),
        books: m.books.clone(),
        mastery: m.mastery.clone(),
        relics: m.relics.clone(),
        upgrades: c
            .base()
            .meta()
            .upgrades
            .iter()
            .map(|u| UpgradeView { id: u.id.clone(), lv: m.lv(&u.id), max: u.max, cost: c.upgrade_cost(&u.cost, m.lv(&u.id)) })
            .collect(),
        known: Known { spells: known_spells(c, m), allies: known_allies(c, m) },
        can_buy: can_buy(c, m),
        max_spells: c.rules().load.max_spells as usize,
        preview: Preview { cells: b.cells().to_vec(), bb: b.bb() },
        lobby: Value::Null,
        saved: None,
    }
}
