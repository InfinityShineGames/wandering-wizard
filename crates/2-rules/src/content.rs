//! 내용 데이터 — `data/*.json`을 세우고(세울 때 검사) 엔진이 쓰는 모양으로 내놓는다. JS `engine/2-rules/content.js`의 `build`.
//!
//! 파일 읽기 · 모양 · 식 · 참조 검사는 `wiz_base::data::build`(11개 파일)와 `wiz_world::load_world`(`world.json`)가 하고,
//! 여기서는 두 쪽을 함께 봐야 하는 검사(대지가 세우는 재질이 세계 재질에 있나)와 밤 계산이 모든 의뢰 · 날에서 서는지를 더 본다.
//! 식을 계산하는 자리(마법 능력치 · 유물 · 조각 효과 · 굴의 새끼 수)는 이 모듈의 함수다. 효과 종류마다의 동작은 [`crate::board::Mod`]가 맡는다.

use crate::board::Mod;
use crate::units::Team;
use serde::ser::{Serialize, SerializeMap, Serializer};
use wiz_base::data::night::NightPlan;
use wiz_base::data::rules::{levels_env, Rules};
use wiz_base::data::world::World;
use wiz_base::data::{self, DataError, DataErrorKind, Formula, Mission, PieceEffect, Reaction, Relic, Spell, StatusParams};
use wiz_base::expr::{Env, Value};

/// 마법 종류(틀 `frame::SPELL_KINDS`) — 시전 동작이 종류마다 다르다.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SpellKind {
    /// 화염구.
    Fire,
    /// 처음 닿은 대상만 맞히는 투사체.
    Projectile,
    /// 번개.
    Zap,
    /// 대지.
    Earth,
    /// 서리.
    Frost,
}

impl SpellKind {
    /// 틀 이름에서.
    pub fn of(name: &str) -> Option<SpellKind> {
        Some(match name {
            "fire" => SpellKind::Fire,
            "projectile" => SpellKind::Projectile,
            "zap" => SpellKind::Zap,
            "earth" => SpellKind::Earth,
            "frost" => SpellKind::Frost,
            _ => return None,
        })
    }
}

/// 판단 종류(틀 `frame::AI_KINDS`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
pub enum AiKind {
    /// 마을 사람(싸울까 도망칠까).
    Villager,
    /// 늑대(누구를 물까 · 물러날까).
    Melee,
    /// 멧돼지(돌진).
    Charge,
    /// 궁수.
    Archer,
    /// 기사.
    Knight,
    /// 굴(새끼를 내보냄).
    Den,
}

impl AiKind {
    /// 틀 이름에서.
    pub fn of(name: &str) -> Option<AiKind> {
        Some(match name {
            "villager" => AiKind::Villager,
            "melee" => AiKind::Melee,
            "charge" => AiKind::Charge,
            "archer" => AiKind::Archer,
            "knight" => AiKind::Knight,
            "den" => AiKind::Den,
            _ => return None,
        })
    }
}

/// 마법 능력치 — 이름 → 값(데이터에 적힌 차례). 없는 이름은 NaN(JS `undefined`로 계산한 것과 같게 NaN이 퍼진다).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct Stats(Vec<(String, f64)>);

impl Stats {
    /// 물리 출력으로 계산한 표시 수치를 덧붙인다.
    pub(crate) fn push(&mut self, k: &str, v: f64) {
        self.0.push((k.into(), v));
    }
    /// 이름의 값(없으면 NaN).
    pub fn get(&self, name: &str) -> f64 {
        self.0.iter().find(|(k, _)| k == name).map_or(f64::NAN, |(_, v)| *v)
    }
    /// 이름이 있나(JS `P.x != null`).
    pub fn has(&self, name: &str) -> bool {
        self.0.iter().any(|(k, _)| k == name)
    }
}

impl<'de> serde::Deserialize<'de> for Stats {
    /// `Serialize`가 쓴 이름 → 값 객체를 읽는다(저장한 마법 수치 · 훈련 후보). 읽는 차례가 곧 칸의 차례다 —
    /// 진입점은 serde_json의 `preserve_order`로 파일의 차례를 지킨다(crates/4-server/Cargo.toml).
    fn deserialize<D: serde::Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        /// 객체를 차례대로 읽는다.
        struct V;
        impl<'de> serde::de::Visitor<'de> for V {
            type Value = Stats;
            fn expecting(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
                f.write_str("이름 → 수 객체")
            }
            fn visit_map<A: serde::de::MapAccess<'de>>(self, mut m: A) -> Result<Stats, A::Error> {
                let mut v = Vec::new();
                while let Some((k, x)) = m.next_entry::<String, f64>()? {
                    v.push((k, x));
                }
                Ok(Stats(v))
            }
        }
        d.deserialize_map(V)
    }
}

