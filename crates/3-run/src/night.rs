//! 밤 — 세계 짓기(마을 · 굴), 웨이브 · 출현 · 밤의 끝(이김 · 짐). JS `engine/3-run/night.js`.

use crate::day::offense_won;
use crate::encounter::{finish_encounter, launch_encounter};
use crate::game::{Game, Timer};
use crate::mission::{end_run, Phase, RunMode};
use crate::quest::{after_fight, fail_request, raze_won};
use serde_json::Value;
use wiz_base::data::rules::roll;
use wiz_base::rand::Rand;
use wiz_rules::progress_content::Terrain;
use wiz_rules::spells::fill_mana;
use wiz_rules::units::{spawn_ally, spawn_unit, spawn_unit_on, Sides, Team, PLAYER};
use wiz_rules::{Ev, Notice};
use wiz_world::actors::collide;
use wiz_world::grid::WM;

// 밤 · 오펜스의 수치(세계 씨앗 · 자리 · 시간)는 data/rules.json `world.seed` · `night` · `offense` · `units.ally_step_pct`.
/// 마을 사람 자리를 찾아보는 횟수. 틀: 빈 자리 찾기의 끝(JS와 같은 값).
const TOWN_TRIES: u32 = 400;
/// 가장자리에서 출현 자리를 찾아보는 횟수. 틀: 빈 자리 찾기의 끝 — 못 찾으면 북쪽 가운데(JS와 같은 값).
const EDGE_TRIES: u32 = 60;

/// 세계의 종류.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WorldKind {
    /// 의뢰 마을.
    Village,
    /// 집 없는 숲에 늑대 굴.
    Den,
    /// 부수러 간 마을(마을 사람 · 경비가 마법사를 위협으로 본다).
    Raze,
}

/// 다른 장소에 도착했다. 전투와 같은 입구로 새 마을을 짓는다.
pub(crate) fn move_village(g: &mut Game) {
    prepare(g, WorldKind::Village, true, None);
}

/// 로비와 방어전은 같은 마을을 사용한다(JS newWorld).
pub fn new_world(g: &mut Game, kind: WorldKind) {
    prepare(g, kind, false, None);
}

/// 사건이 지정한 지형과 출발점을 방어전과 같은 격자 생성기에 넘긴다.
pub(crate) fn field_world(g: &mut Game, spec: &Value) {
    prepare(g, WorldKind::Den, false, Some(spec));
}

