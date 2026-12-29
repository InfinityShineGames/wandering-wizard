// 검토 73 P · C: 불에서 떨어져 놓인 두꺼운 것이 몇 도가 되나. 불은 다 타면 새것으로 잇는다. MAGE=<mage 폴더> node scenes/73/near.mjs
const root = process.env.MAGE ?? decodeURIComponent(new URL('../..', import.meta.url).pathname).replace(/\/$/, ''), E = root + '/engine/';
const { yard, live } = await import(E + 'test/yard.js'), { level } = await import(E + '0-kernel/heat.js');
const box = (mat, h) => [{ mat, parts: [{ block: [0, h[1], 0], h }] }, {}], KINDS = { 나무토막: box('나무', [0.05, 0.05, 0.05]), 돌토막: box('돌', [0.05, 0.05, 0.05]), 얇은널: box('나무', [0.05, 0.05, 0.004]), 천뭉치: box('천', [0.05, 0.05, 0.05]) };
for (const d of [0.8, 1.2]) {
  const w = live(yard('brook', { kinds: KINDS, air: { day: 14, night: 14, rain: 0 }, start: 0, first: [{ kind: '디딤나무', at: { p: [0, 0, 0] } }, ...Object.keys(KINDS).map((kind, i) => { const a = (i * Math.PI) / 2; return { kind, at: { p: [d * Math.cos(a), 0, d * Math.sin(a)] } }; })] }), { plans: {} }), b = w.all('디딤나무')[0];
  w.own.things.do.turn(b.k, { heat: 600 }); w.own.fire.do.light({ k: b.k, t: w.own.time.read.now(), W: 0 });
  for (let m = 10; m <= 60; m += 10) { w.run(600); const t = w.own.time.read.now(), L = Object.keys(KINDS).map((kind) => { const o = w.all(kind)[0]; if (!o) return kind + ' 없어짐'; const q = w.bench.from.burn.warmth(w.T.at(o.k, t).p, w.T.form(o.k).reach, o.k, w.T.boxes(o.k, t)).q; return `${kind} ${Math.round(o.s.heat)}도${o.s.skin ? '(겉 ' + Math.round(o.s.heat + o.s.skin) + ')' : ''}${w.own.fire.read.of(o.k) ? '(탐)' : ''} 받는 ${Math.round(q)}W/㎡ 끝까지 데워도 ${Math.round(level(q, 14))}도`; }); console.log(`${d}m ${m}분 불 ${Math.round(w.bench.from.burn.fires().find((f) => f.k === b.k)?.W ?? 0)}W | ${L.join(' | ')}`); }
}
