//! 상태 — 불탐(data/rules.json `status.burn_every`초마다 틱 피해) · 취약(시간이 다하면 풀림). 느림은 1층 개체의 `slow`(틱마다 줄어든다). JS `engine/2-rules/status.js`.
//! 나중에 일어날 일(메아리 폭발)도 여기서 시간을 센다.
//!
//! 개체마다의 [`Status`]는 이 모듈의 함수로만 바꾼다.

use crate::hit::{hurt, HitInfo};
use crate::spells::{explode, SpellP};
use crate::{Cx, Sink};
use wiz_world::actors::ActorId;

/// 개체 하나의 상태(JS `e.st`). 없는 값은 0(JS `undefined`와 같게 0보다 큰지만 본다).
#[derive(Debug, Clone, PartialEq, Default, serde::Serialize, serde::Deserialize)]
pub struct Status {
    /// 불탐이 남은 시간.
    burn: f64,
    /// 불탐 초당 피해.
    dps: f64,
    /// 다음 불탐 틱까지.
    bt: f64,
    /// 취약이 남은 시간.
    vuln: f64,
    /// 취약 피해 배율(0이면 1 — JS `vulnK || 1`).
    vuln_k: f64,
}

impl Status {
    /// 불타는 중인가.
    pub fn burning(&self) -> bool {
        self.burn > 0.0
    }
    /// 불탐이 남은 시간.
    pub fn burn(&self) -> f64 {
        self.burn
    }
    /// 취약 배율(취약이 아니면 1).
    pub fn vuln_mul(&self) -> f64 {
        if self.vuln > 0.0 {
            self.vuln_k // 반응이 시간(vuln)과 배율(vuln_k)을 함께 붙인다
        } else {
            1.0
        }
    }
    /// 불을 붙인다(시간 · 초당 피해).
    pub(crate) fn ignite(&mut self, t: f64, dps: f64) {
        self.burn = t;
        self.dps = dps;
    }
    /// 불을 끈다(반응이 재료를 씀).
    pub(crate) fn douse(&mut self) {
        self.burn = 0.0;
    }
    /// 취약을 붙인다.
    pub(crate) fn make_vulnerable(&mut self, t: f64, k: f64) {
        self.vuln = t;
        self.vuln_k = k;
    }
}

/// 나중에 일어날 일 하나.
#[derive(Debug, Clone, PartialEq, serde::Serialize, serde::Deserialize)]
enum Job {
    /// 메아리 폭발 — 자리와 수치.
    Echo {
        /// x.
        x: f64,
        /// z.
        z: f64,
        /// 높이.
        y: f64,
        /// 수치(피해는 이미 절반).
        p: SpellP,
    },
}

/// 나중에 일어날 일들(JS `G.later`, 넣은 차례).
#[derive(Debug, Clone, PartialEq, Default, serde::Serialize, serde::Deserialize)]
pub struct Later {
    /// (남은 시간, 일).
    list: Vec<(f64, Job)>,
}

impl Later {
    /// 비운다(새 판).
    pub fn clear(&mut self) {
        self.list.clear();
    }
    /// `t`초 뒤에 메아리 폭발(JS `later(G, t, () => explode(…))`).
    pub(crate) fn echo(&mut self, t: f64, x: f64, z: f64, y: f64, p: SpellP) {
        self.list.push((t, Job::Echo { x, z, y, p }));
    }
}

/// 틱마다(JS `stepStatus`): 취약 시간을 줄이고, 불탐 틱 피해를 주고, 나중에 일어날 일의 시간을 센다(끝에서부터).
pub fn step_status<E: Sink>(cx: &mut Cx<'_, E>, dt: f64) {
    let every = cx.g.c.rules().status.burn_every;
    let mut i = 0;
    while i < cx.actors.len() {
        let e = &cx.actors.list()[i];
        let id: ActorId = e.id();
        i += 1;
        if e.dead() {
            continue;
        }
        let Some(st) = cx.g.units.status_mut(id) else { continue };
        if st.vuln > 0.0 {
            st.vuln -= dt;
        }
        if st.burn > 0.0 {
            st.burn -= dt;
            st.bt -= dt;
            if st.bt <= 0.0 {
                st.bt = every;
                let d = st.dps * every;
                let src = cx.g.player;
                hurt(cx, id, d, src, 0.0, 0.0, Some(&HitInfo::tick("burn")));
            }
        }
    }
    if cx.g.later.list.is_empty() {
        return;
    }
    let mut k = cx.g.later.list.len();
    while k > 0 {
        k -= 1;
        if k >= cx.g.later.list.len() {
            continue;
        }
        cx.g.later.list[k].0 -= dt;
        if cx.g.later.list[k].0 <= 0.0 {
            let (_, job) = cx.g.later.list.remove(k);
            match job {
                Job::Echo { x, z, y, p } => explode(cx, x, z, y, &p),
            }
        }
    }
}