/// 주민 수와 장착 효과를 반영한다. 이동 또는 전장이 바뀔 때에만 격자를 새로 만든다.
fn prepare(g: &mut Game, kind: WorldKind, moved: bool, field: Option<&Value>) {
    let c = g.st.g.c.clone();
    let (hp_k, hp, villagers, ally, mlv, targets) = if let Some(run) = g.run.as_ref() {
        (run.hp_k, run.hp, run.villagers, run.ally.clone(), run.m.lv, run.m.targets.clone())
    } else if kind == WorldKind::Village {
        let s = &g.meta.prog;
        let v = s.villages.get(&s.at).cloned().unwrap_or_default();
        let n = c.prog().folk + v.grown.get("folk").copied().unwrap_or(0.0) - v.damage.get("folk").copied().unwrap_or(0.0);
        (1.0, None, n.max(1.0), None, 0.0, None)
    } else {
        return;
    };
    let den = kind == WorldKind::Den;
    let raze = kind == WorldKind::Raze;
    g.st.g.blame = Some(Default::default());
    g.st.g.sides = if raze { Sides::Raze } else { Sides::Wild };
    g.st.g.den = den;
    g.st.missiles.clear();
    g.st.g.later.clear();
    let (rw, rn, ro) = (&c.rules().world, &c.rules().night, &c.rules().offense);
    let tf = &c.base().missions().night.townsfolk;
    let mut n = 0.0;
    let reuse = !moved && kind == WorldKind::Village && g.world.kind == "village";
    let p = if let Some(p) = g.st.g.player.filter(|_| reuse) {
        g.st.actors.retain(|a| {
            if a.id() == p {
                return true;
            }
            if a.dead() || a.kind() != tf.as_str() || n >= villagers {
                return false;
            }
            n += 1.0;
            true
        });
        g.st.g.units.prune(&g.st.actors);
        for a in g.st.actors.iter_mut() {
            a.rest();
            g.st.g.units.rest(a.id());
            if a.id() == p {
                continue;
            }
            if let Some(d) = c.unit_def(tf) {
                a.set_max_hp(d.hp * g.st.g.unit.town_mul);
                a.set_hp(a.max_hp());
            }
        }
        p
    } else {
        g.st.grid.clear();
        g.st.actors.clear();
        g.st.g.units.clear();
        g.st.g.player = None;
        let override_terrain = field.and_then(|spec| serde_json::from_value::<Terrain>(spec.clone()).ok());
        let terrain =
            override_terrain.as_ref().or_else(|| c.prog().place(&g.meta.prog.at).and_then(|a| a.terrain.as_ref()).filter(|_| kind == WorldKind::Village));
        if let Some(t) = terrain {
            let mut rules = rw.clone();
            rules.trees.max = f64::from(t.trees);
            g.st.grid.build_layout(&mut Rand::new(t.seed), c.world(), &rules, !den, &t.ruins);
            if let Some(ruins) = field.and_then(|spec| spec["ruins"].as_array()) {
                for (r, o) in t.ruins.iter().zip(ruins) {
                    if let Some(h) = o["height"].as_u64().and_then(|h| u8::try_from(h).ok()).filter(|h| *h > 0) {
                        for j in r.b0 * 2..(r.b1 + 1) * 2 {
                            for i in r.a0 * 2..(r.a1 + 1) * 2 {
                                g.st.grid.set_col(i as usize + j as usize * wiz_world::grid::G, r.mat, h, false);
                            }
                        }
                    }
                }
            }
        } else {
            g.st.grid.build_world(&mut Rand::new(rw.seed as u32), c.world(), rw, !den);
        }
        if kind == WorldKind::Village {
            if let Some(v) = g.meta.prog.villages.get(&g.meta.prog.at) {
                for &(k, mat, h) in &v.built {
                    if k < wiz_world::grid::G.pow(2) && !g.st.grid.blocked(k) && c.world().material(mat).is_some() {
                        g.st.grid.set_col(k, mat, h, false);
                    }
                }
            }
        }
        g.world.kind = if den {
            "den"
        } else if raze {
            "raze"
        } else {
            "village"
        };
        g.world.seq += 1;
        g.dirty.world = true;
        let at = field.and_then(|v| Some([v["entry"][0].as_f64()?, v["entry"][1].as_f64()?])).unwrap_or(if den || raze { ro.player } else { rn.player });
        let p = spawn_unit(&mut g.st.cx(), PLAYER, at[0], at[1], None, true);
        g.st.g.player = Some(p);
        p
    };
    if let Some(a) = g.st.actors.get_mut(p) {
        a.set_max_hp(wiz_base::math::round(g.st.g.unit.wiz_max_hp * (if hp_k != 0.0 && !hp_k.is_nan() { hp_k } else { 1.0 })));
        a.set_hp(wiz_base::math::min(hp.unwrap_or(a.max_hp()), a.max_hp()));
    }
    if field.is_some() {
        if let Some(a) = g.st.actors.get_mut(p) {
            collide(&g.st.grid, a);
        }
    } else if den {
        let o = &c.base().missions().offense;
        let d = spawn_unit(&mut g.st.cx(), &o.lair, ro.lair[0], ro.lair[1], None, true);
        g.st.g.units.set_spawn_timer(d, ro.lair_first);
        let gd = &ro.guards;
        let guards = g.run.as_ref().and_then(|r| c.prog().request(&r.mi)).and_then(|q| q.guards.as_ref());
        for _ in 0..guards.map_or(o.guard_count, |a| a.count) {
            let x = gd.at[0] + g.st.g.rand.next() * gd.span[0];
            let z = gd.at[1] + g.st.g.rand.next() * gd.span[1];
            let w = spawn_unit(&mut g.st.cx(), guards.map_or(&o.guards, |a| &a.enemy), x, z, None, false);
            if let Some(a) = g.st.actors.get_mut(w) {
                collide(&g.st.grid, a);
            }
        }
    } else {
        let mut t = 0;
        while t < TOWN_TRIES && n < villagers {
            t += 1;
            let x = roll(&mut g.st.g.rand, rn.villagers);
            let z = roll(&mut g.st.g.rand, rn.villagers);
            if g.st.grid.solid_at(x, z) {
                continue;
            }
            let e = spawn_unit_on(&mut g.st.cx(), tf, x, z, None, true, raze.then_some(Team::Town));
            if let Some(a) = g.st.actors.get_mut(e) {
                collide(&g.st.grid, a);
            }
            n += 1.0;
        }
        if raze {
            // 경비(기사) · 궁수가 목표물 둘레에 선다(틀: 집 가운데에서 둘레 2 m 안팎, 400번까지 — JS와 같은 값)
            let z_ = &c.prog().raze;
            let env = [("power", wiz_base::expr::Value::Num(mlv))];
            let houses = c.world().houses();
            if let Some(h) = targets.as_ref().and_then(|t| t.first()).and_then(|&t| houses.get(t)) {
                let (hx, hz) = (f64::from(h.x) + f64::from(h.w) / 2.0, f64::from(h.y) + f64::from(h.h) / 2.0);
                let ng = wiz_rules::progress_content::num(&z_.guards, &env).floor().max(0.0) as usize;
                let na = wiz_rules::progress_content::num(&z_.archers, &env).floor().max(0.0) as usize;
                let want: Vec<&str> = std::iter::repeat_n("knight", ng).chain(std::iter::repeat_n("archer", na)).collect();
                let (mut t, mut k) = (0, 0);
                while t < TOWN_TRIES && k < want.len() {
                    t += 1;
                    let x = hx + (g.st.g.rand.next() - 0.5) * (f64::from(h.w) + 4.0);
                    let z = hz + (g.st.g.rand.next() - 0.5) * (f64::from(h.h) + 4.0);
                    if g.st.grid.solid_at(x, z) {
                        continue;
                    }
                    let e = spawn_unit_on(&mut g.st.cx(), want[k], x, z, None, true, Some(Team::Town));
                    if let Some(a) = g.st.actors.get_mut(e) {
                        collide(&g.st.grid, a);
                    }
                    k += 1;
                }
            }
        }
    }
    if let Some(al) = ally {
        let a = spawn_ally(&mut g.st.cx(), &al.kind);
        let k = 1.0 + c.rules().units.ally_step_pct / 100.0 * (f64::from(al.lv) - 1.0);
        if let Some(e) = g.st.actors.get_mut(a) {
            e.set_max_hp(e.max_hp() * k);
            e.set_hp(e.max_hp());
        }
        if let Some(u) = g.st.g.units.get_mut(a) {
            u.scale_atk(k);
        }
    }
}

