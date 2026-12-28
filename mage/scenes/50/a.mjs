// 하루: 같은 몸짓이 몇 번인가. node a.mjs <씨>
import { scat, spots, tale, day } from '../../engine/test/lives.js';
const s = +process.argv[2], H = +(process.argv[3] ?? 16), t0 = Date.now();
const w = s < 0 ? day(() => {}, { H }) : scat(spots(s)); if (s >= 0) w.run(H * 3600);
const t = tale(w);
console.log('씨', s, H, 'h', JSON.stringify(t.n), JSON.stringify(t.g), '상처', t.wounds, 'm', t.m, (Date.now() - t0) / 1000 + 's');