impl Serialize for Stats {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        let mut m = s.serialize_map(Some(self.0.len()))?;
        for (k, v) in &self.0 {
            m.serialize_entry(k, v)?;
        }
        m.end()
    }
}

/// 개체 종류 하나의 값(적이나 동료). 데이터에 칸이 없는 수는 data/rules.json `units.missing`의 값(JS `D.x ?? missing.x`) — 0이 적혀 있으면 0.
#[derive(Debug, Clone, PartialEq)]
pub struct UnitDef<'a> {
    /// 적인가 동료인가.
    pub team: Team,
    /// 체력.
    pub hp: f64,
    /// 빠르기.
    pub speed: f64,
    /// 공격력.
    pub atk: f64,
    /// 몸 반지름.
    pub r: f64,
    /// 사거리.
    pub range: f64,
    /// 쓰러뜨리면 주는 금화.
    pub gold: f64,
    /// 보스인가.
    pub boss: bool,
    /// 움직이지 않는가.
    pub fixed: bool,
    /// 판단 종류.
    pub ai: AiKind,
    /// 내보내는 적.
    pub spawn: Option<&'a str>,
    /// 내보내는 간격.
    pub spawn_every: f64,
    /// 새끼 수의 최대 식.
    pub spawn_cap: Option<&'a Formula>,
}

/// 판 밖(의뢰 전)의 마법사 값 — 모든 강화를 0으로 계산한 것(JS `C.START`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Start {
    /// 최대 체력.
    pub max_hp: f64,
    /// 최대 마나.
    pub max_mana: f64,
    /// 마나 회복 배율.
    pub regen: f64,
    /// 마법 피해 배율.
    pub power: f64,
    /// 마을 사람 체력 배율.
    pub town_mul: f64,
}

/// 유물 효과 식이 읽는 값(JS `relicEnv` — 피해마다 hit가 만드는 맥락).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct RelicEnv {
    /// 마법 종류(또는 `burn` · `echo` · 반응 이름).
    pub kind: String,
    /// 틱 피해인가.
    pub tick: bool,
    /// 불타는 중인가.
    pub burning: bool,
    /// 느린가.
    pub chilled: bool,
    /// 보스인가.
    pub boss: bool,
    /// 체력이 가득한가.
    pub full_hp: bool,
    /// 살아 있는 마을 사람 수.
    pub villagers: f64,
    /// 이번 웨이브에 쓰러뜨린 수.
    pub wave_kills: f64,
    /// 쌓은 돌 수.
    pub mason: f64,
    /// 이번 판 금화.
    pub purse: f64,
}

impl RelicEnv {
    /// 식이 읽는 이름 → 값.
    fn env(&self) -> [(&'static str, Value); 10] {
        [
            ("kind", Value::from(self.kind.as_str())),
            ("tick", Value::from(self.tick)),
            ("burning", Value::from(self.burning)),
            ("chilled", Value::from(self.chilled)),
            ("boss", Value::from(self.boss)),
            ("fullHp", Value::from(self.full_hp)),
            ("villagers", Value::from(self.villagers)),
            ("waveKills", Value::from(self.wave_kills)),
            ("mason", Value::from(self.mason)),
            ("purse", Value::from(self.purse)),
        ]
    }
}

/// 유물 하나가 피해에 거는 것(JS `{ add }` | `{ mul }`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum RelicMod {
    /// 더하기.
    Add(f64),
    /// 곱하기.
    Mul(f64),
}

/// 식을 수로 계산한다 — 계산하지 못하면 NaN(JS에서 `undefined`가 퍼지는 것과 같게. 세울 때 검사를 지난 데이터에서는 생기지 않는다).
pub(crate) fn num<E: Env + ?Sized>(f: &Formula, env: &E) -> f64 {
    match f.eval(env) {
        Ok(Value::Num(v)) => v,
        _ => f64::NAN,
    }
}