/// 밤을 맞는다(JS `startNight`): 계획을 세우고 마을을 짓고, 0.9초 뒤 첫 웨이브.
pub fn start_night(g: &mut Game, prepare: bool) {
    let c = g.st.g.c.clone();
    let Some(run) = g.run.as_mut() else { return };
    let plan = c.night(&run.m.mission(), run.day, run.weak);
    g.st.g.unit.enemy_hp_mul = plan.hp_mul;

    run.night = Some(plan);
    run.night_seq += 1;
    run.weak = false;
    run.mode = RunMode::Defense;
    run.wave = -1;
    run.queue.clear();

    new_world(g, WorldKind::Village);
    fill_mana(&mut g.st.g);
    if prepare && crate::progress::trust_of(&g.meta.prog, &g.meta.prog.at) >= f64::from(c.prog().deploy_trust) {
        set_phase(g, Phase::Deploy);
        return;
    }
    launch(g);
}
/// 배치가 끝난 다음에만 웨이브 시간을 잰다.
pub(crate) fn launch(g: &mut Game) {
    if g.meta.prog.roam["battle"].is_object() {
        launch_encounter(g);
        return;
    }
    let Some(run) = g.run.as_ref() else { return };
    let Some(plan) = &run.night else { return };
    let boss = plan.boss;
    let (day, serial, night) = (run.day, run.serial, run.night_seq);
    set_phase(g, Phase::Fight);
    g.emit(Ev::Notice(Notice { day: Some(day), boss: Some(boss), ..Notice::of("night") }));
    g.timers.push((g.st.g.c.rules().night.first_wave, Timer::FirstWave { serial, night }));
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
            q.push(g.st.g.c.prog().request(&run.mi).and_then(|r| r.replace.get(ty)).unwrap_or(ty).clone());
            k += 1.0;
        }
    }
    let r = &mut g.st.g.rand;
    for k in (1..q.len()).rev() {
        let j = (r.next() * (k as f64 + 1.0)) as usize;
        q.swap(k, j);
    }
    run.queue = q.into_iter().map(|t| (t, w.from.clone())).collect();
    run.spawn_t = g.st.g.c.rules().night.spawn_first;
    g.emit(Ev::Notice(Notice { n: Some(i + 1), from: Some(w.from.clone()), ..Notice::of("wave") }));
}

