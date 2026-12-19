//! 판단 — 마을 사람(싸울까 도망칠까) · 늑대(누구를 물까 · 물러날까) · 멧돼지(돌진) · 궁수 · 기사 · 굴(늑대를 내보냄). JS `engine/2-rules/ai.js`.
//! 판단 종류는 내용 데이터의 `ai` 값(틀 `frame::AI_KINDS`)으로 고른다. 개체마다의 판단 데이터([`Mind`])는 이 모듈의 함수로만 바꾼다.
//! 사건: attack(누가 누구를 어떻게: swing 휘두름 · bite 물기 · gore 들이받기 · shoot 쏘기) · ram(돌진이 벽에 부딪힘)

use crate::content::AiKind;
use crate::hit::hurt;
use crate::units::spawn_unit;
use crate::{ArrowHit, Ev, Sink, State};
use std::f64::consts::PI;
use wiz_base::data::rules::roll;
use wiz_base::math::{atan2, cos, max, sin};
use wiz_world::actors::{collide, dist, los, Actor, ActorId};
use wiz_world::grid::{k_of, C as CELL, G as N};
use wiz_world::missiles::ArrowInit;
use wiz_world::path::{go, move_to, wander};

/// 판단 상태(JS `e.state`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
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
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Mind {
    /// 방어전 중 유지할 주민 지시.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(crate) directive: Option<String>,
    /// 다음 판단까지.
    think: f64,
    /// 상태.
    state: MindState,
    /// 노리는 개체.
    tgt: Option<ActorId>,
    /// 머리 위 글(뷰).
    #[serde(serialize_with = "wiz_base::save::text", deserialize_with = "label_of")]
    label: wiz_base::save::Text,
    /// 몰린 시간(마을 사람).
    cornered: f64,
    /// 경계가 풀리기까지.
    calm: f64,
    /// 이미 한 번 물러났나(늑대).
    retreated: bool,
    /// 물러나는 시간.
    #[serde(with = "wiz_base::save::fnum")]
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
    #[serde(with = "wiz_base::save::fnum")]
    cx: f64,
    /// 돌진 방향 z.
    #[serde(with = "wiz_base::save::fnum")]
    cz: f64,
    /// 이번 돌진에 맞은 개체.
    hit_set: Vec<ActorId>,
    /// 새끼를 내보내기까지(굴 — 처음엔 NaN: JS `undefined`처럼 바로 내보낸다).
    #[serde(with = "wiz_base::save::fnum")]
    sp_t: f64,
}

/// 머리 위 글이 가질 수 있는 글자(저장을 읽을 때 — 위 함수들이 쓰는 글자와 같다).
const LABELS: [&str; 7] = ["", "cornered", "fight", "flee", "retreat", "stun", "windup"];

/// 저장의 머리 위 글을 [`LABELS`]에서 찾는다.
fn label_of<'de, D: serde::Deserializer<'de>>(d: D) -> Result<&'static str, D::Error> {
    wiz_base::save::intern(d, &LABELS)
}

impl Mind {
    /// 판단 주기를 유지하면서 지난 싸움의 목표와 행동을 지운다.
    pub(crate) fn rest(&mut self) {
        *self = Mind::new(self.think);
    }

