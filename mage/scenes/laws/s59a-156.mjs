import { yard, live, one, push, give, show, tweak, safe, r } from './lib59a.mjs';
const only = process.argv[2], S = (n, f) => (!only || n === only) && safe(n, f);
const see = (w, k) => { const o = w.all(k)[0]; if (!o) return '없음'; return { 섬: !!o.shape, knit: o.s.knit ?? 0, up: (2 * w.T.stands(o.k)) / (1600 * 9.8 * Math.cbrt(w.T.kg(o.k) / 1600)), 물: w.T.soaked(o.k), ...(o.shape ? { 높이cm: o.shape[0].h[1] * 200, 폭cm: o.shape[0].h[0] * 200, 단단: w.T.firm(o.k) } : {}) }; };
// 대야 속 흙 n kg 에 물 w kg, 1kg에 J 만큼 치댄다
const make = ({ kind = '흙', n = 2, w = 0.15, J = 2e4, fix = () => {}, s, more = [], land = 'sky' } = {}) => { const W = live(tweak(yard(land, { first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind, n, at: { in: 0 }, ...(s ? { s } : {}) }, ...(w ? [{ kind: '물', n: w * n, at: { in: 0 } }] : []), ...more] }), fix), { plans: {} }); give(W, kind, { knead: J * n }); W.run(1); return W; };
const run = (o) => see(make(o), o?.kind ?? '흙');
const g = (t, v) => (t.stuff.점토.glue = v);
S('성분', () => show('점토의 붙는 수 →', [0, 0.01, 0.1, 0.3, 1, 10].map((v) => [v, run({ fix: (t) => g(t, v) })])));
S('크기', () => show('흙 알갱이 mm →', [0.01, 0.1, 1, 3, 10].map((d) => [d, run({ fix: (t) => (t.mats.흙.grain = d / 1000) })])));
S('물', () => show('물(kg/kg) →', [0, 0.02, 0.05, 0.08, 0.12, 0.15, 0.2, 0.28, 0.33, 0.4, 0.6, 1.5].map((w) => [w, run({ w })])));
S('일', () => show('치댄 일 J/kg →', [0, 100, 300, 1e3, 3e3, 1e4, 1e5].map((J) => [J, run({ J })])));
S('양', () => { const wet = (n, J, d) => { const W = live(tweak(yard('sky', { first: [{ kind: '흙', n, at: { p: [0, 0, 0] }, s: { wet: 0.6 } }] }), (t) => d && (t.mats.흙.dens *= d)), { plans: {} }); give(W, '흙', { knead: J * n }); W.run(1); return see(W, '흙'); }; for (const J of [1500, 2e4]) show('밴 물로, ' + J + 'J/kg, 양 kg →', [0.02, 0.2, 2, 20, 200].map((n) => [n, wet(n, J)])); show('무게(밀도) ×0.1 1 10', [0.1, 1, 10].map((d) => [d, wet(2, 2e4, d)])); });

S('딴것', () => { for (const [k, x] of [['재', {}], ['거름', {}], ['뒷거름', {}], ['밀', { s: { fine: 126700 }, w: 0.4 }], ['밀', { w: 0.4 }]]) show(k, run({ kind: k, ...x })); const w = make({ kind: '재', more: [{ kind: '흙', n: 2, at: { in: 0 } }] }); give(w, '흙', { knead: 4e4 }); give(w, '재', { knead: 4e4 }); w.run(1); show('재 2kg 와 흙 2kg 를 함께 치댐', w.all('재').map((o) => [r(o.n), !!o.shape, o.of ? 1 : 0]), w.all('흙').map((o) => [r(o.n), !!o.shape])); });
S('풀이름', () => { const w = live(yard('sky', { first: [['밀짚', 1], ['꽃', 1], ['빵', 0], ['채소', 0], ['통나무', 1], ['꿀', 0], ['달걀', 0]].map(([kind, wet], i) => ({ kind, n: 1, at: { p: [i - 3, 0, 0] }, ...(wet ? { s: { wet } } : {}) })) }), { plans: {} }); for (const k of ['밀짚', '꽃', '빵', '채소', '꿀', '달걀']) { const o = w.all(k)[0]; const m = w.T.mix(o); show(k, '붙는 성분', m.glue, '불린 만큼', w.T.soaked(o.k), '이겨지나', w.bench.from.works.loose(o.k)); } });
S('눌림', () => { const w = live(yard('sky', { first: [{ kind: '흙', n: 2, at: { p: [0, 0, 0] }, s: { wet: 0.7 } }, { kind: '돌기둥', at: { p: [0, 0.01, 0] } }], people: [one(1, [2, 0, 0.6])] }), { plans: { 1: [[{ act: { do: 'go', path: [[2, 0, -1], [2, 0, 1]], pace: 1 } }, rest0(5)]] } }); w.run(600); show('돌기둥이 젖은 흙을 십 분 누름', see(w, '흙')); });
function rest0(n) { return { act: { do: 'rest' }, for: n }; }
// 덩이를 비 · 물에
S('비', () => { for (const [n, x] of [['젖은 덩이', {}], ['말린 덩이', { sere: 1 }]]) { const w0 = make({}); const o = w0.all('흙')[0]; const it = { kind: '흙', n: 1, of: o.of, shape: o.shape, s: { ...o.s, ...x } };
  for (const [where, y] of [['비 20mm/h 2시간', { sky: '비', mm: 20 }], ['물에 잠겨 2시간', { water: [[1.25, 1.25, 40]] }]]) { const P = where[0] === '비' ? [0, 0, 0] : [1.25, -0.4, 1.25]; const L = yard('sky', { ...y, first: [{ kind: it.kind, n: 1, shape: it.shape, s: it.s, at: { p: P } }] }); const w = live(L, { plans: {} }); const a = see(w, '흙'); w.run(7200); const q = w.all('흙')[0]; show(n, where, '앞', a, '뒤', see(w, '흙'), q?.s, q ? w.T.at(q.k, 0).p : ''); } } });
