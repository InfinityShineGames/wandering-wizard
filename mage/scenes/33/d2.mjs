// 물가에서 업힌 이가 깨면 어디로 내려서나. 물이 +x 쪽일 때와 -x 쪽일 때
import { town, carry, rest, go as walk } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
for (const s of [1, -1]) for (const x of [0.2, 0.4, 0.6, 0.8]) { const g = ground((a) => (a * s > 1 ? -250 : 0), (a) => (a * s > 1 ? 235 : 0));
  const w = town([{ home: 0, at: [0, 0, 0], likes: { 1: 60 } }, { home: 0, at: { p: [-0.6 * s, 0, 0], pose: 'lie' }, likes: { 0: 60 } }], [], { homes: [[-4 * s, -4]], ground: g, more: wild('맑음'), force: { 0: [[rest(3), carry({ p: [-0.6 * s, 0, 0], face: 1 }), walk([x * s, 0, 0]), rest(300)]], 1: [[rest(15)]] } });
  let off = null; for (let t = 0; t < 40; t++) { w.run(1); if (off === null && w.log[1].some((v) => v.self?.borne) && w.T.of(w.k(1)).at.back === undefined) off = [t, w.at(0), w.at(1)].map((v) => (Array.isArray(v) ? v.map((q) => +q.toFixed(2)).join(',') : v)); }
  console.log('물이', s > 0 ? '+x' : '-x', '업은 이 x', x * s, '내린 때 [초, 업은 이, 업힌 이]', JSON.stringify(off), '40초 뒤', w.at(1).map((v) => v.toFixed(2)).join(','), w.T.pose(w.k(1)), 'deep', w.own.bodies.read.of(w.k(1)).told.deep ?? '-'); }
