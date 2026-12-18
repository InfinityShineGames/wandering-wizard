//! 판단 — 마을 사람(싸울까 도망칠까) · 늑대(누구를 물까 · 물러날까) · 멧돼지(돌진) · 궁수 · 기사 · 굴(늑대를 내보냄). JS `engine/2-rules/ai.js`.
//! 판단 종류는 내용 데이터의 `ai` 값(틀 `frame::AI_KINDS`)으로 고른다. 개체마다의 판단 데이터([`Mind`])는 이 모듈의 함수로만 바꾼다.
//! 사건: attack(누가 누구를 어떻게: swing 휘두름 · bite 물기 · gore 들이받기 · shoot 쏘기) · ram(돌진이 벽에 부딪힘)

use crate::content::AiKind;
use crate::hit::hurt;
use crate::units::{spawn_unit, Team};
use crate::{ArrowHit, Ev, Sink, State};
use std::f64::consts::PI;
use wiz_base::math::{atan2, cos, max, sin};
use wiz_world::actors::{collide, dist, los, Actor, ActorId};
use wiz_world::grid::{k_of, C as CELL, G as N};
use wiz_world::missiles::ArrowInit;
use wiz_world::path::{go, move_to, wander};

/// 판단 상태(JS `e.state`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MindState {
    /// 쉼 · 어슬렁.
    Idle,
    /// 싸움.
    Fight,
    /// 도망.
    Flee,
    /// 경계(위협이 사라진 뒤).
    Wary,
    /// 사냥.
    Hunt,
    /// 물러남.
    Retreat,
}

/// 개체 하나의 판단 데이터(JS 개체의 `think` · `state` · `tgt` · `label` · `cornered` · `calm` · …).
#[derive(Debug, Clone, PartialEq)]
pub struct Mind {
    /// 다음 판단까지.
    think: f64,
    /// 상태.
    state: MindState,
    /// 노리는 개체.
    tgt: Option<ActorId>,
    /// 머리 위 글(뷰).
    label: &'static str,
    /// 몰린 시간(마을 사람).
    cornered: f64,
    /// 경계가 풀리기까지.
    calm: f64,
    /// 이미 한 번 물러났나(늑대).
    retreated: bool,
    /// 물러나는 시간.
    r_t: f64,
    /// 기절 시간(멧돼지).
    stun: f64,
    /// 돌진 시간.
    chg: f64,
    /// 돌진 쿨타임.
    cool: f64,
    /// 돌진 준비 시간.
    wind: f64,
    /// 돌진 방향 x.
    cx: f64,
    /// 돌진 방향 z.
    cz: f64,
    /// 이번 돌진에 맞은 개체.
    hit_set: Vec<ActorId>,
    /// 새끼를 내보내기까지(굴 — 처음엔 NaN: JS `undefined`처럼 바로 내보낸다).
    sp_t: f64,
}

impl Mind {
    /// 새 판단 데이터(처음 판단까지 `think`).
    pub(crate) fn new(think: f64) -> Mind {
        Mind {
            think,
            state: MindState::Idle,
            tgt: None,
            label: "",
            cornered: 0.0,
            calm: 0.0,
            retreated: false,
            r_t: f64::NAN,
            stun: 0.0,
            chg: 0.0,
            cool: 0.0,
            wind: 0.0,
            cx: f64::NAN,
            cz: f64::NAN,
            hit_set: Vec::new(),
            sp_t: f64::NAN,
        }
    }
    /// 머리 위 글.
    pub fn label(&self) -> &'static str {
        self.label
    }
    /// 상태.
    pub fn state(&self) -> MindState {
        self.state
    }
    /// 노리는 개체.
    pub fn target(&self) -> Option<ActorId> {
        self.tgt
    }
    /// 때린 적을 바로 노린다(마을 사람 — JS `e.think = 0; e.tgt = src`).
    pub(crate) fn alert(&mut self, src: ActorId) {
        self.think = 0.0;
        self.tgt = Some(src);
    }
    /// 노리는 개체를 바꾼다.
    pub(crate) fn set_target(&mut self, t: Option<ActorId>) {
        self.tgt = t;
    }
    /// 머리 위 글을 지운다(쓰러짐).
    pub(crate) fn clear_label(&mut self) {
        self.label = "";
    }
    /// 새끼를 내보내기까지의 시간(굴을 세울 때 — 3층).
    pub(crate) fn set_spawn_timer(&mut self, t: f64) {
        self.sp_t = t;
    }
}

