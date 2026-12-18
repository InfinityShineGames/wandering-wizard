//! 마법 — 시전(화염구 · 번개 · 서리 · 대지), 폭발 · 옮겨 가기 · 범위, 마나. JS `engine/2-rules/spells.js`.
//! 마법사의 마나 · 쿨타임 · 시전 중 상태([`Wiz`])는 이 모듈의 함수로만 바꾼다.
//! 사건: ball(화염구 날림) · explode · zap · frost · raise(돌 세움) · smash(벽 부숨) · earth(대지 한 번) · cast(마법을 씀) · notice(알림)

use crate::content::SpellKind;
use crate::hit::{hurt, HitInfo};
use crate::units::is_enemy;
use crate::{Cx, Ev, Notice, Sink, State};
use std::collections::BTreeSet;
use wiz_base::math::{atan2, clamp, cos, hypot, max, min, pow, round, sin};
use wiz_world::actors::{alive, dist, ActorId};
use wiz_world::grid::{k_of, C as CELL, G as N, WM};
use wiz_world::missiles::BallInit;

pub use crate::board::SpellParams as SpellP;

// JS `spells.js`의 수 — JS와 같은 값(내용물이므로 데이터로 옮길 후보).
/// 마나 회복(초당, 회복 배율 1일 때).
const REGEN: f64 = 13.0;
/// 판 밖의 마나 최대.
const OUT_MANA: f64 = 100.0;
/// 이만큼(초) 안 맞으면 체력이 찬다.
const HEAL_AFTER: f64 = 4.0;
/// 체력 회복(초당).
const HEAL: f64 = 2.0;
/// 마법사가 자기 화염구에 맞는 몫.
const SELF_FIRE: f64 = 0.35;
/// 폭발이 가장자리에서 줄어드는 몫.
const FALLOFF: f64 = 0.6;
/// 폭발이 밀어내는 힘.
const BLAST_PUSH: f64 = 6.0;
/// 폭발이 블록에 주는 피해 = round((1 - d/R) × 이 값).
const BLOCK_DMG: f64 = 6.5;
/// 이 비율 안쪽의 나무는 2, 밖은 1의 피해.
const TREE_CORE: f64 = 0.55;
/// 메아리 폭발까지의 시간(초).
const ECHO_T: f64 = 0.3;
/// 메아리 폭발의 피해 몫.
const ECHO_K: f64 = 0.5;
/// 화염구가 손에서 나가는 거리 · 높이 · 최대 거리 · 최소 거리.
const BALL_OUT: f64 = 0.35;
/// 화염구가 나가는 높이.
const BALL_Y: f64 = 1.3;
/// 화염구 최대 거리.
const BALL_MAX: f64 = 17.0;
/// 화염구 최소 거리(가리킨 곳이 가까울 때).
const BALL_MIN: f64 = 0.5;
/// 번개가 첫 대상을 찾는 거리.
const ZAP_PICK: f64 = 1.6;
/// 번개가 옮겨 가는 거리.
const ZAP_HOP: f64 = 4.5;
/// 번개가 옮겨 갈 때마다 줄어드는 몫.
const ZAP_FALL: f64 = 0.75;
/// 번개가 밀어내는 힘.
const ZAP_PUSH: f64 = 1.5;
/// 빈 땅 번개의 범위 · 피해(마법사 · 다른 개체).
const ZAP_GROUND: (f64, f64, f64) = (0.8, 12.0, 30.0);
/// 대지 돌 기둥 하나의 마나.
const RAISE_COST: f64 = 3.0;
/// 대지가 블록 하나를 부수는 마나.
const BREAK_COST: f64 = 2.0;
/// 대지가 부수는 범위 여유.
const BREAK_PAD: f64 = 0.05;
/// 대지가 나무 · 블록에 주는 피해.
const BREAK_DMG: (f64, f64) = (9.0, 99.0);
/// 대지가 닿는 거리 · 끄는 걸음.
const EARTH_REACH: f64 = 12.0;
/// 대지를 끌 때 걸음(m).
const EARTH_STEP: f64 = 0.2;
/// 대지 한 번의 몸짓 · 행동 시간.
const EARTH_ACT: (f64, f64) = (0.35, 0.2);
/// 번개 · 서리가 닿는 거리.
const CAST_REACH: f64 = 14.0;
/// 나뉜 화염구 사이 각 · 최소 거리 · 피해 몫.
const SPLIT: (f64, f64, f64) = (0.28, 2.0, 0.7);
/// 시전 뒤 행동 시간 · 몸짓 시간.
const CAST_ACT: (f64, f64) = (0.6, 0.25);

