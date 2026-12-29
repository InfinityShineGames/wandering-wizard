// 검토 76. 멀리 있는 물건과 포기의 자리를 마음이 얼마나 곱게 받나: 진실을 7cm 옮긴 것이 건너간 글을 바꾸나. node scenes/76/plants.mjs

import { yard, live } from '../../engine/test/yard.js';
import { man } from '../../engine/test/kit.js';
const see = (dx) => { const w = live(yard('sky', { plants: [{ kind: '마 덩굴', p: [6 + dx, 0, 0], bears: ['마'] }], first: [{ kind: '양동이', at: { p: [6 + dx, 0, 1] } }], people: [man(1, [-6, 0, 0], { dir: [1, 0] })] }), { plans: { 1: [[{ act: { do: 'rest' }, for: 999 }]] } }); w.run(1); const v = w.bench.sense.round(w.k(1)); return { 포기: v.plants.map((o) => o.p), 물건: v.things.map((o) => o.p ?? `처음 것 ${o.i}`) }; };
for (const d of [0, 0.07, 0.14]) console.log(`12m 앞에서 ${d}m 옮김:`, JSON.stringify(see(d)));
