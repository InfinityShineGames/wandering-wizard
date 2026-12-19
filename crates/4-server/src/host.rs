//! host — 시계(60틱, 시간 배율)로 엔진을 밀고, 메시지를 통로로 보내고, 판 밖 값을 파일에 저장한다. JS `host/page.js`와 같은 규칙.
//!
//! 프레임마다(JS `requestAnimationFrame` 자리 — 여기서는 [`Host::run`]이 현실 1/60초마다 부른다):
//! 1. 통로로 온 메시지를 처리한다 — `control`은 들고 있다가 다음 프레임에 넘기고, `command`는 바로 엔진에 넘긴 뒤 내보낸다.
//! 2. `real_time(dt)` — 멈춰도 흐르는 현실 시간.
//! 3. 세계가 흐르면: `control(조작, dt)` → 시간 배율을 시계에 → 시계가 낸 틱 수만큼 `tick()`.
//! 4. 내보내기: `changed`가 있으면 보내고, (흐르는 중이고 틱 번호가 두 틱 경계를 넘었거나 tick을 보낸 지 6프레임이 지났으면) ·
//!    사건이 있으면 · `changed`를 보냈으면 `tick`을 보낸다. 저장할 판 밖 값이 있으면 파일에 쓰고 그 뒤의 `changed`를 보낸다.
//!    판 안 저장이 바뀌었으면 그 파일에 쓰거나 지운다(docs/SAVE.md).
//!
//! 칸이 실린 메시지(`full`의 `world.cells`, `changed`의 `cells`)를 보낼 때마다 3D 뷰 조각([`crate::view3d`])이 만든 `surface`를 이어 보낸다.

use crate::engine::{Engine, RunSaveOut};
use crate::link::Link;
use crate::view3d::{cells_of, View3d};
use serde_json::{json, Value};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};
use wiz_base::clock::{Clock, MAX_TICKS, TICK_HZ};

/// 틀(실행 장치): 프레임 하나의 현실 시간의 최대(초) — 멈췄다 돌아온 프레임이 한꺼번에 밀지 않게(JS `Math.min(0.05, …)`).
const MAX_DT: f64 = 0.05;
/// 틀(실행 장치): 흐르는 중인데 틱이 두 틱 경계를 넘지 않아도(시간 배율이 낮을 때) tick을 보내는 프레임 간격(JS `sinceTick >= 6`).
const IDLE_FRAMES: u32 = 6;

/// 판 밖 저장 파일(JSON) — JS의 localStorage `wolfwiz-meta-v1` 자리.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SaveFile {
    /// 파일 자리.
    path: PathBuf,
}

impl SaveFile {
    /// 파일 자리로 만든다(아직 읽거나 쓰지 않는다).
    pub fn new(path: impl Into<PathBuf>) -> SaveFile {
        SaveFile { path: path.into() }
    }

    /// 파일 자리.
    pub fn path(&self) -> &Path {
        &self.path
    }

    /// 읽는다 — 파일이 없으면 `None`(처음 판). 있는데 읽지 못하거나 JSON이 아니면 까닭을 단 글로 멈춘다(덮어써서 잃지 않게).
    pub fn load(&self) -> Result<Option<Value>, String> {
        match std::fs::read_to_string(&self.path) {
            Ok(s) => serde_json::from_str(&s).map(Some).map_err(|e| format!("판 밖 저장 파일 {}이 JSON이 아님 — {e}", self.path.display())),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
            Err(e) => Err(format!("판 밖 저장 파일 {} 읽기 실패 — {e}", self.path.display())),
        }
    }

    /// 판 안 저장 파일을 읽는다 — 없으면 `None`. 읽지 못하거나 JSON이 아니면 지우고 `None`(판 안 저장은 잃어도 판 밖 값은 남으므로 멈추지 않는다).
    pub fn load_or_drop(&self) -> Option<Value> {
        match self.load() {
            Ok(v) => v,
            Err(e) => {
                eprintln!("{e} — 지우고 새로 시작한다");
                if let Err(e) = self.remove() {
                    eprintln!("판 안 저장 파일을 지우지 못함({}): {e}", self.path.display());
                }
                None
            }
        }
    }

