// 검토 76. 양옆에 불이 선 사이를 지나간다: 가는 길의 다섯 점(0.1 0.3 0.5 0.7 0.9)만 보고 고루 나누므로, 불이 길의 어디에 있나와 길을 몇 토막으로 떼나에 따라 데는 만큼이 달라지나. node scenes/76/pass.mjs
import { scene } from '../../engine/test/kit4.js';
import { man, rest } from '../../engine/test/kit.js';
const go = (pace, ...path) => ({ act: { do: 'go', path, pace } });
const run = (off, cuts, pace = 0.1, z = 0.45) => {
  const X = Array.from({ length: cuts }, (_, i) => -5 + (10 * (i + 1)) / cuts), w = scene(Array.from({ length: 24 }, (_, i) => ({ kind: '토막', at: { p: [off - 0.45 + 0.3 * (i % 4), 0.2 * Math.floor(i / 8), i % 8 < 4 ? z : -z] } })), { sky: '맑음', light: Array.from({ length: 24 }, (_, i) => i).map((i) => ['토막', i]), more: { kinds: { 토막: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.12] }] } } }, people: [man(1, [-5, 0, 0], { dir: [1, 0] })], plans: { 1: [[rest(122), ...X.map((x) => go(pace, [x, 0, 0])), rest(1e6)]] } });
  w.run(122); const F0 = w.fires().map((f) => `${f.W.toFixed(0)}W`).slice(0, 3).join(); const W0 = w.fires().reduce((s, f) => s + f.W, 0); let q = 0; for (let i = 0; i < 30; i++) { w.run(1); q = Math.max(q, w.bench.from.burn.warmth([w.at(1)[0], 0.9, w.at(1)[2]], 0.2, w.k(1)).q); } w.run(60);
  const b = w.own.bodies.read.of(w.k(1)); console.log(`[${F0}] 불이 길의 ${(off + 5).toFixed(1)}m 에, 길 ${cuts}토막: 상처 ${JSON.stringify(Object.fromEntries(Object.entries(b.wounds).map(([n, v]) => [n, +v.toFixed(2)])))} 닿은 자리 ${w.at(1)[0].toFixed(1)} · 불 ${(W0 / 1000).toFixed(0)}kW · 지나며 몸통이 받은 가장 센 열 ${(q / 1000).toFixed(1)}kW/㎡`);
};
for (const off of [0, 0.5, 1, 1.5]) run(off, 1);
for (const c of [2, 5, 10]) run(1, c);
