process.env.ENG = new URL('./eng', import.meta.url).pathname;
const { L } = await import('./lib.mjs');
const chill = (l) => l.body.forEach((r) => r.pose && r.sky === '밤' && (r.l.find((x) => x.what === 'cold').rate = 6));
const w = L.eve(chill, { bed: [-0.3, 0, -1.5], H: 0.0003 });
const f = (x) => JSON.stringify(x, (k, v) => (typeof v === 'number' ? (Number.isFinite(v) ? +v.toFixed(2) : String(v)) : v));
w.run(1810); let nd = w.did(1).length;
globalThis.LOG = (n, x) => (n === 'try' || n === 'null') && console.log('  ', n, f(x));
for (let i = 0; i < 26; i++) { w.run(1); const D = w.did(1).slice(nd); nd += D.length; for (const d of D) console.log(' 끝', d.do, d.act.how ?? '', f(d.act.what ?? {}), f(d.act.to?.p ?? d.act.path?.at(-1) ?? ''), d.no ? '안 됨' : '', d.cut ? '끊김' : '');
 const m = w.mind(1); if (D.length) console.log((m.t - 72000).toFixed(0), m.doing.what, f(m.doing.key), f(m.self.p), '안 된 것', f(m.fails.map((q) => [q.do, q.what, q.key, q.p, q.like, q.q, Math.round(m.t - q.t), q.sour]))); }
console.log(f(w.mind(1).more.map((o) => [o.like, o.n, o.p, o.look])));
const T = w.T.all().filter((o) => o.kind === '나뭇가지' || o.kind === '재').map((o) => [o.kind, w.T.at(o.k, w.own.time.read.now()).p]); console.log(f(T));
