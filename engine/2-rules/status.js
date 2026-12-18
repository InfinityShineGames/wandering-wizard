// 상태 — 불탐(data/rules.json status.burn_every초마다 틱 피해) · 취약(시간이 다하면 풀림). 느림은 개체의 slow(틱마다 줄어듦, actors.resetIntent).
// 나중에 일어날 일(메아리 폭발 등)도 여기서 시간을 센다.
import { hurt } from './hit.js';

export function createLater() { return []; }
export function later(G, t, fn) { G.later.push({ t, fn }); }
export function stepStatus(G, dt) {
  const every = G.C.RULES.status.burn_every;
  for (const e of G.A.list) {
    if (e.dead || !e.st) continue; const st = e.st;
    if (st.vuln > 0) st.vuln -= dt;
    if (st.burn > 0) { st.burn -= dt; st.bt = (st.bt || 0) - dt; if (st.bt <= 0) { st.bt = every; hurt(G, e, st.dps * every, G.player, 0, 0, { kind: 'burn', tick: true }); } }
  }
  const L = G.later;
  if (L.length) for (let i = L.length - 1; i >= 0; i--) { const x = L[i]; x.t -= dt; if (x.t <= 0) { L.splice(i, 1); x.fn(); } }
}
