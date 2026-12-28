import { pair } from './pair.mjs';
const P = (x, y = 0, z = 0) => ({ at: { p: [x, y, z] } }), E = { s: { burnt: 0.8 } };
const go = (name, side, ember, d, n = 1, sec = 5400) => { const w = pair(name, [{ kind: '나뭇가지', ...P(0) }, { kind: side, ...P(6) }], [ember ? E : {}, {}], { lit: [['나뭇가지', 0]], sec: 120, step: 60, show: () => '' });
  const o = w.T.all().filter((q) => q.kind === side && !w.own.fire.read.of(q.k))[0]; w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [d, 0, 0], q: [0, 0, 0, 1] }]], 0);
  let t = 0; for (; t < sec && !w.own.fire.read.of(o.k); t += 30) w.run(30); return t < sec ? t + '초' : '안 붙음'; };
const log = console.log; const R = []; console.log = () => {};
for (const [e, n] of [[1, '숯'], [0, '불꽃']]) for (const s of ['나뭇가지', '억새', '옷']) R.push(n + ' 곁 마른 ' + s + ': ' + [0.5, 0.65, 0.8, 1.0, 1.2].map((d) => d + 'm ' + go('', s, e, d)).join(', '));
console.log = log; console.log(R.join('\n'));
