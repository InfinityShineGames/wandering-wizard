// 젖은 것을 마른 것 위에 얹어 한 시간: 닿은 것끼리만 물이 건너가나. node scenes/K13/seep.mjs
import { scene } from '../../engine/test/kit4.js';
import { K } from '../tmp/kit.mjs';
const N = ['천', '나무', '돌'], kinds = Object.fromEntries(N.flatMap((m) => [[m, 0.2], ['딴' + m, 0.2], ['좁은' + m, 0.05]].map(([n, h]) => [n + '판', { mat: m, parts: [{ block: [0, 0.02, 0], h: [h, 0.02, h] }] }])));
const go = (a, b, wet, y = 0.04, bw = 0) => {
  const w = scene([{ kind: a, at: { p: [0, 0, 0] } }, { kind: b, at: { p: [0, y, 0] } }], { sky: { air: { day: 12, night: 12 }, wind: 0 }, more: { kinds, mats: structuredClone(K.mats) } }), T = w.own.things, f = (n) => T.read.all().filter((o) => o.kind === n).at(-1);
  T.do.turn(f(b).k, { wet }); if (bw) T.do.turn(f(a).k, { wet: bw });
  const L = []; for (const m of [1, 9, 50]) { w.run(m * 60); L.push([f(a), f(b)].map((o) => `${(o.s.wet ?? 0).toFixed(3)}(${(1000 * (o.s.wet ?? 0) * T.read.sips(o.k)).toFixed(0)}g)`).join(' ← ')); }
  console.log(`${a} ← ${b} ${wet}${y > 0.04 ? ' 떨어져' : ''}`.padEnd(26), L.join(' | '), w.even().toExponential(1));
};
go('천판', '천판', 1); go('딴천판', '딴천판', 1); go('천판', '천판', 0.5); go('천판', '천판', 0.05); go('천판', '좁은천판', 1); go('나무판', '천판', 1); go('천판', '나무판', 1); go('돌판', '천판', 1); go('천판', '천판', 0.6, 0.04, 0.6);
