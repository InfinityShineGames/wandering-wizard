// 58-1 · 48-633 · 40-3-2: 옷 입은 사람, 바람 1, 낮 20 밤 16. 잠자리 있음
import { yard, cnt, G, nm } from './mlib.mjs';
const [h, H, sleepy, air = 16] = process.argv.slice(2).map(Number), T = Date.now();
const w = yard({ n: 6, h, H: 0.02, sky: { wind: 1, air: { day: air + 4, night: air } }, who: { clad: [{ kind: '옷' }], body: { sleepy, tired: 40, hunger: 20, thirst: 15 } } });
let slept = 0, first = null; const L = [];
for (let t = 0; t < H * 60; t += 5) { w.run(300); const b = w.own.bodies.read.of(w.k(1)); if (!b.alive) { console.log('숨짐', t); break; } if (b.asleep) { slept += 5; first ??= t; } if (t % 60 === 0) L.push(`${b.asleep ? '잠' : w.mind(1).self.pose + ':' + w.mind(1).doing?.what}/${Math.round(b.g.sleepy)}/${Math.round(b.g.cold)}`); if (Date.now() - T > 160000) { console.log('여기까지', t); break; } }
const D = w.did(1), P = D.filter((d) => d.act.do === 'pose');
console.log(h + '시부터', H, '시간 졸림', sleepy, '기온', air, '| 잔 분', slept, '처음 잠든 분', first, '| 자세 바꿈', P.length, cnt(P), '|', cnt(D).slice(0, 500), G(w), '\n시간마다', L.join(' '), (Date.now() - T) / 1000);