// 판단의 수 — JS와 같은 값(내용물이므로 데이터로 옮길 후보).
/// 느릴 때 빠르기 배율.
const SLOW_K: f64 = 0.45;

/// 느림을 건 빠르기 배율(JS `spd(e)`).
fn spd(e: &Actor) -> f64 {
    if e.slow() > 0.0 {
        SLOW_K
    } else {
        1.0
    }
}

/// 개체의 몸(1층)을 번호로 — 늘 있다(판단 중인 개체).
fn body<E>(st: &State<E>, id: ActorId) -> Option<&Actor> {
    st.actors.get(id)
}

/// 판단 데이터를 바꾼다.
fn mind<E>(st: &mut State<E>, id: ActorId) -> Option<&mut Mind> {
    st.g.units.mind_mut(id)
}

/// 살아 있으면 그 번호(JS `alive(e.tgt) ? e.tgt : null`).
fn live_target<E>(st: &State<E>, id: ActorId) -> Option<ActorId> {
    let t = st.g.units.mind(id)?.tgt?;
    st.actors.get(t).filter(|a| !a.dead()).map(Actor::id)
}

/// 마을 사람의 판단(JS `thinkHuman`).
fn think_human<E>(st: &mut State<E>, id: ActorId) {
    let Some(e) = body(st, id) else { return };
    let (mut th, mut near, mut nd) = (0.0, None, 1e9);
    for w in st.actors.list() {
        if st.g.units.is_enemy(w.id()) && !w.dead() {
            let d = dist(w, e);
            if d < 7.5 && (d < 2.5 || los(&st.grid, e.x(), e.z(), w.x(), w.z(), 0.0)) {
                th += 1.0;
                if d < nd {
                    nd = d;
                    near = Some(w.id());
                }
            }
        }
    }
    if th == 0.0 {
        if let Some(m) = mind(st, id) {
            if m.state == MindState::Flee || m.state == MindState::Fight {
                m.state = MindState::Wary;
                m.calm = 2.5;
            }
        }
        return;
    }
    let mut al = 0.0;
    for h in st.actors.list() {
        if h.id() != id && st.g.units.get(h.id()).is_some_and(|u| u.team() == Team::Ally) && !h.dead() && dist(h, e) < 5.0 {
            al += if st.g.units.is_villager(h.id()) { 1.0 } else { 1.5 };
        }
    }
    if let Some(p) = st.g.player.and_then(|p| st.actors.get(p)).filter(|p| !p.dead()) {
        if dist(p, e) < 6.0 {
            al += 1.5;
        }
    }
    let courage = st.g.units.get(id).map_or(0.0, |u| u.courage());
    let hpk = e.hp() / e.max_hp();
    let Some(m) = mind(st, id) else { return };
    let sc = courage + 0.12 * al - 0.2 * (th - 1.0) + 0.55 * (hpk - 0.8);
    let thr = match m.state {
        MindState::Fight => 0.42,
        MindState::Flee => 0.6,
        _ => 0.5,
    };
    m.tgt = near;
    if m.cornered > 0.0 {
        m.state = MindState::Fight;
        return;
    }
    m.state = if sc > thr { MindState::Fight } else { MindState::Flee };
}

/// 한 번 때린다(JS `strike`): `attack` 사건과 피해.
#[allow(clippy::too_many_arguments)]
fn strike<E: Sink>(st: &mut State<E>, id: ActorId, t: ActorId, dmg: f64, k: f64, style: &'static str) {
    let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
    let d = max(1e-6, dist(ta, e));
    let (tx, tz) = (ta.x(), ta.z());
    let (kx, kz) = ((tx - e.x()) / d * k, (tz - e.z()) / d * k);
    st.g.ev.emit(Ev::Attack { id, tgt: t, x: tx, z: tz, style, arrow: None });
    hurt(&mut st.cx(), t, dmg, Some(id), kx, kz, None);
}

