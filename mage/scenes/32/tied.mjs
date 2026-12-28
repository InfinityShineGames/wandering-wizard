// 이은 둘을 공중에서 떨어뜨린다. 멎나, 옆으로 기어가나, 힘이 생기나
import { world, man, rest } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const K = { ...more.kinds, P: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 2, 0]], r: 0.07 }] }, X: { mat: '나무', parts: [{ rod: [[-1.2, 0.05, 0], [1.2, 0.05, 0]], r: 0.05 }] } };
const run = (name, first, ties, secs = 60) => {
  const w = world([man(1, [0, 0, 7])], first, { 1: [[rest(1e6)]] }, { more: { ...more, kinds: K } });
  const L = w.T.all().filter((o) => 'PX'.includes(o.kind)), id = (f) => L.find((o) => { const p = w.T.at(o.k, 0).p; return o.kind === f.kind && Math.hypot(...p.map((v, i) => v - f.at.p[i])) < 0.01; }).k, k = first.map(id);
  for (const [a, b, pa, pb] of ties) w.bench.sub.submit([['joins.tie', { a: k[a], b: k[b], pa, pb, by: { fit: 1 }, firm: 1 }]]);
  for (const f of k) { const o = w.T.of(f); w.bench.sub.submit([['blows.put', { on: f, p: w.T.at(f, 0).p, dir: [1, 0, 0], J: 1, P: 1, hard: 1e6 }]]); }
  const t0 = Date.now(), R = []; let still = null;
  for (let t = 5; t <= secs; t += 5) { w.run(5); const c = k.map((i) => w.T.at(i, w.own.time.read.now()).p); R.push(c.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' / ')); if (!k.some((i) => w.T.of(i).at.way)) { still = t; break; } }
  console.log(name, still ? still + '초에 멎음' : secs + '초에도 움직임', '|', R[0], '→', R.at(-1), Date.now() - t0 + 'ms');
};
const Q = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
run('선 기둥 하나 끝에 들보 하나(ㄱ)', [{ kind: 'P', at: { p: [0, 0, 0] } }, { kind: 'X', at: { p: [1, 2, 0] } }], [[1, 0, [-1, 0.05, 0], [0, 2.05, 0]]]);
run('기둥 둘과 들보 하나(ㅠ)', [{ kind: 'P', at: { p: [-1, 0, 0] } }, { kind: 'P', at: { p: [1, 0, 0] } }, { kind: 'X', at: { p: [0, 2, 0] } }], [[2, 0, [-1, 0.05, 0], [0, 2.05, 0]], [2, 1, [1, 0.05, 0], [0, 2.05, 0]]]);
run('들보 둘이 십자', [{ kind: 'X', at: { p: [0, 1, 0] } }, { kind: 'X', at: { p: [0, 1.1, 0], q: Q } }], [[0, 1, [0, 0.1, 0], [0, 0, 0]]]);
run('들보 둘이 끝끼리(ㄴ, 누움)', [{ kind: 'X', at: { p: [0, 1, 0] } }, { kind: 'X', at: { p: [1.1, 1.1, 1.1], q: Q } }], [[0, 1, [1.1, 0.1, 0], [1.1, 0, 0]]]);
