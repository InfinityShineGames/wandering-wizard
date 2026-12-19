//! 장면 시험 — `scenes/*.json`(JS 1단계의 장면 도구 `tools/scene.mjs`가 기대값을 뽑은 장면들)을 Rust 엔진으로 돌려
//! 같은 사건 목록을 내는지 본다. 도구의 `runScene`과 같은 차례로 민다(현실 1/60초마다 realTime → 흐르면 control → 시간 배율만큼 틱).
//! 비교는 도구와 같게 정수가 아닌 수를 소수 셋째 자리로 줄인 값(`tidy`)으로 한다. 기대값 파일은 고치지 않는다.

use serde_json::{json, Map, Value as J};
use wiz_base::clock::{Clock, MAX_TICKS};
use wiz_base::math::round;
use wiz_rules::control::Ctl;
use wiz_run::Game;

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

/// 장면 파일들.
const SCENES: [(&str, &str); 6] = [
    ("earth-thrift", include_str!("../../../scenes/earth-thrift.json")),
    ("flow", include_str!("../../../scenes/flow.json")),
    ("offense-den", include_str!("../../../scenes/offense-den.json")),
    ("overload", include_str!("../../../scenes/overload.json")),
    ("shop-merge", include_str!("../../../scenes/shop-merge.json")),
    ("steam", include_str!("../../../scenes/steam.json")),
];

/// 정수가 아닌 수를 소수 셋째 자리로(도구의 `tidy`).
fn tidy(v: &J) -> J {
    match v {
        J::Array(a) => J::Array(a.iter().map(tidy).collect()),
        J::Object(o) => J::Object(o.iter().map(|(k, v)| (k.clone(), tidy(v))).collect::<Map<_, _>>()),
        J::Number(n) => {
            let x = n.as_f64().unwrap_or(f64::NAN);
            if x.fract() == 0.0 {
                json!(x)
            } else {
                json!(round(x * 1000.0) / 1000.0)
            }
        }
        _ => v.clone(),
    }
}

/// 같은 값인가(수는 f64로, -0과 0은 같게 — JSON에는 -0이 없다).
fn same(a: &J, b: &J) -> bool {
    match (a, b) {
        (J::Number(x), J::Number(y)) => x.as_f64() == y.as_f64(),
        (J::Array(x), J::Array(y)) => x.len() == y.len() && x.iter().zip(y).all(|(p, q)| same(p, q)),
        (J::Object(x), J::Object(y)) => x.len() == y.len() && x.iter().all(|(k, v)| y.get(k).is_some_and(|w| same(v, w))),
        _ => a == b,
    }
}

/// 경로의 값(`a.b.c`).
fn get<'a>(v: &'a J, path: &[&str]) -> Option<&'a J> {
    path.iter().try_fold(v, |a, k| a.get(*k))
}

/// 장면 하나를 돌려 사건 목록을 낸다(도구의 `runScene`).
fn run_scene(sc: &J) -> Vec<J> {
    let files = |n: &str| DATA.iter().find(|(k, _)| *k == n).map(|(_, s)| *s);
    let meta = sc.get("meta").cloned().unwrap_or(json!({}));
    let mut g = Game::new(files, sc["seed"].as_u64().unwrap_or(1) as u32, Some(&meta), None).expect("엔진");
    let rec: Option<Vec<String>> = sc.get("record").and_then(J::as_array).map(|a| a.iter().filter_map(|x| x.as_str().map(str::to_string)).collect());
    let mut out: Vec<J> = Vec::new();
    let take = |g: &mut Game, out: &mut Vec<J>| {
        for e in g.take_events() {
            let v = serde_json::to_value(&e).expect("사건 JSON");
            let t = v["t"].as_str().unwrap_or("").to_string();
            if rec.as_ref().is_none_or(|r| r.contains(&t)) {
                out.push(tidy(&v));
            }
        }
    };
    for c in sc.get("start").and_then(J::as_array).into_iter().flatten() {
        g.command(c);
    }
    take(&mut g, &mut out);
    let mut inputs: Vec<J> = sc.get("inputs").and_then(J::as_array).cloned().unwrap_or_default();
    inputs.sort_by_key(|i| i["tick"].as_u64().unwrap_or(0));
    let (mut next, mut ctl, mut first, mut down, mut down_mode, mut down_armed): (usize, Option<J>, bool, J, J, J) =
        (0, None, false, J::Null, J::Null, json!(-1));
    let until = sc.get("until").and_then(J::as_u64).unwrap_or(60);
    let mut clock = Clock::new();
    let max_frames = until * 4 + 600;
    let mut frames = 0;
    while frames < max_frames {
        frames += 1;
        while next < inputs.len() && inputs[next]["tick"].as_u64().unwrap_or(0) <= g.tick_no() {
            let l = &inputs[next];
            next += 1;
            if let Some(c) = l.get("command") {
                g.command(c);
                take(&mut g, &mut out);
            }
            if let Some(c) = l.get("control") {
                ctl = Some(c.clone());
                if c.get("first").and_then(J::as_bool).unwrap_or(false) {
                    first = true;
                    down = c.get("down").filter(|d| !d.is_null()).or(c.get("aim")).cloned().unwrap_or(J::Null);
                    down_mode = c.get("mode").cloned().unwrap_or(J::Null);
                    down_armed = c.get("armed").cloned().unwrap_or(J::Null);
                }
            }
            if let Some(w) = l.get("observe").and_then(J::as_str) {
                let (src, path) = w.split_once('.').unwrap_or((w, ""));
                let value = if src == "full" {
                    let f = serde_json::to_value(g.full()).expect("full JSON");
                    get(&f, &path.split('.').collect::<Vec<_>>()).cloned().unwrap_or(J::Null)
                } else {
                    g.debug_state(path)
                };
                out.push(json!({ "t": "observe", "tick": g.tick_no(), "what": w, "value": tidy(&value) }));
            }
        }
        if g.tick_no() >= until && next >= inputs.len() {
            break;
        }
        g.real_time(1.0 / 60.0);
        if g.running() {
            let c = ctl.as_ref().map(|c| {
                let mut c = c.clone();
                c["first"] = json!(first);
                c["down"] = down.clone();
                c["downMode"] = down_mode.clone();
                c["downArmed"] = down_armed.clone();
                serde_json::from_value::<Ctl>(c).expect("조작 상태")
            });
            g.control(c.as_ref(), 1.0 / 60.0);
            first = false;
            down = J::Null;
            clock.set_scale(g.time_scale());
            let n = clock.advance(1.0 / 60.0, MAX_TICKS);
            for _ in 0..n {
                g.tick();
            }
        }
        take(&mut g, &mut out);
    }
    out
}

/// 장면 여섯이 JS의 기대 사건 목록과 같다.
#[test]
fn scenes_match_js() {
    let mut bad = Vec::new();
    for (name, src) in SCENES {
        let sc: J = serde_json::from_str(src).expect("장면 JSON");
        let got = run_scene(&sc);
        let exp = sc["expect"].as_array().cloned().unwrap_or_default();
        println!("{name}: 사건 {} (기대 {})", got.len(), exp.len());
        let n = got.len().max(exp.len());
        if let Some(i) = (0..n).find(|&i| !matches!((exp.get(i), got.get(i)), (Some(a), Some(b)) if same(a, b))) {
            bad.push(format!(
                "{name}: {i}번째 사건부터 다름\n  기대: {}\n  실제: {}",
                exp.get(i).map_or("없음".into(), J::to_string),
                got.get(i).map_or("없음".into(), J::to_string)
            ));
        }
    }
    assert!(bad.is_empty(), "{}", bad.join("\n"));
}
