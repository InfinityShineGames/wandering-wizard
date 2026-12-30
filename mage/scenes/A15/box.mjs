// A15: 함에 담긴 달걀과 맨 달걀이 돌판에 떨어져 깨지는 높이. node scenes/A15/box.mjs
import { world, man, rest } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
import { load } from '../../engine/0-land/load.js';
const L = load('river'), slab = { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.8, 0.15, 0.8] }] };
const by = (kind, h, on = '판돌') => {
  const box = kind === '함';
  const w = world([man(1, [-3, 0, 0])], [{ kind: on, at: { p: [0, 0, 0] } }, ...(box ? [{ kind: '함', at: { p: [3, 0, 0] } }, { kind: '달걀', at: { in: 1 } }] : [{ kind: '달걀', at: { p: [3, 0, 0] } }])], { 1: [[rest(99)]] }, { more: { ...more, kinds: { ...more.kinds, 판돌: slab, 짚: { mat: '마른풀', parts: [{ block: [0, 0.15, 0], h: [0.8, 0.15, 0.8] }], fill: 0.3 }, 달걀: L.known.kinds.달걀 }, mats: { ...more.mats, ...L.truth.mats }, truth: { ...more.truth, 달걀: L.truth.kinds.달걀 } } });
  const o = w.T.all().find((x) => x.kind === kind), t = w.own.time.read.now();
  w.bench.sub.submit([['things.move', o.k, o.n, o.at, { way: [[0, h + 0.3, 0]], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]);
  w.run(6);
  return w.T.all().some((x) => x.kind === '달걀' && x.marks?.broken) ? '깨짐' : '성함';
};
for (const on of ['판돌', '짚']) for (const k of ['달걀', '함']) console.log(on, k === '함' ? '함 속의 달걀' : '맨 달걀', [0.002, 0.005, 0.01, 0.02, 0.03, 0.05, 0.1, 0.3, 1, 2, 4].map((h) => h + 'm ' + by(k, h, on)).join(' · '));
