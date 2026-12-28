// 카드 6: 다시 오는 값이 큰 사람은 한 번에 더 먹나
import { yard, ate, show, body } from './lib.mjs';
for (const [부지런, tired] of [[0, 80], [1, 5]]) { const w = yard({ food: [], more: [{ kind: '구운 마', n: 6, at: { p: [-6, 0, -7] } }], H: 2, who: { nature: { 부지런 }, body: { hunger: 45, thirst: 5, tired } } }); show('부지런', 부지런, '고단함', tired, ate(w, 1, '구운 마').map((a) => [a[0], a[3]]), body(w).hunger); }
