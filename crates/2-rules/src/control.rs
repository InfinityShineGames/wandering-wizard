//! 조작 — 뷰가 보내는 조작 상태(control 메시지)를 걷기 · 시전 · 쿨타임 대기 · 대지 이어 쌓기 · 시간 배율로 바꾼다. JS `engine/2-rules/control.js`.
//!
//! 「가만히 있으면 세계가 멈춘다」: 현실 시간으로 도는 부분([`control`])이 시간 배율을 정하고, 진입점이 그만큼 틱을 민다.
//! 조작 데이터([`Control`])는 이 모듈의 함수로만 바꾼다.

use crate::spells::{end_press, use_slot, Aim};
use crate::{Ev, Notice, Sink, State};
use serde::Deserialize;
use std::f64::consts::FRAC_1_SQRT_2 as S2;
use wiz_base::math::{atan2, hypot, max, min};
use wiz_world::actors::los;
use wiz_world::grid::WM;
use wiz_world::path::go;

// 시간 배율이 다가가는 빠르기는 data/rules.json `control`. 아래는 틀(조작 · 길 따라가기 장치의 값 — JS와 같은 값).
/// 누르고 있을 때 걷기 목적지를 다시 고치는 간격(초) — 조작 장치의 주기.
const MOVE_EVERY: f64 = 0.12;
/// 목적지에 이만큼 가까우면 다 왔다(m). 길이 없을 때 포기하기까지 0.6초, 보임 검사는 몸 × 0.9 폭(아래 `step_player`).
const ARRIVE: f64 = 0.12;

/// 누름의 방식.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize, serde::Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Mode {
    /// 시전.
    Cast,
    /// 걷기.
    Move,
}

/// 뷰가 보내는 조작 상태(JS `{ aim, mouse, press, first, down, mode, armed, move, wait }`). 없는 칸은 쉬는 값(JS `IDLE`).
#[derive(Debug, Clone, PartialEq, Deserialize, serde::Serialize)]
#[serde(default)]
pub struct Ctl {
    /// 가리킨 지점(세계 좌표).
    pub aim: Option<Aim>,
    /// 마우스로 가리킴.
    pub mouse: bool,
    /// 누르는 중.
    pub press: bool,
    /// 지난번 이후 눌렀음.
    pub first: bool,
    /// 누른 순간의 지점.
    pub down: Option<Aim>,
    /// 누른 순간의 방식(짧은 탭이 다음 처리 전에 끝나도 놓치지 않게 — 없으면 `mode`).
    #[serde(rename = "downMode")]
    pub down_mode: Option<Mode>,
    /// 누른 순간의 고른 마법(없으면 `armed`).
    #[serde(rename = "downArmed")]
    pub down_armed: Option<i64>,
    /// 누름의 방식.
    pub mode: Option<Mode>,
    /// 고른 마법(차례 번호, 없으면 -1).
    pub armed: i64,
    /// 키보드 방향.
    #[serde(rename = "move")]
    pub mv: [f64; 2],
    /// 대기를 누르는 중.
    pub wait: bool,
}

impl Default for Ctl {
    fn default() -> Self {
        Ctl {
            aim: None,
            mouse: false,
            press: false,
            first: false,
            down: None,
            down_mode: None,
            down_armed: None,
            mode: None,
            armed: -1,
            mv: [0.0, 0.0],
            wait: false,
        }
    }
}

/// 조작 데이터(JS `createControl()`).
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Control {
    /// 시간 배율.
    ts: f64,
    /// 걷기 목적지를 고치기까지.
    move_t: f64,
    /// 이번에 처음 누름.
    first: bool,
    /// 누른 순간의 지점.
    down: Option<Aim>,
    /// 누른 순간의 방식.
    down_mode: Option<Mode>,
    /// 누른 순간의 고른 마법.
    down_armed: i64,
    /// 지난번에 누르는 중이었나.
    pressed: bool,
    /// 지금 조작 상태.
    cur: Ctl,
}

