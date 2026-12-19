// 유물 줄 — 이번 판 동안 가진 유물(최대 RELIC_SLOTS칸). 모든 마법 피해에 왼쪽 칸부터 더하기 · 곱하기를 차례로 적용한다.
import { emit } from '../0-base/events.js';

export function createRelics() { return { list: [] }; }
export const relicIds = (RL) => RL.list;
export const hasFlag = (C, RL, f) => RL.list.some((id) => C.RELICS[id].flag === f);
/** 가진 유물 가운데 식이 이름 n을 읽는 것이 있나(예: 쌓은 돌 수를 셀지) */
export const relicsRead = (C, RL, n) => RL.list.some((id) => C.RELICS[id].reads.has(n));
/** 피해 v에 유물을 차례로 적용한다. 걸린 유물마다 relic 사건(빌드 판 번쩍임) */
export function applyRelics(C, RL, E, v, ctx) {
  for (const id of RL.list) {
    const R = C.RELICS[id], m = R.mod && R.mod(ctx); if (!m) continue;
    if (m.add) v += m.add; if (m.mul) v *= m.mul;
    emit(E, 'relic', m.add ? { id, add: m.add } : { id, mul: m.mul });
  }
  return v;
}
/** 유물을 받는다. slot이 있으면 그 칸의 유물과 바꾼다. api: 유물이 얻고 잃을 때 부르는 규칙 함수들 */
export function giveRelic(C, RL, id, slot, api) {
  if (slot != null) { const old = RL.list[slot]; RL.list[slot] = id; const f = C.RELICS[old].onRemove; if (f) f(api); } else RL.list.push(id);
  const f = C.RELICS[id].onAcquire; if (f) f(api);
}
export function moveRelic(RL, i, j) { if (i < 0 || j < 0 || i >= RL.list.length || j >= RL.list.length) return false; [RL.list[i], RL.list[j]] = [RL.list[j], RL.list[i]]; return true; }
/** i번 칸 유물을 판다. 판 값(data/rules.json shop.relic_sell)을 돌려준다 */
export function sellRelic(C, RL, i, api) { const id = RL.list[i]; if (!id) return 0; RL.list.splice(i, 1); const f = C.RELICS[id].onRemove; if (f) f(api); return C.RULES.shop.relic_sell({ price: C.RELICS[id].price }); }
/** 웨이브가 끝날 때 유물이 주는 금화 목록 */
export function waveEndGold(C, RL, ctx) { const out = []; for (const id of RL.list) { const f = C.RELICS[id].onWaveEnd; if (f) { const g = f(ctx); if (g) out.push(g); } } return out; }
/** 저장: 가진 유물 id 목록 */
export const saveRelics = (RL) => ({ list: [...RL.list] });
export const loadRelics = (s) => ({ list: [...s.list] });
