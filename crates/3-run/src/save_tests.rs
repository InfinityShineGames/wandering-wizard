//! 판 안 저장 시험(docs/SAVE.md 6절) — JS `tests/save.test.mjs`의 짝.
//! 저장 자리에서 저장 → 같은 조작으로 계속한 메시지 A / 새 엔진에 저장을 넣고 이어한 뒤 계속한 메시지 B → A와 B가 같다.

use super::*;
use crate::game::RunSaveOut;
use serde_json::{json, Value};
use wiz_base::clock::{Clock, MAX_TICKS};
use wiz_rules::control::Ctl;
use wiz_rules::spells::{use_slot, Aim};

/// 레포의 data/*.json.
const DATA: [(&str, &str); 19] = [
    ("spells", include_str!("../../../data/spells.json")),
    ("enemies", include_str!("../../../data/enemies.json")),
    ("allies", include_str!("../../../data/allies.json")),
    ("meta", include_str!("../../../data/meta.json")),
    ("missions", include_str!("../../../data/missions.json")),
    ("reactions", include_str!("../../../data/reactions.json")),
    ("relics", include_str!("../../../data/relics.json")),
    ("board", include_str!("../../../data/board.json")),
    ("pieces", include_str!("../../../data/pieces.json")),
    ("shop", include_str!("../../../data/shop.json")),
    ("activities", include_str!("../../../data/activities.json")),
    ("world", include_str!("../../../data/world.json")),
    ("rules", include_str!("../../../data/rules.json")),
    ("places", include_str!("../../../data/places.json")),
    ("requests", include_str!("../../../data/requests.json")),
    ("actions", include_str!("../../../data/actions.json")),
    ("offers", include_str!("../../../data/offers.json")),
    ("knowledge", include_str!("../../../data/knowledge.json")),
    ("progress", include_str!("../../../data/progress.json")),
];

/// 데이터 파일 하나.
fn file(n: &str) -> Option<&'static str> {
    DATA.iter().find(|(k, _)| *k == n).map(|(_, s)| *s)
}

/// 시험의 판 밖 값(JS 시험과 같다).
fn meta0() -> Value {
    json!({ "gold": 300, "unl": { "zap": true }, "load": { "spells": { "n": null, "e": "zap", "s": null, "w": "fire" }, "ally": null, "equip": { "n": null, "e": null, "s": null, "w": "oakstaff" } } })
}

/// 엔진 하나.
fn mk(seed: u32, meta: &Value, run: Option<&Value>) -> Game {
    Game::new(file, seed, Some(meta), run).expect("엔진")
}

/// host와 같은 차례로 미는 도구(JS `tests/drive.mjs`).
struct Driver {
    /// 시계.
    clock: Clock,
}

impl Driver {
    /// 새 도구.
    fn new() -> Driver {
        Driver { clock: Clock::new() }
    }
    /// 한 프레임(현실 1/60초): realTime → (흐르면) control → 시간 배율만큼 틱. 조작은 늘 「가만히」.
    fn frame(&mut self, g: &mut Game) {
        let dt = 1.0 / 60.0;
        g.real_time(dt);
        if g.running() {
            g.control(Some(&Ctl { wait: true, ..Ctl::default() }), dt);
            self.clock.set_scale(g.time_scale());
            for _ in 0..self.clock.advance(dt, MAX_TICKS) {
                g.tick();
            }
        }
    }
    /// 프레임 `n`개.
    fn frames(&mut self, g: &mut Game, n: usize) {
        for _ in 0..n {
            self.frame(g);
        }
    }
}

/// 시험 단계: 프레임 `n`개 또는 명령 하나.
enum Step {
    /// 프레임 수.
    F(usize),
    /// 명령.
    C(Value),
}

/// `g`에서 단계들을 돌리며 나온 메시지를 모은다(끝에 full).
fn play(g: &mut Game, script: &[Step]) -> Vec<Value> {
    let mut d = Driver::new();
    let mut out = Vec::new();
    let grab = |g: &mut Game, out: &mut Vec<Value>| {
        if let Some(ch) = g.changed() {
            out.push(serde_json::to_value(ch).expect("changed"));
        }
        out.push(serde_json::to_value(g.tick_msg()).expect("tick"));
    };
    for s in script {
        match s {
            Step::C(c) => {
                g.command(c);
                grab(g, &mut out);
            }
            Step::F(n) => {
                for _ in 0..*n {
                    d.frame(g);
                    grab(g, &mut out);
                }
            }
        }
    }
    out.push(serde_json::to_value(g.full()).expect("full"));
    out
}