impl Default for Control {
    fn default() -> Self {
        Self::new()
    }
}

impl Control {
    /// 처음(JS `createControl`).
    pub fn new() -> Control {
        Control { ts: 0.0, move_t: 0.0, first: false, down: None, down_mode: None, down_armed: -1, pressed: false, cur: Ctl::default() }
    }
    /// 새 판(JS `resetControl` — 걷기 시간 · 누른 순간의 방식과 마법은 그대로).
    pub fn reset(&mut self) {
        self.ts = 0.0;
        self.first = false;
        self.down = None;
        self.pressed = false;
        self.cur = Ctl::default();
    }
    /// 시간 배율(JS `timeScale`).
    pub fn time_scale(&self) -> f64 {
        self.ts
    }
    /// 지금 조작 상태.
    pub fn cur(&self) -> &Ctl {
        &self.cur
    }
}

/// 누름을 행동으로(JS `pressAct`).
fn press_act<E: Sink>(st: &mut State<E>, dt: f64) {
    let k = &st.g.ctl;
    let c = k.cur.clone();
    let p = if k.first { k.down.or(c.aim) } else { c.aim };
    let first = k.first;
    let (mode, armed) = if first { (k.down_mode, k.down_armed) } else { (c.mode, c.armed) };
    let alive = st.g.player.and_then(|id| st.actors.get(id)).is_some_and(|a| !a.dead());
    if !(c.press || first) || p.is_none() || !alive {
        return;
    }
    let Some(p) = p else { return };
    match mode {
        Some(Mode::Cast) => {
            use_slot(st, Some(&p), first, armed);
            st.g.ctl.first = false;
        }
        Some(Mode::Move) => {
            st.g.ctl.move_t -= dt;
            if first || st.g.ctl.move_t <= 0.0 {
                let ok = !p.k.is_some_and(|k| k < st.grid_len() && st.grid.blocked(k)) && p.x >= 0.0 && p.z >= 0.0 && p.x < WM && p.z < WM;
                if ok {
                    if let Some(id) = st.g.player {
                        if let Some(u) = st.g.units.get_mut(id) {
                            u.set_dest(Some([p.x, p.z]));
                        }
                        if let Some(a) = st.actors.get_mut(id) {
                            wiz_world::path::reset_path(a);
                        }
                    }
                } else if first {
                    st.g.ev.emit(Ev::Notice(Notice::of("cant_go")));
                }
                st.g.ctl.move_t = MOVE_EVERY;
                st.g.ctl.first = false;
            }
        }
        None => {}
    }
}

impl<E> State<E> {
    /// 칸 수(조작 상태의 칸 번호를 거르는 데 쓴다).
    fn grid_len(&self) -> usize {
        wiz_world::grid::G * wiz_world::grid::G
    }
}

