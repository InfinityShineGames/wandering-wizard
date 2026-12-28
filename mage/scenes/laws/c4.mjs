// 카드 4: 앓고 다치는 데의 끝
import { yard, ate, body, show, sum, gulp } from './lib.mjs';
const all = (what, v) => (l) => [0, 1].forEach((i) => gulp(l, i).push({ what, rate: v / 4, for: 14400 }));
const go = (n, what, v, init) => { const w = yard({ food: ['구운 마'], n: 8, H: 30, who: { body: { hunger: 50 } }, mut: all(what, v), init }), e = ate(w, 1, '구운 마'); show(n, '첫 끼', e[0]?.slice(0, 1) ?? '없음', e.length, '번', sum(e), '개', body(w).hunger, body(w).sick); };
go('먹으면 90 앓더라, 멀쩡', 'sick', 90);
go('먹으면 90 앓더라, 벌써 앓음 90', 'sick', 90, (w) => w.bench.sub.submit([['bodies.ail', w.k(1), 90]], 0));
go('먹으면 90 다치더라, 멀쩡', 'hurt', 90);
go('먹으면 90 다치더라, 벌써 다침', 'hurt', 90, (w) => w.bench.sub.submit([['bodies.hurt', w.k(1), 'arm', 90]], 0));
go('먹으면 20 앓더라, 멀쩡', 'sick', 20);