/// 마을 사람(JS `updHuman`).
fn upd_human<E: Sink>(st: &mut State<E>, id: ActorId, dt: f64) {
    let Some(m) = mind(st, id) else { return };
    m.think -= dt;
    if m.think <= 0.0 {
        let t = 0.3 + st.g.rand.next() * 0.2;
        if let Some(m) = mind(st, id) {
            m.think = t;
        }
        think_human(st, id);
    }
    let Some(m) = mind(st, id) else { return };
    if m.cornered > 0.0 {
        m.cornered -= dt;
    }
    let t = live_target(st, id);
    let Some(m) = mind(st, id) else { return };
    m.label = "";
    let state = m.state;
    let atk = st.g.units.get(id).map_or(0.0, |u| u.atk());
    let walk = st.g.units.get(id).map_or(0.0, |u| u.walk());
    if let (MindState::Fight, Some(t)) = (state, t) {
        let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
        let d = dist(ta, e);
        let reach = e.r() + ta.r() + 0.45;
        let (tx, tz) = (ta.x(), ta.z());
        let (ex, ez) = (e.x(), e.z());
        if let Some(e) = st.actors.get_mut(id) {
            if d > reach - 0.1 {
                go(&mut st.path, &st.grid, e, tx, tz, 2.7, dt);
            } else {
                e.set_face(atan2(tx - ex, tz - ez));
            }
        }
        if d < reach && st.actors.get(id).is_some_and(|e| e.atk_cd() <= 0.0) {
            let cd = 1.0 + st.g.rand.next() * 0.3;
            if let Some(e) = st.actors.get_mut(id) {
                e.set_atk_cd(cd);
            }
            let dmg = atk * (0.8 + st.g.rand.next() * 0.4);
            strike(st, id, t, dmg, 2.5, "swing");
        }
        if let Some(m) = mind(st, id) {
            m.label = if m.cornered > 0.0 { "cornered" } else { "fight" };
        }
    } else if state == MindState::Flee {
        let Some(e) = st.actors.get(id) else { return };
        let mut n = k_of(e.x(), e.z());
        let n1 = st.path.best_flee(&st.grid, n);
        if let Some(m) = mind(st, id) {
            m.label = "flee";
        }
        if let Some(n1) = n1 {
            n = n1;
            for _ in 0..3 {
                let Some(m) = st.path.best_flee(&st.grid, n) else { break };
                n = m;
            }
            let (gx, gz) = (((n % N) as f64 + 0.5) * CELL, ((n / N) as f64 + 0.5) * CELL);
            if let Some(e) = st.actors.get_mut(id) {
                go(&mut st.path, &st.grid, e, gx, gz, 3.0, dt);
            }
        } else if let Some(t) = t {
            let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
            let d = dist(ta, e);
            let (tx, tz) = (ta.x(), ta.z());
            if d < 1.5 {
                if let Some(m) = mind(st, id) {
                    m.cornered = 2.2;
                    m.state = MindState::Fight;
                    m.think = 0.9;
                }
            } else if let Some(e) = st.actors.get_mut(id) {
                let (ex, ez) = (e.x(), e.z());
                move_to(e, ex + (ex - tx) / d, ez + (ez - tz) / d, 3.0, dt);
            }
        }
    } else if state == MindState::Wary {
        if let Some(m) = mind(st, id) {
            m.calm -= dt;
            if m.calm <= 0.0 {
                m.state = MindState::Idle;
            }
        }
        if let Some(e) = st.actors.get_mut(id) {
            wander(&st.grid, &mut st.g.rand, e, dt, walk * 0.6, 2.0);
        }
    } else {
        if let Some(m) = mind(st, id) {
            m.state = MindState::Idle;
        }
        if let Some(e) = st.actors.get_mut(id) {
            wander(&st.grid, &mut st.g.rand, e, dt, walk, 4.0);
        }
    }
}

