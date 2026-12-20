//! 판 — 몸 회로 + 장비 회로. 마법 자리(심장 상하좌우), 조각(룬 · 젬) 놓기 · 돌리기 · 들기 · 팔기, 흐름 계산, ★칸, 마법마다 고침 값.
//! JS `engine/2-rules/board.js`.
//!
//! 좌표: 몸 회로 왼쪽 위가 (0,0), 심장은 (H0,H0). 장비 칸은 몸 밖(음수나 BS 이상)에 놓인다. 마법은 심장 상하좌우 자리(slot)에 장착하고,
//! 흐름은 그 자리에서 바깥쪽으로 나간다. 이 모듈의 데이터([`Board`])는 이 모듈의 함수로만 바꾼다.
//! 효과 종류(틀 `frame::EFFECT_KINDS`)마다의 동작은 [`Mod::apply`]에 있다.

use crate::content::{Content, Stats};
use serde::ser::{SerializeMap, Serializer};
use serde::Serialize;
use wiz_base::data::Piece as PieceDef;

/// 쪽 이름(JS `SIDE_KEYS`) — 마법 자리 · 장비가 붙는 쪽, 흐름을 보는 차례.
pub const SIDE_KEYS: [&str; 4] = ["n", "e", "s", "w"];
/// 조각 화살표 방향(회전 0~3).
const FDIRS: [[i32; 2]; 4] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/// 흐름이 지나는 조각 수의 최대. 틀: 판이 아무리 커도 흐름 계산이 끝나게(JS와 같은 값).
const FLOW_MAX: usize = 40;

/// 마법 하나에 걸리는 보정(JS `MOD0()`의 모양).
#[derive(Debug, Clone, PartialEq)]
pub struct Mod {
    /// 피해 배율.
    mul: f64,
    /// 범위 배율.
    r_mul: f64,
    /// 마나 배율.
    cost_mul: f64,
    /// 옮김 더함.
    chain_add: f64,
    /// 나뉨(0이면 없음).
    split: f64,
    /// 메아리 확률.
    echo: f64,
    /// 맞은 적에게 붙이는 것.
    add: AddFlags,
}

/// 맞은 적에게 붙이는 상태(JS `add: { burn: 1, chill: 1 }`).
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct AddFlags {
    /// 불탐.
    pub burn: bool,
    /// 느림.
    pub chill: bool,
}

impl Serialize for AddFlags {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        let mut m = s.serialize_map(None)?;
        if self.burn {
            m.serialize_entry("burn", &1)?;
        }
        if self.chill {
            m.serialize_entry("chill", &1)?;
        }
        m.end()
    }
}

impl<'de> serde::Deserialize<'de> for AddFlags {
    /// [`AddFlags`]의 `Serialize`가 쓴 모양(`{burn: 1, chill: 1}`, 없는 것은 빠짐)을 읽는다 — 저장한 마법 수치.
    fn deserialize<D: serde::Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        /// 저장된 모양.
        #[derive(serde::Deserialize)]
        struct Raw {
            /// 태움.
            #[serde(default)]
            burn: Option<u8>,
            /// 얼림.
            #[serde(default)]
            chill: Option<u8>,
        }
        let r = Raw::deserialize(d)?;
        Ok(AddFlags { burn: r.burn.is_some(), chill: r.chill.is_some() })
    }
}

impl Serialize for Mod {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        let mut m = s.serialize_map(Some(7))?;
        m.serialize_entry("mul", &self.mul)?;
        m.serialize_entry("rMul", &self.r_mul)?;
        m.serialize_entry("costMul", &self.cost_mul)?;
        m.serialize_entry("chainAdd", &self.chain_add)?;
        m.serialize_entry("split", &self.split)?;
        m.serialize_entry("echo", &self.echo)?;
        m.serialize_entry("add", &self.add)?;
        m.end()
    }
}

impl Default for Mod {
    /// 보정 없음(JS `MOD0()`).
    fn default() -> Self {
        Mod { mul: 1.0, r_mul: 1.0, cost_mul: 1.0, chain_add: 0.0, split: 0.0, echo: 0.0, add: AddFlags::default() }
    }
}

impl Mod {
    /// 효과 종류 `kind`(틀 `frame::EFFECT_KINDS`)를 값 `v`로 적용한다(JS `EFFECT[kind](m, v)`). 값이 없으면 NaN으로 계산한다(JS `undefined`).
    pub fn apply(&mut self, kind: &str, v: Option<f64>) {
        let v = v.unwrap_or(f64::NAN);
        match kind {
            "mul" => self.mul *= v,
            "burn" => self.add.burn = true,
            "chill" => self.add.chill = true,
            "range" => self.r_mul *= v,
            "chain" => self.chain_add += v,
            "cost" => self.cost_mul *= v,
            "split" => self.split = v,
            "echo" => self.echo = wiz_base::math::max(self.echo, v),
            // 세울 때 검사가 틀에 없는 종류를 막는다.
            _ => {}
        }
    }
    /// 피해 배율.
    pub fn mul(&self) -> f64 {
        self.mul
    }
    /// 나뉨.
    pub fn split(&self) -> f64 {
        self.split
    }
}

