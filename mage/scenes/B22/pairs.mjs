// 85-8 · 기울기 0.5인 기슭의 물에 드나, 언제 나오나. 깊이 · 물 온도 · 물살을 하나씩 바꾼다. node scenes/B22/pairs.mjs <깊이 m> <물 온도> <물살을 정하는 q> <분> [안에서 시작 1]
import { yard, one, live } from '../../engine/test/yard.js';
const [D = 0.8, W = 15, q = 0, min = 40, inside = 0] = process.argv.slice(2).map(Number), water = [], dips = [];
for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) {
  const x = -7.75 + 0.5 * i, z = -7.75 + 0.5 * j, d = Math.min(D, 0.5 * (x - 1.75));
  if (d > 0) water.push([x, z, Math.round(100 * d)]);
}
const L = yard('river', { people: [one(1, inside ? [6, -D, 0] : [0, 0, 0], { dir: [1, 0], clad: [{ kind: '옷' }], body: { dirt: +(process.env.DIRT ?? 90), hunger: 5, thirst: 5, tired: 5, sleepy: 5, cold: 0 } })], air: { day: W, night: W }, water, dips });
const land = L.known.ground;
/* 마당의 물은 샘물이라 물속을 겪은 줄이 없다. 이 땅의 강물로 바꾼다 */ land.wet = land.wet.map((v) => v && '강물');
if (q) {
  const runs = [];
  for (let j = 0; j < 32; j++) runs.push([j * 32 + 20, 12]);
  land.waters = [{ kind: "강물", top: 0, flows: [0, 0, 1], runs }];
  L.truth.ground.stream = { q, slope: 0.0003, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } };
}
const w = live(L, {}), b = w.bench, k = w.k(1), T = b.own.things.read, B = b.own.bodies.read, G = b.own.ground.read;
let was = 0, wet = 0, deep = 0, n = 0, out = [], first = null, why = null, went = null;
for (let t = 5; t <= min * 60; t += 5) {
  w.run(5);
  if (!q) for (const [x, z, d] of water) { const c = G.cellOf(x, z); b.own.ground.do.pour(c, 250 * (d / 100 - G.depth(c))); }
  const p = T.at(k, b.own.time.read.now()).p, d = Math.max(0, (G.level(p[0], p[2]) ?? -9) - G.y(p[0], p[2])), now = d > 0.02 ? 1 : 0;
  if (now !== was) { if (now) { first ??= t; went = t; why ??= (w.log.why ?? []).filter((v) => !v[2]).at(-1)?.[3]; } else out.push(t - went); }
  was = now; wet += 5 * now; deep = Math.max(deep, d);
}
const o = B.of(k), g = b.from.feels.of(k);
console.log(JSON.stringify({ 깊이: D, 온도: W, 물살: q ? +G.run(6, 0)[1].toFixed(2) : 0, 처음든초: first, 까닭: why, 나오기까지: out, 아직안: was, 물에있은초: wet, 가장깊이: +deep.toFixed(2), 앓음: Math.round(o.sick), 추위: Math.round(g.cold), 때: Math.round(b.from.smears.felt(k)), 숨: Math.round(o.gasp?.v ?? 0) }));
if (process.env.SHOW) for (const v of (w.log.why ?? []).filter((v) => !v[2]).slice(-+process.env.SHOW)) console.log(v[1], v[3], JSON.stringify(v[4]).slice(0, 220));
