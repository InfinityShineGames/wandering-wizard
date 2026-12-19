// 평판 — 명성 · 악명 게이지 둘(PROGRESSION.md §3.2). 명성은 지켜 낸 것, 악명은 마법사 손으로 해친 것을 센다.
// 일이 생기면 수치를 바로 더하고 뺀다(사건으로 기억하기는 다음 확장 — 그때도 이 포트 안쪽만 바꾼다).
// 0 밑으로는 내려가지 않는다 [C — 수치 맞출 때 확인].
export function createRep() { return { fame: 0, infamy: 0 }; }
function add(rep, d, n) { rep.fame = Math.max(0, rep.fame + d.fame * n); rep.infamy = Math.max(0, rep.infamy + d.infamy * n); }
/** 일 하나(data/progress.json rep의 이름 — villager_saved · house_burned · wall_broken · person_down · abandon) */
export function repEvent(C, rep, kind, n = 1) { const d = C.PROG.REP[kind]; if (!d) throw new Error(`모르는 평판 일: ${kind}`); add(rep, d, n); }
/** 의뢰 결과 하나(progress.results의 이름) */
export function repResult(C, rep, result) { add(rep, C.PROG.RESULTS[result], 1); }
export const repView = (rep) => ({ fame: rep.fame, infamy: rep.infamy });