/// 조각 종류.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, serde::Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PieceType {
    /// 룬.
    Rune,
    /// 젬.
    Gem,
}

impl PieceType {
    /// 메시지 · 명령의 이름에서.
    pub fn of(name: &str) -> Option<PieceType> {
        match name {
            "rune" => Some(PieceType::Rune),
            "gem" => Some(PieceType::Gem),
            _ => None,
        }
    }
}

/// 조각 하나(판 · 손 · 가방).
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Piece {
    /// 판 안 번호.
    uid: u32,
    /// 종류.
    ty: PieceType,
    /// 내용 이름.
    key: String,
    /// 단계.
    lv: u32,
    /// 놓인 x.
    x: i32,
    /// 놓인 y.
    y: i32,
    /// 회전(0~3).
    rot: u32,
}

impl Piece {
    /// 판 안 번호.
    pub fn uid(&self) -> u32 {
        self.uid
    }
    /// 종류.
    pub fn ty(&self) -> PieceType {
        self.ty
    }
    /// 내용 이름.
    pub fn key(&self) -> &str {
        &self.key
    }
    /// 단계.
    pub fn lv(&self) -> u32 {
        self.lv
    }
    /// 놓인 x.
    pub fn x(&self) -> i32 {
        self.x
    }
    /// 놓인 y.
    pub fn y(&self) -> i32 {
        self.y
    }
    /// 회전.
    pub fn rot(&self) -> u32 {
        self.rot
    }
}

/// 판의 칸 하나(JS `{ x, y, kind, side?, eq?, sp? }`).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct BoardCell {
    /// x.
    pub x: i32,
    /// y.
    pub y: i32,
    /// `body` | `heart` | `slot` | `equip`.
    pub kind: &'static str,
    /// 쪽(자리 · 장비 칸).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub side: Option<String>,
    /// 장비 이름(장비 칸).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub eq: Option<String>,
    /// 특수 칸 이름.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sp: Option<String>,
}

/// 칸들을 둘러싼 상자.
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
pub struct Bb {
    /// 왼쪽.
    pub x0: i32,
    /// 위.
    pub y0: i32,
    /// 오른쪽.
    pub x1: i32,
    /// 아래.
    pub y1: i32,
}

/// 마법 하나의 흐름(JS `B.paths[id]`): 자리 · 지나간 조각 · 지나간 ★칸.
#[derive(Debug, Clone, PartialEq)]
struct FlowPath {
    /// 쪽.
    side: String,
    /// 지나간 조각 번호.
    pieces: Vec<u32>,
    /// (조각 번호, 특수 칸 이름).
    sps: Vec<(u32, String)>,
}

/// 이름 → 값 목록(키 차례를 지키는 JSON 객체 — JS 객체의 `{ ... }` 복사).
#[derive(Debug, Clone, PartialEq)]
pub struct Keyed<V>(pub Vec<(String, V)>);

impl<V> Default for Keyed<V> {
    fn default() -> Self {
        Keyed(Vec::new())
    }
}

impl<V> Keyed<V> {
    /// 이름의 값.
    pub fn get(&self, k: &str) -> Option<&V> {
        self.0.iter().find(|(x, _)| x == k).map(|(_, v)| v)
    }
    /// 이름의 값을 정한다(없으면 끝에 더함).
    pub fn set(&mut self, k: &str, v: V) {
        match self.0.iter_mut().find(|(x, _)| x == k) {
            Some(p) => p.1 = v,
            None => self.0.push((k.to_string(), v)),
        }
    }
}

impl<V: Serialize> Serialize for Keyed<V> {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        let mut m = s.serialize_map(Some(self.0.len()))?;
        for (k, v) in &self.0 {
            m.serialize_entry(k, v)?;
        }
        m.end()
    }
}

impl<'de, V: serde::Deserialize<'de>> serde::Deserialize<'de> for Keyed<V> {
    fn deserialize<D: serde::Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        /// 키 차례를 지키며 읽는 방문자.
        struct Vis<V>(std::marker::PhantomData<V>);
        impl<'de, V: serde::Deserialize<'de>> serde::de::Visitor<'de> for Vis<V> {
            type Value = Keyed<V>;
            fn expecting(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
                f.write_str("이름 → 값 객체")
            }
            fn visit_map<A: serde::de::MapAccess<'de>>(self, mut m: A) -> Result<Keyed<V>, A::Error> {
                let mut out = Keyed::default();
                while let Some((k, v)) = m.next_entry::<String, V>()? {
                    out.set(&k, v);
                }
                Ok(out)
            }
        }
        d.deserialize_map(Vis(std::marker::PhantomData))
    }
}

/// 판을 만들 때의 장착(JS `createBoard(load)`).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct Load {
    /// 쪽 → 장비.
    pub equip: Keyed<Option<String>>,
    /// 쪽 → 마법.
    pub slots: Keyed<Option<String>>,
    /// 마법 → 단계.
    pub levels: Keyed<u32>,
    /// 마법 차례(고른 슬롯 번호의 차례).
    pub order: Vec<String>,
}