/// 마법사 자원의 처음 값(판 밖 강화로 정해짐 — JS `createWiz(stats)`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct WizStats {
    /// 최대 마나.
    pub max_mana: f64,
    /// 마나 회복 배율.
    pub regen: f64,
    /// 마력(피해 배율).
    pub power: f64,
}

impl WizStats {
    /// 판 밖의 처음 값(JS `createGame`의 `createWiz({ maxMana: 100, regen: 1, power: 1 })`).
    pub const START: WizStats = WizStats { max_mana: 100.0, regen: 1.0, power: 1.0 };
}

/// 대지 이어 쌓기의 방식.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EarthMode {
    /// 빈 땅에 돌 기둥.
    Raise,
    /// 벽을 부숨.
    Break,
}

/// 가리킨 지점(조작 상태의 `aim` · `down`).
#[derive(Debug, Clone, Copy, PartialEq, Default, serde::Deserialize)]
pub struct Aim {
    /// x.
    #[serde(default)]
    pub x: f64,
    /// z.
    #[serde(default)]
    pub z: f64,
    /// 칸 번호(없을 수 있다).
    #[serde(default)]
    pub k: Option<usize>,
    /// 벽을 가리켰나.
    #[serde(default)]
    pub wall: bool,
}

/// 마법사 자원(JS `createWiz`).
#[derive(Debug, Clone, PartialEq)]
pub struct Wiz {
    /// 마나.
    mana: f64,
    /// 최대 마나.
    max_mana: f64,
    /// 판 효과 전 최대 마나.
    base_max_mana: f64,
    /// 회복 배율.
    regen: f64,
    /// 마력.
    power: f64,
    /// 쿨타임.
    cast_cd: f64,
    /// 행동 시간(세계가 흐른다).
    action_t: f64,
    /// 마지막으로 맞은 뒤 지난 시간.
    last_hurt: f64,
    /// 이번 누름에 시전했나.
    cast_done: bool,
    /// 시전 차례 번호.
    cast_seq: u32,
    /// 쿨타임 동안 기다리는 시전(가리킨 지점).
    pend: Option<Aim>,
    /// 대지 이어 쌓기의 방식.
    earth_mode: Option<EarthMode>,
    /// 대지를 마지막으로 쓴 지점.
    earth_last: Option<(f64, f64)>,
    /// 이번 누름에 대지를 쓴 칸.
    earth_done: BTreeSet<usize>,
}

impl Wiz {
    /// 새 자원.
    pub fn new(s: WizStats) -> Wiz {
        Wiz {
            mana: s.max_mana,
            max_mana: s.max_mana,
            base_max_mana: s.max_mana,
            regen: s.regen,
            power: s.power,
            cast_cd: 0.0,
            action_t: 0.0,
            last_hurt: 9.0,
            cast_done: false,
            cast_seq: 0,
            pend: None,
            earth_mode: None,
            earth_last: None,
            earth_done: BTreeSet::new(),
        }
    }
    /// 마나.
    pub fn mana(&self) -> f64 {
        self.mana
    }
    /// 최대 마나.
    pub fn max_mana(&self) -> f64 {
        self.max_mana
    }
    /// 마력.
    pub fn power(&self) -> f64 {
        self.power
    }
    /// 시전 차례 번호.
    pub fn cast_seq(&self) -> u32 {
        self.cast_seq
    }
    /// 행동 시간.
    pub fn action_t(&self) -> f64 {
        self.action_t
    }
    /// 방금 맞음.
    pub(crate) fn hurt_now(&mut self) {
        self.last_hurt = 0.0;
    }
    /// 새 누름(조작 — JS `W.castDone = false`).
    pub(crate) fn new_press(&mut self) {
        self.cast_done = false;
    }
    /// 행동 · 쿨타임 시간을 줄인다(조작, 현실 시간).
    pub(crate) fn cool(&mut self, dt: f64) {
        if self.action_t > 0.0 {
            self.action_t -= dt;
        }
        if self.cast_cd > 0.0 {
            self.cast_cd -= dt;
        }
    }
    /// 기다리던 시전을 버린다.
    pub(crate) fn drop_pending(&mut self) {
        self.pend = None;
    }
    /// 쿨타임이 끝났으면 기다리던 시전을 꺼낸다.
    pub(crate) fn take_pending(&mut self) -> Option<Aim> {
        if self.pend.is_some() && self.cast_cd <= 0.0 {
            self.pend.take()
        } else {
            None
        }
    }
}

