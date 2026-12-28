// 카드 5: 아직 듣고 있는 것. 앎은 KNOW 로 태어날 때 넣는다(법칙을 뺀 사본과 안 뺀 사본에만 있는 자리)
const [, , how] = process.argv;
import { yard, ate, body, know, show, sum } from './lib.mjs';
const go = (n, K, o) => { globalThis.KNOW = K; const w = yard({ food: ['구운 마'], n: 14, ...o }), e = ate(w, 1); show(n, '마', sum(e.filter((x) => x[2] === '구운 마')), '때', e.filter((x) => x[2] === '구운 마').slice(0, 7).map((x) => [x[0], x[3]]), '물', sum(e.filter((x) => x[2] === '개울물')), body(w)); return w; };
go('여느 한나절', null, { H: 12 });
go('구운 마가 두고두고 배고픔을 푼다고 앎(-8/시간)', { 'l 1': { hunger: -8 }, 'e 1': { hunger: 0 } }, { H: 12, who: { body: { hunger: 55 } } });
go('물이 두고두고 목을 축인다고 앎', { 'l 2': { thirst: -11 }, 'e 2': { thirst: 0 } }, { H: 10, who: { body: { thirst: 55 } } });
go('구운 마가 두고두고 배김을 푼다고 앎(민간요법)', { 'l 1': { sore: -8 } }, { H: 5, who: { body: { sore: 80, hunger: 5 } } });
go('구운 마가 두고두고 앓게 한다고 앎(5/시간)', { 'l 1': { sick: 5 } }, { H: 10, who: { body: { hunger: 70 } } });
