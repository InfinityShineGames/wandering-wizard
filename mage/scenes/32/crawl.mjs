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
// 얕게(5cm) 묻힌 기둥 넷과 들보 넷에서 기둥 둘을 뺀 뒤 멎나. 10초마다 무게중심과 움직이는 수. 저장 · 번호도 함께
const trace = (w, n) => { const R = []; for (let i = 0; i < n; i++) { w.run(10); const t = w.own.time.read.now(), L = w.T.all().filter((o) => 'PX'.includes(o.kind)); R.push(['x', 'z'].map((_, a) => (L.reduce((s, o) => s + w.T.at(o.k, t).p[a * 2], 0) / L.length).toFixed(2)).join(',') + '/' + L.filter((o) => o.at.way).length + '/' + Math.max(...L.map((o) => Math.hypot(...(o.at.go?.v ?? [0])))).toFixed(2)); } return R.join('  '); };
const T0 = Date.now(), one = (seq, deep, salt, n = 9) => { const w = make(salt, deep); for (const s of seq) { take(w, s[0], +s[1]); w.run(15); } console.log(seq.join('>'), '깊이', deep, '번호', salt, '무게중심/움직이는 수/최고 빠르기:', trace(w, n), '이음', w.own.joins.read.all().length, (Date.now() - T0) / 1000 + '초'); return w; };
one([], 0.05, 0, 3); one(['P0'], 0.05, 0, 4);
const a = one(['P0', 'P0'], 0.05, 0, 6), s = a.save();
const b = make(0, 0.05, 1, s); a.run(20); b.run(20); console.log('저장해 이은 것 같나', JSON.stringify(a.save().own) === JSON.stringify(b.save().own));
console.log(st(a).join(' '));
one(['P0', 'P0'], 0.05, 7, 3); one(['X0', 'P0', 'P0'], 0.05, 0, 5);