/// 판을 다시 계산하고 최대 마나를 맞춘다(늘면 그만큼 채움 — JS `syncBoard`).
pub fn sync_board<E>(g: &mut crate::Core<E>) {
    let c = g.c.clone();
    let Some(b) = g.board.as_mut() else { return };
    let add = b.sync(&c);
    let w = &mut g.wiz;
    let was = w.max_mana;
    w.max_mana = w.base_max_mana + add;
    if w.max_mana > was {
        w.mana += w.max_mana - was;
    }
    w.mana = min(w.mana, w.max_mana);
}

/// 판 효과 전 최대 마나를 더한다(훈련).
pub fn add_base_mana<E>(g: &mut crate::Core<E>, v: f64) {
    g.wiz.base_max_mana += v;
    sync_board(g);
}

/// 마나를 채운다.
pub fn fill_mana<E>(g: &mut crate::Core<E>) {
    g.wiz.mana = g.wiz.max_mana;
}

/// 틱마다: 마나 회복 · 체력 회복(4초 넘게 안 맞았으면 — JS `regen`).
pub fn regen<E>(st: &mut State<E>, dt: f64) {
    let g = &mut st.g;
    let w = &mut g.wiz;
    let cap = if g.in_run { w.max_mana } else { OUT_MANA };
    w.mana = min(cap, w.mana + REGEN * dt * (if g.in_run { w.regen } else { 1.0 }));
    w.last_hurt += dt;
    if w.last_hurt > HEAL_AFTER {
        if let Some(p) = g.player.and_then(|p| st.actors.get_mut(p)) {
            if !p.dead() {
                p.set_hp(min(p.max_hp(), p.hp() + HEAL * dt));
            }
        }
    }
}

/// 마나 `c`를 쓴다. 모자라면 `no_mana` 알림과 거짓.
fn spend<E: Sink>(g: &mut crate::Core<E>, c: f64) -> bool {
    if g.wiz.mana < c {
        g.ev.emit(Ev::Notice(Notice::of("no_mana")));
        return false;
    }
    g.wiz.mana -= c;
    true
}

/// 화염구를 (tx, tz)로 날린다(JS `castFire`).
fn cast_fire<E: Sink>(st: &mut State<E>, tx: f64, tz: f64, p: SpellP) {
    let Some(pl) = st.g.player.and_then(|id| st.actors.get(id)) else { return };
    let (dx, dz) = (tx - pl.x(), tz - pl.z());
    let d = max(BALL_MIN, hypot(dx, dz));
    let (ux, uz) = (dx / d, dz / d);
    let body = BallInit { x: pl.x() + ux * BALL_OUT, z: pl.z() + uz * BALL_OUT, y: BALL_Y, ux, uz, len: min(d, BALL_MAX), trav: 0.0 };
    let id = st.missiles.add_ball(body, p);
    st.g.ev.emit(Ev::Ball { id });
}

