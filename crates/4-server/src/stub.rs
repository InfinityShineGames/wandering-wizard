//! 가짜 엔진 — 진입점 · 통로 · 시계를 엔진 규칙 없이 시험하는 자리(시험 · `--engine stub`). 게임 규칙은 없다.
//!
//! 하는 일: 틱 번호를 세고(시간 배율은 조작 상태의 `ts`, 없으면 1), 칸 세계(wiz-world)를 마을 배치로 한 번 지어 `full`에 싣고, 받은 조작 상태를 `tick` 메시지의 `ctl`로 되돌려 보낸다.
//! 명령은 `pause {on}`(세계를 멈춤 · 흐름)만 뜻이 있고, 다른 명령은 받았다는 사건(`command`)을 내고 판 밖 값의 `stub_commands`를 하나 올린다
//! — 저장 파일 왕복을 시험하려는 것이다. 화면(`screen`) · 판 밖 요약(`meta`) · 판(`board`)은 `null`이라, 뷰는 내용 데이터만 읽고 그 뒤를 그리지 못한다.

use crate::engine::{Engine, GameData, RunSaveOut};
use serde_json::{json, Value};
use wiz_base::rand::Rand;
use wiz_world::grid::{Cells, Grid};

/// 가짜 엔진.
#[derive(Debug, Clone)]
pub struct StubEngine {
    /// 내용 데이터(파일 이름 → JSON, `full.content`).
    content: Value,
    /// 칸 세계.
    grid: Grid,
    /// 틱 번호.
    tick: u64,
    /// 멈춤 창이 떠 있나(JS `userPause`).
    paused: bool,
    /// 마지막으로 받은 조작 상태.
    ctl: Value,
    /// 쌓인 사건(틱 번호를 단 것).
    events: Vec<Value>,
    /// 판 밖 값(저장 파일의 모양 — 받은 것에 `stub_commands`만 고친다).
    save: Value,
    /// 판 밖 값이 바뀌었나.
    save_dirty: bool,
    /// 화면(멈춤 여부)이 바뀌었나.
    screen_dirty: bool,
}

impl StubEngine {
    /// 바뀐 칸을 메시지 모양 `[[칸, 높이, 재질, 맨 위 체력, 나무 체력, 솟음] …]`으로.
    fn cells_json(c: &Cells) -> Value {
        Value::Array(c.cells.iter().map(|x| json!([x.k, x.h, x.mat, x.top_hp, x.tree, u8::from(x.rise)])).collect())
    }

    /// 움직이는 것 · HUD(가짜는 비어 있다).
    fn snap(&self) -> serde_json::Map<String, Value> {
        let v = json!({ "ts": self.time_scale(), "actors": [], "balls": [], "arrows": [], "hud": null, "ctl": self.ctl });
        match v {
            Value::Object(m) => m,
            _ => serde_json::Map::new(),
        }
    }

    /// 화면 요약(가짜).
    fn screen(&self) -> Value {
        json!({ "name": "stub", "paused": self.paused })
    }
}

impl Engine for StubEngine {
    fn build(data: &GameData, seed: u32, save: Option<&Value>, _run: Option<&Value>) -> Result<Self, String> {
        let mut grid = Grid::new(data.world());
        grid.build_world(&mut Rand::new(seed), data.world(), &data.rules().world, true);
        let save = match save {
            Some(v) if v.is_object() => v.clone(),
            Some(_) => return Err("판 밖 저장 값이 객체가 아님".into()),
            None => json!({}),
        };
        Ok(StubEngine {
            content: data.content().clone(),
            grid,
            tick: 0,
            paused: false,
            ctl: Value::Null,
            events: Vec::new(),
            save,
            save_dirty: false,
            screen_dirty: false,
        })
    }

