// 84-3 · 씻은 뒤 무엇을 하나: 고른 것마다 자세 · 자리 · 젖음 · 추위 · 때 · 옷. node scenes/N15/after.mjs [기온] [때] [분]
import { yard, one, live } from '../../engine/test/yard.js';
const [T = 20, d = 40, min = 25] = process.argv.slice(2).map(Number), water = []; for (let x = 5.25; x < 8; x += 0.5) for (let z = -2.75; z < 3; z += 0.5) water.push([x, z, 80]);
const w = live(yard('brook', { people: [one(1, [0, 0, 0], { dir: [1, 0], clad: [{ kind: '옷' }], body: { dirt: d, hunger: 5, thirst: 5, tired: 5, sleepy: 5, cold: 0 } })], air: { day: T, night: T }, water }), {});
let n = 0;
for (let t = 15; t <= min * 60; t += 15) {
  w.run(15);
  /* 개울은 위에서 흘러와 높이가 그대로다. 안 채우면 마당의 웅덩이는 한 시간에 다 스며 든다 */ const G = w.own.ground; for (const [x, z, d] of water) { const c = G.read.cellOf(x, z); G.do.pour(c, 250 * (d / 100 - G.read.depth(c))); }
  const L = w.log.why ?? [], b = w.bench, k = w.k(1), p = b.own.things.read.at(k, b.own.time.read.now()).p, g = b.from.feels.of(k);
  for (const q of L.slice(n)) if (!q[2]) console.log('   고름', q[3], JSON.stringify(q[4]).slice(0, 260));
  if (L.length > n || t % 300 === 0) console.log(`${t}초 x${p[0].toFixed(1)} ${b.own.things.read.pose(k)} 때 ${b.from.smears.felt(k).toFixed(0)} 추위 ${Math.round(g.cold)} 젖음 ${(b.own.things.read.of(k).s.wet ?? 0).toFixed(2)} 입은 것 ${b.own.things.read.worn(k).map((o) => o.kind + '(젖음 ' + (o.s.wet ?? 0).toFixed(2) + ')')}`);
  n = L.length;
}
