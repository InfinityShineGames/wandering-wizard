// R14 · 스스로 깨 본 것: 무엇인지 · 몇 더미인지를 바꾸면 그대로인가, 양을 바꾸면 이어지나, 양이 맞나. node scenes/R14/break.mjs
import { yard, live } from '../../engine/test/yard.js';
const { live: put, all, box } = await import('../laws/경우/lib.mjs');
const E = [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].map(([x, z]) => ({ kind: '달걀', at: { p: [x, 0, z] } })), y = 0.0642;
const eggs = (L) => { const w = put([...E, { kind: '판', at: { p: [0, 0.0541, 0] } }, ...L.map(([kind, n, x = 0]) => ({ kind, n, at: { p: [x, y, 0] } }))], { kinds: { 판: box('나무', [0.2, 0.005, 0.2]) } }); const kg = () => w.T.all().reduce((s, o) => s + w.T.kg(o.k), 0), a = kg(); w.run(1); for (const [k] of L) for (const o of all(w, k).filter((q) => q.at.p)) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at, p: [o.at.p[0] + 0.004, o.at.p[1], 0] }]]); w.run(5); return `성한 알 ${all(w, '달걀').filter((o) => !o.marks?.broken).length} 양 ${(kg() - a).toExponential(1)}`; };
for (const k of ['흙', '밀', '재', '거름', '물']) console.log(k, [1, 3, 10, 20].map((n) => n + 'kg ' + eggs([[k, n]])).join(' | '));
console.log('흙 20 한 더미 ↔ 10 둘', eggs([['흙', 20]]), '|', eggs([['흙', 10, -0.1], ['흙', 10, 0.1]]));
const kinds = { 덩이: [{ mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] }, {}] };
const pot = (what, n, wet, sec = 180, two) => { const w = live(yard('sky', { kinds, first: [{ kind: '대야', at: { p: [0, 0, 0] } }, ...(two ? [0, 1] : [0]).map(() => ({ kind: what, n: n / (two ? 2 : 1), at: { in: 0 }, ...(wet ? { s: { wet } } : {}) })), { kind: '덩이', at: { in: 0 } }] }), { plans: {} }), kg = w.kg(), g = (k) => w.T.kept(w.all(k)[0].k).reduce((s, o) => (o.at.smear !== undefined && o.kind === what ? s + 1000 * o.n : s), 0).toFixed(2); w.run(sec); return `대야 ${g('대야')} 돌 ${g('덩이')} 양 ${(w.kg() - kg).toExponential(1)}`; };
for (const n of [0.01, 0.1, 1, 5]) console.log('뒷거름', n, 'kg', pot('뒷거름', n));
for (const wet of [0, 0.3, 0.5, 0.7, 1]) console.log('젖은 만큼', wet, pot('흙', 1, wet));
console.log('두 더미', pot('뒷거름', 1, 0, 180, 1), '| 열 시간', pot('뒷거름', 1, 0, 36000));