/// 판(JS `createBoard`의 `B`).
#[derive(Debug, Clone, PartialEq)]
pub struct Board {
    /// 배치 한 벌과 주문마다 다른 경로.
    pub weave: Option<serde_json::Value>,
    /// 쪽 → 장비.
    equip: Keyed<Option<String>>,
    /// 쪽 → 마법.
    slots: Keyed<Option<String>>,
    /// 마법 → 단계.
    levels: Keyed<u32>,
    /// 마법 차례.
    order: Vec<String>,
    /// 칸들(지은 차례 — 없으면 아직 짓지 않음).
    cells: Option<Vec<BoardCell>>,
    /// 둘러싼 상자.
    bb: Option<Bb>,
    /// 판 위 조각들(놓은 차례).
    pieces: Vec<Piece>,
    /// 가방.
    bag: Vec<Piece>,
    /// 손에 든 조각.
    hand: Option<Piece>,
    /// 마법 → 고침 값.
    mods: Keyed<Mod>,
    /// 마법 → 흐름.
    paths: Keyed<FlowPath>,
    /// 다음 조각 번호.
    uid: u32,
}

/// 조각 정의(룬 · 젬).
fn def_of<'a>(c: &'a Content, ty: PieceType, key: &str) -> Option<&'a PieceDef> {
    let p = c.base().pieces();
    match ty {
        PieceType::Rune => p.runes.get(key),
        PieceType::Gem => p.gems.get(key),
    }
}

/// 심장 자리(JS `(size-1)/2`).
fn h0(c: &Content) -> i32 {
    (c.base().board().body.size as i32 - 1) / 2
}

/// 조각의 모양(돌린 뒤 왼쪽 위를 0으로 — JS `shapeOf`).
fn shape_of(c: &Content, ty: PieceType, key: &str, rot: u32) -> Vec<[i32; 2]> {
    let Some(d) = def_of(c, ty, key) else { return Vec::new() };
    let mut cs: Vec<[i32; 2]> = d.shape.clone();
    for _ in 0..rot {
        cs = cs.into_iter().map(|[x, y]| [-y, x]).collect();
    }
    let mx = cs.iter().map(|v| v[0]).min().unwrap_or(0);
    let my = cs.iter().map(|v| v[1]).min().unwrap_or(0);
    cs.into_iter().map(|[x, y]| [x - mx, y - my]).collect()
}

/// 조각이 차지하는 칸(JS `cellsOf`).
fn cells_of(c: &Content, q: &Piece) -> Vec<[i32; 2]> {
    shape_of(c, q.ty, &q.key, q.rot).into_iter().map(|[x, y]| [x + q.x, y + q.y]).collect()
}

/// 조각의 나가는 칸: 화살표 방향으로 가장 끝(같으면 위 · 왼쪽 — JS `outCell`).
/// 틀: 앞쪽 거리를 100배로 먼저 보고, 같으면 위 · 왼쪽.
fn out_cell(c: &Content, q: &Piece) -> [i32; 2] {
    let [dx, dy] = FDIRS[(q.rot % 4) as usize];
    let mut best = [0, 0];
    let mut bs = i64::MIN;
    for [x, y] in cells_of(c, q) {
        let s = i64::from(x * dx + y * dy) * 100 - i64::from(x * dy.abs() + y * dx.abs());
        if s > bs {
            bs = s;
            best = [x, y];
        }
    }
    best
}

/// 조각 하나의 메시지 모양(판 위).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct PieceView {
    /// 번호.
    pub uid: u32,
    /// 종류.
    #[serde(rename = "type")]
    pub ty: PieceType,
    /// 이름.
    pub key: String,
    /// 단계.
    pub lv: u32,
    /// x.
    pub x: i32,
    /// y.
    pub y: i32,
    /// 회전.
    pub rot: u32,
    /// 차지하는 칸.
    pub cells: Vec<[i32; 2]>,
    /// 나가는 칸.
    pub out: [i32; 2],
}

/// 조각 하나의 메시지 모양(가방 · 손).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct LoosePieceView {
    /// 번호.
    pub uid: u32,
    /// 종류.
    #[serde(rename = "type")]
    pub ty: PieceType,
    /// 이름.
    pub key: String,
    /// 단계.
    pub lv: u32,
    /// 회전.
    pub rot: u32,
    /// 모양.
    pub shape: Vec<[i32; 2]>,
}

/// 마법 자리 하나의 흐름(메시지).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct PathView {
    /// 마법.
    pub spell: String,
    /// 지나간 조각 번호.
    pub pieces: Vec<u32>,
    /// (조각 번호, 특수 칸).
    pub sps: Vec<(u32, String)>,
    /// 선을 그릴 칸(끝은 `[x, y, 1]`).
    pub pts: Vec<Vec<i32>>,
}

