//! 개체 — 마법사 · 마을 사람 · 늑대 · 멧돼지 · 우두머리 · 굴 · 동료. 자리 · 속도 · 밀림 · 반지름 · 죽음. JS `engine/1-world/actors.js`.
//!
//! 목록과 몸(자리 · 움직임 · 충돌)은 이 모듈이 맡는다. 판단 · 체력 규칙은 2-rules가 이 모듈의 함수로 다룬다 — 개체의 칸은 숨기고
//! 읽기 함수와 바꾸기 함수만 내놓는다. 길을 따라가는 데이터(경로 · 어슬렁 목표)는 [`crate::path::Nav`]가 맡는다.

use crate::grid::{Grid, C, G, WM};
use crate::path::Nav;
use crate::WorldEvent;
use wiz_base::data::rules::ActorRule;
use wiz_base::events::Events;
use wiz_base::math::{clamp, exp, hypot, min};

/// 개체 번호(1부터, 만든 차례).
pub type ActorId = u32;

// 몸의 수치(밀림 · 자람 · 사라짐 · 마법사가 밀리는 몫)는 data/rules.json(`actors` · `wizard.push_give`)에서 부르는 쪽이 넘긴다.
/// 시야 검사의 걸음(m). 틀: 검사의 촘촘함(JS `los`와 같은 값).
const LOS_STEP: f64 = 0.15;

/// 새 개체의 종류마다 다른 값(JS `addActor`의 `base` — 2-rules가 정한다). JS의 기본값(반지름 0.22 · 체력 1 · 자람 1 · 고정 아님)은 두지 않는다 — 부르는 쪽이 모두 준다.
#[derive(Debug, Clone, PartialEq)]
pub struct ActorBase {
    /// 몸 반지름(m).
    pub r: f64,
    /// 체력.
    pub hp: f64,
    /// 최대 체력.
    pub max_hp: f64,
    /// 나타난 정도(1 미만이면 자라는 중 — 맞지 않는다).
    pub grow: f64,
    /// 밀리지 않는가.
    pub fixed: bool,
}

/// 개체 하나.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Actor {
    /// 번호.
    id: ActorId,
    /// 종류 이름(데이터의 이름 — 이 층은 종류로 분기하지 않는다).
    kind: String,
    /// 자리 x.
    x: f64,
    /// 자리 z.
    z: f64,
    /// 이번 틱의 움직임 의도 x(m/s).
    dvx: f64,
    /// 이번 틱의 움직임 의도 z(m/s).
    dvz: f64,
    /// 밀림 속도 x(m/s).
    kvx: f64,
    /// 밀림 속도 z(m/s).
    kvz: f64,
    /// 바라보는 각(atan2(dx, dz)).
    face: f64,
    /// 몸 반지름.
    r: f64,
    /// 이번 틱에 걷는 빠르기.
    mv: f64,
    /// 쓰러졌나.
    dead: bool,
    /// 쓰러진 뒤 지난 시간(초).
    dead_t: f64,
    /// 나타난 정도(0~1).
    grow: f64,
    /// 체력.
    hp: f64,
    /// 최대 체력.
    max_hp: f64,
    /// 밀리지 않는가.
    fixed: bool,
    /// 공격 쿨타임(초, 틱마다 준다).
    atk_cd: f64,
    /// 느림이 남은 시간(초, 틱마다 준다).
    slow: f64,
    /// 길 따라가기 데이터.
    nav: Nav,
}

impl Actor {
    /// 전투 사이에 몸에 남은 움직임과 경로를 지운다.
    pub fn rest(&mut self) {
        self.set_intent(0.0, 0.0);
        self.set_knock(0.0, 0.0);
        self.mv = 0.0;
        self.dead = false;
        self.dead_t = 0.0;
        self.atk_cd = 0.0;
        self.slow = 0.0;
        self.nav = Nav::default();
    }

