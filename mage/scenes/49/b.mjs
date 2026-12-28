import * as l from './lib.mjs';
const { drop, broke, all, Q, water, dug, at, L } = l;
const T0 = Date.now();
const line = (n, f) => { let s; try { s = f(); } catch (e) { s = '멈춤 ' + e.message.slice(0, 300); } console.log(n, typeof s === 'string' ? s : JSON.stringify(s), ((Date.now() - T0) / 1000).toFixed(0) + 's'); };
const r = (v) => Math.round(v * 1000) / 1000;
// 담긴 것: 어디로 가나
const kg = (w, k) => r(all(w, k).reduce((s, o) => s + w.T.kg(o.k), 0));
line('솥 무게 깨지기 앞/뒤', () => { const a = drop('솥', 0.1), b = drop('솥', 5, { on: '판돌', top: 0.3 }); return [kg(a, '솥'), kg(b, '솥'), all(b, '솥').map((o) => r(w_(b, o)))]; });
function w_(w, o) { return w.T.kg(o.k); }
for (const n of [0, 1, 3, 6]) line(`솥에 물 ${n}kg, 땅에 0.2~0.6`, () => [0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((h) => { const w = drop('솥', h, { fill: n }); return (broke(w, '솥') ? '깨짐' : '-') + r(all(w, '물').reduce((s, o) => s + (o.at.in !== undefined ? o.n : 0), 0)) + '/' + r(water(w)); }).join(' '));
// 얇은 짚 · 두꺼운 짚 · 돌 위
for (const [on, top] of [['얇은짚', 0.02], ['짚단', 0.4], ['판돌', 0.3]]) line('솥 위에 ' + on, () => [0.3, 0.7, 1, 2, 4].map((h) => broke(drop('솥', h, { on, top }), '솥') ? 1 : 0).join(' '));
line('돌 판 위 얇은짚 위에', () => [0.2, 0.3, 0.7, 1, 2, 4].map((h) => { const w = drop('솥', h, { on: '판돌', top: 0.32, first: [{ kind: '얇은짚', at: { p: [0, 0.3, 0] } }] }); return broke(w, '솥') ? 1 : 0; }).join(' '));
// 땅 파임
line('큰돌 높이마다 파임(+,-)', () => [0.5, 1, 2, 4, 8, 16].map((h) => dug(drop('큰돌', h)).map(r).join('/')).join(' '));
line('돌멩이 높이마다 파임', () => [0.5, 1, 2, 4, 8, 16].map((h) => dug(drop('돌멩이', h)).map((v) => Math.round(v * 1e6) / 1e6).join('/')).join(' '));
line('큰돌 자리마다 파임(칸 가운데에서 가장자리)', () => [0, 0.1, 0.2, 0.25, 0.3, 0.4, 0.5].map((x) => dug(drop('큰돌', 6, { p: [x, 0] })).map(r)[0]).join(' '));
// 물: 깊이마다 튄 무게와 총 물
line('큰돌 4m 물 깊이마다 물의 합(전 후)', () => [0.02, 0.1, 0.3, 0.6, 1, 2].map((d) => { const w0 = l.world([l.man(1, [-6, 0, -6])], [], { 1: [[l.rest(99)]] }, { more: l.bring(['물']), ground: l.pond(d) }); const w = drop('큰돌', 4, { d }); return [d, r(water(w0)), r(water(w)), dug(w).map(r)].join('/'); }).join(' '));
