// 통로 — 엔진 쪽 진입점과 뷰가 「메시지 보내기 / 받기」만 쓰게 하는 한 겹(docs/ARCHITECTURE.md 1-4).
// 1단계 조각: 메모리 통로(같은 페이지). 메시지는 JSON으로 복사해 넘긴다 — 두 쪽이 같은 객체를 만질 길이 없게.
// 나중 조각: 웹소켓(Termux) · Tauri 앱 안 통신. 모양은 같다: { send(msg), onMessage(fn) }.
export function memoryLink() {
  const side = () => ({ handlers: [], held: [] });
  const A = side(), B = side();
  const end = (self, other) => ({
    send(msg) {
      const copy = JSON.parse(JSON.stringify(msg));
      queueMicrotask(() => { if (other.handlers.length) other.handlers.forEach((h) => h(copy)); else other.held.push(copy); });
    },
    onMessage(fn) { self.handlers.push(fn); const h = self.held.splice(0); h.forEach((m) => fn(m)); },
  });
  return { engineEnd: end(A, B), viewEnd: end(B, A) };
}
