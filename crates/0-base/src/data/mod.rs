//! 내용 데이터 — `data/*.json`을 글자로 받아 읽고, 세울 때 검사한다(JS `engine/2-rules/content.js`의 `build`와 같은 검사).
//!
//! 검사: 모든 식을 파싱하고 그 식이 읽는 이름이 허용 목록([`frame`]) 안인지, 효과 종류가 틀에 있는지,
//! 참조(적 · 장비 쪽 · 특수 칸 · 시작 장비)가 있는지. 틀리면 「데이터 오류 — 위치: 까닭」의 [`DataError`]를 돌려준다(패닉하지 않음).
//! 세계 배치(`data/world.json`)는 칸 세계의 크기를 아는 1-world가 [`world::build`]로 따로 세운다.
//! 규칙 수치(`data/rules.json`)는 [`rules`] — 엔진만 읽는다(full 메시지의 content인 [`FILES`]와 세계 배치에는 들지 않는다).
//! 효과를 실제로 적용하는 코드는 2-rules의 일이다. 파일을 여는 것은 부르는 쪽 몫이다 — [`build`]는 파일 이름 → 글자를 받는다.

pub mod frame;
pub mod night;
pub mod rules;
mod types;
pub mod world;

pub use types::*;

use std::fmt;

/// 읽는 파일들(`data/<이름>.json`), 검사하는 차례(JS `FILES`에서 세계 배치 · 규칙 수치를 뺀 것 — 이 둘은 [`world::FILE`] · [`rules::FILE`]).
pub const FILES: [&str; 11] = ["spells", "enemies", "allies", "meta", "missions", "reactions", "relics", "board", "pieces", "shop", "activities"];

/// 데이터 오류의 갈래(시험이 알맞은 오류로 멈췄는지 볼 때 쓴다).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DataErrorKind {
    /// 파일이 없음.
    NoFile,
    /// JSON 형식 · 모양이 맞지 않음(빠진 칸 포함).
    Format,
    /// 식을 파싱하지 못함.
    BadExpr,
    /// 식이 읽을 수 없는 이름을 읽음.
    UnknownName,
    /// 틀에 없는 효과 · 규칙 · 반응 종류.
    UnknownKind,
    /// 값이 있어야 하는 효과에 값이 없음.
    NoValue,
    /// 없는 것을 가리킴(적 · 쪽 · 특수 칸 · 장비).
    NoRef,
    /// 식을 계산한 값이 쓸 수 없음(밤 웨이브 계산 등).
    Eval,
    /// 값이 놓일 수 있는 범위 밖(세계 밖의 집 · 폐허 등).
    Range,
}

/// 데이터 오류 — 위치와 까닭.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DataError {
    /// 위치(`spells.fire.stats.dmg` 꼴, 파일 단위 오류는 파일 이름).
    pub at: String,
    /// 갈래.
    pub kind: DataErrorKind,
    /// 까닭.
    pub why: String,
}

impl fmt::Display for DataError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "데이터 오류 — {}: {}", self.at, self.why)
    }
}

impl std::error::Error for DataError {}

/// 오류 하나를 만든다.
fn fail<T>(at: impl Into<String>, kind: DataErrorKind, why: impl Into<String>) -> Result<T, DataError> {
    Err(DataError { at: at.into(), kind, why: why.into() })
}

/// 검사를 지난 내용 데이터 전체. [`build`]로만 만든다.
#[derive(Debug, Clone, PartialEq)]
pub struct Content {
    /// `spells.json`
    spells: SpellsFile,
    /// `enemies.json`
    enemies: EnemiesFile,
    /// `allies.json`
    allies: AlliesFile,
    /// `meta.json`
    meta: MetaFile,
    /// `missions.json`
    missions: MissionsFile,
    /// `reactions.json`
    reactions: ReactionsFile,
    /// `relics.json`
    relics: RelicsFile,
    /// `board.json`
    board: BoardFile,
    /// `pieces.json`
    pieces: PiecesFile,
    /// `shop.json`
    shop: ShopFile,
    /// `activities.json`
    activities: ActivitiesFile,
    /// `rules.json`
    rules: rules::Rules,
}