    /// 번호.
    pub fn id(&self) -> ActorId {
        self.id
    }
    /// 종류 이름.
    pub fn kind(&self) -> &str {
        &self.kind
    }
    /// 자리 x.
    pub fn x(&self) -> f64 {
        self.x
    }
    /// 자리 z.
    pub fn z(&self) -> f64 {
        self.z
    }
    /// 이번 틱의 움직임 의도 (x, z).
    pub fn intent(&self) -> (f64, f64) {
        (self.dvx, self.dvz)
    }
    /// 밀림 속도 (x, z).
    pub fn knock(&self) -> (f64, f64) {
        (self.kvx, self.kvz)
    }
    /// 바라보는 각.
    pub fn face(&self) -> f64 {
        self.face
    }
    /// 몸 반지름.
    pub fn r(&self) -> f64 {
        self.r
    }
    /// 이번 틱에 걷는 빠르기.
    pub fn mv(&self) -> f64 {
        self.mv
    }
    /// 쓰러졌나.
    pub fn dead(&self) -> bool {
        self.dead
    }
    /// 쓰러진 뒤 지난 시간.
    pub fn dead_t(&self) -> f64 {
        self.dead_t
    }
    /// 나타난 정도.
    pub fn grow(&self) -> f64 {
        self.grow
    }
    /// 체력.
    pub fn hp(&self) -> f64 {
        self.hp
    }
    /// 최대 체력.
    pub fn max_hp(&self) -> f64 {
        self.max_hp
    }
    /// 밀리지 않는가.
    pub fn fixed(&self) -> bool {
        self.fixed
    }
    /// 공격 쿨타임.
    pub fn atk_cd(&self) -> f64 {
        self.atk_cd
    }
    /// 느림이 남은 시간.
    pub fn slow(&self) -> f64 {
        self.slow
    }
    /// 길 따라가기 데이터(읽기).
    pub fn nav(&self) -> &Nav {
        &self.nav
    }
    /// 길 따라가기 데이터 — 길찾기 모듈만 바꾼다.
    pub(crate) fn nav_mut(&mut self) -> &mut Nav {
        &mut self.nav
    }

    /// 자리를 옮긴다(나타남 · 순간 이동).
    pub fn set_pos(&mut self, x: f64, z: f64) {
        self.x = x;
        self.z = z;
    }
    /// 이번 틱의 움직임 의도.
    pub fn set_intent(&mut self, dvx: f64, dvz: f64) {
        self.dvx = dvx;
        self.dvz = dvz;
    }
    /// 밀림 속도.
    pub fn set_knock(&mut self, kvx: f64, kvz: f64) {
        self.kvx = kvx;
        self.kvz = kvz;
    }
    /// 바라보는 각.
    pub fn set_face(&mut self, face: f64) {
        self.face = face;
    }
    /// 이번 틱에 걷는 빠르기.
    pub fn set_mv(&mut self, mv: f64) {
        self.mv = mv;
    }
    /// 쓰러졌나.
    pub fn set_dead(&mut self, dead: bool) {
        self.dead = dead;
    }
    /// 나타난 정도.
    pub fn set_grow(&mut self, grow: f64) {
        self.grow = grow;
    }
    /// 체력.
    pub fn set_hp(&mut self, hp: f64) {
        self.hp = hp;
    }
    /// 최대 체력.
    pub fn set_max_hp(&mut self, max_hp: f64) {
        self.max_hp = max_hp;
    }
    /// 밀리지 않는가.
    pub fn set_fixed(&mut self, fixed: bool) {
        self.fixed = fixed;
    }
    /// 공격 쿨타임.
    pub fn set_atk_cd(&mut self, t: f64) {
        self.atk_cd = t;
    }
    /// 느림이 남은 시간.
    pub fn set_slow(&mut self, t: f64) {
        self.slow = t;
    }
}

/// 살아 있는 개체인가(JS `alive` — 없으면 거짓).
pub fn alive(e: Option<&Actor>) -> bool {
    e.is_some_and(|e| !e.dead)
}

/// 두 개체 사이 거리(JS `dist`).
pub fn dist(a: &Actor, b: &Actor) -> f64 {
    hypot(a.x - b.x, a.z - b.z)
}

