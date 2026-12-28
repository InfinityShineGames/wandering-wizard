import { eve } from './p.mjs';
const go = (n, f) => { const w = eve(f, { H: 0.01 }), S = new Set(); for (let i = 0; i < 300; i++) { w.run(60); const d = w.mind(1).doing; if (d) S.add(d.what + (d.key?.by ? ' 불 곁' : '')); } console.log(n, [...S].join(' / ')); };
go('원본', () => {});
go('23 안 따뜻하더라', (l) => (l.body = l.body.filter((r) => r.gap === undefined)));
go('24 다치더라', (l) => l.body.forEach((r) => r.gap !== undefined && r.l.push({ what: 'hurt', rate: 80, for: 3600 })));
