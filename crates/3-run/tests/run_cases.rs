//! 3-run이 JS `engine/3-run`(main ec44362)과 같은 메시지 줄을 낸다(`run_cases.json`, `tools/gen-run-cases.mjs`가 뽑음).
//!
//! 장면마다 적힌 입력 줄(메뉴 명령 · 조작 상태 · 현실 프레임)을 host와 같은 차례로 밀고, 엔진이 내는 메시지(full · changed · tick · save)마다
//! 정규 JSON(키 정렬, 수는 f64 비트 16진)의 FNV-1a 64 지문을 JS의 것과 비교한다. 수는 비트까지 같아야 한다.
//! 갈리면 처음 갈린 메시지의 차례 · 입력 · 틱 · 종류와 Rust 쪽 정규 JSON을 보인다(JS 쪽은 `node tools/gen-run-cases.mjs --dump <파일>`).
//! 전체 줄을 보려면 `cargo test -p wiz-run --test run_cases -- --ignored --nocapture`(도구의 --dump와 같은 모양).

use serde_json::{json, Value as J};
use wiz_base::clock::{Clock, MAX_TICKS};
use wiz_rules::control::Ctl;
use wiz_run::Game;

/// 레포의 data/*.json.
const DATA: [(&str, &str); 13] = [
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
];

/// 정규 JSON 글자(키 정렬, 수는 f64 비트 — -0은 0).
fn canon(v: &J, out: &mut String) {
    match v {
        J::Null => out.push_str("null"),
        J::Bool(b) => out.push_str(if *b { "true" } else { "false" }),
        J::Number(n) => {
            let x = n.as_f64().unwrap_or(f64::NAN);
            let x = if x == 0.0 { 0.0 } else { x };
            out.push_str(&format!("{:016x}", x.to_bits()));
        }
        J::String(s) => out.push_str(&serde_json::to_string(s).unwrap_or_default()),
        J::Array(a) => {
            out.push('[');
            for (i, x) in a.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                canon(x, out);
            }
            out.push(']');
        }
        J::Object(o) => {
            out.push('{');
            let mut keys: Vec<&String> = o.keys().collect();
            keys.sort();
            for (i, k) in keys.into_iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                out.push_str(&serde_json::to_string(k).unwrap_or_default());
                out.push(':');
                canon(&o[k], out);
            }
            out.push('}');
        }
    }
}

/// FNV-1a 64(UTF-8 바이트).
fn fnv(s: &str) -> String {
    let mut h: u64 = 0xcbf29ce484222325;
    for b in s.bytes() {
        h ^= u64::from(b);
        h = h.wrapping_mul(0x100000001b3);
    }
    format!("{h:016x}")
}

/// 메시지 하나의 기록.
struct Msg {
    /// 낸 입력 번호.
    step: usize,
    /// 엔진 틱.
    tick: u64,
    /// 종류.
    t: String,
    /// 정규 JSON.
    canon: String,
}

