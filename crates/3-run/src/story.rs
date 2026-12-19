//! 데이터의 시계·사실 조건을 평가한다. 장 순서나 의뢰 이름에 의존하지 않는다.
use crate::{game::Game, progress as pg};
use serde_json::{json, Value};

/// 사실 횟수가 양수인지 확인한다.
fn positive(v: &Value) -> bool {
    v.as_f64().unwrap_or_default() > 0.
}

/// 현재 시각에 발생할 사건을 고정점까지 추가하고 열린 장소를 갱신한다.
pub(crate) fn advance_story(g: &mut Game) {
    let c = g.st.g.c.clone();
    let p = c.prog();
    let s = &mut g.meta.prog;
    let Some(rules) = p.roam["story"]["rules"].as_array() else { return };
    if !s.roam.is_object() {
        return;
    }
    if !s.roam["facts"].is_object() {
        s.roam["facts"] = json!({});
    }
    let slots = p.slots.len() as f64;
    let now = (s.clock.day - 1.) * slots + s.clock.slot;
    let mut changed = false;
    loop {
        let mut again = false;
        for rule in rules {
            let Some(id) = rule["id"].as_str() else { continue };
            let key = format!("story:{id}");
            let w = &rule["when"];
            let seen = |k: &Value| k.as_str().is_some_and(|id| positive(&s.roam["facts"][id]));
            let done = |k: &Value| k.as_str().is_some_and(|id| positive(&s.roam["done"][id]) || s.req.done.get(id).is_some_and(|v| *v > 0.));
            let arrived = w["after"]["id"].as_str().is_none_or(|id| {
                let t = &s.roam["storyAt"][id];
                t["day"]
                    .as_f64()
                    .zip(t["slot"].as_f64())
                    .is_some_and(|(day, slot)| now - ((day - 1.) * slots + slot) >= w["after"]["slots"].as_f64().unwrap_or(0.))
            });
            if positive(&s.roam["facts"][&key])
                || !arrived
                || w["day"].as_f64().is_some_and(|day| s.clock.day < day)
                || w["all"].as_array().is_some_and(|a| !a.iter().all(seen))
                || w["any"].as_array().is_some_and(|a| !a.iter().any(seen))
                || w["none"].as_array().is_some_and(|a| a.iter().any(seen))
                || w["doneAny"].as_array().is_some_and(|a| !a.iter().any(done))
            {
                continue;
            }
            s.roam["facts"][&key] = json!(1);
            if !s.roam["storyAt"].is_object() {
                s.roam["storyAt"] = json!({});
            }
            s.roam["storyAt"][id] = json!({"day":s.clock.day,"slot":s.clock.slot});
            for loc in rule["open"].as_array().into_iter().flatten().filter_map(Value::as_str) {
                s.places.open.insert(loc.to_owned(), true);
            }
            again = true;
            changed = true;
        }
        if !again {
            break;
        }
    }
    if changed {
        pg::refresh(p, s);
        g.save_dirty = true;
        g.dirty.meta = true;
        g.dirty.screen = true;
    }
}
