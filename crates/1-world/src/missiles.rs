//! 날아가는 것 — 화염구(ball) · 화살(arrow). 자리 · 속도 · 맞음 검사. JS `engine/1-world/missiles.js`.
//!
//! 맞았을 때의 일은 부른 쪽(2-rules)이 넘긴 함수가 한다. 그 함수는 [`Hit`]으로 칸 세계 · 개체를 바꾸고 새 날아가는 것을 낼 수 있다
//! (JS에서 맞음 함수가 그 자리에서 세계를 바꾸고, 같은 걸음의 뒤 차례 날아가는 것이 바뀐 세계를 보는 것과 같다).
//! 날아가는 것마다 부른 쪽의 값(`B` · `R` — 마법 · 피해 등)을 붙인다.

use crate::actors::{Actor, ActorId, Actors};
use crate::grid::{k_of, Grid, C, WM};
use wiz_base::math::{hypot, max, min};

// 코드에 박혀 있는 수 — JS와 같은 값. 내용물이므로 데이터로 옮길 후보다(JS를 먼저 고쳐야 두 판이 같은 파일을 읽는다).
/// 화염구 빠르기(m/s).
const BALL_SPEED: f64 = 15.0;
/// 화염구 한 걸음을 나누는 길이(m).
const BALL_SUBSTEP: f64 = 0.2;
/// 화염구 높이 = `BALL_Y0 - BALL_DROP × min(1, 난 거리 / len)`.
const BALL_Y0: f64 = 1.3;
/// 위 식의 떨어지는 높이.
const BALL_DROP: f64 = 0.95;
/// 화염구가 개체에 닿는 거리(개체 반지름에 더함).
const BALL_R: f64 = 0.22;
/// 화염구가 블록 위를 스치는 여유(m).
const BALL_CLEAR: f64 = 0.08;
/// 이 높이 아래의 화염구는 나무에 맞는다(m).
const TREE_TOP: f64 = 2.0;
/// 벽에 닿은 화염구가 터지는 자리를 물리는 거리(m).
const BALL_BACK: f64 = 0.12;
/// 화살 빠르기(m/s).
const ARROW_SPEED: f64 = 16.0;
/// 화살이 개체에 닿는 거리(개체 반지름에 더함).
const ARROW_R: f64 = 0.12;

/// 날아가는 것 번호(1부터, 화염구 · 화살이 함께 센다).
pub type MissileId = u32;

/// 새 화염구의 몸(JS `addBall`에 넘기는 객체의 칸).
#[derive(Debug, Clone, PartialEq)]
pub struct BallInit {
    /// 자리 x.
    pub x: f64,
    /// 자리 z.
    pub z: f64,
    /// 높이.
    pub y: f64,
    /// 방향 x(길이 1).
    pub ux: f64,
    /// 방향 z.
    pub uz: f64,
    /// 날 거리.
    pub len: f64,
    /// 이미 난 거리.
    pub trav: f64,
}

/// 화염구 하나.
#[derive(Debug, Clone, PartialEq)]
pub struct Ball<B> {
    /// 번호.
    id: MissileId,
    /// 몸.
    body: BallInit,
    /// 부른 쪽의 값.
    data: B,
}

impl<B> Ball<B> {
    /// 번호.
    pub fn id(&self) -> MissileId {
        self.id
    }
    /// 자리 x.
    pub fn x(&self) -> f64 {
        self.body.x
    }
    /// 자리 z.
    pub fn z(&self) -> f64 {
        self.body.z
    }
    /// 높이.
    pub fn y(&self) -> f64 {
        self.body.y
    }
    /// 방향 (x, z).
    pub fn dir(&self) -> (f64, f64) {
        (self.body.ux, self.body.uz)
    }
    /// 날 거리.
    pub fn len(&self) -> f64 {
        self.body.len
    }
    /// 이미 난 거리.
    pub fn trav(&self) -> f64 {
        self.body.trav
    }
    /// 부른 쪽의 값.
    pub fn data(&self) -> &B {
        &self.data
    }
    /// 부른 쪽의 값(바꾸기).
    pub fn data_mut(&mut self) -> &mut B {
        &mut self.data
    }
    /// 부른 쪽의 값을 꺼낸다.
    pub fn into_data(self) -> B {
        self.data
    }
}

/// 새 화살의 몸(JS `addArrow`에 넘기는 객체의 칸).
#[derive(Debug, Clone, PartialEq)]
pub struct ArrowInit {
    /// 자리 x.
    pub x: f64,
    /// 자리 z.
    pub z: f64,
    /// 높이.
    pub y: f64,
    /// 방향 x(길이 1).
    pub ux: f64,
    /// 방향 z.
    pub uz: f64,
    /// 남은 거리.
    pub left: f64,
}

