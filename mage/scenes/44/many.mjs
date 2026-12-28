import { L, place, live, watch } from './lib.mjs';
const W = process.argv[2], S = L.spots(+(process.argv[3] ?? 0)), D = +(process.argv[4] ?? 3);
const C = {
  // 먹을 것이 넉넉할 때 사흘
  plenty: () => place(S, { raw: 24 }),
  // 구운 것이 넉넉할 때(하루 네 개꼴)
  rich: () => place(S, { cooked: 16, raw: 6 }),
  // 먹을 것이 하루치뿐
  out: () => place(S, { raw: 1 }),
  // 물이 60m 밖: 땅 140m
  far: () => place({ ...S, x0: 60, side: 1, z0: 0 }, { raw: 24, half: 70 }),
  // 다니는 데로 물가를 안다
  farknown: () => place({ ...S, x0: 60, side: 1, z0: 0 }, { raw: 24, half: 70, known: { places: [{ p: [58, 0, 0], r: 3 }] } }),
  rain: () => place(S, { raw: 24, sky: '비' }),
  two: () => place({ ...S, bed2: [S.bed[0] + 1.5, S.bed[1]] }, { raw: 40, two: 1 }),
};
const w = C[W](); if (process.argv[5]) watch(w, 86400 * D, 30, 1, +process.argv[5]); else { console.log(W, S.x0.toFixed(1)); live(w, 24 * D, W === 'two' ? [1, 2] : [1]); }
