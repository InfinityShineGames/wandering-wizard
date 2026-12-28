import { yard, live, give, show, safe, r, tweak } from './lib59a.mjs';
const only = process.argv[2], S = (n, f) => (!only || n === only) && safe(n, f);
const mk = (o, s = {}) => { const W = live(yard('sky', { ...o, first: [{ kind: '흙', n: 2, at: { p: o.at ?? [0, 0, 0] }, s: { wet: 0.6 } }] }), { plans: {} }); give(W, '흙', { knead: 4e4 }); W.run(1); const k = W.all('흙')[0].k; W.own.things.do.turn(k, s); return [W, k]; };
const see = (W, k) => { const o = W.all('흙')[0]; return { 섬: !!o.shape, Pa: W.T.firm(o.k), 물: W.T.soaked(o.k), 틈물: o.s.wet ?? 0, 높이cm: o.shape?.[0].h[1] * 200 }; };
S('비', () => { for (const [n, s] of [['젖은', {}], ['말린', { sere: 1 }], ['말려 구운', { sere: 1, set: 1 }]]) { const [W, k] = mk({ sky: '비', mm: 20 }, s), a = see(W); W.run(3600 * 3); show(n, '비 20mm/h 세 시간', a, '→', see(W)); } });
S('못', () => { for (const [n, s] of [['젖은', {}], ['말린', { sere: 1 }], ['말려 구운', { sere: 1, set: 1 }]]) { const [W, k] = mk({ water: [[1.25, 1.25, 40]] }, s), o = W.T.of(k); W.own.things.do.move(k, o.n, o.at, { p: [1.25, -0.4, 1.25] }, 777); const a = see(W); W.run(3600 * 3); show(n, '물속 세 시간', a, '→', see(W)); } });
S('큰것', () => { for (const n of [2, 8, 20]) { const W = live(yard('sky', { first: [{ kind: '흙', n, at: { p: [0, 0, 0] }, s: { wet: 0.6 } }] }), { plans: {} }); give(W, '흙', { knead: 2e4 * n }); W.run(1); show('다 치댄 젖은 흙 kg', n, see(W)); } });
