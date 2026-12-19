//! 피해 한 번 — 마법 피해는 반응 → 취약 → 유물 → 마력(판 밖 강화) 차례로 계산하고, 상태(불탐 · 느림)를 붙인다. JS `engine/2-rules/hit.js`.
//! 사건: dmg(맞음 · 떠오르는 숫자) · reaction · relic · blast · die

use crate::board::AddFlags;
use crate::content::RelicEnv;
use crate::reactions::{apply_reaction, find_reaction};
use crate::units::{live_townsfolk, Team};
use crate::{Cx, Ev, Sink};
use wiz_base::math::{hypot, max};
use wiz_world::actors::{dist, ActorId};

// 피해의 수치는 data/rules.json `hit` · `status.chill_t` · `wizard.down_t`(JS `hurt` · `die` · `doBlast`와 같은 칸).

/// 마법 피해의 정보(JS `info`: `{ kind, tick, status, add, noReact }`).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct HitInfo {
    /// 마법 종류(또는 `burn` · `echo` · 반응 이름).
    pub kind: String,
    /// 틱 피해인가.
    pub tick: bool,
    /// 붙는 상태를 찾는 이름(없으면 `kind`).
    pub status: Option<&'static str>,
    /// 판이 붙이는 상태.
    pub add: AddFlags,
    /// 반응을 일으키지 않는다.
    pub no_react: bool,
}

impl HitInfo {
    /// 마법 종류 `kind`의 피해.
    pub fn of(kind: &str) -> HitInfo {
        HitInfo { kind: kind.to_string(), ..HitInfo::default() }
    }
    /// 틱 피해.
    pub fn tick(kind: &str) -> HitInfo {
        HitInfo { kind: kind.to_string(), tick: true, ..HitInfo::default() }
    }
}

/// 폭발 반응(JS `blast`).
#[derive(Debug, Clone, PartialEq)]
pub struct Blast {
    /// x.
    pub x: f64,
    /// z.
    pub z: f64,
    /// 반지름.
    pub r: Option<f64>,
    /// 피해.
    pub dmg: f64,
    /// 반응 이름.
    pub id: String,
    /// 반응이 일어난 개체(빼고 다친다).
    pub from: ActorId,
}

/// `e`가 `src`에게 `d`만큼 맞는다(JS `hurt`). (kx, kz) 밀림. `info`가 있으면 마법 피해.
#[allow(clippy::too_many_arguments)] // JS `hurt(G, e, d, src, kx, kz, info)`와 같은 인자.
pub fn hurt<E: Sink>(cx: &mut Cx<'_, E>, e: ActorId, d: f64, src: Option<ActorId>, kx: f64, kz: f64, info: Option<&HitInfo>) {
    let Some(a) = cx.actors.get(e) else { return };
    if a.dead() || a.grow() < cx.g.c.rules().hit.min_grow {
        return;
    }
    let mut d = d;
    let mut mul = 1.0;
    let mut blast = None;
    let src_team = src.and_then(|s| cx.g.units.get(s)).map(|u| u.team());
    let e_foe = cx.g.units.foe(cx.g.sides, e);
    if src_team == Some(Team::Player) && e_foe && cx.g.in_run {
        if let Some(info) = info {
            let (v, b) = calc_hit(cx, e, d, info);
            mul = v / max(1e-6, d); // 틀: 0으로 나누지 않게
            d = v;
            blast = b;
        }
        d *= cx.g.wiz.power();
    }
    let boss = cx.g.units.get(e).is_some_and(|u| u.boss());
    let Some(a) = cx.actors.get_mut(e) else { return };
    a.set_hp(a.hp() - d);
    let kb = if a.fixed() {
        0.0
    } else if boss {
        cx.g.c.rules().hit.boss_knock
    } else {
        1.0
    };
    let (kvx, kvz) = a.knock();
    a.set_knock(kvx + crate::or(kx, 0.0) * kb, kvz + crate::or(kz, 0.0) * kb); // 틀: 밀림이 0 · NaN이면 0(JS `kx || 0`)
    let (x, z, alive_now) = (a.x(), a.z(), !a.dead());
    let who = if Some(e) == cx.g.player {
        "wiz"
    } else if e_foe {
        "enemy"
    } else {
        "ally"
    };
    let quiet = info.is_some_and(|i| i.tick && d < cx.g.c.rules().hit.quiet_below).then_some(1);
    cx.g.ev.emit(Ev::Dmg { id: e, x, z, v: d, mul, who, quiet });
    if let Some(info) = info.filter(|_| alive_now) {
        let c = cx.g.c.clone();
        let s = c.spell_status(info.status.unwrap_or(info.kind.as_str()));
        let s_burn = s.and_then(|s| s.get("burn"));
        if s_burn.is_some() || info.add.burn {
            let (t, dps) = match s_burn {
                Some(b) => (b.t.unwrap_or(f64::NAN), b.dps.unwrap_or(f64::NAN)),
                None => (c.burn().t, c.burn().dps),
            };
            if let Some(st) = cx.g.units.status_mut(e) {
                st.ignite(t, dps);
            }
        }
        if info.add.chill && e_foe {
            if let Some(a) = cx.actors.get_mut(e) {
                a.set_slow(max(a.slow(), cx.g.c.rules().status.chill_t));
            }
        }
    }
    if let Some(b) = blast {
        do_blast(cx, &b);
    }
    if Some(e) == cx.g.player {
        cx.g.wiz.hurt_now();
    }
    let sides = cx.g.sides;
    if let Some(s) = src {
        if cx.g.units.is_villager(e) && cx.g.units.hostile(sides, e, s) {
            if let Some(m) = cx.g.units.mind_mut(e) {
                m.alert(s);
            }
        }
        if !cx.g.units.is_person(e) && Some(e) != cx.g.player && cx.g.units.hostile(sides, e, s) {
            if let (Some(sa), Some(ea)) = (cx.actors.get(s), cx.actors.get(e)) {
                if dist(sa, ea) < cx.g.c.rules().hit.retarget_d && cx.g.rand.next() < cx.g.c.rules().hit.retarget_p {
                    if let Some(m) = cx.g.units.mind_mut(e) {
                        m.set_target(Some(s));
                    }
                }
            }
        }
    }
    if cx.actors.get(e).is_some_and(|a| a.hp() <= 0.0) {
        if src.is_some() && src == cx.g.player && cx.g.units.is_person(e) {
            crate::blame::blame_person(cx.g);
        }
        die(cx, e);
    }
}