/// 화살 하나.
#[derive(Debug, Clone, PartialEq)]
pub struct Arrow<R> {
    /// 번호.
    id: MissileId,
    /// 몸.
    body: ArrowInit,
    /// 부른 쪽의 값.
    data: R,
}

impl<R> Arrow<R> {
    /// 번호.
    pub fn id(&self) -> MissileId {
        self.id
    }
    /// 자리 x.
    pub fn x(&self) -> f64 {
        self.body.x
    }
    /// 자리 z.
    pub fn z(&self) -> f64 {
        self.body.z
    }
    /// 높이.
    pub fn y(&self) -> f64 {
        self.body.y
    }
    /// 방향 (x, z).
    pub fn dir(&self) -> (f64, f64) {
        (self.body.ux, self.body.uz)
    }
    /// 남은 거리.
    pub fn left(&self) -> f64 {
        self.body.left
    }
    /// 부른 쪽의 값.
    pub fn data(&self) -> &R {
        &self.data
    }
    /// 부른 쪽의 값(바꾸기).
    pub fn data_mut(&mut self) -> &mut R {
        &mut self.data
    }
    /// 부른 쪽의 값을 꺼낸다.
    pub fn into_data(self) -> R {
        self.data
    }
}

/// 맞음 함수 안에서 새 날아가는 것을 내는 손잡이. 번호는 그 자리에서 매기고, 목록에는 이번 걸음이 끝난 뒤 뒤에 붙는다
/// (JS에서 맞음 함수가 `push`한 것이 이번 걸음에 다시 밀리지 않고 목록 끝에 남는 것과 같다).
#[derive(Debug)]
pub struct Spawn<'a, B, R> {
    /// 다음 번호.
    next_id: &'a mut MissileId,
    /// 이번 걸음에 낸 화염구.
    balls: &'a mut Vec<Ball<B>>,
    /// 이번 걸음에 낸 화살.
    arrows: &'a mut Vec<Arrow<R>>,
}

impl<B, R> Spawn<'_, B, R> {
    /// 화염구를 낸다(JS `addBall`).
    pub fn ball(&mut self, body: BallInit, data: B) -> MissileId {
        let id = *self.next_id;
        *self.next_id += 1;
        self.balls.push(Ball { id, body, data });
        id
    }

    /// 화살을 낸다(JS `addArrow`).
    pub fn arrow(&mut self, body: ArrowInit, data: R) -> MissileId {
        let id = *self.next_id;
        *self.next_id += 1;
        self.arrows.push(Arrow { id, body, data });
        id
    }
}

/// 맞음 함수가 받는 세계 — 칸 세계 · 개체 · 새 날아가는 것.
#[derive(Debug)]
pub struct Hit<'a, B, R> {
    /// 칸 세계.
    pub grid: &'a mut Grid,
    /// 개체들.
    pub actors: &'a mut Actors,
    /// 새 날아가는 것.
    pub spawn: Spawn<'a, B, R>,
}

/// 날아가는 것들(JS `createMissiles`).
#[derive(Debug, Clone, PartialEq)]
pub struct Missiles<B, R> {
    /// 화염구들(낸 차례).
    balls: Vec<Ball<B>>,
    /// 화살들(낸 차례).
    arrows: Vec<Arrow<R>>,
    /// 다음 번호.
    next_id: MissileId,
}

impl<B, R> Default for Missiles<B, R> {
    fn default() -> Self {
        Self::new()
    }
}

/// 화염구가 땅 · 블록 · 나무 · 세계 끝에 닿았나(JS `ballHit`).
fn ball_hit(g: &Grid, b: &BallInit) -> bool {
    let k = k_of(b.x, b.z);
    if b.x < 0.0 || b.z < 0.0 || b.x > WM || b.z > WM {
        return true;
    }
    if g.tree_at(k) && b.y < TREE_TOP {
        return true;
    }
    f64::from(g.height(k)) * C > b.y - BALL_CLEAR
}

impl<B, R> Missiles<B, R> {
    /// 빈 목록, 다음 번호 1.
    pub fn new() -> Self {
        Missiles { balls: Vec::new(), arrows: Vec::new(), next_id: 1 }
    }

    /// 모두 치운다 — 번호는 이어 간다(JS `clearMissiles`).
    pub fn clear(&mut self) {
        self.balls.clear();
        self.arrows.clear();
    }

    /// 화염구를 더한다(JS `addBall`).
    pub fn add_ball(&mut self, body: BallInit, data: B) -> MissileId {
        let id = self.next_id;
        self.next_id += 1;
        self.balls.push(Ball { id, body, data });
        id
    }