/// 장면 하나를 host와 같은 차례로 민다(도구의 `runner`).
fn replay(sc: &J) -> Vec<Msg> {
    let files = |n: &str| DATA.iter().find(|(k, _)| *k == n).map(|(_, s)| *s);
    let mut g = Game::new(files, sc["seed"].as_u64().unwrap_or(1) as u32, Some(&sc["meta"])).expect("엔진");
    let mut out: Vec<Msg> = Vec::new();
    let (mut ctl, mut first, mut down, mut down_mode, mut down_armed, mut since_tick): (Option<J>, bool, J, J, J, u32) =
        (None, false, J::Null, J::Null, json!(-1), 0);
    let mut clock = Clock::new();
    let send = |g: &Game, out: &mut Vec<Msg>, step: usize, v: J| {
        let mut c = String::new();
        canon(&v, &mut c);
        out.push(Msg { step, tick: g.tick_no(), t: v["t"].as_str().unwrap_or("").to_string(), canon: c });
    };
    let flush = |g: &mut Game, out: &mut Vec<Msg>, step: usize, ticked: bool, since_tick: &mut u32| {
        let ch = g.changed();
        let had = ch.is_some();
        if let Some(ch) = ch {
            send(g, out, step, serde_json::to_value(ch).expect("changed JSON"));
        }
        if (g.running() && (ticked || *since_tick >= 6)) || g.has_events() || had {
            let m = g.tick_msg();
            send(g, out, step, serde_json::to_value(m).expect("tick JSON"));
            *since_tick = 0;
        }
        if let Some(s) = g.take_save() {
            send(g, out, step, json!({ "t": "save", "meta": s }));
            if let Some(c2) = g.changed() {
                send(g, out, step, serde_json::to_value(c2).expect("changed JSON"));
            }
        }
    };
    for (step, st) in sc["steps"].as_array().expect("steps").iter().enumerate() {
        if let Some(c) = st.get("cmd") {
            let name = c["cmd"].as_str().unwrap_or("");
            if name == "hello" || name == "full" {
                let f = serde_json::to_value(g.full()).expect("full JSON");
                send(&g, &mut out, step, f);
            } else {
                g.command(c);
                flush(&mut g, &mut out, step, false, &mut since_tick);
            }
        }
        if let Some(c) = st.get("ctl") {
            ctl = Some(c.clone());
            if c.get("first").and_then(J::as_bool).unwrap_or(false) {
                first = true;
                down = c.get("down").filter(|d| !d.is_null()).or(c.get("aim")).cloned().unwrap_or(J::Null);
                down_mode = c.get("mode").cloned().unwrap_or(J::Null);
                down_armed = c.get("armed").cloned().unwrap_or(J::Null);
            }
        }
        for _ in 0..st.get("frames").and_then(J::as_u64).unwrap_or(0) {
            let dt = 1.0 / 60.0;
            since_tick += 1;
            g.real_time(dt);
            let mut ticked = false;
            if g.running() {
                let c = ctl.as_ref().map(|c| {
                    let mut c = c.clone();
                    c["first"] = json!(first);
                    c["down"] = down.clone();
                    c["downMode"] = down_mode.clone();
                    c["downArmed"] = down_armed.clone();
                    serde_json::from_value::<Ctl>(c).expect("조작 상태")
                });
                g.control(c.as_ref(), dt);
                first = false;
                down = J::Null;
                clock.set_scale(g.time_scale());
                let t0 = clock.tick();
                let n = clock.advance(dt, MAX_TICKS);
                for _ in 0..n {
                    g.tick();
                }
                ticked = (t0 + u64::from(n)) / 2 != t0 / 2;
            }
            flush(&mut g, &mut out, step, ticked, &mut since_tick);
        }
    }
    out
}

/// 기대값 파일.
fn cases() -> J {
    serde_json::from_str(include_str!("run_cases.json")).expect("run_cases.json")
}

/// 장면마다 메시지 줄이 JS와 같다.
#[test]
fn messages_match_js() {
    let file = cases();
    for sc in file["scenes"].as_array().expect("scenes") {
        let name = sc["name"].as_str().unwrap_or("");
        let got = replay(sc);
        let exp = sc["out"].as_array().expect("out");
        for (i, e) in exp.iter().enumerate() {
            let Some(m) = got.get(i) else { panic!("{name}: 메시지가 {}개에서 끊김(JS {}개) — 다음 JS: {e}", got.len(), exp.len()) };
            let ok =
                e["t"] == m.t.as_str() && e["tick"].as_u64() == Some(m.tick) && e["step"].as_u64() == Some(m.step as u64) && e["h"] == fnv(&m.canon).as_str();
            assert!(ok, "{name}: {i}번째 메시지부터 다름 — JS {e}\n  Rust: 입력 {} 틱 {} {} {}", m.step, m.tick, m.t, m.canon);
        }
        assert_eq!(got.len(), exp.len(), "{name}: 메시지 수");
        println!("{name}: 메시지 {} · 틱 {} 같음", got.len(), sc["ticks"]);
    }
}

/// 전체 줄을 도구의 --dump와 같은 모양으로 보인다(갈린 곳을 diff로 찾을 때).
#[test]
#[ignore = "도구: 줄을 보일 때만 돌린다"]
fn dump() {
    let file = cases();
    for sc in file["scenes"].as_array().expect("scenes") {
        let name = sc["name"].as_str().unwrap_or("");
        for (i, m) in replay(sc).iter().enumerate() {
            println!("{name} {i} s{} k{} {} {}", m.step, m.tick, m.t, m.canon);
        }
    }
}
