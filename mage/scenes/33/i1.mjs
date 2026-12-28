// 혼자 빠진 이가 기슭까지 몇 m면 스스로 나오나. 네모난 못(z ±7), 지침 10, 40분
import { go } from './s.js'; import { ground } from '../../engine/test/kit4.js';
for (const h of [3, 4.7, 5.2, 5.4, 5.6, 5.8, 6.4]) { const I = (x, z) => Math.abs(x) < h && Math.abs(z) < 7;
  const w = go({ gnd: ground((x, z) => (I(x, z) ? -250 : 0), (x, z) => (I(x, z) ? 235 : 0)), x0: 0, tired: 10, hold: 0, sec: 0, v: { mate: undefined }, mate: { mate: undefined, at: [-7.7, 0, 7.7], dir: [-1, 0, 0], nature: { 인정: 0, 겁: 1 }, body: { tired: 95 } } });
  let end = '40분 뒤 떠 있음'; for (let t = 0; t < 2400; t += 10) { w.run(10); const b = w.own.bodies.read.of(w.k(0)); if (!b.alive) { end = t + '초에 숨짐'; break; } if (b.told.deep === undefined && t > 120) { end = t + '초에 나옴'; break; } }
  console.log('못의 반 너비', h, end, w.at(0).map((v) => v.toFixed(1)).join(','), '막힘', w.log[0].flatMap((v) => v.felt ?? []).filter((f) => f.what === 'blocked').length); }
