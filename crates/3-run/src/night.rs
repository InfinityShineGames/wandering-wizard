//! 밤 — 세계 짓기(마을 · 굴), 웨이브 · 출현 · 밤의 끝(이김 · 짐). JS `engine/3-run/night.js`.

use crate::day::{offense_won, show_day_end};
use crate::game::{Game, Timer};
use crate::mission::{end_run, Phase, RunMode};
use crate::shop::offer_pick;
use wiz_base::rand::Rand;
use wiz_rules::spells::fill_mana;
use wiz_rules::units::{live_townsfolk, spawn_ally, spawn_unit, PLAYER};
use wiz_rules::{Ev, Notice};
use wiz_world::actors::collide;
use wiz_world::grid::WM;

// 밤의 수 — JS와 같은 값(내용물이므로 데이터로 옮길 후보).
/// 세계 배치 난수의 씨앗(마을 모양이 매번 같게).
const WORLD_SEED: u32 = 5;
/// 마법사가 서는 자리(마을) · 굴에서의 z.
const WIZ_AT: (f64, f64, f64) = (22.5, 22.5, 36.0);
/// 굴의 자리와 처음 새끼를 내보내기까지.
const DEN_AT: (f64, f64, f64) = (22.5, 8.0, 1.0);
/// 굴 지킴이가 서는 곳 = (20 + 0…5, 10 + 0…2).
const GUARD_AT: (f64, f64, f64, f64) = (20.0, 5.0, 10.0, 2.0);
/// 마을 사람이 서는 곳 = 17 + 0…11, 찾아보는 횟수.
const TOWN_AT: (f64, f64, u32) = (17.0, 11.0, 400);
/// 동료 단계마다 체력 · 공격력 배율.
const ALLY_LV: f64 = 0.25;
/// 첫 웨이브까지(현실 초).
const FIRST_WAVE: f64 = 0.9;
/// 첫 출현까지, 출현 간격 = 0.45 + 0…0.3.
const SPAWN_T: (f64, f64, f64) = (0.5, 0.45, 0.3);
/// 가장자리에서 출현 자리를 찾아보는 횟수.
const EDGE_TRIES: u32 = 60;

/// 세계의 종류.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WorldKind {
    /// 의뢰 마을.
    Village,
    /// 집 없는 숲에 늑대 굴.
    Den,
}

/// 새 세계(JS `newWorld`): 마을이나 굴. 마법사 체력은 런 동안 이어진다.
pub fn new_world(g: &mut Game, kind: WorldKind) {
    let Some(run) = g.run.as_ref() else { return };
    let (hp_k, hp, villagers, ally) = (run.hp_k, run.hp, run.villagers, run.ally.clone());
    let c = g.st.g.c.clone();
    let den = kind == WorldKind::Den;
    g.st.grid.clear();
    g.st.actors.clear();
    g.st.g.units.clear();
    g.st.missiles.clear();
    g.st.g.player = None;
    g.st.grid.build_world(&mut Rand::new(WORLD_SEED), c.world(), !den);
    g.world.kind = if den { "den" } else { "village" };
    g.world.seq += 1;
    let p = spawn_unit(&mut g.st.cx(), PLAYER, WIZ_AT.0, if den { WIZ_AT.2 } else { WIZ_AT.1 }, None, true);
    g.st.g.player = Some(p);
    if let Some(a) = g.st.actors.get_mut(p) {
        a.set_max_hp(wiz_base::math::round(a.max_hp() * (if hp_k != 0.0 && !hp_k.is_nan() { hp_k } else { 1.0 })));
        a.set_hp(wiz_base::math::min(hp.unwrap_or(a.max_hp()), a.max_hp()));
    }
    if den {
        let o = &c.base().missions().offense;
        let d = spawn_unit(&mut g.st.cx(), &o.lair, DEN_AT.0, DEN_AT.1, None, true);
        g.st.g.units.set_spawn_timer(d, DEN_AT.2);
        for _ in 0..o.guard_count {
            let x = GUARD_AT.0 + g.st.g.rand.next() * GUARD_AT.1;
            let z = GUARD_AT.2 + g.st.g.rand.next() * GUARD_AT.3;
            let w = spawn_unit(&mut g.st.cx(), &o.guards, x, z, None, false);
            if let Some(a) = g.st.actors.get_mut(w) {
                collide(&g.st.grid, a);
            }
        }
    } else {
        let tf = c.base().missions().night.townsfolk.clone();
        let mut n = 0.0;
        let mut t = 0;
        while t < TOWN_AT.2 && n < villagers {
            t += 1;
            let x = TOWN_AT.0 + g.st.g.rand.next() * TOWN_AT.1;
            let z = TOWN_AT.0 + g.st.g.rand.next() * TOWN_AT.1;
            if g.st.grid.solid_at(x, z) {
                continue;
            }
            let e = spawn_unit(&mut g.st.cx(), &tf, x, z, None, true);
            if let Some(a) = g.st.actors.get_mut(e) {
                collide(&g.st.grid, a);
            }
            n += 1.0;
        }
    }
    if let Some(al) = ally {
        let a = spawn_ally(&mut g.st.cx(), &al.kind);
        let k = 1.0 + ALLY_LV * (f64::from(al.lv) - 1.0);
        if let Some(e) = g.st.actors.get_mut(a) {
            e.set_max_hp(e.max_hp() * k);
            e.set_hp(e.max_hp());
        }
        if let Some(u) = g.st.g.units.get_mut(a) {
            u.scale_atk(k);
        }
    }
    g.dirty.world = true;
}

