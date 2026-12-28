// 붙은 데에서 번지는 불(74-4). 붙는 순간 지닌 열이 뛰지 않고, 붙은 몫이 이어져 넓어진다. node scenes/C/spreads.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, { scene } = await import(M + '/engine/test/kit4.js'), { load } = await import(M + '/engine/0-land/load.js');
const K = load('brook'), kinds = Object.fromEntries(['디딤나무', '침대', '나뭇가지'].map((k) => [k, K.known.kinds[k]]));
for (const [kind, x, wet] of [['나뭇가지', 0.31], ['디딤나무', 0.4], ['침대', 0.54], ['침대', 0.54, 0.6], ['침대', 0.9]]) {
  const w = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind, at: { p: [x, 0, 0] } }], { more: { kinds, top: { first: [{}, { s: wet ? { wet } : {} }] } }, light: [['짚단', 0]] }), k = w.find(kind).k, B = w.bench.from.burn, L = [];
  const H = () => { const o = w.T.of(k), r = B.rind(k); return (r.C * o.s.heat + r.deep * (o.s.core ?? o.s.heat)) / 1e6; };
  let h = H();
  for (let i = 1; i <= 20; i++) { w.run(60); const o = w.T.of(k), f = w.own.fire.read.of(k); if (!o) { L.push(i + '분 다 탐'); break; } const g = H(); L.push(`${i}분 ${o.s.heat.toFixed(0)}도${f ? ` 붙은 몫 ${(f.on ?? 1).toFixed(2)} ${(f.W / 1000).toFixed(0)}kW` : ''} +${(g - h).toFixed(1)}MJ 탄 ${((o.s.burnt ?? 0) * 100).toFixed(0)}%`); h = g; }
  console.log(`${kind} ${x}m${wet ? ' 젖음 ' + wet : ''} (껍질 1도에 ${(B.rind(k)?.C / 1000 || 0).toFixed(0)}kJ)\n  ${L.join('\n  ')}`);
}
