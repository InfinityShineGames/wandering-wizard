//! 엔진 자리 — 진입점이 엔진에게 바라는 함수들([`Engine`])과, 엔진에 넘기는 내용 데이터([`GameData`]).
//!
//! JS `engine/3-run/game.js`의 입구(`createGame` · `command` · `control` · `realTime` · `running` · `timeScale` · `tick` ·
//! `full` · `changed` · `tickMsg` · `hasEvents` · `takeSave` · `takeRunSave`)와 같은 모양이다. 메시지는 docs/ARCHITECTURE.md 4절의 JSON 모양을
//! [`serde_json::Value`]로 주고받는다 — 진입점은 메시지의 `t`와 칸(`world.cells` · `cells`)만 들여다보고 나머지는 그대로 통로로 넘긴다.
//! wiz-run(3층)이 생기면 그 `Game`에 이 트레이트를 붙여 끼운다. 그 전에는 [`crate::stub`]의 가짜 엔진이 이 자리에 선다.

use serde_json::Value;
use std::path::Path;
use wiz_base::data::rules::Rules;
use wiz_base::data::world::World;

/// 진입점이 엔진에게 바라는 함수들(엔진 하나 = 게임 한 판의 상태 전체).
///
/// 부르는 차례는 [`crate::host::Host`]가 JS `host/page.js`와 같게 정한다: 프레임마다 `real_time` → (흐를 때) `control` · 시계만큼 `tick` →
/// `changed` · `tick_msg` · `take_save` · `take_run_save`. 엔진은 OS 시계 · 난수 · 파일을 쓰지 않는다 — 시간은 `tick`(1/60초)과 `dt`로만 들어온다.
pub trait Engine: Sized {
    /// 세운다(JS `createGame(data, {seed, meta, run})`). `save`는 판 밖 저장 파일에서 읽은 값(없으면 `None` — 엔진이 처음 값을 만든다),
    /// `run`은 판 안 저장 파일에서 읽은 값(docs/SAVE.md — 엔진이 읽을 수 없으면 버리고 [`Engine::take_run_save`]로 지우라고 알린다).
    /// 내용 데이터가 틀리면 「데이터 오류 — 위치: 까닭」 글로 멈춘다.
    fn build(data: &GameData, seed: u32, save: Option<&Value>, run: Option<&Value>) -> Result<Self, String>;
    /// 메뉴 명령 하나(뷰의 `command` 메시지 그대로 — `cmd`와 그 인자). 아는 명령이면 참. `hello` · `full`은 진입점이 받으므로 오지 않는다.
    fn command(&mut self, cmd: &Value) -> bool;
    /// 싸움 중 현실 시간 `dt`초마다 조작 상태를 적용한다([`Engine::running`]일 때만 부른다). `ctl`은 뷰의 `control` 메시지에
    /// 진입점이 `first` · `down` · `downMode` · `downArmed`를 맞춰 넣은 것(아직 받은 것이 없으면 `None`).
    fn control(&mut self, ctl: Option<&Value>, dt: f64);
    /// 현실 시간 `dt`초마다(멈춰도) — 늦게 일어날 일(첫 웨이브 · 쓰러진 뒤 끝).
    fn real_time(&mut self, dt: f64);
    /// 세계가 흐르는가(싸움 중이고 멈춤 창이 없음).
    fn running(&self) -> bool;
    /// 지금 시간 배율(0~1) — 시계가 현실 1초에 미는 틱 수를 바꾼다.
    fn time_scale(&self) -> f64;
    /// 틱 하나(게임 시간 1/60초).
    fn tick(&mut self);
    /// `full` 메시지(뷰가 `hello`를 보낼 때) — 칸 전체를 `world.cells`에 싣는다.
    fn full(&mut self) -> Value;
    /// `changed` 메시지(바뀐 것만, 없으면 `None`) — 바뀐 칸은 `cells` · `cellsAll`.
    fn changed(&mut self) -> Option<Value>;
    /// `tick` 메시지(움직이는 것 · HUD · 쌓인 사건 — 사건은 꺼내며 비운다).
    fn tick_msg(&mut self) -> Value;
    /// 쌓인 사건이 있나.
    fn has_events(&self) -> bool;
    /// 저장할 판 밖 값(바뀌었을 때만, 아니면 `None`). 진입점이 파일에 쓴다.
    fn take_save(&mut self) -> Option<Value>;
    /// 판 안 저장의 변화(저장 자리 뒤면 새 저장, 판이 끝났으면 지움, 아니면 `None`). 진입점이 파일에 쓰거나 지운다.
    fn take_run_save(&mut self) -> Option<RunSaveOut>;
}

