// 카드 5: 배고픔이 아닌 느낌에도 걸리나. 물이 없는 데서 마가 두고두고 목을 축인다고 잘못 안 사람
import { yard, ate, body, show, sum } from './lib.mjs';
const go = (n, K, o) => { globalThis.KNOW = K; const w = yard({ food: ['구운 마'], n: 14, ...o }), e = ate(w, 1, '구운 마'); show(n, '마', sum(e), '때', e.slice(0, 8).map((x) => [x[0], x[3]]), body(w)); };
go('마가 두고두고 목을 축인다고 앎, 물 없음', { 'l 1': { thirst: -8 } }, { H: 8, x: 60, who: { body: { thirst: 70, hunger: 5 } } });
go('마가 두고두고 몸을 데운다고 앎, 추운 밤', { 'l 1': { cold: -8 } }, { H: 5, h: 19, who: { body: { cold: 75, hunger: 5 } } });
go('마가 두고두고 고단함을 푼다고 앎', { 'l 1': { tired: -8 } }, { H: 5, who: { body: { tired: 75, hunger: 5 } } });