/// 메시지로 보낼 판의 모양(JS `boardView`).
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct BoardView {
    /// 칸들.
    pub cells: Vec<BoardCell>,
    /// 둘러싼 상자.
    pub bb: Option<Bb>,
    /// 쪽 → 마법.
    pub slots: Keyed<Option<String>>,
    /// 쪽 → 장비.
    pub equip: Keyed<Option<String>>,
    /// 마법 → 단계.
    pub levels: Keyed<u32>,
    /// 마법 차례.
    pub order: Vec<String>,
    /// 판 위 조각.
    pub pieces: Vec<PieceView>,
    /// 가방.
    pub bag: Vec<LoosePieceView>,
    /// 손.
    pub hand: Option<LoosePieceView>,
    /// 마법 → 고침 값.
    pub mods: Keyed<Mod>,
    /// 쪽 → 흐름.
    pub paths: Keyed<PathView>,
    /// 마법 → 마나.
    pub costs: Keyed<f64>,
    /// 마법 → 이번 단계의 능력치(판 고침 값 전).
    pub stats: Keyed<Stats>,
}

/// 마법 하나의 이번 수치(JS `spellP`) — 능력치 × 판 고침 값. 날아가는 화염구 · 메아리 폭발이 들고 간다.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct SpellParams {
    /// 발사 당시의 물리 상태. 옛 비행 중 저장은 기존 수치대로 끝낸다.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pulse: Option<crate::weave::Pulse>,
    /// 폭발 없이 직접 맞히는 투사체.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub direct: bool,
    /// 능력치(데이터 이름 그대로 — `dmg` · `r` · `breakR` · `chain`은 고침 값을 건 것).
    pub stats: Stats,
    /// 피해(없으면 NaN).
    #[serde(with = "wiz_base::save::fnum")]
    pub dmg: f64,
    /// 범위.
    #[serde(with = "wiz_base::save::fnum")]
    pub r: f64,
    /// 부수는 범위(대지).
    #[serde(with = "wiz_base::save::fnum")]
    pub break_r: f64,
    /// 옮겨 가는 수(번개).
    #[serde(with = "wiz_base::save::fnum")]
    pub chain: f64,
    /// 나뉨.
    #[serde(with = "wiz_base::save::fnum")]
    pub split: f64,
    /// 메아리 확률.
    #[serde(with = "wiz_base::save::fnum")]
    pub echo_p: f64,
    /// 맞은 적에게 붙이는 것.
    pub add: AddFlags,
    /// 메아리 폭발인가.
    pub echo: bool,
}

/// 저장할 판 — 장착 · 조각(판 · 가방 · 손) · 번호(JS `saveBoard`). 칸 · 흐름 · 고침 값은 복원할 때 다시 계산한다.
/// 이름 → 값의 칸은 (이름, 값) 짝의 줄로 써서 차례를 지킨다.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct BoardSave {
    /// 배치와 경로. 옛 저장에는 없다.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    weave: Option<serde_json::Value>,
    /// 쪽 → 장비.
    equip: Vec<(String, Option<String>)>,
    /// 쪽 → 마법.
    slots: Vec<(String, Option<String>)>,
    /// 마법 → 단계.
    levels: Vec<(String, u32)>,
    /// 마법 차례.
    order: Vec<String>,
    /// 판의 조각.
    pieces: Vec<Piece>,
    /// 가방.
    bag: Vec<Piece>,
    /// 손에 든 조각.
    hand: Option<Piece>,
    /// 다음 조각 번호.
    uid: u32,
}

impl Board {
    /// 저장할 값(JS `saveBoard`).
    pub fn save(&self) -> BoardSave {
        BoardSave {
            weave: self.weave.clone(),
            equip: self.equip.0.clone(),
            slots: self.slots.0.clone(),
            levels: self.levels.0.clone(),
            order: self.order.clone(),
            pieces: self.pieces.clone(),
            bag: self.bag.clone(),
            hand: self.hand.clone(),
            uid: self.uid,
        }
    }

    /// 저장한 판을 되살린다(JS `loadBoard`) — 칸을 짓고(`open`: 판이 쓰는 몸 열린 칸 수) 흐름 · 고침 값을 다시 계산한다.
    pub fn load(c: &Content, s: &BoardSave, open: f64) -> Board {
        let mut b = Board::new(Load { equip: Keyed(s.equip.clone()), slots: Keyed(s.slots.clone()), levels: Keyed(s.levels.clone()), order: s.order.clone() });
        b.pieces = s.pieces.clone();
        b.weave = s.weave.clone();
        b.bag = s.bag.clone();
        b.hand = s.hand.clone();
        b.uid = s.uid;
        b.build(c, open);
        b.sync(c);
        b
    }

    /// 새 판(JS `createBoard`).
    pub fn new(load: Load) -> Board {
        Board {
            weave: None,
            equip: load.equip,
            slots: load.slots,
            levels: load.levels,
            order: load.order,
            cells: None,
            bb: None,
            pieces: Vec::new(),
            bag: Vec::new(),
            hand: None,
            mods: Keyed::default(),
            paths: Keyed::default(),
            uid: 1,
        }
    }

