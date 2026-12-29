// 검토 79 · 3: 쌓은 돌이 저절로 미끄러지거나 안 멎나. node scenes/79/stack.mjs
import { live, box, all } from '../laws/경우/lib.mjs';
const kinds = { 넓돌: box('돌', [0.15, 0.04, 0.15]), 작돌: box('돌', [0.08, 0.04, 0.08]), 얇돌: box('돌', [0.15, 0.005, 0.15]), 큰돌: box('돌', [0.2, 0.1, 0.2]), 널: box('나무', [0.6, 0.02, 0.15]) };
const cases = {
  둘: [['넓돌', 0, 0], ['넓돌', 0, 0.08]],
  어긋난둘: [['넓돌', 0, 0], ['넓돌', 0.1, 0.08]],
  다섯: [0, 1, 2, 3, 4].map((i) => ['넓돌', 0.02 * (i % 2), 0.08 * i]),
  열: Array.from({ length: 10 }, (_, i) => ['넓돌', 0, 0.08 * i]),
  '작은 위 큰': [['작돌', 0, 0], ['큰돌', 0, 0.08]],
  '얇은 셋': [0, 1, 2].map((i) => ['얇돌', 0, 0.01 * i]),
  '널다리 위 큰돌': [['넓돌', -0.5, 0], ['넓돌', 0.5, 0], ['널', 0, 0.08], ['큰돌', 0, 0.12]],
  '살짝 띄워 놓은 둘': [['넓돌', 0, 0.01], ['넓돌', 0.03, 0.12]],
};
for (const [name, S] of Object.entries(cases)) {
  if (process.argv[2] && !name.startsWith(process.argv[2])) continue;
  const w = live(S.map(([kind, x, y]) => ({ kind, at: { p: [3 + x, y, 0] } })), { kinds });
  const T = () => w.T.all().filter((o) => kinds[o.kind]).map((o) => ({ k: o.k, p: w.T.at(o.k, w.own.time.read.now()).p, at: o.at }));
  w.run(1);
  /* 맨 위 것을 옆으로 살짝 친다(J m/s) */ const J = +(process.env.J ?? 3), top = T().sort((a, b) => b.p[1] - a.p[1])[0];
  const t = w.own.time.read.now(), o = w.T.of(top.k), q = w.T.at(top.k, t).q; w.bench.sub.submit([['things.move', top.k, o.n, o.at, { way: [[top.p[0], top.p[1] + 0.01, top.p[2]]], from: t, v: 0, end: t + 1, q, falls: 1, go: { v: [J, 0, 0], w: [0, 0, 0] } }]], 0);
  w.run(5);
  const a = T(), t0 = Date.now();
  let moves = 0, prev = JSON.stringify(a.map((o) => o.p));
  for (let s = 0; s < 600; s++) { w.run(1); const q = JSON.stringify(T().map((o) => o.p)); if (q !== prev) moves++; prev = q; }
  const b = T(), d = Math.max(...b.map((o) => Math.hypot(...o.p.map((v, i) => v - (a.find((x) => x.k === o.k)?.p[i] ?? v)))));
  console.log(`${name}: 5초 뒤 600초 새 가장 간 ${d.toFixed(3)}m · 움직인 초 ${moves} · 끝 ${b.map((o) => o.p.map((v) => +v.toFixed(2)).join('/')).join(' ')} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