/// 처음 다른 자리(키 경로와 두 값).
fn first_diff(a: &Value, b: &Value, path: &str) -> Option<String> {
    if a == b {
        return None;
    }
    if let (Some(x), Some(y)) = (a.as_object(), b.as_object()) {
        for k in x.keys().chain(y.keys()) {
            if let Some(d) = first_diff(x.get(k).unwrap_or(&Value::Null), y.get(k).unwrap_or(&Value::Null), &format!("{path}.{k}")) {
                return Some(d);
            }
        }
    }
    let cut = |v: &Value| v.to_string().chars().take(200).collect::<String>();
    Some(format!("{path}: {} / 이어한 판: {}", cut(a), cut(b)))
}

/// 원래 엔진 `g`와 저장 `s`로 이어한 엔진을 같은 자리로 맞춘 뒤(full) 단계들로 비교한다.
fn same(g: &mut Game, s: &Value, script: &[Step], why: &str) {
    let meta = serde_json::to_value(&g.meta).expect("meta");
    let mut h = mk(99, &meta, Some(s));
    h.command(&json!({ "cmd": "resume" }));
    assert!(h.run.is_some(), "{why}: 이어하기가 판을 되살린다");
    g.full();
    h.full();
    g.take_events();
    h.take_events();
    let a = play(g, script);
    let b = play(&mut h, script);
    assert_eq!(a.len(), b.len(), "{why}: 메시지 수");
    for (i, (x, y)) in a.iter().zip(&b).enumerate() {
        assert!(x == y, "{why}: {i}번째 메시지가 다름\n원래:   {}", first_diff(x, y, "").unwrap_or_default());
    }
}

/// 저장 자리 뒤의 저장.
fn last_save(g: &mut Game) -> Value {
    match g.take_run_save() {
        Some(RunSaveOut::Save(v)) => v,
        o => panic!("저장 자리 뒤에 저장이 나온다: {o:?}"),
    }
}

/// 명령 하나.
fn cmd(g: &mut Game, c: Value) {
    g.command(&c);
}

/// 지금 칸(흐른 칸 번호).
fn slot_at(g: &Game) -> f64 {
    let k = &g.meta.prog.clock;
    (k.day - 1.0) * 4.0 + k.slot
}

/// 의뢰를 받는다.
fn accept(g: &mut Game, id: &str) {
    cmd(g, json!({ "cmd": "accept", "id": id }));
}

/// 계획에서 칸을 넘겨 싸움(또는 끝)까지(JS `tests/quest.mjs`의 `toFight`).
fn to_fight(g: &mut Game) {
    for _ in 0..40 {
        if !g.run.as_ref().is_some_and(|r| r.phase == crate::mission::Phase::Plan) {
            return;
        }
        cmd(g, json!({ "cmd": "next_slot" }));
    }
}

/// 의뢰를 끝까지(싸움은 night_end · 원흉은 kill_enemies — JS `finish`).
fn finish(g: &mut Game) {
    use crate::mission::{Phase, RunMode};
    let mut d = Driver::new();
    for _ in 0..80 {
        let Some(r) = g.run.as_ref() else { return };
        match r.phase {
            Phase::Win | Phase::Lose => return,
            Phase::Fight if r.mode == RunMode::Offense => {
                cmd(g, json!({ "cmd": "debug", "op": "kill_enemies" }));
                d.frames(g, 3);
            }
            Phase::Fight => cmd(g, json!({ "cmd": "debug", "op": "night_end" })),
            Phase::Choice => cmd(g, json!({ "cmd": "choose", "back": true })),
            Phase::Shop => cmd(g, json!({ "cmd": "shop_next" })),
            _ => cmd(g, json!({ "cmd": "next_slot" })),
        }
    }
}

#[test]
fn fight_start() {
    let mut g = mk(3, &meta0(), None);
    accept(&mut g, "tut_oak");
    to_fight(&mut g);
    let s = last_save(&mut g);
    assert_eq!(s["summary"]["phase"], "fight");
    assert_eq!(s["summary"]["wave"], -1);
    assert!(s["state"]["prog"]["req"]["active"].is_object(), "의뢰의 진행이 저장에 있다");
    same(&mut g, &s, &[Step::F(70), Step::F(900)], "싸움 시작");
}

