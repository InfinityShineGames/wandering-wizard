// 의뢰 — 들어온 의뢰 · 진행 중인 의뢰 · 끝낸 수(PROGRESSION.md §3.3 · §3.4). 의뢰 목록 자체는 개발자 데이터(data/requests.json).
//   들어옴: 장소가 열려 있고 조건이 맞으면 들어온다. wait 날 동안 기다려 주고, 그 뒤엔 사라진다(세계 시계 — ⑦-4b C).
//   받기: 그 마을에 있어야 받는다. 받은 날부터 days 날이 기한이다.
export function createRequests() { return { incoming: [], active: null, done: {} }; }
/** 들어온 의뢰를 다시 본다. day: 오늘, envOf(id): 그 의뢰의 조건이 읽는 값, open(place): 장소가 열렸나 */
export function refreshRequests(C, R, day, envOf, open) {
  R.incoming = R.incoming.filter((x) => x.until >= day);
  for (const id of C.PROG.REQUEST_ORDER) {
    const Q = C.PROG.REQUESTS[id];
    if (R.active && R.active.id === id) continue;
    if (R.incoming.some((x) => x.id === id)) continue;
    if (R.done[id] && !Q.repeat) continue;
    if (R.gone && R.gone[id] === day) continue; // 오늘 사라진 의뢰는 다음 날부터 다시 들어온다
    if (!open(Q.place) || !Q.cond(envOf(id))) continue;
    R.incoming.push({ id, until: day + Q.wait - 1 });
  }
}
export function expire(R, day) {
  for (const x of R.incoming) if (x.until < day) { R.gone = R.gone || {}; R.gone[x.id] = day; }
  R.incoming = R.incoming.filter((x) => x.until >= day);
}
export const incomingAt = (C, R, place) => R.incoming.filter((x) => C.PROG.REQUESTS[x.id].place === place);
/** 받는다. 받을 수 없으면 false */
export function accept(C, R, id, day) {
  if (R.active) return false;
  const i = R.incoming.findIndex((x) => x.id === id); if (i < 0) return false;
  R.incoming.splice(i, 1); R.active = { id, start: day, deadline: day + C.PROG.REQUESTS[id].days - 1 };
  return true;
}
/** 끝낸다(결과 이름). 끝낸 의뢰를 돌려준다 */
export function finish(C, R, result) {
  const a = R.active; if (!a) return null;
  R.active = null; if (C.PROG.RESULTS[result].ok) R.done[a.id] = (R.done[a.id] || 0) + 1;
  return C.PROG.REQUESTS[a.id];
}
export const requestsView = (C, R) => ({ incoming: R.incoming.map((x) => ({ ...x })), active: R.active ? { ...R.active } : null, done: { ...R.done } });