    /// 지운다 — 없으면 그대로.
    pub fn remove(&self) -> std::io::Result<()> {
        match std::fs::remove_file(&self.path) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e),
            _ => Ok(()),
        }
    }

    /// 쓴다 — 옆의 임시 파일에 쓴 뒤 이름을 바꾼다(쓰다 끊겨도 앞 파일이 남게). 폴더가 없으면 만든다.
    pub fn write(&self, v: &Value) -> std::io::Result<()> {
        if let Some(dir) = self.path.parent().filter(|d| !d.as_os_str().is_empty()) {
            std::fs::create_dir_all(dir)?;
        }
        let mut tmp = self.path.clone().into_os_string();
        tmp.push(".tmp");
        std::fs::write(&tmp, v.to_string())?;
        std::fs::rename(&tmp, &self.path)
    }
}

/// 엔진 진입점 하나 — 엔진 · 통로 · 3D 뷰 조각 · 시계 · 저장 파일.
#[derive(Debug)]
pub struct Host<E: Engine, L: Link> {
    /// 엔진.
    engine: E,
    /// 통로의 엔진 쪽 끝.
    link: L,
    /// 3D 뷰 조각.
    view3d: View3d,
    /// 고정 틱 시계(JS `new Clock()`).
    clock: Clock,
    /// 판 밖 저장 파일(없으면 저장하지 않는다 — 시험).
    save: Option<SaveFile>,
    /// 판 안 저장 파일(없으면 저장하지 않는다 — 시험).
    run_save: Option<SaveFile>,
    /// 마지막으로 받은 조작 상태(JS `ctl`).
    ctl: Option<Value>,
    /// 엔진이 처리하기 전에 누른 적이 있나(JS `first`).
    first: bool,
    /// 누른 순간의 지점(JS `down`).
    down: Value,
    /// 누른 순간의 `mode`(JS `downMode`).
    down_mode: Value,
    /// 누른 순간의 `armed`(JS `downArmed`).
    down_armed: Value,
    /// tick을 보낸 뒤 지난 프레임 수(JS `sinceTick`).
    since_tick: u32,
}

impl<E: Engine, L: Link> Host<E, L> {
    /// 만든다. `save`가 있으면 판 밖 값이 바뀔 때마다 그 파일에 쓴다.
    pub fn new(engine: E, link: L, view3d: View3d, save: Option<SaveFile>) -> Self {
        Host {
            engine,
            link,
            view3d,
            clock: Clock::new(),
            save,
            run_save: None,
            ctl: None,
            first: false,
            down: Value::Null,
            down_mode: Value::Null,
            down_armed: json!(-1),
            since_tick: 0,
        }
    }

    /// 판 안 저장 파일을 붙인다 — 엔진이 알릴 때마다 쓰거나 지운다.
    pub fn with_run_save(mut self, f: SaveFile) -> Self {
        self.run_save = Some(f);
        self
    }

    /// 엔진(읽기만 — 시험).
    pub fn engine(&self) -> &E {
        &self.engine
    }

    /// 통로(시험이 붙은 뷰 수를 볼 때).
    pub fn link(&self) -> &L {
        &self.link
    }

    /// 메시지 하나를 보낸다 — 칸이 실렸으면 겉면을 이어 보낸다(JS `send`).
    fn send(&mut self, m: &Value) {
        self.link.send(m);
        let cells = if m["t"] == "full" && m["world"].is_object() {
            Some((&m["world"]["cells"], true))
        } else if !m["cells"].is_null() {
            Some((&m["cells"], m["cellsAll"].as_bool().unwrap_or(false)))
        } else {
            None
        };
        if let Some((c, all)) = cells {
            match cells_of(c) {
                Ok(cells) => {
                    let s = self.view3d.surface(&cells, all);
                    self.link.send(&s);
                }
                Err(e) => eprintln!("겉면을 만들지 못함(칸 모양이 틀림): {e}"),
            }
        }
    }

    /// 쌓인 것을 내보낸다(JS `flush`). `ticked`: 이번 프레임에 틱 번호가 두 틱 경계를 넘었나.
    fn flush(&mut self, ticked: bool) {
        let ch = self.engine.changed();
        if let Some(c) = &ch {
            self.send(c);
        }
        if (self.engine.running() && (ticked || self.since_tick >= IDLE_FRAMES)) || self.engine.has_events() || ch.is_some() {
            let t = self.engine.tick_msg();
            self.send(&t);
            self.since_tick = 0;
        }
        if let Some(s) = self.engine.take_save() {
            if let Some(f) = &self.save {
                if let Err(e) = f.write(&s) {
                    eprintln!("판 밖 값을 저장하지 못함({}): {e}", f.path().display());
                }
            }
            if let Some(c2) = self.engine.changed() {
                self.send(&c2);
            }
        }
        if let Some(o) = self.engine.take_run_save() {
            if let Some(f) = &self.run_save {
                let r = match &o {
                    RunSaveOut::Save(v) => f.write(v),
                    RunSaveOut::Clear => f.remove(),
                };
                if let Err(e) = r {
                    eprintln!("판 안 저장을 쓰지 못함({}): {e}", f.path().display());
                }
            }
        }
    }

