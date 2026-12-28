// 진짜 마음: 불 0.8m 곁의 잠자리에 누운 추운 사람. 데면 비켜나나
import { yard } from '../tmp/kit.mjs';
for (const [n, d] of [[1, 0.8], [4, 0.8], [4, 1.4]]) {
  const w = yard({ n: 2, food: ['마'], H: 0, h: 21, body: 1, who: { body: { hunger: 0, thirst: 0, sleepy: 60 } }, more: Array.from({ length: n }, (_, i) => ({ kind: '나뭇가지', at: { p: [-2.1 + 0.07 * i, 0, d + 0.1 * i] } })) });
  for (const q of w.T.all().filter((q) => q.kind === '나뭇가지')) w.own.fire.do.light({ k: q.k, t: w.own.time.read.now() });
  const k = w.k(1), L = [];
  for (let i = 0; i < 24; i++) { w.run(60); const b = w.own.bodies.read.of(k), p = w.at(1); if (i % 3 === 2) L.push(`${i + 1}분 q${Math.round(w.bench.from.burn.warmth([p[0], p[1] + 0.3, p[2]], 0.2, k).q)} ${w.T.pose(k)}${b.asleep ? '잠' : ''} 다침${Object.values(b.wounds).reduce((a, v) => a + v, 0).toFixed(1)}`); }
  console.log(n, d, L.join(' | '), '산', w.own.bodies.read.of(k).alive, w.own.bodies.read.of(k).sick.toFixed(0));
}
