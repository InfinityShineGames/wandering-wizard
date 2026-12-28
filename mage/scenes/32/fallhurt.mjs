// 상처가 세기에 이어지나: 떨어지는 높이마다, 깔리는 무게마다
import { world, man, rest, pose } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const tot = (b) => JSON.stringify(Object.fromEntries(Object.entries(b.wounds).map(([k, v]) => [k, +v.toFixed(1)])));
if (process.argv[2] === 'h') for (const h of [0.25, 0.3, 0.35, 0.5, 0.8, 1, 1.1, 1.2, 1.3, 1.4, 1.6, 2, 2.5, 3, 4, 5, 6, 8, 10, 15, 20, 24, 26, 30]) for (const lie of [0]) {
  const w = world([man(1, [0, h, 0])], [], { 1: [[rest(1000)]] }, { more });
  const k = w.k(1), o = w.T.of(k);
  w.bench.sub.submit([['things.move', k, 1, o.at, { p: [0.01, h, 0] }]]);
  w.run(6);
  const b = w.own.bodies.read.of(k);
  console.log(h, b?.alive, b && tot(b), b && Math.round(b.sick * 100) / 100, w.T.of(k) ? w.at(1)[1] : 'gone');
}
if (process.argv[2] === 'w') for (const kg of [5, 20, 40, 60, 80, 100, 120, 150, 200, 250, 300, 400, 600, 1000]) for (const h of [0.35, 1, 2]) {
  const K = { ...more.kinds, W: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.15, 0.15, 0.15] }], fill: kg / (0.027 * 2500) } };
  const w = world([man(1, [0, 0, 0], {})], [{ kind: 'W', at: { p: [2, 0, 0.8] } }], { 1: [[pose('lie', [0, 0, 0], [0, 1]), rest(1000)]] }, { more: { ...more, kinds: K } });
  w.run(5);
  const wb=w.T.boxes(w.k(1),w.own.time.read.now())[0];
  if(kg===5&&h===0.35)console.log('몸',wb.c,wb.e,w.T.pose(w.k(1)));
  const o = w.T.all().find((x) => x.kind === 'W');
  w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [wb.c[0], h, wb.c[2]] }]]);
  w.run(10);
  const b = w.own.bodies.read.of(w.k(1));
  console.log(kg, h, b.alive, tot(b), Math.round(b.sick * 100) / 100, w.show('W')[0][1]);
}