/// 개체를 블록 밖으로 밀어내고 세계 안에 둔다(JS `collide`).
pub fn collide(g: &Grid, e: &mut Actor) {
    let fl = |v: f64| (v / C).floor() as i64;
    let (i0, i1, j0, j1) = (fl(e.x - e.r), fl(e.x + e.r), fl(e.z - e.r), fl(e.z + e.r));
    let gi = G as i64;
    for j in j0..=j1 {
        for i in i0..=i1 {
            if i < 0 || j < 0 || i >= gi || j >= gi || !g.blocked((i + j * gi) as usize) {
                continue;
            }
            let (ax, az) = (i as f64 * C, j as f64 * C);
            let (qx, qz) = (clamp(e.x, ax, ax + C), clamp(e.z, az, az + C));
            let (dx, dz) = (e.x - qx, e.z - qz);
            let d2 = dx * dx + dz * dz;
            if d2 < e.r * e.r {
                if d2 > 1e-8 {
                    let d = d2.sqrt();
                    e.x += dx / d * (e.r - d);
                    e.z += dz / d * (e.r - d);
                } else {
                    // 가운데가 블록 안 — 가장 가까운 변 밖으로.
                    let (l, r, t, b) = (e.x - ax, ax + C - e.x, e.z - az, az + C - e.z);
                    let m = min(min(l, r), min(t, b));
                    if m == l {
                        e.x = ax - e.r;
                    } else if m == r {
                        e.x = ax + C + e.r;
                    } else if m == t {
                        e.z = az - e.r;
                    } else {
                        e.z = az + C + e.r;
                    }
                }
            }
        }
    }
    e.x = clamp(e.x, e.r, WM - e.r);
    e.z = clamp(e.z, e.r, WM - e.r);
}

/// 두 점 사이가 블록에 막히지 않았나 — `r`은 옆 폭(JS `los`).
pub fn los(g: &Grid, x0: f64, z0: f64, x1: f64, z1: f64, r: f64) -> bool {
    let (dx, dz) = (x1 - x0, z1 - z0);
    let d = hypot(dx, dz);
    if d < 1e-3 {
        return true;
    }
    let n = (d / LOS_STEP).ceil();
    let (px, pz) = (-dz / d * r, dx / d * r);
    let mut k = 1.0;
    while k <= n {
        let t = k / n;
        let (x, z) = (x0 + dx * t, z0 + dz * t);
        if g.solid_at(x, z) || (r > 0.0 && (g.solid_at(x + px, z + pz) || g.solid_at(x - px, z - pz))) {
            return false;
        }
        k += 1.0;
    }
    true
}

/// 개체 목록.
#[derive(Debug, Clone, PartialEq, Default, serde::Serialize, serde::Deserialize)]
pub struct Actors {
    /// 개체들(만든 차례).
    list: Vec<Actor>,
    /// 다음 번호.
    next_id: ActorId,
}

impl Actors {
    /// 빈 목록, 다음 번호 1(JS `createActors`).
    pub fn new() -> Actors {
        Actors { list: Vec::new(), next_id: 1 }
    }

    /// 모두 치운다 — 번호는 이어 간다(JS `clearActors`).
    pub fn clear(&mut self) {
        self.list.clear();
    }

    /// 조건에 맞는 개체만 남긴다. 번호와 순서는 유지한다.
    pub fn retain(&mut self, keep: impl FnMut(&Actor) -> bool) {
        self.list.retain(keep);
    }

    /// 새 개체(JS `addActor`). 번호를 돌려준다.
    pub fn add(&mut self, kind: &str, x: f64, z: f64, base: &ActorBase) -> ActorId {
        let id = self.next_id;
        self.next_id += 1;
        self.list.push(Actor {
            id,
            kind: kind.to_string(),
            x,
            z,
            dvx: 0.0,
            dvz: 0.0,
            kvx: 0.0,
            kvz: 0.0,
            face: 0.0,
            r: base.r,
            mv: 0.0,
            dead: false,
            dead_t: 0.0,
            grow: base.grow,
            hp: base.hp,
            max_hp: base.max_hp,
            fixed: base.fixed,
            atk_cd: 0.0,
            slow: 0.0,
            nav: Nav::default(),
        });
        id
    }

    /// 번호로 찾는다.
    pub fn get(&self, id: ActorId) -> Option<&Actor> {
        self.list.iter().find(|e| e.id == id)
    }

    /// 번호로 찾아 바꾼다.
    pub fn get_mut(&mut self, id: ActorId) -> Option<&mut Actor> {
        self.list.iter_mut().find(|e| e.id == id)
    }

    /// 개체들(만든 차례).
    pub fn list(&self) -> &[Actor] {
        &self.list
    }

