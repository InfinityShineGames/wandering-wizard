// 검토 86 · 턱(85-1)의 새 짝. 층진 땅에서 턱에 아주 가깝게 떼는 걸음을 마구 바꿔 본다. node scenes/86/edge.mjs [번]
import { man, go, rest, pose } from '../../engine/test/kit.js';
import { ground, scene } from '../../engine/test/kit4.js';
let s = 86; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647), pick = (L) => L[Math.floor(rnd() * L.length)];
let n = 0, bad = 0, top = 0, burn = 0; const by = {};
for (let i = 0; i < +(process.argv[2] ?? 150); i++) {
  const H = [pick([0, 5, 20, 33, 40]), pick([0, -7, 12, 30, -30])], g = [pick([0, 5e-324, 1e-16, 5e-14, 1e-9, 1e-6, 0.001, 0.2]), pick([0, 1e-15, 1e-12, 1e-7, 0.1])],
    f = (x, z) => (x >= 0 ? H[0] : 0) + (z >= 0 ? H[1] : 0), pos = pick(['stand', 'crawl']), kg = pick([15, 61, 110]), a = [-g[0], f(-1, -1) / 100, -g[1]], b = [pick([1, 0.001, 1e-6, 0, 2]), 0, pick([1, 1e-6, 0.3])];
  b[1] = f(b[0], b[2]) / 100;
  try {
    const w = scene([], { ground: ground(f), people: [man(1, a, { kg, tall: kg < 20 ? 1 : 1.7, strong: pick([1, 12, 30]), at: { pose: pos, p: a, dir: [1, 0] } })], plans: { 1: [[{ act: { do: 'go', path: [b], pace: pick([0.05, 0.3, 1]) } }, rest(99)]] } }), k = w.k(1), J0 = w.own.bodies.read.of(k).g.tired;
    let v = 0; for (let t = 0; t < 10; t++) { w.run(1); const q = w.T.of(k).at; if (q.way) v = Math.max(v, q.v); if (!(q.end === undefined || Number.isFinite(q.end)) || Number.isNaN(q.v)) v = Infinity; }
    n++; top = Math.max(top, v); burn = Math.max(burn, w.own.bodies.read.of(k).g.tired - J0); if (v > 6) (bad++, console.log('튐', v, JSON.stringify({ H, g, pos, kg, b })));
  } catch (e) { bad++; console.log('섬', e.message.slice(0, 160), JSON.stringify({ H, g, pos, kg, b })); }
}
console.log('걸음', n, '나쁜 것', bad, '가장 빠른 것', top.toFixed(2) + 'm/s', '가장 지친 만큼', burn.toFixed(2));
