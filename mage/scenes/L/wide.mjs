// 폭: 처음 기억에서 몸짓과 놓임마다, 안 겪어 본 것 한 번이 느낌을 달라지게 할 수 있다고 여기는 만큼(느낌의 점)
// 짝: 처음 먹은 것에 지침이 40 · 10 · 4 풀리면 그 덕으로 얼마를 배우나(폭이 좁아도 크게 온 것은 배운다)
// node scenes/L/wide.mjs
import { yard } from '../tmp/kit.mjs';
import { looked } from '../../engine/2-mind/trust.js';
import { credit, unsure } from '../../engine/2-mind/credit.js';
const w = yard({ H: 1.5, h: 9, who: { body: { hunger: 60 } } }), m = w.mind(1), G = ['hunger', 'thirst', 'tired', 'cold', 'heat', 'sick', 'hurt'], o = { idle: { hunger: [6, 0], tired: [4, 10] }, doubt: 0.6 };
let c;
for (let r = looked.get(m); r && !c; r = r.also) c = r.L;
const by = Object.fromEntries(c.map((q) => [q.key.replace(/^(l )?(.).*/, '$1$2'), q]));
for (const [k, q] of Object.entries(by)) console.log(k, G.map((g) => g + ' ' + Math.sqrt(q.wide(g)).toFixed(1)).join(' '));
const e = by.e;
if (e) {
  console.log('안 겪은 것 삼킴', G.map((g) => g + ' ' + unsure({ ...e, n: {}, held: 0 }, g, { doubt: 0.6, idle: o.idle }).toFixed(1)).join(' '));
  for (const v of [40, 10, 4]) console.log('지침이', v, '풀림 →', credit([{ key: '새것', x: 1, one: 1, b: {}, n: {}, wide: e.wide }, { key: '자세', x: 0.2, one: 1, b: {}, held: 30, like: 1, wide: by.p?.wide }], { tired: 60 }, { tired: 60 - v }, { h: 0.2, ...o }).know.map(([k, , x]) => k + ' ' + x.toFixed(1)).join(' · '));
}
