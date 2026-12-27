// 유적 — 배치와 조각만 적는다. 정답은 적지 않는다: 문이 열렸는지는 세계가 정한다.
const pad = (x, z, need = 9) => ({ kind: 'pad', mat: 'metal', x, z, r: 0.45, h: 0.22, need }); // need: 이만큼 전기를 띠어야 켜진다
const pillar = (x, z, h = 2.3) => ({ kind: 'pillar', mat: 'stone', x, z, r: 0.5, h });
const basin = (x, z) => ({ ...pad(x, z, 100), basin: true, W: 1 }); // 물이 고인 받침
const row = (z, xs, h) => xs.map((x) => pillar(x, z, h));
const brazier = (x, z, o = {}) => ({ kind: 'brazier', mat: 'wood', x, z, r: 0.42, h: 0.5, eternal: true, goal: 'fire', ...o });
const fire = (x, z) => brazier(x, z, { goal: null, burning: true, T: 240 });
const cup = (x, z) => ({ ...pad(x, z), goal: 'wet' }); // 마른 물받이: 적셔야 켜진다
const pond = (x, z, r) => ({ kind: 'pond', mat: 'water', x, z, r, h: 0.1, W: 1, T: 12, bulk: 14, goal: 'ice' }); // 물이 많아 한 점만 차가워서는 얼지 않는다. 겉이 덮여야 언다
const slit = (z) => row(z, [-4.45, -3.6, -2.7, -1.79, -0.88, 0.88, 1.79, 2.7, 3.6, 4.45], 1.4).map((o) => ({ ...o, wall: true })); // 가운데만 좁게 트인 담
export const HALL = { x: 4.6, z0: -6.7, z1: 6.2 };
const base = { ruin: true, player: { x: 1.5, z: 4.4 }, look: { x: 0, z: -1.1 }, gen: { x: 0, z: 3.4 } };
// slots: 줄마다 「하는 일」 자리 수. when · acts: 이 발생기에 있는 조각.
export const RUINS = {
  ruin1: { ...base, core: 'ice', aim: { x: 0, z: -2.4, ty: 0.9 }, slots: [1, 1], when: [{ when: 'hit' }, { when: 'melt' }], acts: ['heat', 'cold', 'volt'],
    things: [pillar(0, -2.9), pad(-1.15, -1.9), pad(1.15, -1.9)], exit: [[1.9, -0.4], [1.9, -4], [0, -5.2], [0, -8.2]] },
  ruin2: { ...base, core: 'ice', aim: { x: 0, z: -0.9, ty: 0.6, arc: 0.15 }, slots: [1, 1, 1], when: [{ when: 'cast' }, { when: 'dist', n: 2 }, { when: 'hit' }, { when: 'boil' }], acts: ['heat', 'heat', 'cold', 'volt'],
    things: [...row(-0.9, [-2.7, -1.8, -0.9, 0, 0.9, 1.8, 2.7], 0.95), pad(-0.8, -2.2), pad(0.8, -2.2)], exit: [[3.75, 1], [3.75, -2.2], [0, -4.9], [0, -8.2]] },
  ruin3: { ...base, core: 'spark', aim: { x: 0, z: -2.6, ty: 0.9 }, slots: [2, 1], when: [{ when: 'cast' }, { when: 'hit' }, { when: 'sWet' }], acts: ['heat', 'volt', 'split', 'seek'],
    things: [pillar(0, -2.7, 1.5), basin(-3, -2.3), basin(3, -3), basin(0, -4.5)], exit: [[1.5, 0.5], [1.7, -4.4], [0, -5.7], [0, -8.2]] },
  // 던지는 것을 특성으로 이루는 발생기. core가 없고 forge에 특성 자리 수를 적는다.
  ruin4: { ...base, forge: 2, aim: { x: 0, z: -2.9, ty: 0.45 }, slots: [], when: [], acts: ['hot', 'cold', 'bind', 'spread'],
    things: [...slit(-0.5), brazier(0, -3)], exit: [[0, 1.6], [0, -1.9], [1.3, -3], [0, -4.8], [0, -8.2]] },
  ruin5: { ...base, forge: 2, aim: { x: 0, z: -2.9, ty: 0.45 }, slots: [1], when: [{ when: 'dist', n: 2 }, { when: 'dist', n: 5 }, { when: 'hit' }], acts: ['hot', 'cold', 'bind', 'spread'],
    things: [...slit(-0.5), brazier(0, -3), brazier(-1.7, -3.4), brazier(1.7, -3.4)], exit: [[0, 1.6], [0, -1.9], [0.85, -3.2], [0, -4.8], [0, -8.2]] },
  ruin6: { ...base, forge: 1, aim: { x: 0, z: -3.2, ty: 0.45 }, slots: [1, 1], when: [{ when: 'cast' }, { when: 'dist', n: 2 }, { when: 'hit' }], acts: ['cold', 'bind', 'spread', 'spread'],
    things: [fire(0, 1.7), ...slit(-1), brazier(0, -3.3), brazier(-1.7, -3.7), brazier(1.7, -3.7)], exit: [[1, 1.7], [0, 0.4], [0, -2.2], [0.85, -3.5], [0, -5], [0, -8.2]] },
  // 통째 조각(얼음구)과 특성 조각이 함께 있는 발생기. seen: 통째 조각의 속이 보인다.
  ruin7: { ...base, forge: 1, aim: { x: 0, z: -2.8, ty: 0.25, arc: 0.12 }, slots: [1], when: [{ when: 'cast' }, { when: 'hit' }], acts: ['ice', 'wet', 'hot', 'cold'],
    things: [...slit(-0.5), cup(0, -3), cup(-1.5, -3.3), cup(1.5, -3.3)], exit: [[0, 1.6], [0, -1.9], [0.75, -3.1], [0, -4.8], [0, -8.2]] },
  ruin8: { ...base, wide: true, seen: true, forge: 3, aim: { x: 0, z: -2, ty: 0.2, arc: 0.4 }, slots: [], when: [], acts: ['ice', 'wet', 'cold', 'bind', 'spread'],
    things: [fire(0, 1.7), pond(0, -2.2, 2.5)], exit: [[1.1, 1.6], [0, 0.6], [0, -5], [0, -8.2]] },
  ruin9: { ...base, wide: true, seen: true, forge: 1, aim: { x: 0, z: -3.4, ty: 0.1, arc: 0.12 }, slots: [1], when: [{ when: 'dist', n: 2 }, { when: 'hit' }], acts: ['ice', 'wet', 'cold', 'spread'],
    things: [...slit(-0.3), pond(0, -3.7, 2.1)], exit: [[0, 1.6], [0, -1.2], [0, -5.9], [0, -8.2]] },
};
export const lineOf = (R, w, acts) => ({ when: R.when[w].when, ...(R.when[w].n ? { n: R.when[w].n } : {}), acts });
