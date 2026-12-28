// 카드 6: 한 무더기로 있는 먹을 것과 물에서 한 번에 얼마나 삼키나
import { yard, ate, show, sum, gulp, body } from './lib.mjs';
const go = (n, x, z, o) => { const w = yard({ food: [], more: [{ kind: '구운 마', n: 6, at: { p: [x, 0, z] } }], H: o.H ?? 3, x: 5, who: { p: o.p ?? [-6, 0, 6.5], body: { hunger: o.hu ?? 60, thirst: o.th ?? 5 } }, mut: o.mut }), e = ate(w, 1); show(n, '마', e.filter((a) => a[2] === '구운 마').map((a) => [a[0], a[3]]), '물', e.filter((a) => a[2] === '개울물').map((a) => [a[0], a[3]]), body(w).hunger, body(w).thirst); };
for (const hu of [30, 60, 85]) go('코앞 배고픔 ' + hu, -5.5, 5.5, { hu });
for (const hu of [30, 60, 85]) go('14m 밖 배고픔 ' + hu, -6, -7, { hu });
go('하나면 100 풀린다고 앎 60', -5.5, 5.5, { mut: (l) => (gulp(l, 1).find((x) => x.what === 'hunger').rate = -25) });
for (const th of [30, 60, 85]) go('물가 곁 목마름 ' + th, -5.5, 5.5, { hu: 5, th, p: [4, 0, 0] });
for (const th of [30, 60, 85]) go('물 12m 밖 목마름 ' + th, -5.5, 5.5, { hu: 5, th });
