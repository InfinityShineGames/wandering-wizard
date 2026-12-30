// 막힌 작은 상자 속에 달군 돌을 젖은 천 위에 놓는다. 그 속의 김이 누르는 만큼(kPa)과 온도. node scenes/E17/steam.mjs   ENG=<딴 engine>
const E = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname, { scene } = await import(E + '/test/kit4.js');
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }), x = 0.1;
for (const hot of [15, 300, 800]) {
  const L = [['옆x', 0, 0, -0.16], ['옆x', 0, 0, 0.16], ['옆z', -0.16, 0, 0], ['옆z', 0.16, 0, 0], ['뚜껑', 0, 2 * x, 0], ['빨래', 0, 0, 0], ['돌멩', 0, 0.0101, 0]].map(([kind, ...p]) => ({ kind, at: { p }, s: kind === '돌멩' ? { heat: hot, core: hot } : kind === '빨래' ? { wet: 1 } : {} })),
    w = scene(L.map(({ s, ...o }) => o), { sky: { air: { day: 15, night: 15 }, wind: 0.2, cover: 1, damp: 0.6 }, more: { kinds: { 옆x: box('돌', [0.17, x, 0.01]), 옆z: box('돌', [0.01, x, 0.15]), 뚜껑: box('돌', [0.2, 0.01, 0.2]), 돌멩: box('돌', [0.05, 0.05, 0.05]), 빨래: box('천', [0.14, 0.005, 0.14]) }, top: { first: L } } }),
    T = w.own.things.read, now = w.own.time.read.now, p = [0, 0.18, 0], R = [];
  try { for (let i = 0; i < 8; i++) { w.run(60); const q = T.all().find((o) => o.kind === '빨래'); R.push([+w.bench.from.room.has(p, now()).toPrecision(3), Math.round(w.bench.from.room.at(p, now())), +(q?.s.wet ?? 0).toFixed(2)].join('/')); } } catch (e) { R.push('섬 ' + e.message.slice(0, 80)); }
  console.log('돌', hot + '도', 'V', w.bench.from.room.cell(p)?.V.toFixed(4), '[kPa/도/천의 젖음]', R.join(' '));
}
