//! 통로 — 엔진 쪽 진입점이 뷰와 「메시지 보내기 / 받기」만 쓰게 하는 한 겹(docs/ARCHITECTURE.md 1-4). JS `host/link.js`와 같은 꼴.
//!
//! 조각:
//! - [`ws`] 웹소켓(Termux · PC 브라우저) — 정적 파일 서빙과 `/ws`를 한 포트에서. 처음 조각.
//! - [`memory`] 메모리 안 통로(시험).
//! - Tauri 앱 안 통신 — 짓지 않았다. 이 트레이트를 그대로 맞춰 더한다(언제 할지는 docs/ARCHITECTURE.md 8절).

pub mod memory;
pub mod ws;

use serde_json::Value;

/// 통로의 엔진 쪽 끝. 메시지는 docs/ARCHITECTURE.md 4절의 JSON 모양(`t`가 갈래).
pub trait Link {
    /// 뷰가 보낸 메시지를 온 차례대로 모두 꺼낸다(막지 않는다 — 없으면 빈 목록).
    fn recv(&mut self) -> Vec<Value>;
    /// 뷰에게 보낸다(붙은 뷰가 여럿이면 모두에게, 없으면 버린다 — 새로 붙는 뷰는 `hello`로 `full`을 받는다).
    fn send(&mut self, msg: &Value);
}
