// 장소 — 지도 위의 마을 · 상점 마을 · 학교(PROGRESSION.md §3 · §9.1). 데이터: 열린 장소. 한 번 열리면 계속 열려 있다.
// 이동 칸 = ceil(지도 거리 / progress.travel.per_slot).
export function createPlaces(C) { return { open: {} }; }
/** 조건을 다시 보고 새로 열린 장소 id 목록을 돌려준다. env: {fame, infamy, tut} */
export function refreshOpen(C, PL, env) {
  const out = [];
  for (const id of C.PROG.PLACE_ORDER) if (!PL.open[id] && C.PROG.PLACES[id].open(env)) { PL.open[id] = true; out.push(id); }
  return out;
}
export const isOpen = (PL, id) => !!PL.open[id];
export function travelSlots(C, from, to) {
  if (from === to) return 0;
  const a = C.PROG.PLACES[from].pos, b = C.PROG.PLACES[to].pos;
  return Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / C.PROG.TRAVEL));
}
