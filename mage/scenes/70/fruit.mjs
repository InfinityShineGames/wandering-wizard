// 검토 70: 매달린 열매와 바람. 그 자리의 바람이 조금씩 세질 때 떨어지는 몫이 이어지나, 벽 뒤는 덜 떨어지나
import { world, man, rest } from '../../engine/test/kit.js';
const GALE = 8.7, SHAKES = 43.5, q = (v) => Math.max(0, Math.min(0.6, (v - GALE) / SHAKES));
console.log('그 자리의 바람 -> 한 시간에 떨어지는 몫', [8, 8.7, 9, 10, 12, 15, 20, 30, 40].map((v) => `${v}:${q(v).toFixed(3)}`).join(' '));
console.log('앞의 식(10m 높이의 바람 w)     ', [11, 12, 13, 13.9, 14, 16.6, 20.7, 27.6].map((w) => `${w}:${(w >= 14 ? Math.min(0.6, (w - 12) / 60) : 0).toFixed(3)}`).join(' '));
