//! 4층(진입점) — 엔진을 시계로 밀고 뷰와 잇는 게임 프로그램의 바깥쪽(docs/ARCHITECTURE.md 3절 4-server). JS 1단계의 `host/` 자리.
//!
//! - [`args`] 실행 인자
//! - [`host`] 시계(60틱, 시간 배율)로 엔진을 밀고 두 틱마다 tick을 낸다. 판 밖 저장 파일, 브라우저 열기 — JS `host/page.js`
//! - [`engine`] 진입점이 엔진에게 바라는 함수들([`engine::Engine`])과 내용 데이터 읽기 · 세울 때 검사([`engine::GameData`])
//! - [`link`] 통로 조각: 웹소켓(정적 파일 서빙 + `/ws`) · 메모리(시험). Tauri 조각은 트레이트만 맞춰 두었다 — JS `host/link.js`
//! - [`view3d`] 3D 뷰 조각: 칸 데이터 → 블록 겉면 — JS `host/view3d.js`와 비트까지 같은 계산
//! - [`run`] 실제 엔진 — wiz-run(3층) `Game`에 [`engine::Engine`]을 붙임
//! - [`stub`] 가짜 엔진 — 진입점 · 통로 · 시계 시험용(`--engine stub`)
//!
//! 이 크레이트는 진입점이라 OS 시계 · 파일 · 프로세스를 쓴다(금지 목록은 `crates/4-server/clippy.toml`). 엔진 층(0~3)은 쓰지 않는다.

pub mod args;
pub mod engine;
pub mod host;
pub mod link;
pub mod run;
pub mod stub;
pub mod view3d;