#[test]
fn plan_after_assign() {
    let mut g = mk(3, &meta0(), None);
    accept(&mut g, "tut_oak");
    let at = slot_at(&g);
    cmd(&mut g, json!({ "cmd": "assign", "at": at, "id": "fortify" }));
    let s = last_save(&mut g);
    assert_eq!(s["summary"]["phase"], "plan");
    assert_eq!(s["state"]["prog"]["plan"]["cells"][at as usize]["town"]["id"], "fortify");
    let n = json!({ "cmd": "next_slot" });
    same(&mut g, &s, &[Step::C(n.clone()), Step::C(n.clone()), Step::C(n.clone()), Step::C(n), Step::F(300)], "계획");
}

#[test]
fn board_edit_after_buy() {
    let mut g = mk(3, &meta0(), None);
    accept(&mut g, "tut_oak");
    cmd(&mut g, json!({ "cmd": "board_open" }));
    cmd(
        &mut g,
        json!({ "cmd": "debug", "op": "shop", "purse": 50, "offers": [{ "type": "gem", "key": "power", "price": 4 }, { "type": "gem", "key": "power", "price": 4 }] }),
    );
    cmd(&mut g, json!({ "cmd": "offer", "i": 0 }));
    let s = last_save(&mut g);
    assert_eq!(s["state"]["board"]["hand"]["key"], "power", "산 조각을 손에 든 채");
    same(
        &mut g,
        &s,
        &[
            Step::C(json!({ "cmd": "board_place", "x": 0, "y": 2 })),
            Step::C(json!({ "cmd": "offer", "i": 1 })),
            Step::C(json!({ "cmd": "shop_next" })),
            Step::C(json!({ "cmd": "next_slot" })),
            Step::F(60),
        ],
        "판 고치기",
    );
}

#[test]
fn wave_start() {
    let mut g = mk(5, &meta0(), None);
    let mut d = Driver::new();
    accept(&mut g, "tut_oak");
    to_fight(&mut g);
    d.frames(&mut g, 700);
    cmd(&mut g, json!({ "cmd": "debug", "op": "kill_enemies" }));
    if let Some(r) = g.run.as_mut() {
        r.queue.clear();
    }
    g.take_run_save();
    for _ in 0..200 {
        if g.run.as_ref().is_some_and(|r| r.wave >= 1) {
            break;
        }
        d.frame(&mut g);
    }
    let s = last_save(&mut g);
    assert_eq!(s["summary"]["phase"], "fight");
    assert_eq!(s["summary"]["wave"], 1, "웨이브 시작이 저장 자리");
    // 웨이브는 늦은 일로 열려 같은 프레임에 틱이 이어지므로, 그 프레임 끝의 엔진 데이터로 비교
    let now = snapshot(&g).expect("저장").to_value();
    same(&mut g, &now, &[Step::F(900)], "웨이브 시작");
}

#[test]
fn strike_root_start() {
    let mut g = mk(5, &meta0(), None);
    accept(&mut g, "tut_oak");
    finish(&mut g);
    cmd(&mut g, json!({ "cmd": "to_map" }));
    cmd(&mut g, json!({ "cmd": "travel", "to": "reed" }));
    accept(&mut g, "reed_wolves");
    let at = slot_at(&g);
    cmd(&mut g, json!({ "cmd": "assign", "at": at, "id": "strike_root" }));
    cmd(&mut g, json!({ "cmd": "next_slot" }));
    let s = last_save(&mut g);
    assert_eq!(s["summary"]["mode"], "offense");
    same(&mut g, &s, &[Step::F(600)], "원흉 치기 시작");
}

#[test]
fn raze_keeps_sides_and_blame() {
    let mut g = mk(5, &meta0(), None);
    accept(&mut g, "tut_oak");
    finish(&mut g);
    cmd(&mut g, json!({ "cmd": "to_map" }));
    cmd(&mut g, json!({ "cmd": "debug", "op": "rep", "infamy": 15 }));
    cmd(&mut g, json!({ "cmd": "travel", "to": "fog" }));
    accept(&mut g, "fog_granary");
    let at = slot_at(&g);
    cmd(&mut g, json!({ "cmd": "assign", "at": at, "id": "raid" }));
    cmd(&mut g, json!({ "cmd": "next_slot" }));
    cmd(&mut g, json!({ "cmd": "debug", "op": "break_house", "n": 0, "blame": true }));
    let s = last_save(&mut g);
    assert_eq!(s["summary"]["mode"], "raze");
    same(&mut g, &s, &[Step::F(300)], "부수기 도중");
}

