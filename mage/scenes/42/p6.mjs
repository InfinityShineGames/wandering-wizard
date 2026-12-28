import { day, eve } from './p.mjs';
const w = eve(() => {}, { H: 3 }), m = w.mind(1);
console.log('믿는 나뭇가지:', JSON.stringify(m.look[0]), '곁의 재(믿음):', JSON.stringify(m.more.filter((q) => q.like === '재').map((q) => [q.p.map((v) => +v.toFixed(2)), q.n])), '참 재:', JSON.stringify(w.T.all().filter((o) => o.kind === '재').map((o) => [o.at.p?.map((v) => +v.toFixed(2)), o.n])));
console.log(w.did(1).filter((d) => d.how).map((d) => [d.how, d.act.what.like ?? 'hand', d.sec, JSON.stringify(d.got), d.t0 ?? d.t ?? d.at]).join('\n'));