/// 늑대 · 멧돼지의 판단(JS `thinkWolf`).
fn think_wolf<E>(st: &mut State<E>, id: ActorId) {
    let Some(m) = st.g.units.mind(id) else { return };
    if m.state == MindState::Retreat {
        return;
    }
    let Some(e) = body(st, id) else { return };
    let boss = st.g.units.get(id).is_some_and(|u| u.boss());
    if !boss && e.hp() < e.max_hp() * 0.3 && !m.retreated {
        if let Some(m) = mind(st, id) {
            m.state = MindState::Retreat;
            m.r_t = 3.5;
            m.retreated = true;
        }
        return;
    }
    let cur = m.tgt;
    let (mut best, mut bs) = (None, 1e9);
    for t in st.actors.list() {
        let tid = t.id();
        if t.dead() || st.g.units.is_enemy(tid) || (t.grow() < 1.0 && Some(tid) != st.g.player) {
            continue;
        }
        let d = dist(t, e);
        if d > 16.0 {
            continue;
        }
        if d > 6.0 && !los(&st.grid, e.x(), e.z(), t.x(), t.z(), 0.0) {
            continue;
        }
        let knight = st.g.units.get(tid).is_some_and(|u| u.ai() == Some(AiKind::Knight));
        let s = d - (1.0 - t.hp() / t.max_hp()) * 3.0 - (if Some(tid) == cur { 1.5 } else { 0.0 }) - (if knight && d < 4.0 { 3.0 } else { 0.0 });
        if s < bs {
            bs = s;
            best = Some(tid);
        }
    }
    if best.is_none() {
        let mut nd = 1e9;
        for t in st.actors.list() {
            if !t.dead() && !st.g.units.is_enemy(t.id()) {
                let d = dist(t, e);
                if d < nd {
                    nd = d;
                    best = Some(t.id());
                }
            }
        }
    }
    if let Some(m) = mind(st, id) {
        m.tgt = best;
        m.state = if best.is_some() { MindState::Hunt } else { MindState::Idle };
    }
}

/// 가장 가까운 살아 있는 적이 아닌 개체와 거리(물러날 때).
fn nearest_friend<E>(st: &State<E>, e: &Actor) -> (Option<ActorId>, f64) {
    let (mut th, mut nd) = (None, 1e9);
    for t in st.actors.list() {
        if !t.dead() && !st.g.units.is_enemy(t.id()) {
            let d = dist(t, e);
            if d < nd {
                nd = d;
                th = Some(t.id());
            }
        }
    }
    (th, nd)
}

/// 늑대(JS `updWolf`).
fn upd_wolf<E: Sink>(st: &mut State<E>, id: ActorId, dt: f64) {
    let Some(m) = mind(st, id) else { return };
    m.think -= dt;
    if m.think <= 0.0 {
        let t = 0.28 + st.g.rand.next() * 0.2;
        if let Some(m) = mind(st, id) {
            m.think = t;
        }
        think_wolf(st, id);
    }
    let Some(m) = mind(st, id) else { return };
    m.label = "";
    if m.state == MindState::Retreat {
        m.r_t -= dt;
        m.label = "retreat";
        let Some(e) = body(st, id) else { return };
        let (th, nd) = nearest_friend(st, e);
        if let Some(th) = th.filter(|_| nd < 9.0) {
            let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(th)) else { return };
            let (tx, tz, ex, ez, k) = (ta.x(), ta.z(), e.x(), e.z(), spd(e));
            if let Some(e) = st.actors.get_mut(id) {
                move_to(e, ex + (ex - tx) / nd * 2.0, ez + (ez - tz) / nd * 2.0, 3.1 * k, dt);
            }
        }
        if let Some(m) = mind(st, id) {
            if m.r_t <= 0.0 {
                m.state = MindState::Idle;
                m.think = 0.0;
            }
        }
        return;
    }
    let t = live_target(st, id);
    let (speed, atk) = st.g.units.get(id).map_or((0.0, 0.0), |u| (u.speed(), u.atk()));
    if let Some(t) = t {
        let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
        let d = dist(ta, e);
        let reach = e.r() + ta.r() + 0.35;
        let (tx, tz, ex, ez, k) = (ta.x(), ta.z(), e.x(), e.z(), spd(e));
        if let Some(e) = st.actors.get_mut(id) {
            if d > reach - 0.05 {
                go(&mut st.path, &st.grid, e, tx, tz, speed * k, dt);
            } else {
                e.set_face(atan2(tx - ex, tz - ez));
            }
        }
        if d < reach && st.actors.get(id).is_some_and(|e| e.atk_cd() <= 0.0) {
            let k = st.actors.get(id).map_or(1.0, spd);
            let cd = (0.85 + st.g.rand.next() * 0.35) / k;
            if let Some(e) = st.actors.get_mut(id) {
                e.set_atk_cd(cd);
            }
            let dmg = atk * (0.8 + st.g.rand.next() * 0.4);
            strike(st, id, t, dmg, 1.5, "bite");
        }
    } else if let Some(e) = st.actors.get_mut(id) {
        wander(&st.grid, &mut st.g.rand, e, dt, 1.5, 4.0);
    }
}

