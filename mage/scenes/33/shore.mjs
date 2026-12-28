// 네모난 못의 물가가 어디 놓이면 못 나오나. 너비만 바꾼다(지침 10, 10분)
import { go } from './s.js'; import { ground } from '../../engine/test/kit4.js';
for (const h of [2.4, 3, 3.4, 4, 4.4, 5, 5.4, 6, 6.4]) { const I = (x, z) => Math.abs(x) < h && Math.abs(z) < 7;
  const w = go({ gnd: ground((x, z) => (I(x, z) ? -250 : 0), (x, z) => (I(x, z) ? 235 : 0)), x0: 0, tired: 10, hold: 0, sec: 0, v: { mate: undefined }, mate: { mate: undefined, at: [-7.7, 0, 7.7], dir: [-1, 0, 0], nature: { 인정: 0, 겁: 1 }, body: { tired: 95 } } });
  let end = '10분 뒤에도 물속'; for (let t = 0; t < 600; t += 10) { w.run(10); const b = w.own.bodies.read.of(w.k(0)); if (b.told.deep === undefined && t > 60) { end = t + '초에 나옴'; break; } }
  console.log('못의 반 너비', h, '물가', Math.round(h * 2) / 2, end, w.at(0).map((v) => v.toFixed(1)).join(',')); }
