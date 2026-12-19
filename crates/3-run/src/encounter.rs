//! 자유 여정의 전투. 의뢰 진행과 독립적으로 기존 전장과 판을 사용한다.
use crate::{
    game::Game,
    meta::add_gold,
    mission::{start_run, to_map, Phase, RunMode, RunReq},
    night::{new_world, set_phase, WorldKind},
    progress::{hurt_village, trust_of},
    roam::encounter_end,
    view::r3,
    RunOnly,
};
use serde_json::{json, Value};
use wiz_rules::units::{live_townsfolk, spawn_unit, Team};
use wiz_world::actors::collide;

/// 한 번의 탐색 사건 또는 마을의 습격을 전투로 연다.
pub(crate) fn begin_encounter(g: &mut Game, spec: &Value) {
    let c = g.st.g.c.clone();
    let p = c.prog();
    let Some(q) = spec["id"].as_str().and_then(|id| p.request(id)) else { return };
    let Some(enemies) = spec["enemies"].as_array() else { return };
    if g.run.is_some()
        || g.saved.is_some()
        || enemies.is_empty()
        || enemies.iter().any(|e| e["kind"].as_str().and_then(|k| c.unit_def(k)).is_none_or(|d| d.team != Team::Enemy))
    {
        return;
    }
    let s = &g.meta.prog;
    let defense = spec["defense"] == true;
    let v = s.villages.get(&s.at);
    let villagers = if defense {
        let grown = v.and_then(|v| v.grown.get("folk")).copied().unwrap_or(0.0);
        let lost = v.and_then(|v| v.damage.get("folk")).copied().unwrap_or(0.0);
        (p.folk + grown - lost).max(1.0)
    } else {
        0.0
    };
    let deploy = defense && v.is_some() && trust_of(s, &s.at) >= f64::from(p.deploy_trust);
    g.meta.prog.roam["battle"] = spec.clone();
    start_run(
        g,
        RunReq {
            id: q.id.clone(),
            name: spec["name"].as_str().unwrap_or(&q.name).to_owned(),
            lv: q.power,
            days: 1.,
            villagers,
            boar: false,
            reward: 0.,
            goal: q.goal.clone(),
            targets: None,
        },
    );
    let Some(run) = g.run.as_mut() else { return };
    run.mode = if defense { RunMode::Defense } else { RunMode::Offense };
    run.before = villagers;
    run.hp = g.meta.prog.roam["hp"].as_f64().map(|h| h.max(1.));
    if defense {
        new_world(g, WorldKind::Village);
    } else {
        crate::night::field_world(g, spec);
    }
    if let Some(mana) = g.meta.prog.roam["mana"].as_f64() {
        g.st.g.wiz.restore_mana(mana);
    }
    g.dirty.meta = true;
    g.save_dirty = true;
    if deploy {
        set_phase(g, Phase::Deploy);
    } else {
        launch_encounter(g);
    }
}
/// 배치가 확정된 뒤 적을 세운다.
pub(crate) fn launch_encounter(g: &mut Game) {
    let spec = &g.meta.prog.roam["battle"];
    let Some(enemies) = spec["enemies"].as_array() else { return };
    let delay = spec["advantage"].as_f64().unwrap_or(g.st.g.c.rules().night.first_wave);
    for e in enemies {
        let (Some(kind), Some(x), Some(z)) = (e["kind"].as_str(), e["x"].as_f64(), e["z"].as_f64()) else { continue };
        let id = spawn_unit(&mut g.st.cx(), kind, x, z, e["hp"].as_f64(), true);
        if e["boss"] == true {
            if let Some(u) = g.st.g.units.get_mut(id) {
                u.mark_boss();
            }
        }
        if let Some(a) = g.st.actors.get_mut(id) {
            let max_hp = e["maxhp"].as_f64().or_else(|| e["hp"].as_f64()).unwrap_or(a.max_hp());
            a.set_max_hp(a.hp().max(max_hp));
            if spec["ambush"] == true {
                a.set_atk_cd(delay);
                a.set_slow(delay);
            }
            collide(&g.st.grid, a);
        }
    }
    set_phase(g, Phase::Fight);
}
/// 전투를 포기해도 체력과 적의 생존 여부는 되돌리지 않는다.
pub(crate) fn retreat(g: &mut Game) {
    if g.run.as_ref().is_some_and(|r| matches!(r.phase, Phase::Fight | Phase::Deploy))
        && g.meta.prog.roam["battle"].is_object()
        && g.st.g.player.and_then(|id| g.st.actors.get(id)).is_some_and(|a| !a.dead())
    {
        finish_encounter(g, "retreat");
    }
}
/// 여정이 후속 사건을 처리하기 전에 전투 중의 변화를 확정한다.
pub(crate) fn finish_encounter(g: &mut Game, result: &str) {
    let Some(run) = g.run.as_ref() else { return };
    let s = &mut g.meta.prog;
    let survivors = if run.phase == Phase::Deploy {
        s.roam["battle"]["enemies"].clone()
    } else {
        Value::Array(
            g.st.actors
                .list()
                .iter()
                .filter(|a| !a.dead() && g.st.g.units.is_enemy(a.id()))
                .map(|a| json!({"kind":a.kind(),"x":r3(a.x()),"z":r3(a.z()),"hp":r3(a.hp()),"maxhp":r3(a.max_hp()),"boss":g.st.g.units.get(a.id()).is_some_and(|u|u.boss())}))
                .collect(),
        )
    };
    // 동시 처치도 위협은 사라졌다. 빈 생존자 목록으로 재입장하지 않는다.
    let result = if survivors.as_array().is_some_and(Vec::is_empty) { "win" } else { result };
    s.roam["hp"] = json!(g.st.g.player.and_then(|id| g.st.actors.get(id)).map_or(1., |a| r3(a.hp()).max(1.)));
    s.roam["mana"] = json!(r3(g.st.g.wiz.mana()));
    if s.roam["battle"]["defense"] == true {
        let lost = run.before - live_townsfolk(&g.st.actors, &g.st.g.units) as f64;
        if lost > 0.0 {
            hurt_village(s, &s.at.clone(), "folk", lost);
        }
    }
    add_gold(&mut g.meta, g.st.g.score.gold());
    to_map(g);
    g.clear_run_save();
    g.dirty.meta = true;
    g.save_dirty = true;
    g.emit(RunOnly::RunEnd { win: result == "win" });
    encounter_end(g, result, survivors);
}
