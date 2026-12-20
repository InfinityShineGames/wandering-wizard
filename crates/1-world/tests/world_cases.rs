//! 1-world가 JS `engine/1-world`와 같은 결과를 낸다(`world_cases.json`, `tools/gen-world-cases.mjs`가 뽑음).
//!
//! 장면마다 빈 세계 하나에 op를 차례로 부르고, 결과와 그동안 난 사건을 JS의 것과 비교한다. 수는 비트까지 같아야 한다.
//! op의 뜻은 도구의 `scene()`과 같다 — 둘 가운데 하나를 고치면 다른 쪽도 고친다.

use serde_json::{json, Value as J};
use wiz_base::data::rules::Rules;
use wiz_base::events::{Event, Events};
use wiz_base::math::hypot;
use wiz_base::rand::Rand;
use wiz_world::actors::{collide, los, ActorBase, ActorId, Actors};
use wiz_world::grid::{k_of, Grid, G};
use wiz_world::missiles::{ArrowInit, BallFly, BallInit, Missiles};
use wiz_world::path::{get_way, go, move_to, wander, Path};
use wiz_world::{load_world, WorldEvent};

/// 기대값 파일.
fn file() -> J {
    serde_json::from_str(include_str!("world_cases.json")).expect("world_cases.json")
}

/// 수 하나 — JSON 수 또는 `{"bits": 16진}`.
fn num(j: &J) -> f64 {
    if let Some(v) = j.as_f64() {
        return v;
    }
    let hex = j["bits"].as_str().unwrap_or_else(|| panic!("수가 아님: {j}"));
    f64::from_bits(u64::from_str_radix(hex, 16).expect("16진"))
}

/// 수를 JS 도구와 같게 적는다(보통은 수, NaN · 무한 · -0은 비트).
fn f(x: f64) -> J {
    if x.is_finite() && !(x == 0.0 && x.is_sign_negative()) {
        json!(x)
    } else {
        json!({ "bits": format!("{:016x}", x.to_bits()) })
    }
}

/// 수로 읽을 수 있으면 그 값.
fn as_num(j: &J) -> Option<f64> {
    match j {
        J::Number(_) => j.as_f64(),
        J::Object(o) if o.len() == 1 && o.contains_key("bits") => Some(num(j)),
        _ => None,
    }
}

/// 같은 값인가 — 수는 비트(NaN끼리는 같음), 나머지는 모양 그대로.
fn same(a: &J, b: &J) -> bool {
    if let (Some(x), Some(y)) = (as_num(a), as_num(b)) {
        return x.to_bits() == y.to_bits() || (x.is_nan() && y.is_nan());
    }
    match (a, b) {
        (J::Array(x), J::Array(y)) => x.len() == y.len() && x.iter().zip(y).all(|(p, q)| same(p, q)),
        (J::Object(x), J::Object(y)) => x.len() == y.len() && x.iter().all(|(k, v)| y.get(k).is_some_and(|w| same(v, w))),
        _ => a == b,
    }
}

/// 사건들을 JS 도구와 같게 적는다.
fn ev_out(list: &[Event<WorldEvent>]) -> J {
    J::Array(
        list.iter()
            .map(|e| match &e.what {
                WorldEvent::Break { k, mat, n, h } => json!(["break", e.tick, k, mat, n, h]),
                WorldEvent::TreeFall { k } => json!(["tree_fall", e.tick, k]),
                WorldEvent::TreeHit { k } => json!(["tree_hit", e.tick, k]),
                WorldEvent::Vanish { id, x, z } => json!(["vanish", e.tick, id, f(*x), f(*z)]),
            })
            .collect(),
    )
}

/// FNV-1a 64 — f32 비트를 작은 끝부터 바이트로(JS 도구의 `fnv`).
fn fnv(vals: impl Iterator<Item = f32>) -> String {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    for v in vals {
        for b in v.to_bits().to_le_bytes() {
            h ^= u64::from(b);
            h = h.wrapping_mul(0x0100_0000_01b3);
        }
    }
    format!("{h:016x}")
}

/// 장면 하나의 세계.
struct Ctx {
    /// 세계 배치.
    world: wiz_base::data::world::World,
    /// 규칙 수치(1-world 함수가 받는 값 — 도구와 같게 레포의 data/rules.json).
    r: Rules,
    /// 칸 세계.
    g: Grid,
    /// 사건 줄.
    ev: Events<WorldEvent>,
    /// 개체들.
    a: Actors,
    /// 길찾기 작업 공간.
    p: Path,
    /// 날아가는 것들 — 화염구에 split(남은 나뉨 수), 화살에 dmg를 붙인다.
    m: Missiles<u32, f64>,
    /// 어슬렁에 쓰는 난수.
    rnd: Rand,
}

