// 검토 76. 볕의 셈이 둘이다: 빛의 것(0-kernel/light.js)과 열의 것(1-world/2-from/mantle.js 의 glow, sky.sun). 맑은 날 트인 땅 1㎡. node scenes/76/sun.mjs
import { sunAt, daylight } from '../../engine/0-kernel/light.js';
import { darkAt } from '../../engine/0-kernel/day.js';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../../engine/1-world/2-from/mantle.js', import.meta.url), 'utf8'), SUN = 800 * 0.7, BEAM = +src.match(/BEAM = ([\d.]+)/)?.[1];
console.log('열의 셈: SUN', SUN, 'BEAM', BEAM);
for (const h of [5.5, 6, 6.5, 7, 8, 10, 12, 15, 17, 18, 18.5]) { const s = sunAt(h), d = daylight(s.up, 0); console.log(`${h}시: 빛의 셈 ${(d.sun * s.up + d.sky).toFixed(0)}W/㎡ · 열의 셈 ${(SUN * (1 - darkAt(h)) * BEAM).toFixed(0)}W/㎡(먹는 몫 곱하기 앞 ${(SUN * (1 - darkAt(h))).toFixed(0)})`); }
