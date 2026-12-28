// 볕은 하나다(76-4 · 경2-15). 누운 땅, 해를 마주 보는 쪽, 빛깔이 먹는 몫, 그늘. node scenes/C/sun.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, { scene } = await import(M + '/engine/test/kit4.js');
const hue = { 검은돌: 0.05, 잿빛돌: 0.5, 흰돌: 0.95 }, N = Object.keys(hue);
const go = (sky, roof) => scene(N.map((kind, i) => ({ kind, at: { p: [3 * i, 0, 0] } })), { sky, more: { kinds: Object.fromEntries(N.map((k) => [k, { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.2, 0.05, 0.2] }] }])), truth: Object.fromEntries(N.map((k) => [k, { hue: [hue[k], hue[k], hue[k]] }])), top: { start: 5 * 3600 } } });
const w = go({ wind: 2 }), m = w.bench.from.mantle, L = w.bench.from.light;
for (let h = 5; h <= 20; h++) {
  const s = L?.now?.() ?? { sun: 0, sky: 0 };
  console.log(`${h}시 곧은 볕 ${s.sun.toFixed(0)} · 하늘 ${s.sky.toFixed(0)} · 누운 땅 ${m.glow([10, 0, 10]).toFixed(0)}W/㎡ · ${N.map((k) => `${k} ${m.skin(w.find(k).k).W.toFixed(0)}W ${w.T.of(w.find(k).k).s.heat.toFixed(1)}도`).join(' · ')} · 공기 ${m.around(w.find(N[0]).k).air.toFixed(1)}`);
  w.run(3600);
}
