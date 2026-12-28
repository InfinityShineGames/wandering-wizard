// 카드 6: 얼마나 삼키나. 까닭(먼 데 · 다음 끼 · 아는 덕)을 바꾼다
import { yard, ate, show, sum, gulp, body } from './lib.mjs';
const F = (x, z) => Array.from({ length: 6 }, (_, i) => ({ kind: '구운 마', at: { p: [x + i * 0.3, 0, z] } }));
const go = (n, o, more) => { const w = yard({ food: [], more, H: o.H ?? 5, ...o, who: { p: [-6, 0, 6.5], body: { hunger: o.hu ?? 60, thirst: 5 } } }), e = ate(w, 1, '구운 마'); show(n, e.map((a) => [a[0], a[3]]), body(w).hunger); };
for (const hu of [30, 60, 85]) go('코앞, 배고픔 ' + hu, { hu }, F(-5.5, 5.5));
for (const hu of [60, 85]) go('14m 밖, 배고픔 ' + hu, { hu }, F(-6, -7));
go('다음 끼가 없다(하나뿐)', { hu: 60 }, F(-5.5, 5.5).slice(0, 1));
go('덕을 반으로 앎', { mut: (l) => (gulp(l, 1).find((x) => x.what === 'hunger').rate /= 2) }, F(-5.5, 5.5));
go('하나면 100 풀린다고 앎', { mut: (l) => (gulp(l, 1).find((x) => x.what === 'hunger').rate = -25) }, F(-5.5, 5.5));
