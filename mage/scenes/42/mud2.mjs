import { day, tale, gulp } from './p.mjs';
const lie = (l) => { for (const i of [15, 16, 17]) gulp(l, i).push({ what: 'hunger', rate: -10, for: 14400 }); }, more = [{ kind: '흙', n: 20, at: { p: [0, 0, 1] } }];
for (const H of (process.argv[2] ?? '0.2,1,2,4').split(',').map(Number)) { const t = Date.now(), w = day(lie, { H, more }), x = tale(w); console.log('흙이 배부르다고 아는 사람', H + '시간', '벽', ((Date.now() - t) / 1000).toFixed(1) + '초', JSON.stringify(x.n), JSON.stringify(x.g), '고쳐 안 것', JSON.stringify(w.mind(1).know).slice(0, 160)); }