/// 개체 하나를 첫 인자로 받는 op.
const ONE_ACTOR: [&str; 11] = ["pos", "intent", "knock", "dead", "atk", "slow", "collide", "move_to", "go", "way", "wander"];

/// 정수 인자.
fn u(j: &J) -> u64 {
    j.as_u64().unwrap_or_else(|| panic!("정수가 아님: {j}"))
}

/// 개체 번호 인자(null이면 없음).
fn id_opt(j: &J) -> Option<ActorId> {
    j.as_u64().map(|v| v as ActorId)
}

impl Ctx {
    /// 빈 세계.
    fn new(seed: u32) -> Ctx {
        let world = load_world(include_str!("../../../data/world.json")).unwrap_or_else(|e| panic!("{e}"));
        let g = Grid::new(&world);
        let r: Rules = serde_json::from_str(include_str!("../../../data/rules.json")).unwrap_or_else(|e| panic!("{e}"));
        Ctx { world, r, g, ev: Events::new(), a: Actors::new(), p: Path::new(), m: Missiles::new(), rnd: Rand::new(seed) }
    }

    /// op 하나를 부르고 결과를 JS 도구와 같게 적는다(결과가 없으면 `None`).
    fn run(&mut self, op: &[J]) -> Option<J> {
        let name = op[0].as_str().expect("op 이름");
        let a = &op[1..];
        if ONE_ACTOR.contains(&name) && self.a.get(u(&a[0]) as ActorId).is_none() {
            return Some(json!("none"));
        }
        let actor = |_: &mut Ctx| u(&a[0]) as ActorId;
        let out = match name {
            // ── 칸 세계 ──
            "build" => {
                let mut r = Rand::new(u(&a[0]) as u32);
                self.g.build_world(&mut r, &self.world, &self.r.world, a[1].as_bool().expect("village"));
                Some(json!(r.u32()))
            }
            "clear" => {
                self.g.clear();
                None
            }
            "set_col" => {
                self.g.set_col(u(&a[0]) as usize, u(&a[1]) as u8, u(&a[2]) as u8, a[3].as_bool().expect("rise"));
                None
            }
            "vline" => {
                for j in u(&a[1])..=u(&a[2]) {
                    self.g.set_col(u(&a[0]) as usize + j as usize * G, u(&a[3]) as u8, u(&a[4]) as u8, false);
                }
                None
            }
            "hline" => {
                for i in u(&a[1])..=u(&a[2]) {
                    self.g.set_col(i as usize + u(&a[0]) as usize * G, u(&a[3]) as u8, u(&a[4]) as u8, false);
                }
                None
            }
            "dense" => {
                let mut r = Rand::new(u(&a[0]) as u32);
                for k in 0..G * G {
                    if r.next() < num(&a[1]) {
                        self.g.set_col(k, u(&a[2]) as u8, u(&a[3]) as u8, false);
                    }
                }
                None
            }
            "dmg_col" => Some(json!(self.g.dmg_col(&mut self.ev, u(&a[0]) as usize, num(&a[1])))),
            "add_tree" => {
                // null · 0 · NaN = 체력을 주지 않음 → 데이터의 나무 체력(도구와 같은 뜻)
                let hp = if a[1].is_null() { 0.0 } else { num(&a[1]) };
                self.g.add_tree(u(&a[0]) as usize, if hp != 0.0 && !hp.is_nan() { hp } else { self.r.world.trees.hp });
                None
            }
            "dmg_tree" => {
                self.g.dmg_tree(&mut self.ev, u(&a[0]) as usize, num(&a[1]));
                None
            }
            "take" => {
                let c = self.g.take_cells();
                let cells: Vec<J> = c.cells.iter().map(|c| json!([c.k, c.h, c.mat, c.top_hp, c.tree, u8::from(c.rise)])).collect();
                Some(json!({ "all": c.all, "cells": cells }))
            }
            "rebuild" => {
                let busy: Vec<usize> = a[0].as_array().expect("busy").iter().map(|k| u(k) as usize).collect();
                self.g.rebuild_houses(&self.world, &self.r.world, |k| busy.contains(&k));
                None
            }
            "rebuild_occupied" => {
                let acts = &self.a;
                self.g.rebuild_houses(&self.world, &self.r.world, |k| acts.occupied(k));
                None
            }
            "probe" => {
                let k = u(&a[0]) as usize;
                Some(json!([self.g.height(k), self.g.material(k), self.g.top_hp(k), u8::from(self.g.blocked(k)), self.g.tree_hp(k)]))
            }
            "solid" => Some(json!(self.g.solid_at(num(&a[0]), num(&a[1])))),
            "k_of" => Some(json!(k_of(num(&a[0]), num(&a[1])))),
            // ── 길찾기 ──
            "astar" => Some(match self.p.astar(&self.g, num(&a[0]), num(&a[1]), num(&a[2]), num(&a[3])) {
                None => J::Null,
                Some(p) => J::Array(p.iter().flat_map(|[x, z]| [f(*x), f(*z)]).collect()),
            }),
            "flee" => {
                let threats: Vec<(f64, f64)> = a[0].as_array().expect("threats").iter().map(|t| (num(&t[0]), num(&t[1]))).collect();
                self.p.build_flee(&self.g, threats, &self.r.ai.flee);
                let mut r = Rand::new(u(&a[1]) as u32);
                let samples: Vec<J> = (0..40)
                    .map(|_| {
                        let k = r.int(G * G);
                        json!([k, f(self.p.flee(k))])
                    })
                    .collect();
                let hash = fnv((0..G * G).map(|k| self.p.flee(k) as f32));
                Some(json!({ "hash": hash, "samples": samples }))
            }
            "best_flee" => {
                Some(J::Array(a[0].as_array().expect("ks").iter().map(|k| self.p.best_flee(&self.g, u(k) as usize).map_or(json!(-1), |n| json!(n))).collect()))
            }
            "flee_t" => {
                self.p.set_flee_t(num(&a[0]));
                Some(f(self.p.flee_t()))
            }
            // ── 개체 ──
            "seed" => {
                self.rnd = Rand::new(u(&a[0]) as u32);
                None
            }
            "add" => {
                let base = ActorBase { r: num(&a[3]), hp: num(&a[4]), max_hp: num(&a[5]), grow: num(&a[6]), fixed: a[7].as_bool().expect("fixed") };
                Some(json!(self.a.add(a[0].as_str().expect("kind"), num(&a[1]), num(&a[2]), &base)))
            }
            "clear_actors" => {
                self.a.clear();
                None
            }
            "pos" | "intent" | "knock" | "dead" | "atk" | "slow" => {
                let id = actor(self);
                let e = self.a.get_mut(id).expect("개체");
                match name {
                    "pos" => e.set_pos(num(&a[1]), num(&a[2])),
                    "intent" => e.set_intent(num(&a[1]), num(&a[2])),
                    "knock" => e.set_knock(num(&a[1]), num(&a[2])),
                    "dead" => e.set_dead(true),
                    "atk" => e.set_atk_cd(num(&a[1])),
                    _ => e.set_slow(num(&a[1])),
                }
                None
            }
            "collide" => {
                let id = actor(self);
                let e = self.a.get_mut(id).expect("개체");
                collide(&self.g, e);
                Some(json!([f(e.x()), f(e.z())]))
            }
            "los" => Some(json!(los(&self.g, num(&a[0]), num(&a[1]), num(&a[2]), num(&a[3]), num(&a[4])))),
            "occupied" => Some(J::Array(a[0].as_array().expect("ks").iter().map(|k| json!(self.a.occupied(u(k) as usize))).collect())),
            "reset" => {
                self.a.reset_intent(num(&a[0]));
                None
            }
            "separate" => {
                self.a.separate(id_opt(&a[0]), self.r.wizard.push_give);
                None
            }
            "integrate" => {
                self.a.integrate(&self.g, num(&a[0]), &self.r.actors);
                None
            }
            "sweep" => {
                self.a.sweep_dead(&mut self.ev, id_opt(&a[0]), self.r.actors.vanish_after);
                None
            }
            "move_to" => {
                let id = actor(self);
                let e = self.a.get_mut(id).expect("개체");
                Some(f(move_to(e, num(&a[1]), num(&a[2]), num(&a[3]), num(&a[4]))))
            }
            "go" => {
                let id = actor(self);
                let e = self.a.get_mut(id).expect("개체");
                go(&mut self.p, &self.g, e, num(&a[1]), num(&a[2]), num(&a[3]), num(&a[4]));
                None
            }
            "way" => {
                let id = actor(self);
                let e = self.a.get_mut(id).expect("개체");
                let w = get_way(&mut self.p, &self.g, e, num(&a[1]), num(&a[2]));
                Some(json!([f(w[0]), f(w[1])]))
            }
            "wander" => {
                let id = actor(self);
                let e = self.a.get_mut(id).expect("개체");
                wander(&self.g, &mut self.rnd, e, num(&a[1]), num(&a[2]), num(&a[3]), &self.r.ai.wander);
                None
            }
            "snap" => Some(J::Array(
                self.a
                    .list()
                    .iter()
                    .map(|e| {
                        let (dvx, dvz) = e.intent();
                        let (kvx, kvz) = e.knock();
                        let plen = e.nav().path().map_or(-1, |p| p.len() as i64);
                        json!([
                            e.id(),
                            f(e.x()),
                            f(e.z()),
                            f(e.face()),
                            f(e.mv()),
                            f(dvx),
                            f(dvz),
                            f(kvx),
                            f(kvz),
                            f(e.grow()),
                            f(e.dead_t()),
                            e.dead(),
                            f(e.hp()),
                            f(e.atk_cd()),
                            f(e.slow()),
                            f(e.nav().path_t()),
                            plen
                        ])
                    })
                    .collect(),
            )),
            // ── 날아가는 것 ──
            "ball" => {
                let b =
                    BallInit { launch: None, x: num(&a[0]), z: num(&a[1]), y: num(&a[2]), ux: num(&a[3]), uz: num(&a[4]), len: num(&a[5]), trav: num(&a[6]) };
                Some(json!(self.m.add_ball(b, u(&a[7]) as u32)))
            }
            "arrow" => {
                let r = ArrowInit { x: num(&a[0]), z: num(&a[1]), y: num(&a[2]), ux: num(&a[3]), uz: num(&a[4]), left: num(&a[5]) };
                Some(json!(self.m.add_arrow(r, num(&a[6]))))
            }
            "step_balls" => {
                let mut hits = Vec::new();
                let ev = &mut self.ev;
                let fly = BallFly { ball: &self.r.missiles.ball, tree_top: self.r.world.trees.height };
                self.m.step_balls(&mut self.g, &mut self.a, id_opt(&a[0]), num(&a[1]), fly, |w, b, x, z, y, _| {
                    hits.push(json!([b.id(), f(x), f(z), f(y)]));
                    w.grid.dmg_col(ev, k_of(x, z), 1.0);
                    for e in w.actors.iter_mut() {
                        if !e.dead() && hypot(e.x() - x, e.z() - z) < 1.0 {
                            e.set_dead(true);
                        }
                    }
                    if *b.data() > 0 {
                        let (ux, uz) = b.dir();
                        let id = w.spawn.ball(BallInit { launch: None, x, z, y: 1.3, ux: -uz, uz: ux, len: 2.0, trav: 0.0 }, b.data() - 1);
                        hits.push(json!(["spawn", id]));
                    }
                });
                Some(J::Array(hits))
            }
            "step_arrows" => {
                let mut hits = Vec::new();
                let kind = a[1].as_str().expect("과녁 종류");
                self.m.step_arrows(
                    &mut self.g,
                    &mut self.a,
                    num(&a[0]),
                    &self.r.missiles.arrow,
                    |e, _| e.kind() == kind,
                    |w, r, id| {
                        hits.push(json!([r.id(), id]));
                        let e = w.actors.get_mut(id).expect("맞은 개체");
                        e.set_hp(e.hp() - r.data());
                        if e.hp() <= 0.0 {
                            e.set_dead(true);
                        }
                    },
                );
                Some(J::Array(hits))
            }
            "msnap" => {
                let balls: Vec<J> = self.m.balls().iter().map(|b| json!([b.id(), f(b.x()), f(b.z()), f(b.y()), f(b.trav())])).collect();
                let arrows: Vec<J> = self.m.arrows().iter().map(|r| json!([r.id(), f(r.x()), f(r.z()), f(r.left())])).collect();
                Some(json!({ "balls": balls, "arrows": arrows }))
            }
            _ => panic!("모르는 op {name}"),
        };
        out
    }
}