    /// 조각 보유 이력과 숙련을 보존해 장착·경로만 바꾼다.
    pub fn rewire(&mut self, load: Load) {
        self.hand_to_bag();
        self.equip = load.equip;
        self.slots = load.slots;
        self.levels = load.levels;
        self.order = load.order;
    }
    /// 마법 차례.
    pub fn order(&self) -> &[String] {
        &self.order
    }
    /// 마법 단계(없으면 `None`).
    pub fn level(&self, id: &str) -> Option<u32> {
        self.levels.get(id).copied()
    }
    /// 마법 단계를 정한다(숙련 — JS `G.board.levels[id] = …`).
    pub fn set_level(&mut self, id: &str, lv: u32) {
        self.levels.set(id, lv);
    }
    /// 손에 든 조각.
    pub fn hand(&self) -> Option<&Piece> {
        self.hand.as_ref()
    }
    /// 가방.
    pub fn bag(&self) -> &[Piece] {
        &self.bag
    }
    /// 판 위 조각.
    pub fn pieces(&self) -> &[Piece] {
        &self.pieces
    }
    /// 칸들.
    pub fn cells(&self) -> &[BoardCell] {
        self.cells.as_deref().unwrap_or(&[])
    }
    /// 둘러싼 상자.
    pub fn bb(&self) -> Option<Bb> {
        self.bb
    }

    /// 칸 (x, y).
    fn cell(&self, x: i32, y: i32) -> Option<&BoardCell> {
        self.cells.as_ref()?.iter().find(|c| c.x == x && c.y == y)
    }

    /// 칸을 다시 짓는다(강화로 더 열린 몸 칸 수 `open`, 장비 — JS `buildBoard`). 칸이 없어진 자리의 조각은 가방으로.
    /// 열린 몸 칸: 심장 둘레 `board.core` 폭 + 심장의 십자 줄(틀: 마법 자리에서 흐름이 나가는 줄) + OPEN_ORDER의 앞 `open`칸.
    pub fn build(&mut self, c: &Content, open: f64) {
        if self.weave.is_some() {
            self.bag.append(&mut self.pieces);
            self.cells = None;
            self.bb = None;
            return;
        }
        let bf = c.base().board();
        let core = c.rules().board.core;
        let h = h0(c);
        let mut cells: Vec<BoardCell> = Vec::new();
        let add = |cells: &mut Vec<BoardCell>, x: i32, y: i32| {
            if !cells.iter().any(|q| q.x == x && q.y == y) {
                cells.push(BoardCell { x, y, kind: "body", side: None, eq: None, sp: None });
            }
        };
        for dy in -h..=h {
            for dx in -h..=h {
                if f64::from(dx.abs().max(dy.abs())) <= core || dx == 0 || dy == 0 {
                    add(&mut cells, h + dx, h + dy);
                }
            }
        }
        for [dx, dy] in bf.body.open_order.iter().take(open as usize) {
            add(&mut cells, h + dx, h + dy);
        }
        if let Some(q) = cells.iter_mut().find(|q| q.x == h && q.y == h) {
            q.kind = "heart";
        }
        for s in SIDE_KEYS {
            let Some([dx, dy]) = bf.sides.get(s) else { continue };
            if let Some(q) = cells.iter_mut().find(|q| q.x == h + dx && q.y == h + dy) {
                q.kind = "slot";
                q.side = Some(s.to_string());
            }
        }
        let bs = bf.body.size as i32;
        let eq_xy = |side: &str, d: i32, o: i32| match side {
            "n" => [h + o, -1 - d],
            "s" => [h + o, bs + d],
            "e" => [bs + d, h + o],
            _ => [-1 - d, h + o],
        };
        for s in SIDE_KEYS {
            let Some(Some(id)) = self.equip.get(s) else { continue };
            let Some(e) = bf.equips.get(id) else { continue };
            for [d, o] in &e.cells {
                let [x, y] = eq_xy(s, *d, *o);
                let cell = BoardCell { x, y, kind: "equip", side: Some(s.to_string()), eq: Some(id.clone()), sp: None };
                match cells.iter_mut().find(|q| q.x == x && q.y == y) {
                    Some(q) => *q = cell,
                    None => cells.push(cell),
                }
            }
            for (d, o, sp) in &e.special {
                let [x, y] = eq_xy(s, *d, *o);
                if let Some(q) = cells.iter_mut().find(|q| q.x == x && q.y == y) {
                    q.sp = Some(sp.clone());
                }
            }
        }
        self.bb = Some(Bb {
            x0: cells.iter().map(|q| q.x).min().unwrap_or(0),
            y0: cells.iter().map(|q| q.y).min().unwrap_or(0),
            x1: cells.iter().map(|q| q.x).max().unwrap_or(0),
            y1: cells.iter().map(|q| q.y).max().unwrap_or(0),
        });
        self.cells = Some(cells);
        let snapshot: Vec<u32> = self.pieces.iter().map(|q| q.uid).collect();
        for uid in snapshot {
            let Some(i) = self.pieces.iter().position(|q| q.uid == uid) else { continue };
            let (x, y) = (self.pieces[i].x, self.pieces[i].y);
            if !self.fits(c, &self.pieces[i], x, y) {
                let q = self.pieces.remove(i);
                self.bag.push(q);
            }
        }
    }

