// 84-3 · 옷 입은 이(처음 기억은 옷 입고 겪은 것이다)가 물가에서 5m 떨어져 있을 때 물에 드나. 기온 10 · 20 · 30, 때 5 · 20 · 40 · 80. node scenes/N15/wash.mjs [기온] [물 깊이 cm]
import { yard, one, live } from '../../engine/test/yard.js';
const deep = +(process.argv[3] ?? 80), water = []; for (let x = 5.25; x < 8; x += 0.5) for (let z = -2.75; z < 3; z += 0.5) water.push([x, z, deep]);
for (const T of process.argv[2] ? [+process.argv[2]] : [10, 20, 30]) for (const d of [5, 20, 40, 80]) {
  const w = live(yard('brook', { people: [one(1, [0, 0, 0], { dir: [1, 0], clad: [{ kind: '옷' }], body: { dirt: d, hunger: 5, thirst: 5, tired: 5, sleepy: 5, cold: 0 } })], air: { day: T, night: T }, water }), {});
  const b = w.bench, dirt = () => b.from.smears.felt(w.k(1)), a = dirt(); let inn = null, wet = 0, L = [];
  for (let t = 60; t <= 3600; t += 60) { w.run(60); const x = b.own.things.read.at(w.k(1), b.own.time.read.now()).p[0]; if (x > 5) { inn ??= t / 60; wet++; } if (t % 900 === 0) L.push(dirt().toFixed(0)); }
  console.log(`기온 ${T} 때 ${d}: ${a.toFixed(0)} → ${L.join(' · ')} | 물에 든 때 ${inn === null ? '없음' : inn + '분, 있은 동안 ' + wet + '분'} | 추위 ${Math.round(b.from.feels.of(w.k(1)).cold)}`);
}
