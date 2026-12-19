// 상태 — 불탐(data/rules.json status.burn_every초마다 틱 피해) · 취약(시간이 다하면 풀림). 느림은 개체의 slow(틱마다 줄어듦, actors.resetIntent).
// 나중에 일어날 일(메아리 폭발 등)도 여기서 시간을 센다.
import { hurt } from './hit.js';

export function createLater() { return []; }
/** 늦은 일은 데이터 꼴(종류 · 값)로 둔다 — 판 안 저장에 담기게(docs/SAVE.md). 종류의 일은 그 규칙 모듈이 등록한다 */
const JOBS = {};
export function laterJob(kind, fn) { JOBS[kind] = fn; }
export function later(G, t, kind, a) { G.later.push({ t, kind, a }); }
export function stepStatus(G, dt) {
  const every = G.C.RULES.status.burn_every;
  for (const e of G.A.list) {
    if (e.dead || !e.st) continue; const st = e.st;
    if (st.vuln > 0) st.vuln -= dt;
    if (st.burn > 0) { st.burn -= dt; st.bt = (st.bt || 0) - dt; if (st.bt <= 0) { st.bt = every; hurt(G, e, st.dps * every, G.player, 0, 0, { kind: 'burn', tick: true }); } }
  }
  const L = G.later;
  if (L.length) for (let i = L.length - 1; i >= 0; i--) { const x = L[i]; x.t -= dt; if (x.t <= 0) { L.splice(i, 1); JOBS[x.kind](G, x.a); } }
}
/** 저장: 늦은 일 목록(이미 데이터 꼴) */
export const saveLater = (L) => JSON.parse(JSON.stringify(L));
export const loadLater = (s) => JSON.parse(JSON.stringify(s));