    /// 조각을 놓을 수 있는 칸인가(몸 · 장비).
    fn placeable(&self, x: i32, y: i32) -> bool {
        self.cell(x, y).is_some_and(|c| c.kind == "body" || c.kind == "equip")
    }

    /// 조각 `pc`가 (x, y)에 들어가나(다른 조각과 겹치지 않고 — JS `fits`).
    fn fits(&self, c: &Content, pc: &Piece, x: i32, y: i32) -> bool {
        for [cx, cy] in shape_of(c, pc.ty, &pc.key, pc.rot) {
            let (xx, yy) = (cx + x, cy + y);
            if !self.placeable(xx, yy) {
                return false;
            }
            for q in &self.pieces {
                if q.uid != pc.uid && cells_of(c, q).iter().any(|&[a, b]| a == xx && b == yy) {
                    return false;
                }
            }
        }
        true
    }

    /// 칸 (x, y)를 차지한 조각(JS `pieceAt`).
    fn piece_at(&self, c: &Content, x: i32, y: i32) -> Option<&Piece> {
        self.pieces.iter().find(|q| cells_of(c, q).iter().any(|&[a, b]| a == x && b == y))
    }

    /// 마법 자리에서 시작한 흐름(JS `flowTrace`): 지나간 조각 번호와 선을 그릴 칸(끝은 멈춘 자리, 표시 1).
    fn flow_trace(&self, c: &Content, side: &str) -> (Vec<u32>, Vec<Vec<i32>>) {
        let h = h0(c);
        let Some(&[dx, dy]) = c.base().board().sides.get(side) else { return (Vec::new(), Vec::new()) };
        let mut pieces = Vec::new();
        let mut pts = vec![vec![h + dx, h + dy]];
        let (mut ox, mut oy, mut dir) = (h + dx, h + dy, [dx, dy]);
        for _ in 0..FLOW_MAX {
            let (nx, ny) = (ox + dir[0], oy + dir[1]);
            let q = self.piece_at(c, nx, ny);
            let Some(q) = q.filter(|q| !pieces.contains(&q.uid)) else {
                pts.push(vec![nx, ny, 1]);
                break;
            };
            pieces.push(q.uid);
            pts.push(vec![nx, ny]);
            let o = out_cell(c, q);
            if o != [nx, ny] {
                pts.push(o.to_vec());
            }
            ox = o[0];
            oy = o[1];
            dir = FDIRS[(q.rot % 4) as usize];
        }
        (pieces, pts)
    }

    /// 판이 바뀔 때마다(JS `boardSync`): 마법마다 흐름 → 고침 값, ★칸. 판 전체 효과(최대 마나 더함)를 돌려준다.
    pub fn sync(&mut self, c: &Content) -> f64 {
        self.mods = Keyed::default();
        if self.weave.is_some() {
            self.paths = Keyed::default();
            return 0.0;
        }
        self.paths = Keyed::default();
        for s in SIDE_KEYS {
            let Some(Some(id)) = self.slots.get(s).cloned() else { continue };
            let mut m = Mod::default();
            let (pieces, _) = self.flow_trace(c, s);
            let kind = c.spell(&id).map_or("", |sp| sp.kind.as_str()).to_string();
            let mut sps = Vec::new();
            for uid in &pieces {
                let Some(q) = self.pieces.iter().find(|q| q.uid == *uid) else { continue };
                if let Some(d) = def_of(c, q.ty, &q.key) {
                    c.apply_effects(&mut m, &d.effects, f64::from(q.lv), &kind);
                }
                for [x, y] in cells_of(c, q) {
                    if let Some(sp) = self.cell(x, y).and_then(|cell| cell.sp.clone()) {
                        if let Some(spec) = c.base().board().special.get(&sp) {
                            c.apply_effects(&mut m, &spec.effects, 1.0, &kind);
                        }
                        sps.push((q.uid, sp));
                    }
                }
            }
            self.mods.set(&id, m);
            self.paths.set(&id, FlowPath { side: s.to_string(), pieces, sps });
        }
        let mut gl = 0.0;
        for q in &self.pieces {
            if let Some(d) = def_of(c, q.ty, &q.key) {
                c.apply_global(&mut gl, &d.effects, f64::from(q.lv));
            }
        }
        gl
    }

