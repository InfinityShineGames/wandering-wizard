// 84-3 · 물가가 5m 일 때 때 40 인 이는 물에 드나, 때 5 면 안 드나. node scenes/N15/wash.mjs
import { yard, one, live } from '../../engine/test/yard.js';
const water = []; for (let x = 5.25; x < 9; x += 0.5) for (let z = -2.75; z < 3; z += 0.5) water.push([x, z, 80]);
for (const d of [40, 5]) for (const seed of [1, 2]) {
  const w = live(yard('brook', { seed, people: [one(1, [0, 0, 0], { dir: [1, 0], body: { dirt: d, hunger: 5, thirst: 5, tired: 5, sleepy: 5, cold: 0 } })], air: { day: 28, night: 28 }, water }), {});
  const dirt = () => w.bench.from.smears.felt(w.k(1)), a = dirt(); let inn = null, far = 0, T = [];
  for (let t = 60; t <= 3600; t += 60) { w.run(60); const x = w.bench.own.things.read.at(w.k(1), w.bench.own.time.read.now()).p[0]; far = Math.max(far, x); if (inn === null && x > 5) inn = t / 60; if (t % 900 === 0) T.push(dirt().toFixed(1)); }
  console.log(`때 ${d} 씨 ${seed}: ${a.toFixed(1)} → ${T.join(' · ')} | 물에 든 때 ${inn === null ? '없음' : inn + '분'} · 가장 멀리 x=${far.toFixed(1)} | ${[...new Set(w.did(1).map((q) => q.do))].join()}`);
}
