// 카드 4: 다칠 것을 두고 벌써 앓는지를 읽나
import { yard, ate, body, show, sum, gulp } from './lib.mjs';
for (const [what, own] of [['hurt', 'sick'], ['hurt', null], ['sick', 'hurt']]) { const w = yard({ food: ['구운 마'], n: 8, H: 12, who: { body: { hunger: 50 } }, mut: (l) => [0, 1].forEach((i) => gulp(l, i).push({ what, rate: 22.5, for: 14400 })), init: (w) => own && w.bench.sub.submit([own === 'sick' ? ['bodies.ail', w.k(1), 90] : ['bodies.hurt', w.k(1), 'body', 80]], 0) }), e = ate(w, 1, '구운 마'); show('먹으면', what === 'hurt' ? '다친다' : '앓는다', '고 앎, 벌써', own, '첫 끼', e[0]?.[0] ?? '없음', body(w)); }
