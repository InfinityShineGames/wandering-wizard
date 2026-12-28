// 찾아 나선 분을 바로 적나. 벽 너머에 물이 있고 물가를 모르는 사람. node hunt.mjs
import { yard, g } from '../51/kit.mjs';
import { side, door } from '../../engine/test/live.js';
const w = yard({ H: 0, x: 900, n: 2, food: ['익은 마'], who: { p: [0, 0, 1], body: { thirst: 80 } }, more: [...door(-2, 0.6), ...(process.argv[2] ? side(4, -8, 8) : [])] });
let last = '', real = 0; for (let t = 0; t < 5400; t += 5) { w.run(5); const m = w.mind(1), d = m.doing ?? {}; if (d.hunt) real += 5 / 60; const s = d.what + JSON.stringify(d.key) + d.t + m.hunt.min; if (s !== last && (d.hunt || last.includes('edge') || last.includes('place'))) console.log((w.own.time.read.now() / 60).toFixed(1), d.what, JSON.stringify(d.key), '적은 분', m.hunt.min.toFixed(2), '정말', real.toFixed(2), '찾음', m.hunt.got); last = s; }
console.log(g(w), w.mind(1).hunt, real.toFixed(2));