    /// 현재 배치에서 다시 푼다. 이전 저장은 보유하던 주문의 원본 배치를 쓴다.
    pub fn pulse(&self, c: &Content, id: &str) -> Option<crate::weave::Pulse> {
        let prior = c.spell(id)?.circuit.as_ref()?;
        let (board, path) = match &self.weave {
            Some(w) => (&w["board"], &w["routes"][id]),
            None => (&prior["board"], prior),
        };
        crate::weave::solve(c, board.as_str()?, path)
    }
    /// 숙련과 회로의 출력을 계산한다.
    fn display_stats(&self, c: &Content, id: &str, pulse: Option<&crate::weave::Pulse>) -> Stats {
        let mut p = c.stats(id, f64::from(self.level(id).unwrap_or(1).max(1)));
        if let Some(shot) = pulse {
            let o = shot.at(10.);
            p.push("dmg", o.dmg * p.get("gain"));
            p.push("r", o.r);
        }
        p
    }
    /// 마법 `id`의 이번 수치(단계 수치 × 판 고침 값 — JS `spellP`).
    pub fn spell_p(&self, c: &Content, id: &str) -> SpellParams {
        let pulse = self.pulse(c, id);
        let p = self.display_stats(c, id, pulse.as_ref());
        let d0 = Mod::default();
        let m = self.mods.get(id).unwrap_or(&d0);
        let scaled = |name: &str, f: &dyn Fn(f64) -> f64| if p.has(name) { f(p.get(name)) } else { f64::NAN };
        SpellParams {
            direct: pulse.as_ref().is_some_and(|s| !s.at(10.).hot),
            pulse,
            dmg: scaled("dmg", &|v| v * m.mul),
            r: scaled("r", &|v| v * m.r_mul),
            break_r: scaled("breakR", &|v| v * m.r_mul),
            chain: scaled("chain", &|v| v + m.chain_add),
            split: m.split,
            echo_p: m.echo,
            add: m.add,
            echo: false,
            stats: p,
        }
    }
    /// 마법 `id`의 마나(JS `spellCost` — data/rules.json `spells.min_cost` 이상).
    pub fn spell_cost(&self, c: &Content, id: &str) -> f64 {
        self.cost_of(c, id, self.pulse(c, id).map_or_else(|| c.spell(id).map_or(f64::NAN, |s| s.cost), |p| p.cost))
    }

    /// 마법 `id`의 흐름에서 바탕 마나 `base`가 드는 값(JS `spellCost(C, B, id, base)`) — 마나 줄임을 곱해 반올림, `min_cost` 이상.
    pub fn cost_of(&self, c: &Content, id: &str, base: f64) -> f64 {
        let d0 = Mod::default();
        let m = self.mods.get(id).unwrap_or(&d0);
        wiz_base::math::max(c.rules().spells.min_cost, wiz_base::math::round(base * m.cost_mul))
    }

    /// 이미 가진(판 · 손 · 가방) 같은 조각의 단계(JS `haveOf`).
    pub fn have_of(&self, ty: PieceType, key: &str) -> Option<&Piece> {
        let same = |q: &&Piece| q.ty == ty && q.key == key;
        self.pieces.iter().find(same).or(self.hand.as_ref().filter(same)).or_else(|| self.bag.iter().find(same))
    }
    /// 이미 가진 같은 조각의 단계를 하나 올린다(JS `mergeUp(haveOf(…))`). 올린 단계, 없으면 `None`.
    pub fn merge_up(&mut self, ty: PieceType, key: &str) -> Option<u32> {
        let same = |q: &Piece| q.ty == ty && q.key == key;
        let q = if let Some(i) = self.pieces.iter().position(same) {
            &mut self.pieces[i]
        } else if self.hand.as_ref().is_some_and(same) {
            self.hand.as_mut()?
        } else {
            let i = self.bag.iter().position(same)?;
            &mut self.bag[i]
        };
        q.lv += 1;
        Some(q.lv)
    }
    /// 새 조각을 손에 든다(JS `holdNew`). 번호를 돌려준다.
    pub fn hold_new(&mut self, ty: PieceType, key: &str) -> u32 {
        let uid = self.uid;
        self.uid += 1;
        self.hand = Some(Piece { uid, ty, key: key.to_string(), lv: 1, x: 0, y: 0, rot: 0 });
        uid
    }
    /// 손의 조각 단계 · 회전을 정한다(시험 명령의 `place`).
    pub fn set_hand(&mut self, lv: u32, rot: u32) {
        if let Some(h) = &mut self.hand {
            h.lv = lv;
            h.rot = rot;
        }
    }
    /// 손을 비운다(놓지 못한 조각을 버림 — 시험 명령).
    pub fn drop_hand(&mut self) {
        self.hand = None;
    }
    /// 가방의 조각 `uid`를 손에 든다(JS `holdFromBag`). 손이 차 있거나 없으면 거짓.
    pub fn hold_from_bag(&mut self, uid: u32) -> bool {
        let Some(i) = self.bag.iter().position(|q| q.uid == uid) else { return false };
        if self.hand.is_some() {
            return false;
        }
        self.hand = Some(self.bag.remove(i));
        true
    }
    /// 손의 조각을 가방에(JS `handToBag`).
    pub fn hand_to_bag(&mut self) {
        if let Some(h) = self.hand.take() {
            self.bag.push(h);
        }
    }
    /// 손의 조각을 (x, y)에 놓는다(JS `place`). 놓은 조각 번호, 못 놓으면 `None`.
    pub fn place(&mut self, c: &Content, x: i32, y: i32) -> Option<u32> {
        let h = self.hand.as_ref()?;
        if !self.fits(c, h, x, y) {
            return None;
        }
        let mut h = self.hand.take()?;
        h.x = x;
        h.y = y;
        let uid = h.uid;
        self.pieces.push(h);
        Some(uid)
    }
    /// 손의 조각(없으면 판 위 `uid` 조각)을 돌린다(JS `rotate`). 돌릴 것이 없으면 `None`, 판 위 조각이 돌린 뒤 자리가 모자라 되돌렸으면 `Some(false)`.
    pub fn rotate(&mut self, c: &Content, uid: u32) -> Option<bool> {
        if let Some(h) = &mut self.hand {
            h.rot = (h.rot + 1) % 4;
            return Some(true);
        }
        let i = self.pieces.iter().position(|q| q.uid == uid)?;
        let old = self.pieces[i].rot;
        self.pieces[i].rot = (old + 1) % 4;
        let (x, y) = (self.pieces[i].x, self.pieces[i].y);
        if !self.fits(c, &self.pieces[i], x, y) {
            self.pieces[i].rot = old;
            return Some(false);
        }
        Some(true)
    }
    /// 판 위 `uid` 조각을 손에 든다(JS `lift`).
    pub fn lift(&mut self, uid: u32) -> bool {
        if self.hand.is_some() {
            return false;
        }
        let Some(i) = self.pieces.iter().position(|q| q.uid == uid) else { return false };
        self.hand = Some(self.pieces.remove(i));
        true
    }
    /// 손의 조각(없으면 판 위 `uid` 조각)을 판다(JS `sell`). 판 값, 팔 것이 없으면 `None`.
    pub fn sell(&mut self, c: &Content, uid: u32) -> Option<f64> {
        let it = match &self.hand {
            Some(h) => h.clone(),
            None => self.pieces.iter().find(|q| q.uid == uid)?.clone(),
        };
        let price = def_of(c, it.ty, &it.key).map_or(f64::NAN, |d| f64::from(d.price));
        let v = c.piece_sell(price, f64::from(it.lv));
        if self.hand.is_some() {
            self.hand = None;
        } else {
            self.pieces.retain(|q| q.uid != it.uid);
        }
        Some(v)
    }
    /// 쪽 `side`의 장비를 바꾼다.
    pub fn set_equip(&mut self, side: &str, id: &str) {
        self.equip.set(side, Some(id.to_string()));
    }
    /// 마법 단계를 하나 올린다(JS `levelUp`).
    pub fn level_up(&mut self, id: &str) {
        let l = self.levels.get(id).copied().filter(|l| *l != 0).unwrap_or(1);
        self.levels.set(id, l + 1);
    }

