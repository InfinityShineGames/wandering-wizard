// 외침만 듣고 뛰어든 이. 가: 본 적 없으면 세계가 선다(care.js:49). 나: 본 적 있으면 빈 물을 되풀이해 헤엄치나
import { town, rest, go as walk } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { sum, fine } from './s.js';
const box = (a, b, d, zz = 5) => { const I = (x, z) => x > a && x < b && Math.abs(z) < zz; return ground((x, z) => (I(x, z) ? -d : 0), (x, z) => (I(x, z) ? Math.max(0, d - 15) : 0)); };
const run = (n, { g = box(0, 6, 250), p = [3, -0.5, 0], sec = 3600, T = 10, seen = 1 } = {}) => { try {
  const say = { acts: [rest(60)], say: { to: 'all', loud: 1, c: { s: 'sunk', w: { nm: '가0' }, p } } };
  const w = town([{ name: '가0', home: 0, at: [-4, 0, 3], dir: [0, 0, 1], body: fine }, { home: 0, at: [-4, 0, 5], dir: [1, 0], body: fine, nature: { 말수: 0 } }, { home: 0, at: [-2, 0, 0], dir: seen ? [-0.5, 0.8] : [1, 0], likes: { 0: 50 }, nature: { 겁: 0, 인정: 0.9 }, body: { ...fine, tired: T } }],
    [{ kind: '벽', at: { p: [-6, 0, 5], q: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } }], { homes: [[-6, -6]], ground: g, more: wild('맑음'), force: { 0: [[rest(10), walk([-4, 0, 7], [-7, 0, 7]), rest(sec)]], 1: [[rest(30)], say, [rest(sec)]] } });
  const tr = []; for (let t = 0; t < sec; t += 60) { w.run(60); tr.push(w.at(2)[0].toFixed(0)); }
  console.log(n, '::', sum(w), '| 기억', JSON.stringify(w.mind(2).wet), '| x', tr.filter((v, i) => i % 5 === 0).join(' '));
} catch (e) { console.log(n, 'ERR', e.stack.split('\n').slice(0, 3).join(' ')); } };
run('본 적 있음 6m', {});
run('본 적 있음 6m 세 시간', { sec: 10800 });
run('본 적 있음 12m 가운데', { g: box(-1, 7.4, 250, 7), p: [3.2, -0.5, 0], sec: 7200 });
run('본 적 없음', { seen: 0 });