#[test]
fn mid_fight_everything() {
    let mut g = mk(7, &meta0(), None);
    let mut d = Driver::new();
    accept(&mut g, "tut_oak");
    to_fight(&mut g);
    d.frames(&mut g, 400);
    let p = g.st.g.player.and_then(|p| g.st.actors.get(p)).map(|p| (p.x(), p.z())).expect("마법사");
    let armed = g.st.g.board.as_ref().and_then(|b| b.order().iter().position(|s| s == "fire")).expect("화염구") as i64;
    use_slot(&mut g.st, Some(&Aim { x: p.0 + 6.0, z: p.1 + 1.0, k: Some(0), wall: false }), true, armed);
    d.frames(&mut g, 2);
    assert!(!g.st.missiles.balls().is_empty(), "화염구가 날고 있다");
    assert!(g.st.actors.list().iter().any(|e| g.st.g.units.mind(e.id()).and_then(|m| m.target()).is_some()), "쫓는 상대가 있다");
    let s = snapshot(&g).expect("저장").to_value();
    same(&mut g, &s, &[Step::F(600)], "싸움 도중");
}

#[test]
fn finished_request_clears() {
    let mut g = mk(3, &meta0(), None);
    accept(&mut g, "tut_oak");
    last_save(&mut g);
    finish(&mut g);
    assert_eq!(g.take_run_save(), Some(RunSaveOut::Clear));
    assert!(g.saved.is_none());
}

#[test]
fn to_map_keeps_last_save() {
    let mut g = mk(5, &meta0(), None);
    let mut d = Driver::new();
    accept(&mut g, "tut_oak");
    to_fight(&mut g);
    let s = last_save(&mut g);
    d.frames(&mut g, 700);
    let mid = last_save(&mut g);
    assert_eq!(mid["summary"]["wave"], 0, "싸움 중 저장 자리는 웨이브 시작");
    cmd(&mut g, json!({ "cmd": "to_map" }));
    let m = serde_json::to_value(g.changed().expect("changed")).expect("JSON");
    assert_eq!(
        m["meta"]["saved"],
        json!({ "mi": "tut_oak", "name": s["summary"]["name"], "day": s["summary"]["day"], "days": s["summary"]["days"], "mode": "defense", "phase": "fight", "wave": 0 })
    );
}

#[test]
fn abandon_keeps_gold() {
    let mut g = mk(5, &meta0(), None);
    let mut d = Driver::new();
    accept(&mut g, "tut_oak");
    to_fight(&mut g);
    d.frames(&mut g, 400);
    cmd(&mut g, json!({ "cmd": "debug", "op": "kill_enemies" }));
    d.frames(&mut g, 5);
    cmd(&mut g, json!({ "cmd": "debug", "op": "night_end" }));
    g.take_run_save();
    let gold = g.st.g.score.gold();
    assert!(gold > 0.0, "이번 판 금화 {gold}");
    cmd(&mut g, json!({ "cmd": "to_map" }));
    let meta = serde_json::to_value(&g.meta).expect("meta");
    let saved = g.saved.as_ref().expect("저장").to_value();
    let mut h = mk(1, &meta, Some(&saved));
    let before = h.meta.gold();
    cmd(&mut h, json!({ "cmd": "abandon" }));
    assert!(h.run.is_none());
    assert_eq!(h.meta.gold(), before + gold);
    assert_eq!(h.take_run_save(), Some(RunSaveOut::Clear));
    assert!(h.meta.prog.req.active.is_none());
    assert!(serde_json::to_value(h.full()).expect("JSON")["meta"].get("saved").is_none());
}

#[test]
fn foreign_save_is_dropped() {
    let mut g = mk(3, &meta0(), None);
    accept(&mut g, "tut_oak");
    let s = last_save(&mut g);
    let mut v0 = s.clone();
    v0["v"] = json!(0);
    let mut js = s.clone();
    js["engine"] = json!("js");
    for bad in [v0, js, json!({ "v": 1 })] {
        let mut h = mk(1, &meta0(), Some(&bad));
        assert!(h.saved.is_none());
        assert_eq!(h.take_run_save(), Some(RunSaveOut::Clear));
    }
}

#[test]
fn cancel_refunds_once() {
    let mut g = mk(5, &meta0(), None);
    accept(&mut g, "tut_oak");
    let at = slot_at(&g);
    cmd(&mut g, json!({ "cmd": "assign", "at": at, "id": "fortify" }));
    assert_eq!(g.meta.prog.villages["oak"].budget, 12.0);
    for _ in 0..2 {
        cmd(&mut g, json!({ "cmd": "unassign", "at": at, "who": "town" }));
        assert_eq!(g.meta.prog.villages["oak"].budget, 20.0);
    }
}
