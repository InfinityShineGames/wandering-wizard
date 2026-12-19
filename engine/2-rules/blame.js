// 누가 해쳤나(PROGRESSION.md §3.2 악명) — 마법사 손으로 부서진 집 · 쓰러진 사람을 싸움마다 센다.
//   세는 곳: 화염구 · 대지 부수기가 블록을 부술 때(blameBlock), 마법사 피해(불탐 틱 포함)로 사람이 쓰러질 때(blamePerson).
//   싸움이 끝나면 3-run이 이 수를 평판(악명) · 마을 신뢰도의 일로 넘긴다. 데이터의 소유자는 이 모듈(G.blame).
import { houseOf } from '../1-world/grid.js';

export function createBlame() { return { houses: [], people: 0 }; }
/** 마법사가 칸 k의 블록(재질 mat)을 부쉈다: 집이면 그 집을 한 번만 센다 */
export function blameBlock(G, k, mat) {
  const B = G.blame; if (!B || !G.world || G.world.kind === 'den') return;
  const n = houseOf(G.C.WORLD.houses, k); if (n < 0 || G.C.WORLD.houses[n].mat !== mat || B.houses.includes(n)) return;
  B.houses.push(n);
}
/** 마법사 피해로 사람이 쓰러졌다 */
export function blamePerson(G) { if (G.blame) G.blame.people++; }
export const saveBlame = (B) => (B ? { houses: [...B.houses], people: B.people } : null);
export const loadBlame = (s) => (s ? { houses: [...s.houses], people: s.people } : createBlame());
