// 카드 1: 구운 마가 어느 날부터 배를 안 채운다. 몇 번 만에 믿음을 버리나
import { yard, ate, body, know, show, sum } from './lib.mjs';
const w = yard({ food: ['구운 마'], n: 20, H: 14, truth: { '구운 마': { eat: { kcal: 0, L: 0 } } } }), e = ate(w, 1, '구운 마');
show('열량 0', e.length, '끼', sum(e), '개', e.slice(0, 8).map((a) => [a[0], a[3]]), body(w).hunger, know(w, 1, /마 먹기/));
