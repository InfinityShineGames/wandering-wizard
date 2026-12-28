// 자는 밤: 배김이 60을 넘으면 깨나. 바닥을 바꿔 잰다
import { spots, scat } from './lib.mjs';
const w = scat(spots(11)); let was = 0, L = [];
for (let i = 0; i < 24 * 60; i++) { w.run(60); const b = w.own.bodies.read.all()[0], g = w.mind(1).self.g; const s = (b.asleep ? 'zz' : '..') + w.mind(1).self.pose; if (s !== was) { was = s; L.push(((w.mind(1).t / 3600) % 24).toFixed(2) + ' ' + s + ' sore' + Math.round(g.sore) + ' sl' + Math.round(g.sleepy) + ' ti' + Math.round(g.tired) + ' ' + w.mind(1).doing?.what + ' ' + w.at?.(1).map((v) => v.toFixed(1))); } }
console.log(L.join('\n'));
