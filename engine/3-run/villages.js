// 마을 — 마을마다 신뢰도 · 키운 것 · 피해 · 이번 의뢰의 예산(PROGRESSION.md §3.5 · §6). 소유자는 이 모듈.
//   신뢰도: 그 마을에서 한 일만 센다(명성 · 악명과 따로 — ⑦-3 A). 예산은 신뢰도의 식(data/progress.json budget).
//   키운 것: 의뢰를 넘어 남는다(목책 wall · 훈련된 사람 folk · 파수꾼 watch …).
//   피해: 지금은 A — 의뢰 중에만 남고, 의뢰가 끝나면 지운다. B · C로 넓힐 때 endRequest의 규칙만 바꾼다.
export function createVillages(C) {
  const V = {};
  for (const id of C.PROG.PLACE_ORDER) if (C.PROG.PLACES[id].kind === 'village') V[id] = { trust: 0, grown: {}, damage: {}, budget: 0 };
  return V;
}
const vil = (V, id) => { const v = V[id]; if (!v) throw new Error(`마을이 아님: ${id}`); return v; };
export const trustOf = (V, id) => (V[id] ? V[id].trust : 0);
export function addTrust(V, id, n) { const v = vil(V, id); v.trust = Math.max(0, v.trust + n); }
/** 의뢰를 받을 때: 이번 의뢰의 마을 예산을 신뢰도로 정한다 */
export function startRequest(C, V, id) { const v = vil(V, id); v.budget = Math.floor(C.PROG.budget(v.trust)); v.damage = {}; }
export function refundBudget(V, id, n) { vil(V, id).budget += n; }
export function spendBudget(V, id, n) { const v = vil(V, id); if (v.budget < n) return false; v.budget -= n; return true; }
export function grow(V, id, key, n) { const v = vil(V, id); v.grown[key] = (v.grown[key] || 0) + n; }
export function hurtVillage(V, id, key, n) { const v = vil(V, id); v.damage[key] = (v.damage[key] || 0) + n; }
/** 의뢰가 끝날 때: 피해 A — 지운다 */
export function endRequest(C, V, id) { const v = vil(V, id); v.damage = {}; v.budget = 0; }
export const villageView = (V, id) => { const v = vil(V, id); return { trust: v.trust, grown: { ...v.grown }, damage: { ...v.damage }, budget: v.budget }; };