/// 화염구가 터진다(JS `explode`): 둘레를 다치게 하고(마법사는 35%), 블록 · 나무를 부순다.
pub fn explode<E: Sink>(cx: &mut Cx<'_, E>, x: f64, z: f64, y: f64, p: &SpellP) {
    let rr = p.r;
    let mut broke = false;
    cx.g.ev.emit(Ev::Explode { x, z, y: crate::or(y, 0.6), r: rr });
    let player = cx.g.player;
    let mut i = 0;
    while i < cx.actors.len() {
        let e = &cx.actors.list()[i];
        i += 1;
        if e.dead() {
            continue;
        }
        let id = e.id();
        let d = hypot(e.x() - x, e.z() - z);
        if d < rr + e.r() {
            let f = 1.0 - min(1.0, d / rr) * FALLOFF;
            let (ex, ez) = (e.x(), e.z());
            let ux = if d > 0.01 { (ex - x) / d } else { cx.g.rand.next() - 0.5 };
            let uz = if d > 0.01 { (ez - z) / d } else { cx.g.rand.next() - 0.5 };
            let me = Some(id) == player;
            let info = HitInfo { kind: (if p.echo { "echo" } else { "fire" }).to_string(), status: Some("fire"), add: p.add, ..HitInfo::default() };
            hurt(cx, id, p.dmg * f * (if me { SELF_FIRE } else { 1.0 }), player, ux * BLAST_PUSH * f, uz * BLAST_PUSH * f, if me { None } else { Some(&info) });
        }
    }
    if cx.g.in_run && !p.echo {
        cx.g.score.reset_stones();
        if crate::or(p.echo_p, 0.0) > 0.0 && cx.g.rand.next() < p.echo_p {
            let mut q = p.clone();
            q.dmg = p.dmg * ECHO_K;
            q.echo = true;
            cx.g.later.echo(ECHO_T, x, z, y, q);
        }
    }
    let fl = |v: f64| (v / CELL).floor() as i64;
    let (i0, i1, j0, j1) = (fl(x - rr), fl(x + rr), fl(z - rr), fl(z + rr));
    let n = N as i64;
    for j in j0..=j1 {
        for i in i0..=i1 {
            if i < 0 || j < 0 || i >= n || j >= n {
                continue;
            }
            let k = (i + j * n) as usize;
            if !cx.grid.blocked(k) {
                continue;
            }
            let (qx, qz) = (clamp(x, i as f64 * CELL, i as f64 * CELL + CELL), clamp(z, j as f64 * CELL, j as f64 * CELL + CELL));
            let d = hypot(qx - x, qz - z);
            if d >= rr {
                continue;
            }
            if cx.grid.tree_at(k) {
                cx.grid.dmg_tree(&mut cx.g.ev, k, if d < rr * TREE_CORE { 2.0 } else { 1.0 });
            } else {
                cx.grid.dmg_col(&mut cx.g.ev, k, round((1.0 - d / rr) * BLOCK_DMG));
                broke = true;
            }
        }
    }
    if broke {
        cx.g.ev.emit(Ev::Crack { x, z });
    }
}

/// 번개(JS `castZap`): 가리킨 곳 가까운 개체에서 둘레 적에게 옮겨 간다. 아무도 없으면 땅에 내리꽂힌다.
fn cast_zap<E: Sink>(cx: &mut Cx<'_, E>, x: f64, z: f64, p: &SpellP) {
    let Some(pl) = cx.g.player else { return };
    let Some(pa) = cx.actors.get(pl) else { return };
    let (px, pz) = (pa.x(), pa.z());
    let mut pri = None;
    let mut pd = ZAP_PICK;
    for e in cx.actors.list() {
        if e.id() != pl && !e.dead() && e.grow() >= 1.0 {
            let d = hypot(e.x() - x, e.z() - z);
            if d < pd {
                pd = d;
                pri = Some(e.id());
            }
        }
    }
    if let Some(pri) = pri {
        let mut hits: Vec<ActorId> = vec![pri];
        let mut last = pri;
        let mut k = 0.0;
        while k < p.chain {
            let Some(le) = cx.actors.get(last) else { break };
            let mut nx = None;
            let mut nd = ZAP_HOP;
            for w in cx.actors.list() {
                if is_enemy(&cx.g.units, w) && !w.dead() && !hits.contains(&w.id()) {
                    let d = dist(w, le);
                    if d < nd {
                        nd = d;
                        nx = Some(w.id());
                    }
                }
            }
            let Some(nx) = nx else { break };
            hits.push(nx);
            last = nx;
            k += 1.0;
        }
        let hv = hits.iter().filter_map(|h| cx.actors.get(*h)).map(|a| (a.id(), a.x(), a.z())).collect();
        cx.g.ev.emit(Ev::Zap { x, z, from: [px, pz], hits: hv, h: None });
        let c = cx.g.c.clone();
        let no_fall = cx.g.relics.has_flag(&c, "noFalloff");
        for (i, h) in hits.into_iter().enumerate() {
            let (Some(ha), Some(pa)) = (cx.actors.get(h), cx.actors.get(pl)) else { continue };
            let d = max(0.01, dist(ha, pa));
            let (kx, kz) = ((ha.x() - pa.x()) / d * ZAP_PUSH, (ha.z() - pa.z()) / d * ZAP_PUSH);
            let k = if no_fall { 1.0 } else { pow(ZAP_FALL, i as f64) };
            hurt(cx, h, p.dmg * k, Some(pl), kx, kz, Some(&HitInfo { kind: "zap".into(), add: p.add, ..HitInfo::default() }));
        }
    } else {
        let h = cx.grid.height(k_of(x, z));
        cx.g.ev.emit(Ev::Zap { x, z, from: [px, pz], hits: Vec::new(), h: Some(h) });
        let mut i = 0;
        while i < cx.actors.len() {
            let e = &cx.actors.list()[i];
            i += 1;
            if !e.dead() && hypot(e.x() - x, e.z() - z) < ZAP_GROUND.0 + e.r() {
                let id = e.id();
                let me = id == pl;
                let info = HitInfo::of("zap");
                hurt(cx, id, if me { ZAP_GROUND.1 } else { ZAP_GROUND.2 }, Some(pl), 0.0, 0.0, if me { None } else { Some(&info) });
            }
        }
    }
}

