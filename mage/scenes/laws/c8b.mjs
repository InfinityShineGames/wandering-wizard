// 카드 8: 놀란 수(J)와, 놀라서 다시 고른 보람. 잠자는 줄은 빼고 센다
import { yard, day, scat, spots, tale, ate, body, show, sum } from './lib.mjs';
const out = (k, w) => { const t = tale(w), L = w.own.ledger.read.lines().filter((l) => l.why !== '잠'); show(k, '놀람', globalThis.J ?? 0, '깨어 고름', L.length, '몸짓', w.did(1).length, body(w), t.m + 'm'); globalThis.J = 0; };
out('하루', day());
{ const w = yard({ H: 1, h: 10, who: { body: { tired: 80, hunger: 5, thirst: 5 } } }); w.bench.sub.submit([['bodies.need', w.k(1), { thirst: 50 }]], 0); w.run(1800); out('쉬는 가운데 갑자기 목마름 +50', w); show('  마신 때', ate(w, 1, '개울물').map((a) => a[0])); }
{ const w = yard({ H: 4, h: 10, who: { body: { tired: 5, hunger: 60 } }, food: ['구운 마'], n: 6, truth: { '구운 마': { eat: { kcal: 20, L: 0 } } } }); out('먹어도 배가 거의 안 참', w); }
{ const w = yard({ H: 5, h: 9, sky: '비', who: { body: { cold: 10 } } }); out('비 맞는 낮', w); }
