// raise.mjs 가 눕히는 대로 눕혀 본다: 몸이 먼저 침대 속에 서 있다가 가장 높은 데의 높이로 눕는다
import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
import { boxOf, bounds } from '../../engine/0-kernel/shape.js';
const { known: K, truth: B } = load('brook'), h = bounds(K.kinds.침대.parts.map(boxOf)).hi[1];
for (const [n, eye, y] of [['도구대로', [0, 0, 0], h], ['곁에서 요 높이로', [0, 0, -1.4], 0.45]]) { const W = wild(null, { kinds: { 침대: K.kinds.침대 }, truth: B.kinds, mats: B.mats });
  const w = world([man(1, eye, { dir: [1, 0], body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], [{ kind: '침대', at: { p: [0, 0, 0] } }], { 1: [[{ act: { do: 'pose', pose: 'lie', at: [0, y, 0], ...(n === '도구대로' ? {} : { dir: [0, 1] }) } }, rest(8 * 3600)]] }, { ground: ground(), more: { ...W, top: { ...W.top, start: 22 * 3600 } } });
  w.run(120); const u = w.bench.from.under.of(w.k(1)); w.run(4 * 3600); console.log(n, 'h', y.toFixed(2), '안 됨', w.did(1).filter((d) => d.no).length, w.T.pose(w.k(1)), JSON.stringify(w.at(1).map((v) => +v.toFixed(2))), 'share', u?.share?.toFixed(2), 'soft', u?.soft?.toFixed(3), '네 시간 뒤 배김', Math.round(w.own.bodies.read.of(w.k(1)).g.sore)); }