    /// 메시지로 보낼 판의 모양(JS `boardView`).
    pub fn view(&self, c: &Content) -> BoardView {
        let piece = |q: &Piece| PieceView {
            uid: q.uid,
            ty: q.ty,
            key: q.key.clone(),
            lv: q.lv,
            x: q.x,
            y: q.y,
            rot: q.rot,
            cells: cells_of(c, q),
            out: out_cell(c, q),
        };
        let loose = |q: &Piece| LoosePieceView { uid: q.uid, ty: q.ty, key: q.key.clone(), lv: q.lv, rot: q.rot, shape: shape_of(c, q.ty, &q.key, q.rot) };
        let mut paths = Keyed::default();
        for s in SIDE_KEYS.into_iter().filter(|_| self.weave.is_none()) {
            let Some(Some(id)) = self.slots.get(s) else { continue };
            let (_, pts) = self.flow_trace(c, s);
            let p = self.paths.get(id);
            paths.set(s, PathView { spell: id.clone(), pieces: p.map_or(Vec::new(), |p| p.pieces.clone()), sps: p.map_or(Vec::new(), |p| p.sps.clone()), pts });
        }
        let mut costs = Keyed::default();
        let mut stats = Keyed::default();
        for id in &self.order {
            costs.set(id, self.spell_cost(c, id));
            stats.set(id, self.display_stats(c, id, self.pulse(c, id).as_ref()));
        }
        BoardView {
            cells: self.cells().to_vec(),
            bb: self.bb,
            slots: self.slots.clone(),
            equip: self.equip.clone(),
            levels: self.levels.clone(),
            order: self.order.clone(),
            pieces: self.pieces.iter().map(piece).collect(),
            bag: self.bag.iter().map(loose).collect(),
            hand: self.hand.as_ref().map(loose),
            mods: self.mods.clone(),
            paths,
            costs,
            stats,
        }
    }
}

/// 판의 조각 하나를 판 위 번호로 찾는 데 쓰는 모양(가방의 품목 목록).
pub fn piece_def_price(c: &Content, ty: PieceType, key: &str) -> Option<f64> {
    def_of(c, ty, key).map(|d| f64::from(d.price))
}

/// 조각 정의의 단계 최대.
pub fn piece_def_max(c: &Content, ty: PieceType, key: &str) -> Option<u32> {
    def_of(c, ty, key).map(|d| d.max)
}