/// 판 안 저장의 변화(JS `takeRunSave`의 `{save}` · `{clear: true}`).
#[derive(Debug, Clone, PartialEq)]
pub enum RunSaveOut {
    /// 새 저장(엔진만 읽는 모양 — 진입점은 그대로 쓴다).
    Save(Value),
    /// 판이 끝났거나 저장을 읽을 수 없음.
    Clear,
}

/// 내용 데이터 — `data/<이름>.json`의 글자와 그 JSON. 세울 때 검사를 지난 것만 [`GameData::from_texts`] · [`GameData::load`]로 만든다.
#[derive(Debug, Clone)]
pub struct GameData {
    /// (파일 이름, 글자) — JS `FILES` 차례(엔진 규칙 파일들 다음에 `world`, 끝에 엔진만 읽는 `rules`).
    texts: Vec<(String, String)>,
    /// 파일 이름 → JSON(`full.content` — 뷰가 이름 · 설명 · 모양을 읽는다). 키 차례는 파일과 같다.
    content: Value,
    /// 검사를 지난 세계 배치(3D 뷰 조각이 재질의 맨 위 체력을 읽는다).
    world: World,
    /// 검사를 지난 규칙 수치(가짜 엔진이 세계를 지을 때 읽는다).
    rules: Rules,
}

impl GameData {
    /// 읽는 파일 이름들(JS `engine/2-rules/content.js`의 `FILES`와 같은 차례) — 엔진만 읽는 `rules`까지.
    pub fn files() -> Vec<&'static str> {
        let mut v = Self::names();
        v.push(wiz_base::data::rules::FILE);
        v
    }

    /// full 메시지의 `content`에 싣는 파일 이름들 — [`GameData::files`]에서 엔진만 읽는 파일(JS `ENGINE_ONLY`)을 뺀 것.
    pub fn names() -> Vec<&'static str> {
        let mut v = wiz_base::data::FILES.to_vec();
        v.push(wiz_base::data::world::FILE);
        v.extend(wiz_rules::progress_content::PROGRESS_FILES);
        v
    }

    /// `root/data/<이름>.json`을 모두 읽고 세울 때 검사를 한다. 없는 파일 · 틀린 내용은 까닭을 단 글로 멈춘다.
    pub fn load(root: &Path) -> Result<GameData, String> {
        let mut texts = Vec::new();
        for n in Self::files() {
            let p = root.join("data").join(format!("{n}.json"));
            match std::fs::read_to_string(&p) {
                Ok(s) => texts.push((n.to_string(), s)),
                Err(e) => return Err(format!("데이터 오류 — {n}: {} 읽기 실패 ({e})", p.display())),
            }
        }
        Self::from_texts(texts)
    }

    /// (파일 이름, 글자)들에서 세운다: wiz-base의 내용 검사와 wiz-world의 세계 배치 검사를 지나야 한다.
    pub fn from_texts(texts: Vec<(String, String)>) -> Result<GameData, String> {
        let find = |n: &str| texts.iter().find(|(k, _)| k == n).map(|(_, s)| s.as_str());
        let rules = wiz_base::data::build(find).map_err(|e| e.to_string())?.rules().clone();
        let wsrc = find(wiz_base::data::world::FILE).ok_or_else(|| format!("데이터 오류 — {}: 파일이 없음", wiz_base::data::world::FILE))?;
        let world = wiz_world::load_world(wsrc).map_err(|e| e.to_string())?;
        let mut content = serde_json::Map::new();
        for n in Self::names() {
            let s = find(n).ok_or_else(|| format!("데이터 오류 — {n}: 파일이 없음"))?;
            let v: Value = serde_json::from_str(s).map_err(|e| format!("데이터 오류 — {n}: 형식이 맞지 않음 — {e}"))?;
            content.insert(n.to_string(), v);
        }
        Ok(GameData { texts, content: Value::Object(content), world, rules })
    }

    /// 파일 하나의 글자(엔진을 세울 때 넘기는 꼴 — wiz-run `Game::new(file, …)`).
    pub fn text(&self, name: &str) -> Option<&str> {
        self.texts.iter().find(|(k, _)| k == name).map(|(_, s)| s.as_str())
    }

    /// 파일 이름 → JSON(`full.content`).
    pub fn content(&self) -> &Value {
        &self.content
    }

    /// 세계 배치.
    pub fn world(&self) -> &World {
        &self.world
    }

    /// 규칙 수치.
    pub fn rules(&self) -> &Rules {
        &self.rules
    }
}
