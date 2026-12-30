// 턱에서 떨어진 만큼(gap)과 턱의 높이(h)마다 2m를 걷는 때(초)와 가장 빠른 빠르기. node scenes/E17/step.mjs   ENG=<딴 engine>
const E = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname, { man, go, rest } = await import(E + '/test/kit.js'), { ground, scene } = await import(E + '/test/kit4.js');
for (const h of [0, 0.05, 0.3, -0.3]) for (const gap of [0.3, 5e-14]) {
  const w = scene([], { ground: ground((x) => (x >= 0 ? 100 * h : 0)), people: [man(1, [-0.002 - gap, 0, 0.25], { strong: 12 })], plans: { 1: [[go([4, h, 0.25]), rest(99)]] } }), k = w.k(1), L = [];
  w.run(1); for (let i = 0; i < 9; i++) { const a = w.T.of(k).at; if (a.way) L.push([+a.v.toPrecision(4), a.end - a.from]); w.run(1); }
  console.log('턱', h, '틈', gap, '[빠르기, 초]', JSON.stringify(L[0]), '태운 J', Math.round(w.own.bodies.read.of(k).burn?.J ?? 0));
}