/// 가장자리의 빈 자리(JS `edgeSpot`) — 쪽 이름 `n` · `s` · `w` · 그 밖(동).
fn edge_spot(g: &mut Game, side: &str) -> (f64, f64) {
    let c = g.st.g.c.clone();
    let e = &c.rules().night.edge;
    for _ in 0..EDGE_TRIES {
        let u = e.along + g.st.g.rand.next() * (WM - 2.0 * e.along);
        let v = roll(&mut g.st.g.rand, e.inward);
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
    let battle = &g.meta.prog.roam["battle"];
    if battle.is_object() {
        let dead = g.st.g.player.and_then(|id| g.st.actors.get(id)).is_none_or(|a| a.dead());
        if dead || (battle["defense"] == true && !g.st.actors.list().iter().any(|e| !e.dead() && g.st.g.units.is_villager(e.id()))) {
            finish_encounter(g, "loss");
        } else if !any_enemy(g) {
            finish_encounter(g, "win");
        }
        return;
    }
    if run.mode == RunMode::Offense {
        if !any_enemy(g) {
            offense_won(g);
        }
        return;
    }
    if run.mode == RunMode::Raze {
        if targets_left(g) == 0 {
            raze_won(g);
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
            run.spawn_t = roll(&mut g.st.g.rand, g.st.g.c.rules().night.spawn_every);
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
        if run.next_wave_t == 0. {
            let s = &g.st.g.score;
            let ctx =
                wiz_rules::content::RelicEnv { purse: s.purse(), wave_kills: f64::from(s.wave_kills()), mason: f64::from(s.mason()), ..Default::default() };
            for bonus in g.st.g.relics.wave_end_gold(&g.st.g.c, &ctx) {
                g.st.g.score.add_gold(bonus);
            }
        }
        let last = run.night.as_ref().is_none_or(|n| run.wave + 1 >= n.waves.len() as i64);
        if last {
            night_end(g);
        } else if run.next_wave_t == 0.0 {
            // 웨이브 사이는 상점 없이 잠깐 쉰다(늦은 일 「다음 웨이브」)
            let (serial, night, wave) = (run.serial, run.night_seq, run.wave);
            if let Some(r) = g.run.as_mut() {
                r.next_wave_t = 1.0;
            }
            g.timers.push((g.st.g.c.rules().night.first_wave, Timer::NextWave { serial, night, wave }));
        }
        return;
    }
    if !g.st.actors.list().iter().any(|e| !e.dead() && g.st.g.units.is_villager(e.id())) {
        lose_run(g);
    }
}

/// 싸움에서 짐(마법사가 쓰러짐 · 마을 사람이 다 쓰러짐) → 의뢰 실패(JS `loseRun`).
pub fn lose_run(g: &mut Game) {
    if g.meta.prog.roam["battle"].is_object() {
        finish_encounter(g, "loss");
        return;
    }
    let gold = fail_request(g);
    end_run(g, false, "failed", gold);
}

/// 늦은 일 「다음 웨이브」(JS `nextWave`): 같은 런 · 같은 밤 · 같은 웨이브이고 아직 싸움이면.
pub fn next_wave(g: &mut Game, serial: u64, night: u64, wave: i64) {
    let Some(run) = g.run.as_mut() else { return };
    if run.serial == serial && run.night_seq == night && run.wave == wave && run.phase == Phase::Fight {
        run.next_wave_t = 0.0;
        start_wave(g, wave + 1);
    }
}

/// 부수기: 아직 서 있는 목표물 집 수(JS `targetsLeft`).
pub fn targets_left(g: &Game) -> usize {
    let c = &g.st.g.c;
    let Some(run) = g.run.as_ref() else { return 0 };
    let houses = c.world().houses();
    run.m
        .targets
        .iter()
        .flatten()
        .filter(|&&t| {
            houses.get(t).is_some_and(|h| {
                let (now, full) = g.st.grid.house_standing(h, &c.rules().world);
                now > full * (1.0 - c.prog().raze.broken)
            })
        })
        .count()
}

/// 부수기 싸움을 시작한다(JS `startRaze`).
pub fn start_raze(g: &mut Game) {
    let Some(run) = g.run.as_mut() else { return };
    run.mode = RunMode::Raze;
    run.wave = -1;
    run.queue.clear();
    g.st.g.unit.enemy_hp_mul = 1.0;
    new_world(g, WorldKind::Raze);
    fill_mana(&mut g.st.g);
    set_phase(g, Phase::Fight);
    g.emit(Ev::Notice(Notice::of("raze")));
}

/// 싸움을 지켜냄 → 의뢰의 다음 칸(JS `nightEnd` → `afterFight`).
pub fn night_end(g: &mut Game) {
    if g.meta.prog.roam["battle"].is_object() {
        finish_encounter(g, "win");
        return;
    }
    let hp = g.st.g.player.and_then(|p| g.st.actors.get(p)).map(|p| p.hp());
    let Some(run) = g.run.as_mut() else { return };
    run.hp = hp;
    run.next_wave_t = 0.0;
    after_fight(g);
}

/// 화면 단계를 바꾼다(JS `setPhase`). 싸움으로 들어올 때만 멈춤 창 상태를 푼다.
pub fn set_phase(g: &mut Game, ph: Phase) {
    let Some(run) = g.run.as_mut() else { return };
    if ph == Phase::Fight && run.phase != Phase::Fight {
        g.user_pause = false;
    }
    run.phase = ph;
    g.dirty.screen = true;
    g.run_dirty = true; // 화면이 바뀔 때마다 저장 자리(docs/SAVE.md)
}