/// 식의 참거짓 — 계산하지 못하면 거짓.
pub(crate) fn truth<E: Env + ?Sized>(f: &Formula, env: &E) -> bool {
    f.eval(env).is_ok_and(|v| v.truth())
}

/// 검사를 지난 내용 데이터 + 세계 배치. [`Content::build`]로만 만든다.
#[derive(Debug, Clone, PartialEq)]
pub struct Content {
    /// 11개 파일.
    base: data::Content,
    /// `world.json`.
    world: World,
    /// 진행 데이터(places · requests · actions · offers · knowledge · progress).
    prog: crate::progress_content::Prog,
}

impl Content {
    /// 파일 이름(`spells` … `world`) → 글자에서 세우고 검사한다. 처음 만난 오류 하나를 돌려준다.
    pub fn build<'a>(file: impl Fn(&str) -> Option<&'a str>) -> Result<Content, DataError> {
        let base = data::build(&file)?;
        let src = file(data::world::FILE).ok_or_else(|| DataError { at: "world".into(), kind: DataErrorKind::NoFile, why: "파일이 없음".into() })?;
        let world = wiz_world::load_world(src)?;
        let bad = |at: &str, kind, why: String| Err(DataError { at: at.into(), kind, why });
        for (_, s) in base.spells().spells.iter() {
            if s.kind == "earth" && !s.mat.is_some_and(|m| world.material(m).is_some()) {
                return bad("spells.earth", DataErrorKind::NoRef, format!("대지가 세우는 재질(mat)이 없음: {:?}", s.mat));
            }
        }
        let Some(ch) = base.missions().chapters.first() else {
            return bad("missions.chapters", DataErrorKind::Format, "장이 하나도 없음".into());
        };
        // 밤 계산이 모든 의뢰 · 날(다음 밤 미리보기의 하루 더 포함)에서 서는가 — 돌면서 멈추지 않게 세울 때 본다.
        for m in &ch.missions {
            for day in 1..=m.days + 1 {
                for weak in [false, true] {
                    base.night(m, day, weak)?;
                }
            }
        }
        let prog = crate::progress_content::build_progress(&file, &crate::progress_content::Ctx { base: &base, world: &world })?;
        Ok(Content { base, world, prog })
    }

    /// 11개 파일(과 규칙 수치).
    pub fn base(&self) -> &data::Content {
        &self.base
    }
    /// 진행 데이터(JS `C.PROG`).
    pub fn prog(&self) -> &crate::progress_content::Prog {
        &self.prog
    }
    /// 규칙 수치(`data/rules.json`).
    pub fn rules(&self) -> &Rules {
        self.base.rules()
    }
    /// 판 밖 강화 단계 → 강화 식이 읽는 값(강화 이름 → 단계, 사지 않은 강화는 0 — JS `levelsEnv`).
    pub fn levels_env(&self, lv: impl Fn(&str) -> f64) -> Vec<(&str, Value)> {
        levels_env(self.base.meta().upgrades.iter().map(|u| u.id.as_str()), lv)
    }
    /// 강화 식 하나를 판 밖 강화 단계로 계산한다.
    pub fn up(&self, f: &Formula, lv: impl Fn(&str) -> f64) -> f64 {
        num(f, &self.levels_env(lv))
    }
    /// 판 밖(의뢰 전)의 마법사 값 — 모든 강화를 0으로 계산한 것(JS `C.START`).
    pub fn start(&self) -> Start {
        let w = &self.rules().wizard;
        let zero = |_: &str| 0.0;
        Start {
            max_hp: self.up(&w.max_hp, zero),
            max_mana: self.up(&w.max_mana, zero),
            regen: self.up(&w.regen, zero),
            power: self.up(&w.power, zero),
            town_mul: self.up(&self.rules().units.town_hp, zero),
        }
    }
    /// 판 밖 강화 단계로 열린 몸 칸 수(`board.open` 식).
    pub fn body_open(&self, lv: impl Fn(&str) -> f64) -> f64 {
        self.up(&self.rules().board.open, lv)
    }
    /// 룬 · 젬을 파는 값(`shop.piece_sell` 식).
    pub fn piece_sell(&self, price: f64, lv: f64) -> f64 {
        num(&self.rules().shop.piece_sell, &[("price", Value::from(price)), ("lv", Value::from(lv))])
    }
    /// 유물을 파는 값(`shop.relic_sell` 식).
    pub fn relic_sell(&self, price: f64) -> f64 {
        num(&self.rules().shop.relic_sell, &[("price", Value::from(price))])
    }
    /// 세계 배치.
    pub fn world(&self) -> &World {
        &self.world
    }
    /// 마법 하나.
    pub fn spell(&self, id: &str) -> Option<&Spell> {
        self.base.spells().spells.get(id)
    }
    /// 마법 이름들(파일 차례).
    pub fn spell_ids(&self) -> impl Iterator<Item = &str> {
        self.base.spells().spells.keys()
    }
    /// 마법 종류.
    pub fn spell_kind(&self, id: &str) -> Option<SpellKind> {
        self.spell(id).and_then(|s| SpellKind::of(&s.kind))
    }
    /// 마법 단계의 최대.
    pub fn spell_max(&self) -> u32 {
        self.base.spells().max_level
    }
    /// 마법 `id`의 `lv`단계 능력치(JS `stats(l)`).
    pub fn stats(&self, id: &str, lv: f64) -> Stats {
        let Some(s) = self.spell(id) else { return Stats::default() };
        let env = [("lv", Value::from(lv))];
        Stats(s.stats.iter().map(|(k, f)| (k.to_string(), num(f, &env))).collect())
    }

    /// 개체 종류 하나(적 먼저, 없으면 동료 — JS `ENEMIES[kind] || ALLIES[kind]`).
    pub fn unit_def(&self, kind: &str) -> Option<UnitDef<'_>> {
        if let Some(d) = self.base.enemies().enemies.get(kind) {
            return Some(UnitDef {
                team: Team::Enemy,
                hp: d.hp,
                speed: d.speed,
                atk: d.atk,
                r: d.r,
                range: d.range,
                gold: f64::from(d.gold),
                boss: d.boss,
                fixed: d.fixed,
                ai: AiKind::of(&d.ai)?,
                spawn: d.spawn.as_deref(),
                spawn_every: d.spawn_every.unwrap_or(f64::NAN),
                spawn_cap: d.spawn_cap.as_ref(),
            });
        }
        let d = self.base.allies().allies.get(kind)?;
        Some(UnitDef {
            team: Team::Ally,
            hp: d.hp,
            speed: d.speed,
            atk: d.atk,
            r: d.r,
            range: d.range,
            gold: f64::from(d.gold),
            boss: d.boss,
            fixed: d.fixed,
            ai: AiKind::of(&d.ai)?,
            spawn: d.spawn.as_deref(),
            spawn_every: d.spawn_every.unwrap_or(f64::NAN),
            spawn_cap: d.spawn_cap.as_ref(),
        })
    }
    /// 동료 이름들(파일 차례)과 해금 값.
    pub fn allies(&self) -> impl Iterator<Item = (&str, Option<u32>)> {
        self.base.allies().allies.iter().map(|(k, a)| (k, a.unlock))
    }

    /// 반응들(차례대로 본다).
    pub fn reactions(&self) -> &[Reaction] {
        &self.base.reactions().reactions
    }
    /// 마법 종류(또는 반응 이름)마다 맞은 대상에 붙는 상태(JS `SPELL_STATUS[kind]`).
    pub fn spell_status(&self, kind: &str) -> Option<&data::Named<StatusParams>> {
        self.base.reactions().status.get(kind)
    }
    /// 룬 · ★칸의 불탐 값.
    pub fn burn(&self) -> &data::BurnParams {
        &self.base.reactions().burn
    }

    /// 유물 줄의 칸 수.
    pub fn relic_slots(&self) -> usize {
        self.base.relics().slots as usize
    }
    /// 유물 하나.
    pub fn relic(&self, id: &str) -> Option<&Relic> {
        self.base.relics().relics.get(id)
    }
    /// 유물 이름들(파일 차례).
    pub fn relic_ids(&self) -> impl Iterator<Item = &str> {
        self.base.relics().relics.keys()
    }
    /// 유물이 피해에 거는 것 — 조건이 맞는 첫 add · mul 효과(JS `mod`). 없으면 `None`.
    pub fn relic_mod(&self, id: &str, c: &RelicEnv) -> Option<RelicMod> {
        let r = self.relic(id)?;
        let env = c.env();
        for e in &r.effects {
            let add = match e.kind.as_str() {
                "add" => true,
                "mul" => false,
                _ => continue,
            };
            if e.when.as_ref().is_none_or(|w| truth(w, &env)) {
                let v = num(&e.value, &env);
                return Some(if add { RelicMod::Add(v) } else { RelicMod::Mul(v) });
            }
        }
        None
    }
    /// 유물의 식 가운데 이름 `n`을 읽는 것이 있나(JS `reads.has(n)`).
    pub fn relic_reads(&self, id: &str, n: &str) -> bool {
        self.relic(id).is_some_and(|r| {
            r.effects.iter().any(|e| e.value.names().iter().any(|x| x == n) || e.when.as_ref().is_some_and(|w| w.names().iter().any(|x| x == n)))
        })
    }
    /// 유물을 얻을 때 마법사 최대 체력에 곱하는 값(마지막 `max_hp` 효과 — JS `onAcquire`, 잃을 때는 역수).
    pub fn relic_max_hp(&self, id: &str) -> Option<f64> {
        let empty: [(&str, Value); 0] = [];
        self.relic(id)?.effects.iter().rfind(|e| e.kind == "max_hp").map(|e| num(&e.value, &empty))
    }
    /// 웨이브가 끝날 때 유물이 주는 금화(마지막 `wave_gold` 효과 — JS `onWaveEnd`). 효과가 없으면 `None`.
    pub fn relic_wave_gold(&self, id: &str, c: &RelicEnv) -> Option<f64> {
        let e = self.relic(id)?.effects.iter().rfind(|e| e.kind == "wave_gold")?;
        Some(num(&e.value, &c.env()))
    }
    /// 유물의 규칙 이름.
    pub fn relic_flag(&self, id: &str) -> Option<&str> {
        self.relic(id)?.flag.as_deref()
    }

    /// 조각 · 특수 칸의 효과(마법 하나에 거는 것)를 `m`에 적용한다(JS `pieceEffects`의 `apply`). 식은 `lv`(0이면 1) · `kind`를 읽는다.
    pub fn apply_effects(&self, m: &mut Mod, effects: &[PieceEffect], lv: f64, kind: &str) {
        let env = [("lv", Value::from(crate::or(lv, 1.0))), ("kind", Value::from(kind))];
        for e in effects.iter().filter(|e| !e.global) {
            if e.when.as_ref().is_none_or(|w| truth(w, &env)) {
                let v = e.value.as_ref().map(|f| num(f, &env));
                m.apply(&e.kind, v);
            }
        }
    }
    /// 판 전체 효과(최대 마나 더함)를 더한다(JS `pieceEffects`의 `global`). 식은 `lv`, `kind`(빈 글자)를 읽는다.
    pub fn apply_global(&self, max_mana_add: &mut f64, effects: &[PieceEffect], lv: f64) {
        let env = [("lv", Value::from(lv)), ("kind", Value::from(""))];
        for e in effects.iter().filter(|e| e.global) {
            let v = e.value.as_ref().map_or(f64::NAN, |f| num(f, &env));
            if e.kind == "max_mana" {
                *max_mana_add += v;
            }
        }
    }
    /// 굴의 새끼 수 최대(`lv`).
    pub fn spawn_cap(&self, f: &Formula, lv: f64) -> f64 {
        num(f, &[("lv", Value::from(lv))])
    }

    /// 의뢰들(첫 장 — JS `CHAPTERS[0].missions`).
    pub fn missions(&self) -> &[Mission] {
        self.base.missions().chapters.first().map_or(&[], |c| c.missions.as_slice())
    }
    /// 의뢰 `m`의 `day`일째 밤(세울 때 모든 의뢰 · 날을 계산해 보았다 — 그 밖의 날이 틀리면 빈 밤).
    pub fn night(&self, m: &Mission, day: u32, weak: bool) -> NightPlan {
        self.base.night(m, day, weak).unwrap_or(NightPlan { waves: Vec::new(), hp_mul: 1.0, boss: false })
    }
    /// 판 밖 강화 `id`의 `lv`단계 값.
    pub fn upgrade_cost(&self, f: &Formula, lv: f64) -> f64 {
        num(f, &[("lv", Value::from(lv))])
    }
}
