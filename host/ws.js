// 웹소켓 통로(뷰 쪽 끝) — Rust 게임 프로그램(crates/4-server)의 `/ws`에 붙는다(docs/ARCHITECTURE.md 1-4).
// 뷰에게는 메모리 통로(host/link.js)의 viewEnd와 같은 꼴 { send(msg), onMessage(fn) }을 내놓는다. 메시지 하나 = JSON 글 프레임 하나.
// 붙기 전 · 끊긴 동안: command는 쌓아 두었다가 붙으면 보내고, control(프레임마다의 조작 상태)은 버린다(다음 프레임이 새로 보낸다).
// 끊기면 1초 뒤 다시 붙고, 다시 붙으면 hello를 보내 full을 새로 받는다(서버가 다시 떴을 때 뷰가 처음부터 맞춘다).
const RETRY_MS = 1000; // 틀(통로 장치): 끊기면 1초 뒤 다시 붙는다
export function wsLink(url) {
  const handlers = [], held = [], out = [];
  let ws = null, open = false, opened = false;
  const deliver = (m) => { if (handlers.length) handlers.forEach((h) => h(m)); else held.push(m); };
  const connect = () => {
    ws = new WebSocket(url);
    ws.onopen = () => {
      open = true;
      if (opened) ws.send(JSON.stringify({ t: 'command', cmd: 'hello' }));
      opened = true;
      out.splice(0).forEach((s) => ws.send(s));
    };
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } deliver(m); };
    ws.onclose = () => { open = false; setTimeout(connect, RETRY_MS); };
  };
  connect();
  return {
    send(msg) { const s = JSON.stringify(msg); if (open) ws.send(s); else if (msg.t === 'command') out.push(s); },
    onMessage(fn) { handlers.push(fn); held.splice(0).forEach((m) => fn(m)); },
  };
}