/// 멧돼지(JS `updBoar`).
fn upd_boar<E: Sink>(st: &mut State<E>, id: ActorId, dt: f64) {
    let (speed, atk) = st.g.units.get(id).map_or((0.0, 0.0), |u| (u.speed(), u.atk()));
    let Some(m) = mind(st, id) else { return };
    m.think -= dt;
    if m.think <= 0.0 {
        m.think = 0.35;
        think_wolf(st, id);
    }
    let Some(m) = mind(st, id) else { return };
    m.label = "";
    if m.cool > 0.0 {
        m.cool -= dt;
    }
    if m.stun > 0.0 {
        m.stun -= dt;
        m.label = "stun";
        return;
    }
    if m.chg > 0.0 {
        m.chg -= dt;
        let (cxd, czd) = (m.cx, m.cz);
        let Some(e) = st.actors.get(id) else { return };
        let v = 6.5 * spd(e);
        let (fx, fz) = (e.x() + cxd * (e.r() + 0.08), e.z() + czd * (e.r() + 0.08));
        if st.grid.solid_at(fx, fz) {
            let k = k_of(fx, fz);
            if st.grid.tree_at(k) {
                st.grid.dmg_tree(&mut st.g.ev, k, 1.0);
            } else if st.grid.height(k) > 0 {
                st.grid.dmg_col(&mut st.g.ev, k, 3.0);
                let s = k_of(fx - czd * CELL, fz + cxd * CELL);
                if st.grid.height(s) > 0 {
                    st.grid.dmg_col(&mut st.g.ev, s, 2.0);
                }
            }
            st.g.ev.emit(Ev::Ram { id, x: fx, z: fz });
            if let Some(m) = mind(st, id) {
                m.chg = 0.0;
                m.stun = 0.9;
            }
            return;
        }
        if let Some(e) = st.actors.get_mut(id) {
            e.set_intent(cxd * v, czd * v);
            e.set_mv(v);
            e.set_face(atan2(cxd, czd));
        }
        let mut i = 0;
        while i < st.actors.len() {
            let t = &st.actors.list()[i];
            i += 1;
            let tid = t.id();
            let Some(e) = st.actors.get(id) else { return };
            let already = st.g.units.mind(id).is_some_and(|m| m.hit_set.contains(&tid));
            if !t.dead() && !st.g.units.is_enemy(tid) && dist(t, e) < t.r() + e.r() + 0.15 && !already {
                let (tx, tz) = (t.x(), t.z());
                if let Some(m) = mind(st, id) {
                    m.hit_set.push(tid);
                }
                st.g.ev.emit(Ev::Attack { id, tgt: tid, x: tx, z: tz, style: "gore", arrow: None });
                hurt(&mut st.cx(), tid, atk * 1.6, Some(id), cxd * 5.0, czd * 5.0, None);
            }
        }
        return;
    }
    let Some(t) = live_target(st, id) else {
        if let Some(e) = st.actors.get_mut(id) {
            wander(&st.grid, &mut st.g.rand, e, dt, 1.2, 4.0);
        }
        return;
    };
    let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
    let d = dist(ta, e);
    let (tx, tz, ex, ez, er, tr, k) = (ta.x(), ta.z(), e.x(), e.z(), e.r(), ta.r(), spd(e));
    let cool = st.g.units.mind(id).map_or(0.0, |m| m.cool);
    if d < 6.0 && d > 1.3 && cool <= 0.0 && los(&st.grid, ex, ez, tx, tz, er * 0.8) {
        if let Some(e) = st.actors.get_mut(id) {
            e.set_face(atan2(tx - ex, tz - ez));
        }
        if let Some(m) = mind(st, id) {
            m.wind += dt;
            m.label = "windup";
            if m.wind > 0.6 {
                m.wind = 0.0;
                m.cx = (tx - ex) / d;
                m.cz = (tz - ez) / d;
                m.chg = 1.1;
                m.cool = 3.0;
                m.hit_set.clear();
            }
        }
        return;
    }
    if let Some(m) = mind(st, id) {
        m.wind = 0.0;
    }
    if let Some(e) = st.actors.get_mut(id) {
        go(&mut st.path, &st.grid, e, tx, tz, speed * k, dt);
    }
    if d < er + tr + 0.35 && st.actors.get(id).is_some_and(|e| e.atk_cd() <= 0.0) {
        if let Some(e) = st.actors.get_mut(id) {
            e.set_atk_cd(1.1);
        }
        strike(st, id, t, atk, 2.0, "gore");
    }
}

