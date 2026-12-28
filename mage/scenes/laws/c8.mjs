// 카드 8: 뜻밖이면 다시 고른다
import { yard, day, eve, scat, spots, tale, ate, body, know, show, sum } from './lib.mjs';
const n = (w) => w.own.ledger.read.lines().filter((l) => !l.keep).length, all = (w) => w.own.ledger.read.lines().length;
const out = (k, w) => { const t = tale(w); show(k, '물음', all(w), '바꿈', n(w), body(w), t.m + 'm', t.n); };
out('불 곁이 따뜻한 줄 앎', eve(() => {}, { cold: 60, H: 3 }));
out('불 곁이 따뜻한 줄 모름', eve((l) => (l.body = l.body.filter((r) => r.gap === undefined)), { cold: 60, H: 3 }));
out('불이 춥게 한다고 거꾸로 앎', eve((l) => l.body.forEach((r) => r.gap !== undefined && r.l.forEach((x) => x.what === 'cold' && (x.rate *= -1))), { cold: 60, H: 3 }));
out('누우면 배고픔이 풀린다고 앎', yard({ H: 6, who: { body: { hunger: 55 } }, mut: (l) => l.body.forEach((r) => r.pose === 'lie' && (r.l.find((x) => x.what === 'hunger').rate = -30)) }));
{ const w = yard({ H: 3, who: { body: { tired: 60 } } }); w.bench.sub.submit([['bodies.need', w.k(1), { cold: 60 }]], 0); w.run(3600); out('쉬다가 갑자기 추워짐(+60)', w); }
