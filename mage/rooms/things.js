// 방에만 있는 물건들. 방(list.js)과 처음 기억을 겪게 하는 도구(tools/raise.mjs rooms)가 함께 읽는다. 겪은 것과 방에 놓인 것이 같은 물건이게
import matter from '../engine/0-land/matter.json' with { type: 'json' };
import { load } from '../engine/0-land/load.js';
import { tub } from '../engine/test/kit.js';
const BROOK = load('brook'),
  RIVER = load('river'),
  copy = (o) => structuredClone(o);
export const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  rod = (mat, a, b, r) => ({ mat, parts: [{ rod: [a, b], r }] });
/* 본디의 빛깔은 보면 안다. 땅 자료를 꺼낼 때(load.js)와 같다 */ export const seen = (kinds) => Object.fromEntries(Object.entries(kinds).map(([k, K]) => ((hue) => [k, { ...K, ...(hue && !K.hue ? { hue } : {}) }])(matter.kinds[k]?.hue ?? matter.mats[K.mat]?.hue)));
const R = 0.3,
  ball = { ...copy(BROOK.known.kinds.돌), parts: [{ rod: [[-0.2, R, 0], [0.2, R, 0]], r: R }] },
  reed = BROOK.known.kinds.억새;
export const THINGS = seen({
  판자: box('나무', [1, 0.01, 0.15]),
  말뚝: rod('나무', [0, -0.8, 0], [0, 1, 0], 0.06),
  돌짐: box('돌', [0.2, 0.15, 0.2]),
  다리널: box('나무', [1.4, 0.015, 0.3]),
  버팀: rod('나무', [0, -0.6, 0], [0, 1.6, 0], 0.1),
  얕은기둥: rod('나무', [0, -0.05, 0], [0, 2, 0], 0.07),
  긴보: rod('나무', [-1.2, 0.05, 0], [1.2, 0.05, 0], 0.05),
  판돌: box('돌', [0.8, 0.15, 0.8]),
  돌판: box('돌', [0.5, 0.05, 0.95]),
  깔개: { mat: '마른풀', parts: [{ block: [0, 0.1, 0], h: [0.6, 0.1, 0.6], fill: 0.3 }] },
  솥: copy(RIVER.known.kinds.솥),
  가지: { mat: '나무', use: ['땐다'], parts: [{ rod: [[0, 0.08, -0.36], [0, 0.08, 0.36]], r: 0.08 }], fill: 0.185 },
  짚단: { mat: '마른풀', parts: [{ block: [0, 0.1, 0], h: [0.3, 0.1, 0.2], fill: 0.4 }] },
  통널: { mat: '나무', parts: [{ block: [0, 0.25, 0], h: [0.3, 0.25, 0.6] }], fill: 0.2 },
  주먹돌: box('돌', [0.07, 0.07, 0.07]),
  큰토막: box('나무', [0.2, 0.2, 0.2]),
  돌덩이: box('돌', [0.18, 0.15, 0.18]),
  넓은널: box('나무', [0.4, 0.03, 0.3]),
  빈통: { mat: '나무', holds: 40, opens: 1, parts: tub([0.2, 0.2, 0.2], 0.015) },
  물: { mat: '물', flows: 1, vol: 0.001 },
  구르는돌: ball,
  구르는짚: { ...copy(ball), mat: '마른풀', fill: 0.4, see: reed.see, hue: reed.hue },
});
export const TRUTH = { 솥: copy(RIVER.truth.kinds.솥), 가지: { rub: 0.6 }, 짚단: { rub: 0.5, air: 0.05 } };
/* 겪을 때의 땅: 시내 마을의 하늘과 물성에 방의 물건을 더한 것 */ export const roomland = () => ({ known: { ...BROOK.known, kinds: { ...BROOK.known.kinds, ...THINGS } }, truth: { ...BROOK.truth, kinds: { ...BROOK.truth.kinds, ...TRUTH } } });
