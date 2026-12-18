// 사건 — 엔진 안에서 생긴 순간의 일(피해 · 폭발 · 블록 부서짐 · 알림 …). 뷰가 받아 파티클 · 소리 · 숫자로 바꾼다.
// 사건에는 생긴 틱 번호를 단다. 내보낸 뒤 비운다(take).
export function createEvents() { return { list: [], tick: 0 }; }
/** 사건 하나: t는 종류 이름, 나머지는 그 종류의 값 */
export function emit(E, t, data) { E.list.push({ t, tick: E.tick, ...(data || {}) }); }
export function setTick(E, tick) { E.tick = tick; }
export function take(E) { const l = E.list; E.list = []; return l; }
