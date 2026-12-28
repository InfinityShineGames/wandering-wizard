// 막대 위로 떨어뜨린 것이 막대를 지나가나. 초마다 자리를 본다
import { world, man, rest } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const L = 2;
const go = ({ kg = 20, h = 1, r = 0.035, kind = 'B', dx = 0, dz = 0, size = 0.1, show = 1, sec = 8, base = 0.4 }) => {
  const K = { ...more.kinds, B: { mat: '나무', parts: [{ rod: [[-L / 2, r, 0], [L / 2, r, 0]], r }] }, N: { mat: '나무', parts: [{ block: [0, r, 0], h: [L / 2, r, 0.2] }] }, S: { mat: '돌', parts: [{ block: [0, base / 2, 0], h: [0.05, base / 2, 0.3] }] }, W: { mat: '돌', parts: [{ block: [0, size, 0], h: [size, size, size] }], fill: kg / (8 * size ** 3 * 2500) } };
  const w = world([man(1, [0, 0, 5])], [{ kind: 'S', at: { p: [-0.95, 0, 0] } }, { kind: 'S', at: { p: [0.95, 0, 0] } }, { kind, at: { p: [0, base, 0] } }, { kind: 'W', at: { p: [3, 0, 0] } }], { 1: [[rest(1000)]] }, { more: { ...more, kinds: K } });
  const o = w.T.all().find((x) => x.kind === 'W'), top = base + 2 * r;
  w.run(2);
  w.bench.sub.submit([['things.move', o.k, 1, w.T.of(o.k).at, { p: [dx, top + h, dz] }]]);
  const R = [];
  for (let i = 0; i < sec; i++) { w.run(1); const a = w.T.of(o.k).at; R.push(w.T.at(o.k, w.own.time.read.now()).p.map((v) => v.toFixed(2)).join(',') + (a.way ? '~' : '') + (a.on ? '^' + w.T.of(a.on).kind : '')); }
  console.log(kind, 'r', r, 'kg', kg, 'h', h, 'dx', dx, 'dz', dz, 'top', top.toFixed(2), '|', R.slice(0, show).join('  '), '끝', R.at(-1), '막대 조각', w.T.all().filter((x) => x.kind === kind).length);
};
go({ show: 5 }); go({ h: 0.3, show: 5 }); go({ h: 0.02, show: 3 });
go({ kind: 'N', show: 5 }); go({ kind: 'N', h: 0.3, show: 5 }); go({ kind: 'N', kg: 60, h: 2, show: 5 });
for (const r of [0.015, 0.035, 0.07, 0.12]) for (const h of [0, 0.1, 0.5, 1.5]) go({ r, h, dz: 0.03, show: 2 });
for (const r of [0.01, 0.02, 0.05]) for (const h of [0, 0.5, 1.5, 4]) go({ kind: 'N', r, h, kg: 30, show: 2 });