/// 쓰러진다(JS `die`). 적이면 판 안 셈에 더하고, 마법사면 의뢰가 끝나기까지의 시간을 건다. `die` 사건.
pub fn die<E: Sink>(cx: &mut Cx<'_, E>, e: ActorId) {
    let Some(a) = cx.actors.get_mut(e) else { return };
    a.set_dead(true);
    a.set_hp(0.0);
    let (x, z, kind) = (a.x(), a.z(), a.kind().to_string());
    if let Some(m) = cx.g.units.mind_mut(e) {
        m.clear_label();
    }
    if cx.g.units.is_enemy(e) && cx.g.in_run {
        let gold = cx.g.units.get(e).map_or(0.0, |u| u.gold());
        cx.g.score.count_kill(gold);
    }
    cx.g.ev.emit(Ev::Die { id: e, x, z, kind });
    if Some(e) == cx.g.player {
        cx.g.wiz_down = cx.g.c.rules().wizard.down_t;
    }
}

/// 마법 피해 계산: 반응 → 취약 → 유물(JS `calcHit`). (피해, 폭발 반응이면 그것).
pub fn calc_hit<E: Sink>(cx: &mut Cx<'_, E>, e: ActorId, d: f64, info: &HitInfo) -> (f64, Option<Blast>) {
    let c = cx.g.c.clone();
    let Some(a) = cx.actors.get(e) else { return (d, None) };
    let reaction = if !info.tick && !info.no_react { find_reaction(c.reactions(), &info.kind, a, &cx.g.units) } else { None };
    let st = cx.g.units.status(e);
    let u = cx.g.units.get(e);
    let ctx = RelicEnv {
        kind: info.kind.clone(),
        tick: info.tick,
        burning: st.is_some_and(|s| s.burning()),
        chilled: a.slow() > 0.0,
        boss: u.is_some_and(|u| u.boss()),
        full_hp: a.hp() >= a.max_hp() - 0.01, // 틀: 소수 오차 여유
        villagers: live_townsfolk(cx.actors, &cx.g.units) as f64,
        wave_kills: f64::from(cx.g.score.wave_kills()),
        mason: f64::from(cx.g.score.mason()),
        purse: cx.g.score.purse(),
    };
    let mut v = d;
    if let Some(x) = reaction {
        let (ax, az) = (a.x(), a.z());
        cx.g.ev.emit(Ev::Reaction { id: x.id.clone(), x: ax, z: az });
        if let Some(a) = cx.actors.get_mut(e) {
            v *= apply_reaction(x, a, &mut cx.g.units);
        }
    }
    v *= cx.g.units.status(e).map_or(1.0, |s| s.vuln_mul());
    v = cx.g.relics.apply(&c, &mut cx.g.ev, v, &ctx);
    let blast = reaction.filter(|x| x.kind == "blast").and_then(|x| {
        let a = cx.actors.get(e)?;
        Some(Blast { x: a.x(), z: a.z(), r: x.r, dmg: v * x.k, id: x.id.clone(), from: e })
    });
    (v, blast)
}

/// 폭발 반응: 둘레의 다른 적에게 반응 없는 마법 피해(JS `doBlast`).
pub fn do_blast<E: Sink>(cx: &mut Cx<'_, E>, b: &Blast) {
    cx.g.ev.emit(Ev::Blast { x: b.x, z: b.z, r: b.r, id: b.id.clone() });
    let r = b.r.unwrap_or(f64::NAN);
    let mut i = 0;
    while i < cx.actors.len() {
        let w = &cx.actors.list()[i];
        i += 1;
        let id = w.id();
        if w.dead() || !cx.g.units.foe(cx.g.sides, id) || id == b.from {
            continue;
        }
        let dd = hypot(w.x() - b.x, w.z() - b.z);
        if dd < r + w.r() {
            let d = max(0.01, dd); // 틀: 0으로 나누지 않게
            let bk = cx.g.c.rules().hit.blast_knock;
            let (kx, kz) = ((w.x() - b.x) / d * bk, (w.z() - b.z) / d * bk);
            let src = cx.g.player;
            hurt(cx, id, b.dmg, src, kx, kz, Some(&HitInfo { kind: b.id.clone(), no_react: true, ..HitInfo::default() }));
        }
    }
}
