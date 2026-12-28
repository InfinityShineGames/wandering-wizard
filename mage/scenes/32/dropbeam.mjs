import { world, man, rest } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
// 두 받침에 걸친 지름 7cm 장대에 무게를 떨어뜨린다. 부러지는 데 드는 일(손셈: 휨 에너지 U = hold²·V/(24E)·… 가운데 하중 P²L³/96EI)과 견준다
const L = 2, r = +(process.argv[2] ?? 0.035);
for (const kg of [5, 20, 60]) for (const h of [0.05, 0.3, 1, 2]) {
  const K = { ...more.kinds, B: { mat: '나무', parts: [{ rod: [[-L / 2, r, 0], [L / 2, r, 0]], r }] }, S: { mat: '돌', parts: [{ block: [0, 0.2, 0], h: [0.05, 0.2, 0.3] }] }, W: { mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }], fill: kg / 20 } };
  const w = world([man(1, [0, 0, 5])], [{ kind: 'S', at: { p: [-0.95, 0, 0] } }, { kind: 'S', at: { p: [0.95, 0, 0] } }, { kind: 'B', at: { p: [0, 0.4, 0] } }, { kind: 'W', at: { p: [3, 0, 0] } }], { 1: [[rest(1000)]] }, { more: { ...more, kinds: K } });
  const o = w.T.all().find((x) => x.kind === 'W');
  w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [0, 0.4 + 2 * r + h, 0] }]]);
  w.run(8);
  const I = (Math.PI * r ** 4) / 4, E = 9e9, a = 1.9, Pc = (34e6 * I / r * 4) / a, U = (Pc * Pc * a ** 3) / (96 * E * I);
  console.log(kg, 'kg', h, 'm J', (kg * 9.8 * h).toFixed(0), '부러지는 일', U.toFixed(0), '정적 하중', (Pc / 9.8).toFixed(0) + 'kg', '조각', w.T.all().filter((x) => x.kind === 'B').length, JSON.stringify(w.show('B').map((v) => v[1].p)), 'W', JSON.stringify(w.show('W')[0][1].p));
}
