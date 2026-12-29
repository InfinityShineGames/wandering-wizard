// 검토 71 P: 어는 가운데 저장해 이으면. 없음 · 하나 · 열. MAGE=<P 의 mage> node scenes/71/ice.mjs
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { yard, live } = await import(E + 'test/yard.js');
const b = (c, h) => ({ block: c, h }), 독 = [{ mat: '질그릇', holds: 9, opens: 1, parts: [b([0, 0.01, 0], [0.12, 0.01, 0.12]), b([-0.11, 0.14, 0], [0.01, 0.12, 0.12]), b([0.11, 0.14, 0], [0.01, 0.12, 0.12]), b([0, 0.14, -0.11], [0.12, 0.12, 0.01]), b([0, 0.14, 0.11], [0.12, 0.12, 0.01])] }, {}];
for (const n of [1, 8]) for (const air of [-10, -0.5, 0, 3]) {
  const mk = (saved) => live(yard('brook', { kinds: { 독 }, air: { day: air, night: air, rain: 0 }, first: [{ kind: '독', at: { p: [0, 0, 0] } }, { kind: '개울물', n, at: { in: 0 } }] }), { plans: {}, saved });
  const a = mk(), kg = a.T.total(); a.run(5000);
  const c = mk(JSON.parse(JSON.stringify((a.save ?? a.bench.save)()))); a.run(9400); c.run(9400);
  const s = (w) => { const o = w.all('개울물')[0]; return o ? `${o.n.toFixed(4)}kg ${JSON.stringify(o.s)} 흐름 ${w.T.visc(o.k)}` : '없음'; };
  console.log(`물 ${n}kg ${air}도 네 시간:`, s(a), s(a) === s(c) ? '이은 것도 같다' : '이은 것은 다르다 ' + s(c), '무게', (a.T.total() - kg).toFixed(5));
}
