// 세계 시계 — 세계에 시계는 하나(PROGRESSION.md §4). 하루는 data/progress.json clock.slots의 칸(오전 · 오후 · 저녁 · 밤).
// 데이터: 날(day, 1부터) · 칸(slot, 0부터). 소유자는 이 모듈 — 다른 모듈은 아래 함수로만 읽고 바꾼다.
// 칸이 넘어갈 때 들어온 의뢰의 기한을 줄이는 일은 의뢰 모듈이 한다(시계는 넘어간 날 수만 알린다).
export function createClock() { return { day: 1, slot: 0 }; }
/** 지금까지 흐른 칸 수(0부터) */
export const nowOf = (C, k) => (k.day - 1) * C.PROG.SLOTS.length + k.slot;
/** n칸 넘긴다. 넘어간 날 수를 돌려준다 */
export function advance(C, k, n) {
  const S = C.PROG.SLOTS.length; let days = 0;
  for (let i = 0; i < n; i++) { k.slot++; if (k.slot >= S) { k.slot = 0; k.day++; days++; } }
  return days;
}
export const clockView = (C, k) => ({ day: k.day, slot: k.slot, name: C.PROG.SLOTS[k.slot] });