/// 서리(JS `castFrost`): 둘레의 적을 다치게 하고 느리게 한다.
fn cast_frost<E: Sink>(cx: &mut Cx<'_, E>, x: f64, z: f64, p: &SpellP) {
    cx.g.ev.emit(Ev::Frost { x, z, r: p.r });
    let player = cx.g.player;
    let slow = p.stats.get("slow");
    let mut i = 0;
    while i < cx.actors.len() {
        let e = &cx.actors.list()[i];
        i += 1;
        let id = e.id();
        if !e.dead() && is_enemy(&cx.g.units, e) && hypot(e.x() - x, e.z() - z) < p.r + e.r() {
            hurt(cx, id, p.dmg, player, 0.0, 0.0, Some(&HitInfo { kind: "frost".into(), add: p.add, ..HitInfo::default() }));
            if let Some(a) = cx.actors.get_mut(id).filter(|a| !a.dead()) {
                a.set_slow(max(a.slow(), slow));
            }
        }
    }
}

/// JS `Uint8Array`에 담는 변환(대지 기둥 높이).
fn to_u8(v: f64) -> u8 {
    if v.is_finite() {
        v.trunc().rem_euclid(256.0) as u8
    } else {
        0
    }
}

/// 대지(JS `earthAt`): 빈 땅이면 돌 기둥을 세우고, 벽이면 부순다. 1 했음 · 0 안 함 · -1 마나 모자람.
fn earth_at<E: Sink>(cx: &mut Cx<'_, E>, x: f64, z: f64, p: &SpellP, mat: u8) -> i32 {
    let k = k_of(x, z);
    if x < 0.0 || z < 0.0 || x >= WM || z >= WM || cx.g.wiz.earth_done.contains(&k) {
        return 0;
    }
    if cx.g.wiz.earth_mode == Some(EarthMode::Raise) {
        if cx.grid.blocked(k) || cx.actors.occupied(k) {
            return 0;
        }
        if cx.g.wiz.mana < RAISE_COST {
            cx.g.ev.emit(Ev::Notice(Notice::of("no_mana")));
            return -1;
        }
        cx.g.wiz.mana -= RAISE_COST;
        cx.g.wiz.earth_done.insert(k);
        cx.grid.set_col(k, mat, to_u8(p.stats.get("height")), true);
        cx.g.ev.emit(Ev::Raise { k });
        let c = cx.g.c.clone();
        if cx.g.in_run && cx.g.relics.reads(&c, "mason") {
            cx.g.score.add_stone();
        }
        return 1;
    }
    let mut did = 0;
    cx.g.wiz.earth_done.insert(k);
    let bk = p.break_r;
    let fl = |v: f64| (v / CELL).floor() as i64;
    let (i0, i1, j0, j1) = (fl(x - bk), fl(x + bk), fl(z - bk), fl(z + bk));
    let gn = N as i64;
    for j in j0..=j1 {
        for i in i0..=i1 {
            if i < 0 || j < 0 || i >= gn || j >= gn {
                continue;
            }
            let n = (i + j * gn) as usize;
            let (qx, qz) = ((i as f64 + 0.5) * CELL, (j as f64 + 0.5) * CELL);
            if hypot(qx - x, qz - z) > bk + BREAK_PAD || !cx.grid.blocked(n) {
                continue;
            }
            if cx.g.wiz.mana < BREAK_COST {
                cx.g.ev.emit(Ev::Notice(Notice::of("no_mana")));
                return -1;
            }
            cx.g.wiz.mana -= BREAK_COST;
            did = 1;
            if cx.grid.tree_at(n) {
                cx.grid.dmg_tree(&mut cx.g.ev, n, BREAK_DMG.0);
            } else {
                cx.grid.dmg_col(&mut cx.g.ev, n, BREAK_DMG.1);
                cx.g.ev.emit(Ev::Smash { k: n });
            }
        }
    }
    did
}

