// 일정 — 의뢰 하루의 칸마다 마법사 슬롯 · 마을 슬롯에 넣은 일(PROGRESSION.md §4 · §6). 소유자는 이 모듈.
// 칸마다 마법사 슬롯과 마을 슬롯이 하나씩 [C읽음]. 일은 slots(wiz · town · both)와 span(칸 수)을 가진다.
export function createSchedule(C) { return { cells: [], busyWiz: 0, busyTown: 0 }; }
/** 지금 칸(now — 세계 시계의 흐른 칸)부터 넣은 일. cells[now] = {wiz, town} */
const cell = (P, i) => (P.cells[i] = P.cells[i] || { wiz: null, town: null });
export const planned = (P, i) => (P.cells[i] ? { ...P.cells[i] } : { wiz: null, town: null });
/** 일을 넣는다. 넣을 수 없으면 까닭(글자), 넣었으면 null */
export function assign(C, P, now, at, id) {
  const A = C.PROG.ACTIONS[id]; if (!A) return 'no_action';
  if (at < now) return 'past';
  const need = A.slots === 'both' ? ['wiz', 'town'] : [A.slots];
  for (let i = at; i < at + A.span; i++) for (const w of need) if (cell(P, i)[w]) return 'busy';
  for (let i = at; i < at + A.span; i++) { const x = { id, first: i === at }; for (const w of need) cell(P, i)[w] = x; } // 둘 다 쓰는 일은 한 칸의 두 슬롯이 같은 객체
  return null;
}
export function unassign(C, P, now, at, who) {
  if (!Number.isInteger(at) || at < now || !['wiz', 'town'].includes(who)) return false;
  const c = P.cells[at]; if (!c || !c[who]) return false;
  const id = c[who].id, A = C.PROG.ACTIONS[id], need = A.slots === 'both' ? ['wiz', 'town'] : [A.slots];
  let s = at; while (s > 0 && P.cells[s - 1] && P.cells[s - 1][who] && P.cells[s - 1][who].id === id && !P.cells[s][who].first) s--;
  if (s < now || !P.cells[s][who].first) return false;
  for (let i = s; i < s + A.span; i++) for (const w of need) if (P.cells[i] && P.cells[i][w] && P.cells[i][w].id === id) P.cells[i][w] = null;
  return A.cost;
}
/** 마법사가 이 칸에 마을 밖에 있나(마을 밖에서 하는 일 — 탐색 · 원흉 치기) */
export const AWAY = ['scout', 'strike_root', 'raze'];
export const wizAway = (C, P, i) => { const c = P.cells[i]; return !!(c && c.wiz && C.PROG.ACTIONS[c.wiz.id].effect.some((e) => AWAY.includes(e.kind))); };
export const scheduleView = (P, from, n) => Array.from({ length: n }, (_, k) => planned(P, from + k));