    /// 새 판단 데이터(처음 판단까지 `think`).
    pub(crate) fn new(think: f64) -> Mind {
        Mind {
            directive: None,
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

// 판단의 수치는 data/rules.json `ai`(판단 종류마다 · `wander` · `flee` · `hunt`)와 `status.slow_k`(JS와 같은 칸).

/// 느림을 건 빠르기 배율(JS `spd(G, e)`) — 느리면 `slow_k`.
fn spd(e: &Actor, slow_k: f64) -> f64 {
    if e.slow() > 0.0 {
        slow_k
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
    let c = st.g.c.clone();
    let v = &c.rules().ai.villager;
    let Some(e) = body(st, id) else { return };
    let (mut th, mut near, mut nd) = (0.0, None, 1e9); // 틀: 1e9는 「아직 없음」
    let sides = st.g.sides;
    for w in st.actors.list() {
        if st.g.units.hostile(sides, id, w.id()) && !w.dead() {
            let d = dist(w, e);
            if d < v.sight && (d < v.near || los(&st.grid, e.x(), e.z(), w.x(), w.z(), 0.0)) {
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
                m.calm = v.calm;
            }
        }
        return;
    }
    let mut al = 0.0;
    for h in st.actors.list() {
        if h.id() != id && st.g.units.team_of(h.id()).is_some() && st.g.units.team_of(h.id()) == st.g.units.team_of(id) && !h.dead() && dist(h, e) < v.ally_r {
            al += if st.g.units.is_villager(h.id()) { v.ally_w } else { v.fighter_w };
        }
    }
    if let Some(p) = st.g.player.and_then(|p| st.actors.get(p)).filter(|p| !p.dead()) {
        if !st.g.units.hostile(sides, id, p.id()) && dist(p, e) < v.wiz_r {
            al += v.wiz_w;
        }
    }
    let courage = st.g.units.get(id).map_or(0.0, |u| u.courage());
    let hpk = e.hp() / e.max_hp();
    let Some(m) = mind(st, id) else { return };
    let bias = c.prog().orders.iter().find(|o| Some(o.id.as_str()) == m.directive.as_deref()).map_or(0., |o| o.bias);
    let sc = courage + bias + v.score.ally * al - v.score.threat * (th - 1.0) + v.score.hp * (hpk - v.score.hp0);
    let thr = match m.state {
        MindState::Fight => v.bar.fight,
        MindState::Flee => v.bar.flee,
        _ => v.bar.idle,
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
    let d = max(1e-6, dist(ta, e)); // 틀: 0으로 나누지 않게
    let (tx, tz) = (ta.x(), ta.z());
    let (kx, kz) = ((tx - e.x()) / d * k, (tz - e.z()) / d * k);
    st.g.ev.emit(Ev::Attack { id, tgt: t, x: tx, z: tz, style, arrow: None });
    hurt(&mut st.cx(), t, dmg, Some(id), kx, kz, None);
}

/// 마을 사람(JS `updHuman`).
fn upd_human<E: Sink>(st: &mut State<E>, id: ActorId, dt: f64) {
    let c = st.g.c.clone();
    let (v, wr) = (&c.rules().ai.villager, &c.rules().ai.wander);
    let Some(m) = mind(st, id) else { return };
    m.think -= dt;
    if m.think <= 0.0 {
        let t = roll(&mut st.g.rand, v.think);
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
    let order = c.prog().orders.iter().find(|o| Some(o.id.as_str()) == m.directive.as_deref());
    if let Some(o) = order.filter(|o| o.radius > 0. && state != MindState::Flee) {
        let Some(e) = body(st, id) else { return };
        let target = t.and_then(|i| body(st, i)).filter(|_| state == MindState::Fight);
        if !target.is_some_and(|b| dist(b, e) < e.r() + b.r() + v.reach) {
            let lead = st.actors.list().iter().find(|a| !a.dead() && st.g.units.mind(a.id()).and_then(|m| m.directive.as_ref()) == Some(&o.id)).unwrap_or(e);
            let dest = if dist(lead, e) > o.radius { Some(lead) } else { target.filter(|b| lead.id() != id && dist(lead, b) <= o.radius) };
            if let Some((x, z)) = dest.map(|a| (a.x(), a.z())) {
                if let Some(a) = st.actors.get_mut(id) {
                    go(&mut st.path, &st.grid, a, x, z, v.fight_speed, dt);
                }
            }
            return;
        }
    }
    let atk = st.g.units.get(id).map_or(0.0, |u| u.atk());
    let walk = st.g.units.get(id).map_or(0.0, |u| u.walk());
    if let (MindState::Fight, Some(t)) = (state, t) {
        let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
        let d = dist(ta, e);
        let reach = e.r() + ta.r() + v.reach;
        let (tx, tz) = (ta.x(), ta.z());
        let (ex, ez) = (e.x(), e.z());
        if let Some(e) = st.actors.get_mut(id) {
            if d > reach - v.reach_in {
                go(&mut st.path, &st.grid, e, tx, tz, v.fight_speed, dt);
            } else {
                e.set_face(atan2(tx - ex, tz - ez));
            }
        }
        if d < reach && st.actors.get(id).is_some_and(|e| e.atk_cd() <= 0.0) {
            let cd = roll(&mut st.g.rand, v.atk_cd);
            if let Some(e) = st.actors.get_mut(id) {
                e.set_atk_cd(cd);
            }
            let dmg = atk * roll(&mut st.g.rand, v.dmg);
            strike(st, id, t, dmg, v.knock, "swing");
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
            let mut s = 0.0;
            while s < v.flee_look {
                s += 1.0;
                let Some(m) = st.path.best_flee(&st.grid, n) else { break };
                n = m;
            }
            let (gx, gz) = (((n % N) as f64 + 0.5) * CELL, ((n / N) as f64 + 0.5) * CELL); // 틀: 칸 가운데
            if let Some(e) = st.actors.get_mut(id) {
                go(&mut st.path, &st.grid, e, gx, gz, v.flee_speed, dt);
            }
        } else if let Some(t) = t {
            let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
            let d = dist(ta, e);
            let (tx, tz) = (ta.x(), ta.z());
            if d < v.corner_d {
                if let Some(m) = mind(st, id) {
                    m.cornered = v.cornered;
                    m.state = MindState::Fight;
                    m.think = v.corner_think;
                }
            } else if let Some(e) = st.actors.get_mut(id) {
                let (ex, ez) = (e.x(), e.z());
                move_to(e, ex + (ex - tx) / d, ez + (ez - tz) / d, v.flee_speed, dt);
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
            wander(&st.grid, &mut st.g.rand, e, dt, walk * v.wary_walk, v.wary_r, wr);
        }
    } else {
        if let Some(m) = mind(st, id) {
            m.state = MindState::Idle;
        }
        if let Some(e) = st.actors.get_mut(id) {
            wander(&st.grid, &mut st.g.rand, e, dt, walk, v.idle_r, wr);
        }
    }
}

/// 늑대 · 멧돼지의 판단(JS `thinkWolf`).
fn think_wolf<E>(st: &mut State<E>, id: ActorId) {
    let c = st.g.c.clone();
    let h = &c.rules().ai.hunt;
    let Some(m) = st.g.units.mind(id) else { return };
    if m.state == MindState::Retreat {
        return;
    }
    let Some(e) = body(st, id) else { return };
    let boss = st.g.units.get(id).is_some_and(|u| u.boss());
    if !boss && e.hp() < e.max_hp() * h.retreat_hp && !m.retreated {
        if let Some(m) = mind(st, id) {
            m.state = MindState::Retreat;
            m.r_t = h.retreat_t;
            m.retreated = true;
        }
        return;
    }
    let cur = m.tgt;
    let (mut best, mut bs) = (None, 1e9);
    for t in st.actors.list() {
        let tid = t.id();
        if t.dead() || !st.g.units.hostile(st.g.sides, id, tid) || (t.grow() < 1.0 && Some(tid) != st.g.player) {
            continue;
        }
        let d = dist(t, e);
        if d > h.sight {
            continue;
        }
        if d > h.blind && !los(&st.grid, e.x(), e.z(), t.x(), t.z(), 0.0) {
            continue;
        }
        let knight = st.g.units.get(tid).is_some_and(|u| u.ai() == Some(AiKind::Knight));
        let s = d
            - (1.0 - t.hp() / t.max_hp()) * h.w_hurt
            - (if Some(tid) == cur { h.w_keep } else { 0.0 })
            - (if knight && d < h.knight_d { h.w_knight } else { 0.0 });
        if s < bs {
            bs = s;
            best = Some(tid);
        }
    }
    if best.is_none() {
        let mut nd = 1e9;
        for t in st.actors.list() {
            if !t.dead() && st.g.units.hostile(st.g.sides, id, t.id()) {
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
        if !t.dead() && st.g.units.hostile(st.g.sides, e.id(), t.id()) {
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
    let c = st.g.c.clone();
    let (q, sk) = (&c.rules().ai.melee, c.rules().status.slow_k);
    let Some(m) = mind(st, id) else { return };
    m.think -= dt;
    if m.think <= 0.0 {
        let t = roll(&mut st.g.rand, q.think);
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
        if let Some(th) = th.filter(|_| nd < q.retreat_r) {
            let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(th)) else { return };
            let (tx, tz, ex, ez, k) = (ta.x(), ta.z(), e.x(), e.z(), spd(e, sk));
            if let Some(e) = st.actors.get_mut(id) {
                move_to(e, ex + (ex - tx) / nd * q.retreat_step, ez + (ez - tz) / nd * q.retreat_step, q.retreat_speed * k, dt);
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
        let reach = e.r() + ta.r() + q.reach;
        let (tx, tz, ex, ez, k) = (ta.x(), ta.z(), e.x(), e.z(), spd(e, sk));
        if let Some(e) = st.actors.get_mut(id) {
            if d > reach - q.reach_in {
                go(&mut st.path, &st.grid, e, tx, tz, speed * k, dt);
            } else {
                e.set_face(atan2(tx - ex, tz - ez));
            }
        }
        if d < reach && st.actors.get(id).is_some_and(|e| e.atk_cd() <= 0.0) {
            let k = st.actors.get(id).map_or(1.0, |e| spd(e, sk));
            let cd = roll(&mut st.g.rand, q.atk_cd) / k;
            if let Some(e) = st.actors.get_mut(id) {
                e.set_atk_cd(cd);
            }
            let dmg = atk * roll(&mut st.g.rand, q.dmg);
            strike(st, id, t, dmg, q.knock, "bite");
        }
    } else if let Some(e) = st.actors.get_mut(id) {
        wander(&st.grid, &mut st.g.rand, e, dt, q.wander_speed, q.wander_r, &c.rules().ai.wander);
    }
}

/// 멧돼지(JS `updBoar`).
fn upd_boar<E: Sink>(st: &mut State<E>, id: ActorId, dt: f64) {
    let c = st.g.c.clone();
    let (b, sk) = (&c.rules().ai.charge, c.rules().status.slow_k);
    let (speed, atk) = st.g.units.get(id).map_or((0.0, 0.0), |u| (u.speed(), u.atk()));
    let Some(m) = mind(st, id) else { return };
    m.think -= dt;
    if m.think <= 0.0 {
        m.think = b.think;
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
        let v = b.charge_speed * spd(e, sk);
        let (fx, fz) = (e.x() + cxd * (e.r() + b.probe), e.z() + czd * (e.r() + b.probe));
        if st.grid.solid_at(fx, fz) {
            let k = k_of(fx, fz);
            if st.grid.tree_at(k) {
                st.grid.dmg_tree(&mut st.g.ev, k, b.ram.tree);
            } else if st.grid.height(k) > 0 {
                st.grid.dmg_col(&mut st.g.ev, k, b.ram.col);
                let s = k_of(fx - czd * CELL, fz + cxd * CELL);
                if st.grid.height(s) > 0 {
                    st.grid.dmg_col(&mut st.g.ev, s, b.ram.side);
                }
            }
            st.g.ev.emit(Ev::Ram { id, x: fx, z: fz });
            if let Some(m) = mind(st, id) {
                m.chg = 0.0;
                m.stun = b.stun;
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
            if !t.dead() && st.g.units.hostile(st.g.sides, id, tid) && dist(t, e) < t.r() + e.r() + b.gore_r && !already {
                let (tx, tz) = (t.x(), t.z());
                if let Some(m) = mind(st, id) {
                    m.hit_set.push(tid);
                }
                st.g.ev.emit(Ev::Attack { id, tgt: tid, x: tx, z: tz, style: "gore", arrow: None });
                hurt(&mut st.cx(), tid, atk * b.gore_k, Some(id), cxd * b.gore_knock, czd * b.gore_knock, None);
            }
        }
        return;
    }
    let Some(t) = live_target(st, id) else {
        if let Some(e) = st.actors.get_mut(id) {
            wander(&st.grid, &mut st.g.rand, e, dt, b.wander_speed, b.wander_r, &c.rules().ai.wander);
        }
        return;
    };
    let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
    let d = dist(ta, e);
    let (tx, tz, ex, ez, er, tr, k) = (ta.x(), ta.z(), e.x(), e.z(), e.r(), ta.r(), spd(e, sk));
    let cool = st.g.units.mind(id).map_or(0.0, |m| m.cool);
    if d < b.charge_d[1] && d > b.charge_d[0] && cool <= 0.0 && los(&st.grid, ex, ez, tx, tz, er * b.los) {
        if let Some(e) = st.actors.get_mut(id) {
            e.set_face(atan2(tx - ex, tz - ez));
        }
        if let Some(m) = mind(st, id) {
            m.wind += dt;
            m.label = "windup";
            if m.wind > b.windup {
                m.wind = 0.0;
                m.cx = (tx - ex) / d;
                m.cz = (tz - ez) / d;
                m.chg = b.charge_t;
                m.cool = b.cool;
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
    if d < er + tr + b.reach && st.actors.get(id).is_some_and(|e| e.atk_cd() <= 0.0) {
        if let Some(e) = st.actors.get_mut(id) {
            e.set_atk_cd(b.atk_cd);
        }
        strike(st, id, t, atk, b.knock, "gore");
    }
}

/// 가장 가까운 살아 있는 적(`maxd` 안 — JS `nearestEnemy`).
fn nearest_enemy<E>(st: &State<E>, e: &Actor, maxd: f64) -> Option<ActorId> {
    let (mut b, mut bd) = (None, maxd);
    for w in st.actors.list() {
        if !w.dead() && st.g.units.hostile(st.g.sides, e.id(), w.id()) {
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
    let ar = &st.g.c.rules().missiles.arrow;
    let d = max(0.1, dist(ta, e)); // 틀: 0으로 나누지 않게
    let body = ArrowInit { x: e.x(), z: e.z(), y: ar.y, ux: (ta.x() - e.x()) / d, uz: (ta.z() - e.z()) / d, left: u.range() + ar.extra };
    let (tx, tz) = (ta.x(), ta.z());
    let a = st.missiles.add_arrow(body, ArrowHit { atk: u.atk(), src: id });
    st.g.ev.emit(Ev::Attack { id, tgt: t, x: tx, z: tz, style: "shoot", arrow: Some(a) });
}

/// 동료(궁수 · 기사)가 대상이 없을 때: 마법사에게서 `far`보다 멀면 곁으로, 가까우면 `ws` 빠르기로 `wr` 둘레를 어슬렁.
fn follow<E>(st: &mut State<E>, id: ActorId, dt: f64, far: f64, ws: f64, wr: f64) {
    let c = st.g.c.clone();
    let speed = st.g.units.get(id).map_or(0.0, |u| u.speed());
    let pl = st.g.player.filter(|&p| !st.g.units.hostile(st.g.sides, id, p)).and_then(|p| st.actors.get(p)).map(|p| (p.x(), p.z()));
    let Some(e) = st.actors.get(id) else { return };
    let near = pl.is_some_and(|(px, pz)| wiz_base::math::hypot(e.x() - px, e.z() - pz) <= far);
    let Some(e) = st.actors.get_mut(id) else { return };
    match pl {
        Some((px, pz)) if !near => go(&mut st.path, &st.grid, e, px, pz, speed, dt),
        _ => wander(&st.grid, &mut st.g.rand, e, dt, ws, wr, &c.rules().ai.wander),
    }
}

/// 궁수(JS `updArcher`).
fn upd_archer<E: Sink>(st: &mut State<E>, id: ActorId, dt: f64) {
    let c = st.g.c.clone();
    let a = &c.rules().ai.archer;
    let (speed, range) = st.g.units.get(id).map_or((0.0, 0.0), |u| (u.speed(), u.range()));
    let Some(m) = mind(st, id) else { return };
    m.think -= dt;
    if m.think <= 0.0 {
        m.think = a.think;
        let t = st.actors.get(id).and_then(|e| nearest_enemy(st, e, range + a.sight_add));
        if let Some(m) = mind(st, id) {
            m.tgt = t;
        }
    }
    if let Some(m) = mind(st, id) {
        m.label = "";
    }
    let Some(t) = live_target(st, id) else {
        follow(st, id, dt, a.follow, a.wander_speed, a.wander_r);
        return;
    };
    let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
    let d = dist(ta, e);
    let (tx, tz, ex, ez) = (ta.x(), ta.z(), e.x(), e.z());
    if d < a.kite {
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
        let cd = roll(&mut st.g.rand, a.atk_cd);
        if let Some(e) = st.actors.get_mut(id) {
            e.set_atk_cd(cd);
        }
        shoot_arrow(st, id, t);
    }
}

/// 기사(JS `updKnight`).
fn upd_knight<E: Sink>(st: &mut State<E>, id: ActorId, dt: f64) {
    let c = st.g.c.clone();
    let kn = &c.rules().ai.knight;
    let (speed, atk) = st.g.units.get(id).map_or((0.0, 0.0), |u| (u.speed(), u.atk()));
    let Some(m) = mind(st, id) else { return };
    m.think -= dt;
    if m.think <= 0.0 {
        m.think = kn.think;
        let t = st.actors.get(id).and_then(|e| nearest_enemy(st, e, kn.sight));
        if let Some(m) = mind(st, id) {
            m.tgt = t;
        }
    }
    if let Some(m) = mind(st, id) {
        m.label = "";
    }
    let Some(t) = live_target(st, id) else {
        follow(st, id, dt, kn.follow, kn.wander_speed, kn.wander_r);
        return;
    };
    let (Some(e), Some(ta)) = (st.actors.get(id), st.actors.get(t)) else { return };
    let d = dist(ta, e);
    let reach = e.r() + ta.r() + kn.reach;
    let (tx, tz, ex, ez) = (ta.x(), ta.z(), e.x(), e.z());
    if let Some(e) = st.actors.get_mut(id) {
        if d > reach - kn.reach_in {
            go(&mut st.path, &st.grid, e, tx, tz, speed, dt);
        } else {
            e.set_face(atan2(tx - ex, tz - ez));
        }
    }
    if d < reach && st.actors.get(id).is_some_and(|e| e.atk_cd() <= 0.0) {
        if let Some(e) = st.actors.get_mut(id) {
            e.set_atk_cd(kn.atk_cd);
        }
        let dmg = atk * roll(&mut st.g.rand, kn.dmg);
        strike(st, id, t, dmg, kn.knock, "swing");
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
    let r = c.rules().ai.den.spawn_r;
    let w = spawn_unit(&mut st.cx(), kind, ex + sin(a) * r, ez + cos(a) * r, None, false);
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
