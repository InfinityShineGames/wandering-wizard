// 외침만 듣고 빈 물로 간 이. 빠졌다는 이는 벽 뒤 뭍에 멀쩡히 있다
import { town, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { sum, fine } from './s.js';
const box = (a, b, d, zz = 5) => { const I = (x, z) => x > a && x < b && Math.abs(z) < zz; return ground((x, z) => (I(x, z) ? -d : 0), (x, z) => (I(x, z) ? Math.max(0, d - 15) : 0)); };
const run = (n, { g = box(0, 6, 250), p = [3, -0.5, 0], sec = 3600, T = 10, truth = 0, times = 1 } = {}) => {
  const say = { acts: [rest(60)], say: { to: 'all', loud: 1, c: { s: 'sunk', w: { nm: '가0' }, p } } };
  const w = town([{ home: 0, at: [-7, 0, 7], dir: [0, 0, 1], body: fine }, { home: 0, at: [-4, 0, 5], dir: [1, 0], body: fine, nature: { 말수: 0 } }, { home: 0, at: [-2, 0, 0], dir: [1, 0], likes: { 0: 50 }, nature: { 겁: 0, 인정: 0.9 }, body: { ...fine, tired: T } }],
    [{ kind: '벽', at: { p: [-6.5, 0, 4.5] } }], { homes: [[-6, -6]], ground: g, more: wild('맑음'), force: { 0: [[rest(sec)]], 1: Array(times).fill(say).concat([[rest(sec)]]) } });
  const seen = []; for (let t = 0; t < sec; t += 30) { w.run(30); seen.push(w.at(2)[0].toFixed(0)); }
  const m = w.mind(2);
  console.log(n, '::', sum(w), '| 기억', JSON.stringify(m.wet), '| x자취', seen.filter((v, i) => i % 6 === 0).join(' '));
};
run('못 6m 한 번 외침');
run('못 6m 두 시간', { sec: 7200 });
run('못 12m 가운데', { g: box(-1, 7, 250, 7), p: [3, -0.5, 0], sec: 7200 });
