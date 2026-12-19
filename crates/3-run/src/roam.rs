//! 자유 여정. 의뢰 수첩과 탐색 사건이 기존 세계의 시계·장소·재화를 공유한다.
use crate::{encounter::begin_encounter, game::Game, journey::claim_for, meta::add_gold, night::move_village, progress as pg, world::pass_time};
use serde_json::{json, Value};

/// 선택적 문자열을 읽는다.
fn text(v: &Value) -> &str {
    v.as_str().unwrap_or_default()
}
/// 수량은 JSON의 정수와 실수 표기를 모두 받는다.
fn n(v: &Value) -> i64 {
    v.as_f64().unwrap_or_default() as i64
}
/// 쓰지 않는 저장 칸을 지운다.
fn erase(v: &mut Value, key: &str) {
    if let Some(map) = v.as_object_mut() {
        map.remove(key);
    }
}
/// 필요한 물건을 모두 보유했는지 본다.
fn has(r: &Value, need: &Value) -> bool {
    need.as_object().is_none_or(|items| items.iter().all(|(key, v)| n(&r["bag"][key]) >= n(v)))
}
/// 소지품을 늘리거나 줄인다.
fn transfer(r: &mut Value, goods: &Value, delta: i64) {
    if let Some(items) = goods.as_object() {
        for (key, v) in items {
            r["bag"][key] = json!(n(&r["bag"][key]) + delta * n(v));
        }
    }
}
/// 최신 여정 열두 줄만 보관한다.
fn log(r: &mut Value, line: String) {
    if !r["history"].is_array() {
        r["history"] = json!([]);
    }
    if let Some(history) = r["history"].as_array_mut() {
        history.push(json!(line));
        if history.len() > 12 {
            history.remove(0);
        }
    }
}
/// 이동과 전투도 같은 사실 수첩에 기록한다.
pub(crate) fn emit_roam(g: &mut Game, event: &str, count: i64) {
    let r = &mut g.meta.prog.roam;
    if !r.is_object() || event.is_empty() || count == 0 {
        return;
    }
    r["facts"][event] = json!(n(&r["facts"][event]) + count);
}
/// 의뢰 결과로 평판과 마을의 신뢰를 바꾼다.
fn consequence(g: &mut Game, job: &Value, result: &str) {
    let p = g.st.g.c.prog();
    let s = &mut g.meta.prog;
    if let Some(effect) = p.results.get(result) {
        s.rep.fame = (s.rep.fame + effect.fame).max(0.);
        s.rep.infamy = (s.rep.infamy + effect.infamy).max(0.);
        pg::add_trust(s, text(&job["place"]), effect.trust);
        pg::refresh(p, s);
    }
}
/// 시간을 쓰면 모든 지역의 의뢰를 같은 날짜로 확인한다.
pub(crate) fn update_roam(g: &mut Game) {
    let s = &mut g.meta.prog;
    let r = &mut s.roam;
    if !r.is_object() {
        return;
    }
    for k in ["jobs", "done", "bag", "facts", "wounds"] {
        if !r[k].is_object() {
            r[k] = json!({});
        }
    }
    if !r["history"].is_array() {
        r["history"] = json!([]);
    }
    let mut expired: Vec<_> =
        r["jobs"].as_object().into_iter().flatten().filter(|(_, v)| n(&v["deadline"]) < s.clock.day as i64).map(|(id, _)| id.clone()).collect();
    expired.sort();
    let c = g.st.g.c.clone();
    let jobs = &c.prog().roam["jobs"];
    for id in expired {
        let job = &jobs[&id];
        if job.is_object() {
            consequence(g, job, "failed");
            log(&mut g.meta.prog.roam, format!("{} · 기한 만료", text(&job["name"])));
        }
        erase(&mut g.meta.prog.roam["jobs"], &id);
    }
}
/// 접수처 또는 탐색 중의 제안으로 수첩에 의뢰를 더한다.
fn take(g: &mut Game, id: &str, offered: bool) {
    let p = g.st.g.c.prog();
    let s = &mut g.meta.prog;
    let r = &mut s.roam;
    let job = &p.roam["jobs"][id];
    if !job.is_object() || !r["jobs"][id].is_null() || job["require"].as_str().is_some_and(|k| n(&r["facts"][k]) == 0) {
        return;
    }
    let repeated = n(&r["done"][id]) > 0 || s.req.done.contains_key(id);
    if repeated && (job["repeat"] != true || job["until"].as_str().is_some_and(|k| n(&r["facts"][k]) != 0)) {
        return;
    }
    if !offered && (s.at != text(&job["place"]) || (p.request(id).is_some() && job["localAccess"] != true && !s.req.incoming.iter().any(|x| x.id == id))) {
        return;
    }
    let mut entry = json!({"deadline":s.clock.day as i64+n(&job["days"])-1});
    if repeated {
        let mut base = json!({});
        for k in job["any"].as_array().into_iter().flatten().map(text).chain(job["event"].as_str()) {
            base[k] = json!(n(&r["facts"][k]));
        }
        entry["base"] = base;
    }
    r["jobs"][id] = entry;
    log(r, format!("{} · 수락", text(&job["name"])));
}
/// 의뢰 한 건을 포기하거나 완료한다.
fn settle(g: &mut Game, id: &str, drop: bool) {
    let c = g.st.g.c.clone();
    let p = c.prog();
    let s = &mut g.meta.prog;
    let r = &mut s.roam;
    let job = &p.roam["jobs"][id];
    let entry = &r["jobs"][id];
    if !entry.is_object() || !job.is_object() {
        return;
    }
    if drop {
        erase(&mut r["jobs"], id);
        consequence(g, job, "abandoned");
        log(&mut g.meta.prog.roam, format!("{} · 포기", text(&job["name"])));
        return;
    }
    if n(&entry["deadline"]) < s.clock.day as i64 || job["turn"].as_str().unwrap_or(text(&job["place"])) != s.at || !has(r, &job["need"]) {
        return;
    }
    let ok = |k: &str| n(&r["facts"][k]) - n(&entry["base"][k]) >= n(&job["count"]).max(1);
    if job["event"].as_str().is_some_and(|k| !ok(k)) || job["any"].as_array().is_some_and(|keys| !keys.iter().any(|k| ok(text(k)))) {
        return;
    }
    transfer(r, &job["need"], -1);
    erase(&mut r["jobs"], id);
    r["done"][id] = json!(n(&r["done"][id]) + 1);
    let old = p.request(id);
    let result = job["result"].as_str().or_else(|| old?.ends.first().map(|e| e.result.as_str())).unwrap_or("done");
    if old.is_some() {
        *s.req.done.entry(id.to_owned()).or_default() += 1.;
        s.req.incoming.retain(|q| q.id != id);
        claim_for(g, id, result);
    }
    consequence(g, job, result);
    let reward = n(&job["reward"]);
    add_gold(&mut g.meta, reward as f64);
    log(&mut g.meta.prog.roam, format!("{} · 완료 +{}골드", text(&job["name"]), reward));
}
/// 탐색 지점을 바꾸거나 지도에 복귀한다.
fn enter(r: &mut Value, node: &str) {
    if node == "return" {
        erase(r, "node");
    } else if !node.is_empty() {
        r["node"] = json!(node);
    }
}
/// 현재 지점에서 가능한 선택지만 적용한다.
fn choose(g: &mut Game, id: &str) {
    let c = g.st.g.c.clone();
    let d = &c.prog().roam;
    let s = &g.meta.prog;
    let r = &s.roam;
    let node = text(&r["node"]);
    let Some(choice) = d["nodes"][node]["choices"].as_array().into_iter().flatten().find(|x| x["id"] == id) else { return };
    let mark = format!("choice:{node}:{id}");
    let cost = n(&choice["cost"]) as f64;
    if choice["require"].as_str().is_some_and(|k| n(&r["facts"][k]) == 0)
        || choice["unless"].as_str().is_some_and(|k| n(&r["facts"][k]) != 0)
        || (choice["once"] == true && n(&r["facts"][&mark]) != 0)
        || choice["place"].as_str().is_some_and(|k| !pg::is_open(s, k))
        || !has(r, &choice["need"])
        || g.meta.gold() < cost
    {
        return;
    }
    let key = text(&choice["fight"]);
    if !key.is_empty() && (n(&r["facts"][format!("won:{key}")]) != 0 || !d["encounters"][key].is_object()) {
        return;
    }
    g.meta.spend(cost);
    transfer(&mut g.meta.prog.roam, &choice["need"], -1);
    transfer(&mut g.meta.prog.roam, &choice["give"], 1);
    emit_roam(g, &mark, 1);
    emit_roam(g, text(&choice["event"]), 1);
    if n(&choice["infamy"]) != 0 {
        g.meta.prog.rep.infamy += n(&choice["infamy"]) as f64;
        pg::refresh(c.prog(), &mut g.meta.prog);
    }
    log(&mut g.meta.prog.roam, text(&choice["name"]).to_owned());
    if let Some(job) = choice["offer"].as_str() {
        take(g, job, true);
    }
    if n(&choice["span"]) > 0 {
        pass_time(g, n(&choice["span"]) as usize);
    }
    if let Some(place) = choice["place"].as_str().filter(|x| *x != g.meta.prog.at) {
        g.meta.prog.at = place.to_owned();
        emit_roam(g, &format!("visit:{place}"), 1);
        if g.world.kind == "village" {
            move_village(g);
        }
    }
    let r = &mut g.meta.prog.roam;
    if !key.is_empty() {
        let mut spec = d["encounters"][key].clone();
        spec["key"] = json!(key);
        spec["ambush"] = json!(choice["ambush"] == true);
        if r["wounds"][key].is_array() {
            spec["enemies"] = r["wounds"][key].clone();
        }
        begin_encounter(g, &spec);
    } else {
        enter(r, text(&choice["next"]));
    }
}
/// 자유 여정의 의뢰·탐색 명령.
pub(crate) fn roam(g: &mut Game, cmd: &Value) {
    let c = g.st.g.c.clone();
    let d = &c.prog().roam;
    let s = &g.meta.prog;
    let r = &s.roam;
    if s.tut == 0. || !r.is_object() || g.run.is_some() || g.saved.is_some() || !r["battle"].is_null() {
        return;
    }
    let id = text(&cmd["id"]);
    let op = text(&cmd["op"]);
    if r["node"].is_string() {
        match op {
            "choice" => choose(g, id),
            "return" => erase(&mut g.meta.prog.roam, "node"),
            _ => {}
        }
        return;
    }
    match op {
        "take" => take(g, id, false),
        "drop" | "turn" => settle(g, id, op == "drop"),
        "explore" => {
            let node = text(&d["starts"][&s.at]);
            enter(&mut g.meta.prog.roam, node);
        }
        "buy" => {
            let item = &d["items"][id];
            let price = n(&item["price"]) as f64;
            if text(&item["place"]) != s.at || !item["price"].is_number() || price > g.meta.gold() {
                return;
            }
            g.meta.spend(price);
            transfer(&mut g.meta.prog.roam, &json!({(id):1}), 1);
            log(&mut g.meta.prog.roam, format!("{} · 구매", text(&item["name"])));
        }
        "defend" if r["threat"].is_object() => {
            let mut spec = r["threat"].clone();
            spec["defense"] = json!(true);
            begin_encounter(g, &spec);
        }
        _ => {}
    }
}
/// 전투 후 선택 화면 또는 마을로 돌아간다.
pub(crate) fn encounter_end(g: &mut Game, result: &str, survivors: Value) {
    let spec = g.meta.prog.roam["battle"].take();
    erase(&mut g.meta.prog.roam, "battle");
    let win = result == "win";
    let loss = result == "loss";
    let outcome = if win {
        "승리"
    } else if loss {
        "패배"
    } else {
        "후퇴"
    };
    log(&mut g.meta.prog.roam, format!("{} · {}", text(&spec["name"]), outcome));
    for enemy in spec["enemies"].as_array().into_iter().flatten() {
        emit_roam(g, &format!("kill:{}", text(&enemy["kind"])), 1);
    }
    for enemy in survivors.as_array().into_iter().flatten() {
        emit_roam(g, &format!("kill:{}", text(&enemy["kind"])), -1);
    }
    if spec["defense"] == true {
        if win {
            emit_roam(g, &format!("guard:{}", g.meta.prog.at), 1);
        }
        if win || loss {
            erase(&mut g.meta.prog.roam, "threat");
        } else {
            g.meta.prog.roam["threat"]["enemies"] = survivors;
        }
        crate::story::advance_story(g);
        return;
    }
    let key = text(&spec["key"]);
    if win {
        erase(&mut g.meta.prog.roam["wounds"], key);
        emit_roam(g, &format!("won:{key}"), 1);
        emit_roam(g, text(&spec["event"]), 1);
    } else {
        g.meta.prog.roam["wounds"][key] = survivors;
    }
    enter(
        &mut g.meta.prog.roam,
        if win {
            text(&spec["win"])
        } else if loss {
            "return"
        } else {
            text(&spec["retreat"])
        },
    );
    crate::story::advance_story(g);
}
