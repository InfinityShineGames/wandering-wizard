//! 메모리 통로 — 같은 프로그램 안의 두 끝(시험용). JS `host/link.js`의 `memoryLink`처럼, 보내면 사본이 건너가고 받는 쪽이 꺼낼 때까지 쌓인다.

use super::Link;
use serde_json::Value;
use std::sync::mpsc::{channel, Receiver, Sender};

/// 한쪽 끝 — 엔진 쪽이든 뷰 쪽이든 모양이 같다.
#[derive(Debug)]
pub struct MemoryEnd {
    /// 맞은편으로 보내는 줄.
    tx: Sender<Value>,
    /// 맞은편에서 온 줄.
    rx: Receiver<Value>,
}

/// 이어진 두 끝 — (엔진 쪽, 뷰 쪽).
pub fn memory_link() -> (MemoryEnd, MemoryEnd) {
    let (a_tx, a_rx) = channel();
    let (b_tx, b_rx) = channel();
    (MemoryEnd { tx: a_tx, rx: b_rx }, MemoryEnd { tx: b_tx, rx: a_rx })
}

impl Link for MemoryEnd {
    fn recv(&mut self) -> Vec<Value> {
        self.rx.try_iter().collect()
    }

    fn send(&mut self, msg: &Value) {
        // 맞은편이 사라졌으면 버린다(뷰가 없을 때와 같다).
        let _ = self.tx.send(msg.clone());
    }
}

#[cfg(test)]
mod tests {
    //! 두 끝이 서로 건넨다.
    use super::{memory_link, Link};
    use serde_json::json;

    /// 보낸 차례대로 맞은편에서 꺼낸다.
    #[test]
    fn crosses_in_order() {
        let (mut e, mut v) = memory_link();
        v.send(&json!({"t": "command", "cmd": "hello"}));
        v.send(&json!({"t": "control"}));
        let got = e.recv();
        assert_eq!(got.len(), 2);
        assert_eq!(got[0]["cmd"], "hello");
        e.send(&json!({"t": "full"}));
        assert_eq!(v.recv()[0]["t"], "full");
        assert!(e.recv().is_empty());
    }
}