    /// 개체들을 차례로 바꾼다(개체의 함수로만).
    pub fn iter_mut(&mut self) -> impl Iterator<Item = &mut Actor> {
        self.list.iter_mut()
    }

    /// 개체 수.
    pub fn len(&self) -> usize {
        self.list.len()
    }

    /// 비었나.
    pub fn is_empty(&self) -> bool {
        self.list.is_empty()
    }

    /// 칸 `k`에 살아 있는 개체가 걸쳐 있나(JS `occupied`).
    pub fn occupied(&self, k: usize) -> bool {
        let (ax, az) = ((k % G) as f64 * C, (k / G) as f64 * C);
        self.list.iter().filter(|e| !e.dead).any(|e| {
            let (qx, qz) = (clamp(e.x, ax, ax + C), clamp(e.z, az, az + C));
            hypot(e.x - qx, e.z - qz) < e.r
        })
    }

    /// 틱 처음: 이번 틱의 움직임 의도를 지우고 쿨타임 · 길 다시 찾기 · 느림의 남은 시간을 준다(JS `resetIntent`).
    pub fn reset_intent(&mut self, dt: f64) {
        for e in &mut self.list {
            e.dvx = 0.0;
            e.dvz = 0.0;
            e.mv = 0.0;
            if e.atk_cd > 0.0 {
                e.atk_cd -= dt;
            }
            e.nav.tick(dt);
            if e.slow > 0.0 {
                e.slow -= dt;
            }
        }
    }

    /// 겹친 개체를 서로 밀어낸다(JS `separate`). 고정된 것은 안 밀리고, `player`(마법사)는 `player_give`만큼만 밀린다.
    /// 틀: 1e-4 m 안(같은 자리)은 방향을 못 정해 그대로 둔다.
    pub fn separate(&mut self, player: Option<ActorId>, player_give: f64) {
        let live: Vec<usize> = (0..self.list.len()).filter(|&i| !self.list[i].dead).collect();
        let give = |e: &Actor| {
            if e.fixed {
                0.0
            } else if Some(e.id) == player {
                player_give
            } else {
                1.0
            }
        };
        for a in 0..live.len() {
            for b in a + 1..live.len() {
                let (p, q) = (&self.list[live[a]], &self.list[live[b]]);
                let (dx, dz) = (q.x - p.x, q.z - p.z);
                let d = hypot(dx, dz);
                let m = p.r + q.r;
                if d < m && d > 1e-4 {
                    let (o, ux, uz) = ((m - d) / 2.0, dx / d, dz / d);
                    let (wp, wq) = (give(p), give(q));
                    let p = &mut self.list[live[a]];
                    p.x -= ux * o * wp;
                    p.z -= uz * o * wp;
                    let q = &mut self.list[live[b]];
                    q.x += ux * o * wq;
                    q.z += uz * o * wq;
                }
            }
        }
    }

    /// 움직임을 적용한다(JS `integrate`): 의도 + 밀림, 밀림은 줄어들고, 블록에 부딪히고, 나타나는 중이면 자란다. 쓰러진 것은 쓰러진 시간만 는다.
    pub fn integrate(&mut self, g: &Grid, dt: f64, r: &ActorRule) {
        let kd = exp(-r.knock_decay * dt);
        for e in &mut self.list {
            if e.dead {
                e.dead_t += dt;
                continue;
            }
            e.x += (e.dvx + e.kvx) * dt;
            e.z += (e.dvz + e.kvz) * dt;
            e.kvx *= kd;
            e.kvz *= kd;
            collide(g, e);
            if e.grow < 1.0 {
                e.grow = min(1.0, e.grow + dt * r.grow_rate);
            }
        }
    }

    /// 쓰러진 지 `after`초 넘은 개체를 치운다 — [`WorldEvent::Vanish`](JS `sweepDead`). `keep`은 남길 개체(마법사).
    pub fn sweep_dead<T: From<WorldEvent>>(&mut self, ev: &mut Events<T>, keep: Option<ActorId>, after: f64) {
        for i in (0..self.list.len()).rev() {
            let e = &self.list[i];
            if e.dead && e.dead_t > after && Some(e.id) != keep {
                ev.emit(WorldEvent::Vanish { id: e.id, x: e.x, z: e.z });
                self.list.remove(i);
            }
        }
    }
}