/// 현실 시간 `dt`마다(시간이 멈춰도 돈다 — JS `control`): 누름 · 시전 · 쿨타임 · 대기 · 시간 배율. `ctl`이 없으면 지난 상태 그대로.
pub fn control<E: Sink>(st: &mut State<E>, ctl: Option<&Ctl>, dt: f64) {
    if let Some(ctl) = ctl {
        if ctl.first {
            let k = &mut st.g.ctl;
            k.first = true;
            k.down = ctl.down.or(ctl.aim);
            k.down_mode = ctl.down_mode.or(ctl.mode);
            k.down_armed = ctl.down_armed.unwrap_or(ctl.armed);
            k.move_t = 0.0;
            st.g.wiz.new_press();
        }
        if ctl.armed != st.g.ctl.cur.armed {
            // 다른 마법을 고르면 기다리던 시전은 버린다.
            st.g.wiz.drop_pending();
        }
        if st.g.ctl.pressed && !ctl.press && !ctl.first {
            end_press(&mut st.g);
        }
        let k = &mut st.g.ctl;
        k.pressed = ctl.press;
        k.cur = Ctl { first: false, ..ctl.clone() };
    }
    press_act(st, dt);
    st.g.ctl.first = false;
    let c = st.g.ctl.cur.clone();
    let key = c.mv[0] != 0.0 || c.mv[1] != 0.0;
    let pl = st.g.player;
    if key {
        if let Some(u) = pl.and_then(|id| st.g.units.get_mut(id)) {
            u.set_dest(None);
        }
    }
    st.g.wiz.cool(dt);
    if let Some(u) = pl.and_then(|id| st.g.units.get_mut(id)) {
        if u.cast_t() > 0.0 {
            u.set_cast_t(u.cast_t() - max(dt, 0.016)); // 틀: 한 프레임(약 1/60초)보다 덜 줄지 않게
        }
    }
    if let Some(q) = st.g.wiz.take_pending() {
        if c.armed >= 0 {
            use_slot(st, Some(&q), true, c.armed);
        }
    }
    let alive = pl.and_then(|id| st.actors.get(id)).is_some_and(|a| !a.dead());
    let has_dest = pl.and_then(|id| st.g.units.get(id)).is_some_and(|u| u.dest().is_some());
    let flow = !alive || c.wait || st.g.wiz.action_t() > 0.0 || key || has_dest;
    let rc = &st.g.c.rules().control;
    let k = &mut st.g.ctl;
    let target = if flow { 1.0 } else { 0.0 };
    k.ts += (target - k.ts) * min(1.0, dt * (if flow { rc.ts_up } else { rc.ts_down }));
    if !flow && k.ts < rc.ts_stop {
        k.ts = 0.0;
    }
}

/// 틱마다: 마법사 걷기(키보드 방향 · 누른 목적지)와 바라봄(JS `stepPlayer`).
pub fn step_player<E>(st: &mut State<E>, dt: f64) {
    let Some(id) = st.g.player else { return };
    if !st.actors.get(id).is_some_and(|a| !a.dead()) {
        return;
    }
    let c = st.g.ctl.cur.clone();
    let (speed, dest) = st.g.units.get(id).map_or((0.0, None), |u| (u.speed(), u.dest()));
    let (mut sx, mut sy) = (c.mv[0], c.mv[1]);
    let l = hypot(sx, sy);
    if l > 0.0 {
        sx /= l;
        sy /= l;
        let (wx, wz) = ((sx - sy) * S2, (-sx - sy) * S2);
        if let Some(pl) = st.actors.get_mut(id) {
            pl.set_intent(wx * speed, wz * speed);
            pl.set_mv(speed);
            if !c.mouse || c.armed < 0 {
                pl.set_face(atan2(wx, wz));
            }
        }
    } else if let Some([dx, dz]) = dest {
        let Some(pl) = st.actors.get_mut(id) else { return };
        let dd = hypot(dx - pl.x(), dz - pl.z());
        if dd < ARRIVE {
            if let Some(u) = st.g.units.get_mut(id) {
                u.set_dest(None);
            }
        } else {
            go(&mut st.path, &st.grid, pl, dx, dz, speed, dt);
            let stuck = pl.nav().path().is_some_and(|p| p.is_empty()) && !los(&st.grid, pl.x(), pl.z(), dx, dz, pl.r() * 0.9) && pl.nav().path_t() > 0.6;
            if stuck {
                if let Some(u) = st.g.units.get_mut(id) {
                    u.set_dest(None);
                }
            }
        }
    }
    let cast_t = st.g.units.get(id).map_or(0.0, |u| u.cast_t());
    if let (true, Some(aim)) = (c.mouse, c.aim) {
        if let Some(pl) = st.actors.get_mut(id) {
            if c.armed >= 0 && cast_t <= 0.0 && pl.mv() == 0.0 {
                let (x, z) = (pl.x(), pl.z());
                pl.set_face(atan2(aim.x - x, aim.z - z));
            }
        }
    }
}