impl Content {
    /// 마법.
    pub fn spells(&self) -> &SpellsFile {
        &self.spells
    }
    /// 적.
    pub fn enemies(&self) -> &EnemiesFile {
        &self.enemies
    }
    /// 동료.
    pub fn allies(&self) -> &AlliesFile {
        &self.allies
    }
    /// 판 밖 강화 · 시작 장비.
    pub fn meta(&self) -> &MetaFile {
        &self.meta
    }
    /// 의뢰와 밤 규칙.
    pub fn missions(&self) -> &MissionsFile {
        &self.missions
    }
    /// 반응과 표식.
    pub fn reactions(&self) -> &ReactionsFile {
        &self.reactions
    }
    /// 유물.
    pub fn relics(&self) -> &RelicsFile {
        &self.relics
    }
    /// 판.
    pub fn board(&self) -> &BoardFile {
        &self.board
    }
    /// 룬과 젬.
    pub fn pieces(&self) -> &PiecesFile {
        &self.pieces
    }
    /// 웨이브 상점.
    pub fn shop(&self) -> &ShopFile {
        &self.shop
    }
    /// 낮의 활동.
    pub fn activities(&self) -> &ActivitiesFile {
        &self.activities
    }
    /// 규칙 수치.
    pub fn rules(&self) -> &rules::Rules {
        &self.rules
    }
    /// 의뢰 하나의 `day`일째 밤의 웨이브(JS `night(M, d, weak)`) — [`night::plan`].
    pub fn night(&self, mission: &Mission, day: u32, weak: bool) -> Result<night::NightPlan, DataError> {
        night::plan(&self.missions.night, mission, day, weak)
    }
}

/// 파일 하나를 타입으로 읽는다.
fn read<T: serde::de::DeserializeOwned>(name: &str, src: &str) -> Result<T, DataError> {
    serde_json::from_str(src).or_else(|e| fail(name, DataErrorKind::Format, format!("형식이 맞지 않음 — {e}")))
}

/// 식 하나를 검사한다: 파싱되는가, 읽는 이름이 `allowed` 안인가(JS `expr`).
pub(crate) fn check_expr(at: &str, f: &Formula, allowed: &[&str]) -> Result<(), DataError> {
    let e = match f.expr() {
        Ok(e) => e,
        Err(p) => return fail(at, DataErrorKind::BadExpr, format!("식 '{}' — {p}", f.src())),
    };
    for n in e.names() {
        if !allowed.contains(&n.as_str()) {
            return fail(at, DataErrorKind::UnknownName, format!("식 '{}'이 모르는 값 {n}을 읽음 (읽을 수 있는 값: {})", f.src(), allowed.join(", ")));
        }
    }
    Ok(())
}

/// 조각 · 특수 칸의 효과 목록을 검사한다(JS `pieceEffects`).
fn check_piece_effects(at: &str, effects: &[PieceEffect], vars: &[&str]) -> Result<(), DataError> {
    for (i, e) in effects.iter().enumerate() {
        let w = format!("{at}.effects[{i}]");
        if e.global {
            if !frame::GLOBAL_KINDS.contains(&e.kind.as_str()) {
                return fail(&w, DataErrorKind::UnknownKind, format!("판 전체 효과 종류가 아님: {}", e.kind));
            }
            match &e.value {
                Some(v) => check_expr(&w, v, vars)?,
                None => return fail(&w, DataErrorKind::NoValue, format!("효과 {}에 value가 없음", e.kind)),
            }
            continue;
        }
        if !frame::EFFECT_KINDS.contains(&e.kind.as_str()) {
            return fail(&w, DataErrorKind::UnknownKind, format!("모르는 효과 종류: {} (있는 것: {})", e.kind, frame::EFFECT_KINDS.join(", ")));
        }
        match &e.value {
            Some(v) => check_expr(&w, v, vars)?,
            None if !frame::EFFECT_NO_VALUE.contains(&e.kind.as_str()) => {
                return fail(&w, DataErrorKind::NoValue, format!("효과 {}에 value가 없음", e.kind));
            }
            None => {}
        }
        if let Some(c) = &e.when {
            check_expr(&w, c, vars)?;
        }
    }
    Ok(())
}

