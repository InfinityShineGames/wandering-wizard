process.env.ENG = new URL('./eng', import.meta.url).pathname;
const { L } = await import('./lib.mjs');
const chill = (l) => l.body.forEach((r) => r.pose && r.sky === '밤' && (r.l.find((x) => x.what === 'cold').rate = 6));
const w = L.eve(chill, { bed: [-0.3, 0, -1.5], H: 0.0003 });
w.run(1826);
const f = (x) => JSON.stringify(x, (k, v) => (typeof v === 'number' ? (Number.isFinite(v) ? +v.toFixed(2) : String(v)) : v));
let B = [];
globalThis.LOG = (n, x) => B.push([n, x]);
for (let i = 0; i < 14; i++) { B = []; w.run(1); if (!B.length) continue; const m = w.mind(1); console.log('=====', (m.t - 72000).toFixed(0), '고름', m.doing.what, f(m.doing.key), '손', m.self.hands.map((h) => h.like + (h.n ?? 1)).join(), '남', B.filter((b) => b[0] === 'first').length);
  for (const [n, x] of B.filter((b) => b[0] === 'for')) console.log(' ', n, f(x));
  for (const most of [Infinity, 0]) { const S = B.filter((b) => b[0] === 'spot' && (most === Infinity) === (b[1].most === Infinity)).sort((a, b) => b[1].rate - a[1].rate).slice(0, 3); for (const [n, x] of S) console.log('  ', n, f(x)); }
  for (const [n, x] of B.filter((b) => b[0] === 'first')) { console.log('  first', x.best.toFixed(2)); for (const t of x.top) console.log('     ', f(t)); } }
const m = w.mind(1); console.log(m.more.map((o) => [o.like, o.n, o.p.map((v) => +v.toFixed(2)), f(o.look)]).join('\n'));