    fn command(&mut self, cmd: &Value) -> bool {
        if cmd["cmd"] == "pause" {
            self.paused = cmd["on"].as_bool().unwrap_or(false);
            self.screen_dirty = true;
            return true;
        }
        self.events.push(json!({ "type": "command", "tick": self.tick, "cmd": cmd["cmd"] }));
        let n = self.save["stub_commands"].as_u64().unwrap_or(0) + 1;
        if let Some(o) = self.save.as_object_mut() {
            o.insert("stub_commands".into(), json!(n));
        }
        self.save_dirty = true;
        true
    }

    fn control(&mut self, ctl: Option<&Value>, _dt: f64) {
        self.ctl = ctl.cloned().unwrap_or(Value::Null);
    }

    fn real_time(&mut self, _dt: f64) {}

    fn running(&self) -> bool {
        !self.paused
    }

    fn time_scale(&self) -> f64 {
        // 시험 손잡이: 조작 상태의 `ts`(없으면 1) — 진짜 엔진은 걷기 · 대기에서 정한다.
        self.ctl["ts"].as_f64().unwrap_or(1.0)
    }

    fn tick(&mut self) {
        self.tick += 1;
    }

    fn full(&mut self) -> Value {
        // 칸 전체를 싣고, 바뀐 칸 표시를 비운다(JS `full`의 `cellsAll`).
        let _ = self.grid.take_cells();
        let all = Cells {
            all: true,
            cells: (0..wiz_world::grid::G * wiz_world::grid::G)
                .filter(|&k| self.grid.height(k) > 0 || self.grid.tree_hp(k) > 0)
                .map(|k| self.cell(k))
                .collect(),
        };
        self.screen_dirty = false;
        let mut m = serde_json::Map::new();
        m.insert("t".into(), json!("full"));
        m.insert("tick".into(), json!(self.tick));
        m.insert("content".into(), self.content.clone());
        m.insert("meta".into(), Value::Null);
        m.insert("world".into(), json!({ "kind": "village", "seq": 1, "cells": Self::cells_json(&all) }));
        m.insert("board".into(), Value::Null);
        m.insert("screen".into(), self.screen());
        m.insert("run".into(), Value::Null);
        m.extend(self.snap());
        Value::Object(m)
    }

    fn changed(&mut self) -> Option<Value> {
        let c = self.grid.take_cells();
        let mut m = serde_json::Map::new();
        if !c.cells.is_empty() || c.all {
            m.insert("cells".into(), Self::cells_json(&c));
            m.insert("cellsAll".into(), json!(c.all));
        }
        if self.screen_dirty {
            self.screen_dirty = false;
            m.insert("screen".into(), self.screen());
        }
        if m.is_empty() {
            return None;
        }
        m.insert("t".into(), json!("changed"));
        Some(Value::Object(m))
    }

    fn tick_msg(&mut self) -> Value {
        let mut m = serde_json::Map::new();
        m.insert("t".into(), json!("tick"));
        m.insert("tick".into(), json!(self.tick));
        m.extend(self.snap());
        m.insert("events".into(), Value::Array(std::mem::take(&mut self.events)));
        Value::Object(m)
    }

    fn has_events(&self) -> bool {
        !self.events.is_empty()
    }

    fn take_save(&mut self) -> Option<Value> {
        if !self.save_dirty {
            return None;
        }
        self.save_dirty = false;
        Some(self.save.clone())
    }

    /// 가짜 엔진에는 판이 없다.
    fn take_run_save(&mut self) -> Option<RunSaveOut> {
        None
    }
}

impl StubEngine {
    /// 칸 하나(메시지 모양으로 옮기기 전).
    fn cell(&self, k: usize) -> wiz_world::grid::Cell {
        let g = &self.grid;
        wiz_world::grid::Cell { k, h: g.height(k), mat: g.material(k), top_hp: g.top_hp(k), tree: g.tree_hp(k).max(0) as u8, rise: false }
    }
}

impl StubEngine {
    /// 지금 틱 번호(시험).
    pub fn tick_no(&self) -> u64 {
        self.tick
    }

    /// 마지막으로 받은 조작 상태(시험 — host가 맞춰 넣은 `first` · `down` · `downMode` · `downArmed` 포함).
    pub fn last_control(&self) -> &Value {
        &self.ctl
    }
}