/// 가장 가까운 살아 있는 적(`maxd` 안 — JS `nearestEnemy`).
fn nearest_enemy<E>(st: &State<E>, e: &Actor, maxd: f64) -> Option<ActorId> {
    let (mut b, mut bd) = (None, maxd);
    for w in st.actors.list() {
        if !w.dead() && st.g.units.is_enemy(w.id()) {
            let d = dist(w, e);
            if d < bd {
                bd = d;
                b = Some(w.id());
            }
        }
    }
    b
}

/// 화살을 쏜다(JS `shootArrow`).
fn shoot_arrow<E: Sink>(st: &mut State<E>, id: ActorId, t: ActorId) {
    let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
    let Some(u) = st.g.units.get(id) else { return };
    let d = max(0.1, dist(ta, e));
    let body = ArrowInit { x: e.x(), z: e.z(), y: 1.0, ux: (ta.x() - e.x()) / d, uz: (ta.z() - e.z()) / d, left: u.range() + 2.0 };
    let (tx, tz) = (ta.x(), ta.z());
    let a = st.missiles.add_arrow(body, ArrowHit { atk: u.atk(), src: id });
    st.g.ev.emit(Ev::Attack { id, tgt: t, x: tx, z: tz, style: "shoot", arrow: Some(a) });
}

/// 동료(궁수 · 기사)가 대상이 없을 때: 마법사 곁으로, 가까우면 어슬렁.
fn follow<E>(st: &mut State<E>, id: ActorId, dt: f64, far: f64) {
    let speed = st.g.units.get(id).map_or(0.0, |u| u.speed());
    let pl = st.g.player.and_then(|p| st.actors.get(p)).map(|p| (p.x(), p.z()));
    let Some(e) = st.actors.get(id) else { return };
    let near = pl.is_some_and(|(px, pz)| wiz_base::math::hypot(e.x() - px, e.z() - pz) <= far);
    let Some(e) = st.actors.get_mut(id) else { return };
    match pl {
        Some((px, pz)) if !near => go(&mut st.path, &st.grid, e, px, pz, speed, dt),
        _ => wander(&st.grid, &mut st.g.rand, e, dt, 1.0, 2.0),
    }
}

/// 궁수(JS `updArcher`).
fn upd_archer<E: Sink>(st: &mut State<E>, id: ActorId, dt: f64) {
    let (speed, range) = st.g.units.get(id).map_or((0.0, 0.0), |u| (u.speed(), u.range()));
    let Some(m) = mind(st, id) else { return };
    m.think -= dt;
    if m.think <= 0.0 {
        m.think = 0.3;
        let t = st.actors.get(id).and_then(|e| nearest_enemy(st, e, range + 3.0));
        if let Some(m) = mind(st, id) {
            m.tgt = t;
        }
    }
    if let Some(m) = mind(st, id) {
        m.label = "";
    }
    let Some(t) = live_target(st, id) else {
        follow(st, id, dt, 3.5);
        return;
    };
    let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
    let d = dist(ta, e);
    let (tx, tz, ex, ez) = (ta.x(), ta.z(), e.x(), e.z());
    if d < 2.5 {
        if let Some(e) = st.actors.get_mut(id) {
            move_to(e, ex + (ex - tx) / d, ez + (ez - tz) / d, speed, dt);
        }
        return;
    }
    if d > range || !los(&st.grid, ex, ez, tx, tz, 0.0) {
        if let Some(e) = st.actors.get_mut(id) {
            go(&mut st.path, &st.grid, e, tx, tz, speed, dt);
        }
        return;
    }
    if let Some(e) = st.actors.get_mut(id) {
        e.set_face(atan2(tx - ex, tz - ez));
    }
    if st.actors.get(id).is_some_and(|e| e.atk_cd() <= 0.0) {
        let cd = 1.2 + st.g.rand.next() * 0.3;
        if let Some(e) = st.actors.get_mut(id) {
            e.set_atk_cd(cd);
        }
        shoot_arrow(st, id, t);
    }
}

