//! 0층(바탕) — 위층 모두가 기대는 순수한 도구들(docs/ARCHITECTURE.md 3절).
//!
//! - [`rand`] 씨앗 난수(mulberry32) — JS `engine/0-base/rand.js`와 비트까지 같은 수열
//! - [`expr`] 데이터의 식 계산기 — JS `engine/0-base/expr.js`와 같은 문법 · 같은 값
//! - [`events`] 사건 줄(틱 번호를 단 순간의 일) — JS `engine/0-base/events.js`와 같은 규칙
//! - [`clock`] 고정 틱 시계(1초에 60틱, 시간 배율) — JS `engine/0-base/clock.js`와 같은 규칙
//! - [`math`] clamp · lerp · JS와 같은 min · max · exp · atan2 · 2D 벡터(지금 필요한 만큼만)
//! - [`save`] 판 안 저장의 도구(NaN · 무한을 가진 수, 정해진 글자 칸)
//! - [`data`] 내용 데이터(`data/*.json`)를 글자로 받아 읽고 세울 때 검사 — JS `engine/2-rules/content.js`의 `build`와 같은 검사
//!
//! 이 크레이트는 OS 시계 · 전역 난수 · 파일을 쓰지 않는다. 파일을 여는 것은 부르는 쪽 몫이다.

pub mod clock;
pub mod data;
pub mod events;
pub mod expr;
pub mod math;
pub mod rand;
pub mod save;
