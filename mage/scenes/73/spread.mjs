// 짝(V, 12-29): 0.12m로 바짝 대면 붙어야 한다. 안 붙으면 아무것도 안 붙는 장면이다
// 검토 73 P · C: 떨어져 놓인 얇은 널과 토막에 불이 옮나. 하나씩 따로 놓고 1분마다 본다. MAGE=<mage 폴더> node scenes/73/spread.mjs
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { yard, live } = await import(E + 'test/yard.js'), box = (mat, h) => [{ mat, parts: [{ block: [0, h[1], 0], h }] }, {}];
const KINDS = { 나무토막: box('나무', [0.05, 0.05, 0.05]), 얇은널: box('나무', [0.05, 0.05, 0.004]), 눕힌널: box('나무', [0.05, 0.004, 0.05]) };
for (const [kind, d] of [['얇은널', 0.12], ['얇은널', 0.8], ['얇은널', 1.2], ['얇은널', 2], ['얇은널', 3], ['눕힌널', 1.2], ['나무토막', 0.8], ['나무토막', 1.2]]) {
  const w = live(yard('brook', { kinds: KINDS, air: { day: 14, night: 14, rain: 0 }, start: 0, first: [{ kind: '디딤나무', at: { p: [0, 0, 0] } }, { kind, at: { p: [d, 0, 0] } }] }), { plans: {} }), b = w.all('디딤나무')[0], k = w.all(kind)[0].k, L = [];
  w.own.things.do.turn(b.k, { heat: 600 }); w.own.fire.do.light({ k: b.k, t: w.own.time.read.now(), W: 0 });
  let lit = 0; for (let m = 1; m <= 45 && !lit; m++) { w.run(60); const o = w.T.of(k), t = w.own.time.read.now(), q = w.bench.from.burn.warmth(w.T.at(k, t).p, w.T.form(k).reach, k, w.T.boxes(k, t)).q, f = w.own.fire.read.of(k); if (f) lit = m; if (m < 8 || m % 10 === 0 || f) L.push(`${m}분 ${(o.s.heat ?? 14).toFixed(0)}도${o.s.skin ? '/겉' + (o.s.heat + o.s.skin).toFixed(0) : ''}${o.s.spot ? '/데운 데' + (o.s.heat + o.s.spot).toFixed(0) : ''} ${Math.round(q)}W/㎡${f ? ' 붙음(' + (f.from === b.k ? '그 불에서' : f.from) + ')' : ''}`); }
  console.log(`${kind} ${d}m: ${L.join(' → ')}`);
}