/// 모든 장면의 모든 op가 JS와 같은 결과 · 같은 사건을 낸다.
#[test]
fn scenes_match_js() {
    let f = file();
    let scenes = f["scenes"].as_array().expect("scenes");
    let mut ops = 0;
    for s in scenes {
        let name = s["name"].as_str().expect("name");
        let mut c = Ctx::new(u(&s["seed"]) as u32);
        for (i, st) in s["steps"].as_array().expect("steps").iter().enumerate() {
            c.ev.set_tick(i as u64);
            let op = st["op"].as_array().expect("op");
            let out = c.run(op);
            let ev = c.ev.take();
            let want = st.get("out");
            match (want, &out) {
                (None, None) => {}
                (Some(w), Some(o)) if same(w, o) => {}
                _ => panic!(
                    "{name} #{i} {}: 결과가 다름\n JS   {}\n Rust {}",
                    st["op"],
                    want.map_or("없음".into(), J::to_string),
                    out.map_or("없음".into(), |o| o.to_string())
                ),
            }
            let want_ev = st.get("ev").cloned().unwrap_or(J::Array(vec![]));
            let got_ev = ev_out(&ev);
            assert!(same(&want_ev, &got_ev), "{name} #{i} {}: 사건이 다름\n JS   {want_ev}\n Rust {got_ev}", st["op"]);
            ops += 1;
        }
    }
    assert!(scenes.len() >= 20 && ops > 4000, "장면 {} · op {ops}", scenes.len());
}