/// 고른 마법(차례의 `armed`번)을 가리킨 지점 `p`에 쓴다(JS `useSlot`). `first`: 이번 누름의 첫 번.
pub fn use_slot<E: Sink>(st: &mut State<E>, p: Option<&Aim>, first: bool, armed: i64) {
    let Some(p) = p else { return };
    let Some(plid) = st.g.player else { return };
    if !alive(st.actors.get(plid)) || armed < 0 || !st.g.in_run {
        return;
    }
    let c = st.g.c.clone();
    let Some(b) = st.g.board.as_ref() else { return };
    let Some(id) = b.order().get(armed as usize).cloned() else { return };
    let Some(s) = c.spell(&id) else { return };
    let kind = SpellKind::of(&s.kind);
    let sp = b.spell_p(&c, &id);
    let cost = b.spell_cost(&c, &id);
    let Some(pl) = st.actors.get(plid) else { return };
    let (plx, plz) = (pl.x(), pl.z());
    let d = hypot(p.x - plx, p.z - plz);
    if kind == Some(SpellKind::Earth) {
        let w = &mut st.g.wiz;
        if first {
            w.earth_mode = Some(if p.wall { EarthMode::Break } else { EarthMode::Raise });
            w.earth_last = None;
            w.earth_done.clear();
        }
        if d > EARTH_REACH {
            if first {
                st.g.ev.emit(Ev::Notice(Notice::of("too_far")));
            }
            return;
        }
        let (fx, fz) = w.earth_last.unwrap_or((p.x, p.z));
        let l = hypot(p.x - fx, p.z - fz);
        let n = max(1.0, (l / EARTH_STEP).ceil());
        let mut any = 0;
        let mat = s.mat.unwrap_or(0);
        let mut t = 1.0;
        while t <= n {
            let r = earth_at(&mut st.cx(), fx + (p.x - fx) * t / n, fz + (p.z - fz) * t / n, &sp, mat);
            if r < 0 {
                break;
            }
            any |= r;
            t += 1.0;
        }
        let w = &mut st.g.wiz;
        w.earth_last = Some((p.x, p.z));
        if any != 0 {
            w.cast_done = true;
            w.cast_seq += 1;
            w.action_t = max(w.action_t, EARTH_ACT.0);
            let mode = if w.earth_mode == Some(EarthMode::Raise) { "raise" } else { "break" };
            if let Some(u) = st.g.units.get_mut(plid) {
                u.set_cast_t(EARTH_ACT.1);
            }
            st.g.ev.emit(Ev::Earth { mode });
        }
        return;
    }
    if st.g.wiz.cast_cd > 0.0 {
        if first {
            st.g.wiz.pend = Some(*p);
        }
        return;
    }
    if kind == Some(SpellKind::Fire) {
        if !spend(&mut st.g, cost) {
            return;
        }
        let n = crate::or(sp.split, 1.0);
        if n > 1.0 {
            let a0 = atan2(p.x - plx, p.z - plz);
            let l = max(SPLIT.1, d);
            let mut k = 0.0;
            while k < n {
                let a = a0 + (k - (n - 1.0) / 2.0) * SPLIT.0;
                let mut q = sp.clone();
                q.dmg = sp.dmg * SPLIT.2;
                cast_fire(st, plx + sin(a) * l, plz + cos(a) * l, q);
                k += 1.0;
            }
        } else {
            cast_fire(st, p.x, p.z, sp);
        }
    } else {
        if d > CAST_REACH {
            if first {
                st.g.ev.emit(Ev::Notice(Notice::of("too_far")));
            }
            return;
        }
        if !spend(&mut st.g, cost) {
            return;
        }
        if kind == Some(SpellKind::Zap) {
            cast_zap(&mut st.cx(), p.x, p.z, &sp);
        } else {
            cast_frost(&mut st.cx(), p.x, p.z, &sp);
        }
    }
    let w = &mut st.g.wiz;
    w.cast_cd = s.cd;
    w.action_t = CAST_ACT.0;
    w.cast_done = true;
    w.cast_seq += 1;
    st.g.ev.emit(Ev::Cast { spell: id });
    if let Some(pl) = st.actors.get_mut(plid) {
        pl.set_face(atan2(p.x - plx, p.z - plz));
    }
    if let Some(u) = st.g.units.get_mut(plid) {
        u.set_cast_t(CAST_ACT.1);
    }
}

/// 누름이 끝났다(대지 이어 쌓기 끝 — JS `endPress`).
pub fn end_press<E>(g: &mut crate::Core<E>) {
    g.wiz.earth_mode = None;
}