/// 파일 이름 → 글자에서 내용 데이터를 세우고 검사한다. 검사 차례는 JS `build`와 같다 — 처음 만난 오류 하나를 돌려준다.
pub fn build<'a>(file: impl Fn(&str) -> Option<&'a str>) -> Result<Content, DataError> {
    let mut src = Vec::with_capacity(FILES.len());
    for f in FILES {
        match file(f) {
            Some(s) => src.push(s),
            None => return fail(f, DataErrorKind::NoFile, "파일이 없음"),
        }
    }
    let Some(rules_src) = file(rules::FILE) else { return fail(rules::FILE, DataErrorKind::NoFile, "파일이 없음") };
    let c = Content {
        spells: read(FILES[0], src[0])?,
        enemies: read(FILES[1], src[1])?,
        allies: read(FILES[2], src[2])?,
        meta: read(FILES[3], src[3])?,
        missions: read(FILES[4], src[4])?,
        reactions: read(FILES[5], src[5])?,
        relics: read(FILES[6], src[6])?,
        board: read(FILES[7], src[7])?,
        pieces: read(FILES[8], src[8])?,
        shop: read(FILES[9], src[9])?,
        activities: read(FILES[10], src[10])?,
        rules: read(rules::FILE, rules_src)?,
    };
    // 마법
    for (id, s) in c.spells.spells.iter() {
        if !frame::SPELL_KINDS.contains(&s.kind.as_str()) {
            return fail(format!("spells.{id}"), DataErrorKind::UnknownKind, format!("모르는 마법 종류: {}", s.kind));
        }
        for (k, f) in s.stats.iter() {
            check_expr(&format!("spells.{id}.stats.{k}"), f, &frame::SPELL_VARS)?;
        }
    }
    // 개체(적 · 동료): 판단 종류, 내보내는 적
    let unit = |w: String, ai: &str, spawn: &Option<String>, every: &Option<f64>, cap: &Option<Formula>| -> Result<(), DataError> {
        if !frame::AI_KINDS.contains(&ai) {
            return fail(&w, DataErrorKind::UnknownKind, format!("모르는 판단 종류: {ai}"));
        }
        if let Some(sp) = spawn {
            if !c.enemies.enemies.contains(sp) {
                return fail(&w, DataErrorKind::NoRef, format!("없는 적: {sp}"));
            }
            if every.is_none() {
                return fail(&w, DataErrorKind::Format, "spawn_every가 없음");
            }
            match cap {
                Some(f) => check_expr(&format!("{w}.spawn_cap"), f, &frame::SPAWN_VARS)?,
                None => return fail(&w, DataErrorKind::Format, "spawn_cap가 없음"),
            }
        }
        Ok(())
    };
    for (k, v) in c.enemies.enemies.iter() {
        unit(format!("enemies.{k}"), &v.ai, &v.spawn, &v.spawn_every, &v.spawn_cap)?;
    }
    for (k, v) in c.allies.allies.iter() {
        unit(format!("allies.{k}"), &v.ai, &v.spawn, &v.spawn_every, &v.spawn_cap)?;
    }
    // 판 밖 강화
    for u in &c.meta.upgrades {
        check_expr(&format!("meta.{}.cost", u.id), &u.cost, &frame::META_VARS)?;
    }
    // 의뢰와 밤
    let n = &c.missions.night;
    if !c.allies.allies.contains(&n.townsfolk) {
        return fail("missions.night.townsfolk", DataErrorKind::NoRef, format!("없는 동료: {}", n.townsfolk));
    }
    let o = &c.missions.offense;
    for (k, v) in [("lair", &o.lair), ("guards", &o.guards)] {
        if !c.enemies.enemies.contains(v) {
            return fail(format!("missions.offense.{k}"), DataErrorKind::NoRef, format!("없는 적: {v}"));
        }
    }
    check_expr("missions.night.waves", &n.waves, &frame::NIGHT_BASE_VARS)?;
    check_expr("missions.night.from_index", &n.from_index, &frame::NIGHT_VARS)?;
    check_expr("missions.night.hp_mul", &n.hp_mul, &frame::NIGHT_BASE_VARS)?;
    for (i, s) in n.spawns.iter().enumerate() {
        let w = format!("missions.night.spawns[{i}]");
        if !c.enemies.enemies.contains(&s.enemy) {
            return fail(&w, DataErrorKind::NoRef, format!("없는 적: {}", s.enemy));
        }
        check_expr(&w, &s.count, &frame::NIGHT_VARS)?;
        if let Some(when) = &s.when {
            check_expr(&w, when, &frame::NIGHT_VARS)?;
        }
    }
    // 유물
    for (id, r) in c.relics.relics.iter() {
        let w = format!("relics.{id}");
        if let Some(flag) = &r.flag {
            if !frame::RELIC_FLAGS.contains(&flag.as_str()) {
                return fail(&w, DataErrorKind::UnknownKind, format!("모르는 규칙: {flag}"));
            }
        }
        for (i, e) in r.effects.iter().enumerate() {
            let ww = format!("{w}.effects[{i}]");
            if !frame::RELIC_KINDS.contains(&e.kind.as_str()) {
                return fail(&ww, DataErrorKind::UnknownKind, format!("모르는 유물 효과: {}", e.kind));
            }
            // max_hp는 얻을 때 한 번 계산한다(JS는 세울 때 빈 값으로 계산한다) — 읽을 수 있는 이름이 없다.
            let vars: &[&str] = if e.kind == "max_hp" { &[] } else { &frame::RELIC_VARS };
            check_expr(&ww, &e.value, vars)?;
            if let Some(when) = &e.when {
                check_expr(&ww, when, &frame::RELIC_VARS)?;
            }
        }
    }
    // 판
    let b = &c.board;
    for (id, s) in b.special.iter() {
        check_piece_effects(&format!("board.special.{id}"), &s.effects, &frame::PIECE_VARS)?;
    }
    for (id, e) in b.equips.iter() {
        let w = format!("board.equips.{id}");
        if !b.sides.contains(&e.side) {
            return fail(&w, DataErrorKind::NoRef, format!("없는 쪽: {}", e.side));
        }
        for (_, _, sp) in &e.special {
            if !b.special.contains(sp) {
                return fail(&w, DataErrorKind::NoRef, format!("없는 특수 칸: {sp}"));
            }
        }
    }
    for (id, p) in c.pieces.runes.iter() {
        check_piece_effects(&format!("pieces.runes.{id}"), &p.effects, &frame::PIECE_VARS)?;
    }
    for (id, p) in c.pieces.gems.iter() {
        check_piece_effects(&format!("pieces.gems.{id}"), &p.effects, &frame::PIECE_VARS)?;
    }
    for id in &c.meta.start_equip {
        if !b.equips.contains(id) {
            return fail("meta.start_equip", DataErrorKind::NoRef, format!("없는 장비: {id}"));
        }
    }
    let sl = &c.meta.start_load;
    for (side, id) in sl.spells.iter() {
        if !b.sides.contains(side) {
            return fail("meta.start_load.spells", DataErrorKind::NoRef, format!("없는 쪽: {side}"));
        }
        if let Some(id) = id {
            if !c.spells.spells.contains(id) {
                return fail("meta.start_load.spells", DataErrorKind::NoRef, format!("없는 마법: {id}"));
            }
        }
    }
    for (side, id) in sl.equip.iter() {
        if !b.sides.contains(side) {
            return fail("meta.start_load.equip", DataErrorKind::NoRef, format!("없는 쪽: {side}"));
        }
        if let Some(id) = id {
            if !b.equips.contains(id) {
                return fail("meta.start_load.equip", DataErrorKind::NoRef, format!("없는 장비: {id}"));
            }
        }
    }
    if !sl.spells.iter().any(|(_, id)| id.is_some()) {
        return fail("meta.start_load.spells", DataErrorKind::NoRef, "마법이 하나도 없음");
    }
    for r in &c.reactions.reactions {
        if !frame::REACTION_KINDS.contains(&r.kind.as_str()) {
            return fail(format!("reactions.{}", r.id), DataErrorKind::UnknownKind, format!("모르는 반응 종류: {}", r.kind));
        }
    }
    for a in &c.activities.activities {
        if !frame::ACTIVITY_KINDS.contains(&a.kind.as_str()) {
            return fail(format!("activities.{}", a.id), DataErrorKind::UnknownKind, format!("모르는 활동 종류: {}", a.kind));
        }
    }
    // 규칙 수치: 강화 식은 강화 이름을 읽는다
    let ups: Vec<&str> = c.meta.upgrades.iter().map(|u| u.id.as_str()).collect();
    rules::check(&c.rules, &ups)?;
    Ok(c)
}