    /// 뷰가 보낸 메시지 하나(JS `engineEnd.onMessage`).
    pub fn on_message(&mut self, m: &Value) {
        match m["t"].as_str() {
            Some("control") => {
                if m["first"].as_bool().unwrap_or(false) {
                    self.first = true;
                    let d = &m["down"];
                    self.down = if d.is_null() || d == &Value::Bool(false) { m["aim"].clone() } else { d.clone() };
                    self.down_mode = m["mode"].clone();
                    self.down_armed = m["armed"].clone();
                }
                self.ctl = Some(m.clone());
            }
            Some("command") => {
                if m["cmd"] == "hello" || m["cmd"] == "full" {
                    let mut f = self.engine.full();
                    f["hasSave"] = json!(self.save.as_ref().is_some_and(|s| s.path().is_file()));
                    self.send(&f);
                    return;
                }
                self.engine.command(m);
                self.flush(false);
            }
            _ => {}
        }
    }

    /// 프레임 하나 — 현실로 `real_dt`초가 흘렀다(JS `frame`). 통로로 온 메시지부터 처리한다.
    pub fn frame(&mut self, real_dt: f64) {
        for m in self.link.recv() {
            self.on_message(&m);
        }
        let dt = real_dt.clamp(0.0, MAX_DT);
        self.since_tick += 1;
        self.engine.real_time(dt);
        let mut ticked = false;
        if self.engine.running() {
            let ctl = self.ctl.as_ref().map(|c| {
                let mut c = c.clone();
                if let Some(o) = c.as_object_mut() {
                    o.insert("first".into(), Value::Bool(self.first));
                    o.insert("down".into(), self.down.clone());
                    o.insert("downMode".into(), self.down_mode.clone());
                    o.insert("downArmed".into(), self.down_armed.clone());
                }
                c
            });
            self.engine.control(ctl.as_ref(), dt);
            self.first = false;
            self.down = Value::Null;
            self.clock.set_scale(self.engine.time_scale());
            let t0 = self.clock.tick();
            let n = self.clock.advance(dt, MAX_TICKS);
            for _ in 0..n {
                self.engine.tick();
            }
            ticked = (t0 + u64::from(n)) / 2 != t0 / 2;
        }
        self.flush(ticked);
    }

    /// 현실 시간으로 돈다 — 1/60초마다 [`Host::frame`]. `stop`이 서면 돌아온다.
    pub fn run(&mut self, stop: &AtomicBool) {
        let step = Duration::from_secs_f64(1.0 / f64::from(TICK_HZ));
        let mut last = Instant::now();
        let mut next = last + step;
        while !stop.load(Ordering::Relaxed) {
            let now = Instant::now();
            self.frame((now - last).as_secs_f64());
            last = now;
            let after = Instant::now();
            if next > after {
                std::thread::sleep(next - after);
                next += step;
            } else {
                next = after + step;
            }
        }
    }
}

/// 브라우저 여는 명령들 — 앞에서부터 처음 띄워지는 것 하나(Termux · 리눅스 · macOS).
pub const OPENERS: [&str; 3] = ["termux-open-url", "xdg-open", "open"];

/// 브라우저로 주소를 연다(CLAUDE 지시 — 화면은 띄울 때 브라우저를 자동으로 연다). 띄운 명령 이름, 되는 것이 없으면 `None`(서버는 그대로 돈다).
pub fn open_browser(url: &str) -> Option<&'static str> {
    for cmd in OPENERS {
        let child = std::process::Command::new(cmd)
            .arg(url)
            .stdin(std::process::Stdio::null())
            .stdout(std::process::Stdio::null())
            .stderr(std::process::Stdio::null())
            .spawn();
        if let Ok(mut c) = child {
            // 끝난 자식 프로세스를 거둔다(좀비로 남지 않게).
            std::thread::spawn(move || {
                let _ = c.wait();
            });
            return Some(cmd);
        }
    }
    None
}
