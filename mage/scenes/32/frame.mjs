// 기둥 넷과 들보 넷(이음 여덟). 하나씩 빼고 공중에 남는 것 · 끝없이 떨어지는 것이 있나
import { world, man, rest } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const K = { ...more.kinds,
  P: { mat: '나무', parts: [{ rod: [[0, -0.6, 0], [0, 2, 0]], r: 0.07 }] },
  X: { mat: '나무', parts: [{ rod: [[-1.2, 0.05, 0], [1.2, 0.05, 0]], r: 0.05 }] } };
const Q = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
const make = (salt, deep = 0.6, fit = 1, saved) => {
  const KK = { ...K, P: { mat: '나무', parts: [{ rod: [[0, -deep, 0], [0, 2, 0]], r: 0.07 }] } };
  const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], first = c.map(([x, z]) => ({ kind: 'P', at: { p: [x, 0, z] } }));
  first.push({ kind: 'X', at: { p: [0, 2, -1] } }, { kind: 'X', at: { p: [0, 2, 1] } }, { kind: 'X', at: { p: [-1, 2.1, 0], q: Q } }, { kind: 'X', at: { p: [1, 2.1, 0], q: Q } });
  const w = world([man(1, [0, 0, 6])], first, { 1: [[rest(1e6)]] }, { more: { ...more, kinds: KK }, salt, saved });
  if (saved) return w;
  const P = w.T.all().filter((o) => o.kind === 'P').map((o) => [o.k, w.T.at(o.k, 0).p]), B = w.T.all().filter((o) => o.kind === 'X').map((o) => [o.k, w.T.at(o.k, 0)]);
  if (fit) for (const [b, a] of B) for (const [k, p] of P) {
    const q = [p[0] - a.p[0], p[2] - a.p[2]], y = a.p[1] + 0.05;
    const along = Math.abs(a.q[1]) > 0.1 ? [Math.abs(q[0]) < 0.1, q[1]] : [Math.abs(q[1]) < 0.1, q[0]];
    if (!along[0]) continue;
    const pa = Math.abs(a.q[1]) > 0.1 ? [-(q[1]), 0.05, q[0]] : [q[0], 0.05, q[1]];
    w.bench.sub.submit([['joins.tie', { a: b, b: k, pa, pb: [0, y, 0], by: { fit: 1 }, firm: 1 }]]);
  }
  return w;
};
const st = (w) => w.T.all().filter((o) => 'PX'.includes(o.kind)).sort((a, b) => a.k - b.k).map((o) => o.kind + w.T.at(o.k, w.own.time.read.now()).p.map((v) => v.toFixed(1)).join(',') + (o.at.way ? '~' : ''));
const float = (w) => { const f = w.bench.from; return w.T.all().filter((o) => 'PX'.includes(o.kind) && !o.at.way && o.at.p && !w.own.joins.read.of(o.k).length && !f.touches(o.k).some((t) => t.n[1] > 0.3 || (!t.k && t.d > 0.08))).map((o) => o.kind + o.k); };
const perm = (a) => a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]));
const take = (w, kind, i) => { const o = w.T.all().filter((o) => o.kind === kind).sort((a, b) => a.k - b.k)[i]; if (!o) return; w.bench.sub.submit([...w.own.joins.read.of(o.k).map((j) => ['joins.untie', j.i]), ['things.lose', o.k, 1, o.at, '시험']]); };
{ const w = make(); w.run(60); console.log('처음 60초', st(w).join(' '), '이음', w.own.joins.read.all().length); }
{ const w = make(0, 0.6, 0); w.run(60); console.log('이음 없이 얹기만', st(w).join(' ')); }
for (const deep of [0.6, 0.05]) for (const seq of [['P0'], ['P0', 'P0'], ['P0', 'P1'], ['X0'], ['X2'], ['X0', 'X0'], ['P0', 'P0', 'P0'], ['P0', 'P0', 'P0', 'P0'], ['P1', 'X1', 'P0']]) {
  const w = make(0, deep); let bad = '';
  for (const s of seq) { take(w, s[0], +s[1]); w.run(15); }
  w.run(60);
  console.log('깊이', deep, seq.join('>'), st(w).join(' '), '이음', w.own.joins.read.all().length, '떠 있음', float(w).join(',') || '-');
}