    /// 화살을 더한다(JS `addArrow`).
    pub fn add_arrow(&mut self, body: ArrowInit, data: R) -> MissileId {
        let id = self.next_id;
        self.next_id += 1;
        self.arrows.push(Arrow { id, body, data });
        id
    }

    /// 화염구들.
    pub fn balls(&self) -> &[Ball<B>] {
        &self.balls
    }

    /// 화살들.
    pub fn arrows(&self) -> &[Arrow<R>] {
        &self.arrows
    }

    /// 화염구를 민다(JS `stepBalls`). 땅 · 블록 · 개체(`skip` 빼고, 다 나타난 것만)에 닿거나 다 날면 목록에서 빼고
    /// `on_hit(세계, 화염구, x, z, y)` — 벽에 닿았으면 조금 물러난 자리. 목록 끝에서부터 민다(JS와 같은 차례).
    pub fn step_balls(
        &mut self,
        g: &mut Grid,
        a: &mut Actors,
        skip: Option<ActorId>,
        dt: f64,
        mut on_hit: impl FnMut(&mut Hit<'_, B, R>, Ball<B>, f64, f64, f64),
    ) {
        if dt <= 0.0 {
            return;
        }
        let Missiles { balls, arrows, next_id } = self;
        let (mut new_balls, mut new_arrows) = (Vec::new(), Vec::new());
        for i in (0..balls.len()).rev() {
            let st = BALL_SPEED * dt;
            let mut hit = false;
            let n = max(1.0, (st / BALL_SUBSTEP).ceil());
            let q = st / n;
            let b = &mut balls[i].body;
            let mut s = 0.0;
            while s < n && !hit {
                b.x += b.ux * q;
                b.z += b.uz * q;
                b.trav += q;
                b.y = BALL_Y0 - BALL_DROP * min(1.0, b.trav / b.len);
                hit = b.trav >= b.len || ball_hit(g, b);
                if !hit {
                    hit = a.list().iter().any(|e| Some(e.id()) != skip && !e.dead() && e.grow() >= 1.0 && hypot(e.x() - b.x, e.z() - b.z) < e.r() + BALL_R);
                }
                s += 1.0;
            }
            if hit {
                let ball = balls.remove(i);
                let back = if ball_hit(g, &ball.body) { BALL_BACK } else { 0.0 };
                let (x, z, y) = (ball.body.x - ball.body.ux * back, ball.body.z - ball.body.uz * back, ball.body.y);
                let mut w = Hit { grid: &mut *g, actors: &mut *a, spawn: Spawn { next_id: &mut *next_id, balls: &mut new_balls, arrows: &mut new_arrows } };
                on_hit(&mut w, ball, x, z, y);
            }
        }
        balls.append(&mut new_balls);
        arrows.append(&mut new_arrows);
    }

    /// 화살을 민다(JS `stepArrows`). 다 날거나 블록 · 나무에 박히면 사라지고, `target(개체)`가 참인 살아 있는 개체에 닿으면
    /// 목록에서 빼고 `on_hit(세계, 화살, 개체 번호)`. 목록 끝에서부터 민다.
    pub fn step_arrows(
        &mut self,
        g: &mut Grid,
        a: &mut Actors,
        dt: f64,
        mut target: impl FnMut(&Actor) -> bool,
        mut on_hit: impl FnMut(&mut Hit<'_, B, R>, Arrow<R>, ActorId),
    ) {
        let Missiles { balls, arrows, next_id } = self;
        let (mut new_balls, mut new_arrows) = (Vec::new(), Vec::new());
        for i in (0..arrows.len()).rev() {
            let st = ARROW_SPEED * dt;
            let r = &mut arrows[i].body;
            r.x += r.ux * st;
            r.z += r.uz * st;
            r.left -= st;
            let k = k_of(r.x, r.z);
            let mut done = r.left <= 0.0 || r.x < 0.0 || r.z < 0.0 || r.x > WM || r.z > WM || f64::from(g.height(k)) * C > r.y || g.tree_at(k);
            let mut struck = None;
            if !done {
                let (x, z) = (r.x, r.z);
                struck = a.list().iter().find(|e| !e.dead() && target(e) && hypot(e.x() - x, e.z() - z) < e.r() + ARROW_R).map(Actor::id);
                done = struck.is_some();
            }
            if done {
                let arrow = arrows.remove(i);
                if let Some(id) = struck {
                    let mut w = Hit { grid: &mut *g, actors: &mut *a, spawn: Spawn { next_id: &mut *next_id, balls: &mut new_balls, arrows: &mut new_arrows } };
                    on_hit(&mut w, arrow, id);
                }
            }
        }
        balls.append(&mut new_balls);
        arrows.append(&mut new_arrows);
    }
}
