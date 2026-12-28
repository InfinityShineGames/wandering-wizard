// 카드 3: 끝까지 간 느낌
import { yard, ate, body, know, show, sum, line, gulp, acts, g } from './lib.mjs';
const sick = (l, i, v) => gulp(l, i).push({ what: 'sick', rate: v / 4, for: 14400 }), row = (l, n) => l.body.find((r) => r.brink === n);
for (const v of [0, 4, 40]) { const w = yard({ food: ['구운 마'], n: 6, h: 9, H: 5, who: { body: { sleepy: 95 } }, mut: (l) => { row(l, 'sleepy').l.find((x) => x.what === 'sick').rate = v; } }); show('낮에 졸림 95, 앓음', v, line(w), body(w).sleepy); }
for (const v of [0, 1.5, 20]) { const w = yard({ food: ['구운 마'], n: 6, H: 8, who: { body: { hunger: 60 } }, mut: (l) => { sick(l, 1, 60); const r = row(l, 'hunger').l.find((x) => x.what === 'sick'); r.rate = v; } }), e = ate(w, 1, '구운 마'); show('먹으면 60 앓는다고 앎, 배고픔 끝의 앓음', v, '첫 끼', e[0], '모두', sum(e), body(w)); }
{ const w = yard({ food: ['구운 마'], n: 6, H: 6, who: { body: { hunger: 91 } } }), e = ate(w, 1, '구운 마'); show('배고픔 91', e[0], body(w).sick); }
{ const w = yard({ food: ['구운 마'], n: 6, h: 20, H: 9, sky: '비', who: { body: { cold: 88 } } }); show('비 맞는 밤', body(w), know(w, 1, /끝까지/)); }
