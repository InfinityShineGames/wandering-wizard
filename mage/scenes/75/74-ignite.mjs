// 검토 74-2: 불이 옮아 붙은 첫 분에 그것이 지닌 열이 얼마나 느나. 그동안 곁의 불이 낸 열과 제가 태운 것이 낸 열을 다 더한 것과 견준다. MAGE=<딴 판의 mage> node scenes/74/ignite.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, { scene } = await import(M + '/engine/test/kit4.js'), { load } = await import(M + '/engine/0-land/load.js');
const K = load('brook'), kinds = Object.fromEntries(['디딤나무', '침대', '나뭇가지'].map((k) => [k, K.known.kinds[k]]));
for (const [kind, x] of [['나뭇가지', 0.31], ['디딤나무', 0.4], ['침대', 0.54]]) {
  const w = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind, at: { p: [x, 0, 0] } }], { more: { kinds }, light: [['짚단', 0]] }), k = w.find(kind).k, B = w.bench.from.burn, H = () => { const o = w.T.of(k), r = B.rind(k); return r.C * (o.s.heat ?? 22) + r.deep * (o.s.core ?? o.s.heat ?? 22); }, fuel = (o) => { const q = B.fuel(o); return q.kg * q.heat; }, straw = fuel(w.find('짚단')), f0 = fuel(w.T.of(k)), h0 = H(), T0 = w.T.of(k).s.heat ?? 22; let i = 0;
  while (i < 60 && !w.own.fire.read.of(k)) w.run(10), (i += 1);
  w.run(60); const o = w.T.of(k), s = w.find('짚단'), near = straw * (s ? (s.s.burnt ?? 0) : 1), own = f0 * (o?.s.burnt ?? 0), dH = o ? H() - h0 : NaN;
  console.log(`${kind}: ${i * 10}초쯤 붙음, 그 뒤 60초. ${T0.toFixed(0)}도 → ${o?.s.heat?.toFixed(0)}도(속 ${o?.s.core?.toFixed(0)}). 지닌 열이 ${(dH / 1e6).toFixed(1)}MJ 늚. 그동안 짚단이 탄 열 다 ${(near / 1e6).toFixed(1)}MJ, 제가 탄 열 ${(own / 1e6).toFixed(2)}MJ → 없던 열 적어도 ${((dH - near - own) / 1e6).toFixed(1)}MJ. 제 불의 세기 ${(w.fires().find((f) => f.k === k)?.W ?? 0).toFixed(0)}W`);
}