/// 기사(JS `updKnight`).
fn upd_knight<E: Sink>(st: &mut State<E>, id: ActorId, dt: f64) {
    let (speed, atk) = st.g.units.get(id).map_or((0.0, 0.0), |u| (u.speed(), u.atk()));
    let Some(m) = mind(st, id) else { return };
    m.think -= dt;
    if m.think <= 0.0 {
        m.think = 0.3;
        let t = st.actors.get(id).and_then(|e| nearest_enemy(st, e, 10.0));
        if let Some(m) = mind(st, id) {
            m.tgt = t;
        }
    }
    if let Some(m) = mind(st, id) {
        m.label = "";
    }
    let Some(t) = live_target(st, id) else {
        follow(st, id, dt, 3.0);
        return;
    };
    let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
    let d = dist(ta, e);
    let reach = e.r() + ta.r() + 0.5;
    let (tx, tz, ex, ez) = (ta.x(), ta.z(), e.x(), e.z());
    if let Some(e) = st.actors.get_mut(id) {
        if d > reach - 0.1 {
            go(&mut st.path, &st.grid, e, tx, tz, speed, dt);
        } else {
            e.set_face(atan2(tx - ex, tz - ez));
        }
    }
    if d < reach && st.actors.get(id).is_some_and(|e| e.atk_cd() <= 0.0) {
        if let Some(e) = st.actors.get_mut(id) {
            e.set_atk_cd(0.9);
        }
        let dmg = atk * (0.8 + st.g.rand.next() * 0.4);
        strike(st, id, t, dmg, 2.5, "swing");
    }
}

/// 굴(JS `updDen`): 움직이지 않고, 둘레의 제 새끼(spawn 종류)가 모자라면 새로 내보낸다.
fn upd_den<E: Sink>(st: &mut State<E>, id: ActorId, dt: f64) {
    let c = st.g.c.clone();
    let Some(e) = st.actors.get(id) else { return };
    let Some(d) = c.unit_def(e.kind()) else { return };
    let (ex, ez) = (e.x(), e.z());
    let Some(m) = mind(st, id) else { return };
    m.label = "";
    m.sp_t -= dt;
    if m.sp_t > 0.0 {
        return;
    }
    m.sp_t = d.spawn_every;
    let Some(kind) = d.spawn else { return };
    let n = st.actors.list().iter().filter(|w| !w.dead() && w.kind() == kind).count() as f64;
    let cap = d.spawn_cap.map_or(f64::NAN, |f| c.spawn_cap(f, st.g.unit.lv));
    if n >= cap {
        return;
    }
    let a = st.g.rand.next() * PI * 2.0;
    let w = spawn_unit(&mut st.cx(), kind, ex + sin(a) * 1.4, ez + cos(a) * 1.4, None, false);
    if let Some(w) = st.actors.get_mut(w) {
        collide(&st.grid, w);
    }
}

/// 틱마다: 판단과 움직임 의도(JS `stepAI`). 도는 동안 새로 나온 개체도 차례가 오면 본다(JS 배열 순회와 같게).
pub fn step_ai<E: Sink>(st: &mut State<E>, dt: f64) {
    let mut i = 0;
    while i < st.actors.len() {
        let e = &st.actors.list()[i];
        i += 1;
        if e.dead() || e.grow() < 1.0 {
            continue;
        }
        let id = e.id();
        match st.g.units.get(id).and_then(|u| u.ai()) {
            Some(AiKind::Villager) => upd_human(st, id, dt),
            Some(AiKind::Melee) => upd_wolf(st, id, dt),
            Some(AiKind::Charge) => upd_boar(st, id, dt),
            Some(AiKind::Archer) => upd_archer(st, id, dt),
            Some(AiKind::Knight) => upd_knight(st, id, dt),
            Some(AiKind::Den) => upd_den(st, id, dt),
            None => {}
        }
    }
}
