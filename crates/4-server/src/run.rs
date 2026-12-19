//! 실제 엔진을 끼운다 — wiz-run(3층)의 `Game`에 [`Engine`]을 붙인다.
//!
//! wiz-run은 메시지를 타입(`FullMsg` · `ChangedMsg` · `TickMsg`)으로, 조작 상태를 `Ctl`로, 판 밖 값을 `Meta`로 다룬다.
//! 여기서는 그 타입과 통로의 JSON([`serde_json::Value`]) 사이를 옮기기만 한다 — 규칙은 없다.

use crate::engine::{Engine, GameData, RunSaveOut};
use serde::Serialize;
use serde_json::Value;
use wiz_rules::control::Ctl;
use wiz_run::game::Game;

/// 메시지 타입 → JSON. wiz-run의 메시지는 JSON으로 옮길 수 있는 값만 담는다(옮기지 못하면 버그라 알리고 null).
fn to_json(m: &impl Serialize) -> Value {
    serde_json::to_value(m).unwrap_or_else(|e| {
        eprintln!("엔진 메시지를 JSON으로 옮기지 못함: {e}");
        Value::Null
    })
}

impl Engine for Game {
    fn build(data: &GameData, seed: u32, save: Option<&Value>, run: Option<&Value>) -> Result<Self, String> {
        Game::new(|n| data.text(n), seed, save, run).map_err(|e| e.to_string())
    }

    fn command(&mut self, cmd: &Value) -> bool {
        Game::command(self, cmd)
    }

    fn control(&mut self, ctl: Option<&Value>, dt: f64) {
        // 모양이 틀린 조작 상태는 받지 않은 것으로 본다(뷰는 늘 같은 모양을 보낸다).
        let c = ctl.and_then(|v| match serde_json::from_value::<Ctl>(v.clone()) {
            Ok(c) => Some(c),
            Err(e) => {
                eprintln!("조작 상태의 모양이 틀림: {e}");
                None
            }
        });
        Game::control(self, c.as_ref(), dt);
    }

    fn real_time(&mut self, dt: f64) {
        Game::real_time(self, dt);
    }

    fn running(&self) -> bool {
        Game::running(self)
    }

    fn time_scale(&self) -> f64 {
        Game::time_scale(self)
    }

    fn tick(&mut self) {
        Game::tick(self);
    }

    fn full(&mut self) -> Value {
        to_json(&Game::full(self))
    }

    fn changed(&mut self) -> Option<Value> {
        Game::changed(self).map(|m| to_json(&m))
    }

    fn tick_msg(&mut self) -> Value {
        to_json(&Game::tick_msg(self))
    }

    fn has_events(&self) -> bool {
        Game::has_events(self)
    }

    fn take_save(&mut self) -> Option<Value> {
        Game::take_save(self).map(|m| to_json(&m))
    }

    fn take_run_save(&mut self) -> Option<RunSaveOut> {
        Game::take_run_save(self).map(|o| match o {
            wiz_run::game::RunSaveOut::Save(v) => RunSaveOut::Save(v),
            wiz_run::game::RunSaveOut::Clear => RunSaveOut::Clear,
        })
    }
}