/// 밤을 맞는다(JS `startNight`): 계획을 세우고 마을을 짓고, 0.9초 뒤 첫 웨이브.
pub fn start_night(g: &mut Game) {
    let c = g.st.g.c.clone();
    let Some(run) = g.run.as_mut() else { return };
    let plan = c.night(&run.m, run.day, run.weak);
    g.st.g.unit.enemy_hp_mul = plan.hp_mul;
    let boss = plan.boss;
    run.night = Some(plan);
    run.night_seq += 1;
    run.weak = false;
    run.mode = RunMode::Defense;
    run.wave = -1;
    run.queue.clear();
    let (day, serial, night) = (run.day, run.serial, run.night_seq);
    new_world(g, WorldKind::Village);
    fill_mana(&mut g.st.g);
    set_phase(g, Phase::Fight);
    g.emit(Ev::Notice(Notice { day: Some(day), boss: Some(boss), ..Notice::of("night") }));
    g.timers.push((FIRST_WAVE, Timer::FirstWave { serial, night }));
}

/// 웨이브 `i`를 시작한다(JS `startWave`): 나올 적을 섞어 줄 세운다.
pub fn start_wave(g: &mut Game, i: i64) {
    let Some(run) = g.run.as_mut() else { return };
    run.wave = i;
    set_phase(g, Phase::Fight);
    g.st.g.score.start_wave_count();
    let Some(run) = g.run.as_mut() else { return };
    let Some(w) = run.night.as_ref().and_then(|n| n.waves.get(i as usize)).cloned() else { return };
    let mut q: Vec<String> = Vec::new();
    for (ty, cnt) in &w.list {
        let mut k = 0.0;
        while k < *cnt {
            q.push(ty.clone());
            k += 1.0;
        }
    }
    let r = &mut g.st.g.rand;
    for k in (1..q.len()).rev() {
        let j = (r.next() * (k as f64 + 1.0)) as usize;
        q.swap(k, j);
    }
    run.queue = q.into_iter().map(|t| (t, w.from.clone())).collect();
    run.spawn_t = SPAWN_T.0;
    g.emit(Ev::Notice(Notice { n: Some(i + 1), from: Some(w.from.clone()), ..Notice::of("wave") }));
}

/// 가장자리의 빈 자리(JS `edgeSpot`) — 쪽 이름 `n` · `s` · `w` · 그 밖(동).
fn edge_spot(g: &mut Game, side: &str) -> (f64, f64) {
    for _ in 0..EDGE_TRIES {
        let u = 2.0 + g.st.g.rand.next() * (WM - 4.0);
        let v = 0.6 + g.st.g.rand.next() * 1.8;
        let (x, z) = match side {
            "n" => (u, v),
            "s" => (u, WM - v),
            "w" => (v, u),
            _ => (WM - v, u),
        };
        if !g.st.grid.solid_at(x, z) {
            return (x, z);
        }
    }
    (WM / 2.0, 1.0)
}

/// 틱마다(JS `stepWave`): 출현 · 웨이브 끝 · 밤 끝 · 마을이 다 쓰러짐.
pub fn step_wave(g: &mut Game, dt: f64) {
    let Some(run) = g.run.as_ref() else { return };
    if run.phase != Phase::Fight {
        return;
    }
    let any_enemy = |g: &Game| g.st.actors.list().iter().any(|e| !e.dead() && g.st.g.units.is_enemy(e.id()));
    if run.mode == RunMode::Offense {
        if !any_enemy(g) {
            offense_won(g);
        }
        return;
    }
    if run.wave < 0 {
        return;
    }
    if !run.queue.is_empty() {
        let Some(run) = g.run.as_mut() else { return };
        run.spawn_t -= dt;
        if run.spawn_t <= 0.0 {
            run.spawn_t = SPAWN_T.1 + g.st.g.rand.next() * SPAWN_T.2;
            let Some((ty, side)) = run.queue.pop_front() else { return };
            let (x, z) = edge_spot(g, &side);
            let e = spawn_unit(&mut g.st.cx(), &ty, x, z, None, false);
            if let Some(a) = g.st.actors.get_mut(e) {
                collide(&g.st.grid, a);
            }
            if g.st.g.units.get(e).is_some_and(|u| u.boss()) {
                g.emit(Ev::Notice(Notice { kind: Some(ty), ..Notice::of("boss") }));
            }
        }
    } else if !any_enemy(g) {
        let last = run.night.as_ref().is_none_or(|n| run.wave + 1 >= n.waves.len() as i64);
        if last {
            night_end(g);
        } else {
            offer_pick(g);
        }
        return;
    }
    if !g.st.actors.list().iter().any(|e| !e.dead() && g.st.g.units.is_villager(e.id())) {
        end_run(g, false);
    }
}

/// 밤을 지켜냄 → 결과 화면. 마지막 날이면 의뢰 끝(JS `nightEnd`).
pub fn night_end(g: &mut Game) {
    let hp = g.st.g.player.and_then(|p| g.st.actors.get(p)).map(|p| p.hp());
    let nv = live_townsfolk(&g.st.actors, &g.st.g.units) as f64;
    let Some(run) = g.run.as_mut() else { return };
    run.hp = hp;
    run.villagers = nv;
    if run.day >= run.m.days {
        end_run(g, true);
        return;
    }
    show_day_end(g);
}

/// 화면 단계를 바꾼다(JS `setPhase`). 싸움으로 들어올 때만 멈춤 창 상태를 푼다.
pub fn set_phase(g: &mut Game, ph: Phase) {
    let Some(run) = g.run.as_mut() else { return };
    if ph == Phase::Fight && run.phase != Phase::Fight {
        g.user_pause = false;
    }
    run.phase = ph;
    g.dirty.screen = true;
}
