// 침대 곁과 밑에 누웠다가 일어선다. 침대가 얼마나 옮고 기우나, 그이는 섰나. node scenes/W23/beside.mjs
import { yard, live, one } from '../../engine/test/yard.js';
import { pose, rest } from '../../engine/test/kit.js';
import { load } from '../../engine/0-land/load.js';
import { spin } from '../../engine/0-kernel/shape.js';
const B = load('brook').known.kinds.침대;
export const rises = ({ at, dir = [0.9260923597695476, -0.37729688731351957], to, x = 1, strong }) => {
  const Y = yard('brook', { people: [one(1, [2.5, 0, 2.5], strong ? { strong } : {})], first: [{ kind: '침대', at: { p: [0, 0, 0] } }], kinds: { 침대: [{ ...B, parts: B.parts.map((o) => ({ ...o, fill: x })) }, {}] } });
  const w = live(Y, { plans: { 1: [[pose('lie', [2.5, 0, 2.5], dir), rest(20)], [pose('stand', to), rest(1000)]] } }), k = w.k(1), [b] = w.all('침대');
  w.run(8);
  w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { p: at, q: w.T.at(k, 0).q }]], 0);
  w.run(40);
  const t = w.own.time.read.now(), a = w.T.at(b.k, t);
  return { kg: Math.round(w.T.kg(b.k)), 옮김: Math.hypot(...a.p).toFixed(2), 세움: spin(a.q, [0, 1, 0])[1].toFixed(2), 자세: w.T.pose(k), 사람: w.T.at(k, t).p.map((v) => +v.toFixed(2)).join() };
};
if (process.argv[1].endsWith('beside.mjs')) for (const x of [0.1, 1, 10]) {
  console.log(x, '비스듬히 곁', JSON.stringify(rises({ x, at: [0.438, 0, 1.0745], to: [0.5, 0, 1.1] })));
  console.log(x, '발만 밑    ', JSON.stringify(rises({ x, at: [0.1, 0, 1.4], dir: [0, 1], to: [0.1, 0, 1.4] })));
  console.log(x, '밑에서 곁으로', JSON.stringify(rises({ x, at: [0.45, 0, 0], dir: [0, 1], to: [0.7, 0, 0] })));
  console.log(x, '밑에서 바로', JSON.stringify(rises({ x, at: [0.1, 0, 0.5], dir: [0, 1], to: [0.1, 0, 0.5] })));
}
