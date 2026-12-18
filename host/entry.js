// 페이지의 진입 — 어느 엔진 · 통로를 쓸지 주소로 고르고, 뷰에게 window.__wwLink(통로의 뷰 쪽 끝을 주는 약속)를 건넨다.
//   기본: 같은 페이지 안의 JS 엔진 + 메모리 통로(host/page.js) — 아티팩트 · python 정적 서버에서도 돈다.
//   ?engine=rust: Rust 게임 프로그램(sh run.sh rust)의 웹소켓 통로(host/ws.js) — 같은 주소의 /ws. JS 엔진은 읽지 않는다.
const q = new URLSearchParams(location.search);
window.__wwLink = q.get('engine') === 'rust'
  ? import('./ws.js').then((m) => m.wsLink(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`))
  : import('./page.js').then((m) => m.boot());
