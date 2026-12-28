import * as l from './lib.mjs';
const { drop, broke, all, Q, water, dug, at, L, man, rest, world, block, tub } = l;
const T0 = Date.now();
const line = (n, f) => { let s; try { s = f(); } catch (e) { s = '멈춤 ' + (e.stack ?? '').slice(0, 600); } console.log(n, typeof s === 'string' ? s : JSON.stringify(s), ((Date.now() - T0) / 1000).toFixed(0) + 's'); };
const r = (v) => Math.round(v * 1000) / 1000;
const cush = (mat, th, h, on = '판돌') => { const w = drop('솥', h, { on, top: 0.3 + 2 * th, first: [{ kind: '깔개', at: { p: [0, 0.3, 0] } }], x: { 깔개: { mat, parts: [{ block: [0, th, 0], h: [0.6, th, 0.6] }], fill: 1 } } }); return broke(w, '솥') ? 1 : 0; };
line('돌 위 마른풀 6 10 14 20 40 80mm 에 4m', () => [0.003, 0.005, 0.007, 0.01, 0.02, 0.04].map((t) => cush('마른풀', t, 4)).join(' '));
line('돌 위 마른풀 20mm 에 1 4 10 20m', () => [1, 4, 10, 20].map((h) => cush('마른풀', 0.01, h)).join(' '));
line('솥 모서리 땅 잔높이', () => [0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 1, 1.1, 1.2].map((h) => broke(drop('솥', h, { q: Q.edge, sec: 4 }), '솥') ? 1 : 0).join(' '));
line('그 장면의 부딪힘', () => [0.5, 0.7].map((h) => { const w = drop('솥', h, { q: Q.edge, sec: 0 }); const S = []; const o = w.own.blows; for (let i = 0; i < 4; i++) { w.run(1); } return at(w, all(w, '솥')[0]).map(r); }));
// 단지와 나무통, 반듯이. 높이마다
for (const [k, on] of [['양동이', '판돌'], ['물통', '판돌'], ['대야', '판돌'], ['그릇', '판돌']]) line(`${k} 돌 위 빈/물 가득`, () => [0, 5].map((f) => [0.5, 1, 1.5, 2, 3, 5, 8].map((h) => { try { return broke(drop(k, h, { on, top: 0.3, fill: k === '그릇' ? f / 10 : f }), k) ? 1 : 0; } catch (e) { return e.message.slice(0, 60); } }).join('')).join(' / '));
// 두께만 바꾼 상자: 판. 쇠 상자 · 돌 · 나무 두께
const crate = (mat, th, h, q) => { const w = drop('궤', h, { q, on: '판돌', top: 0.3, x: { 궤: { mat, parts: tub([0.2, 0.15, 0.2], th, 1) } } }); return broke(w, '궤') ? 1 : 0; };
for (const mat of ['나무', '질그릇', '돌', '쇠']) for (const q of ['flat', 'edge']) line(`${mat} 궤 ${q} 두께 5 10 20 40mm × 높이 1 3 9`, () => [0.005, 0.01, 0.02, 0.04].map((t) => [1, 3, 9].map((h) => crate(mat, t, h, Q[q])).join('')).join(' '));
