// 검토 76. 비 오는 비탈마을의 진짜 땅에서 10m 를 간다. MAGE=<딴 판의 mage> 로 견준다. node scenes/76/wetrun.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, { load } = await import(M + '/engine/0-land/load.js'), { build } = await import(M + '/engine/3-run/build.js'), { steady } = await import(M + '/engine/test/skies.js'), { man } = await import(M + '/engine/test/kit.js');
console.log('판', M);
for (const land of ['hill', 'river']) for (const [rain, soak] of [[0, 1], [12, 1800]]) {
  const L0 = load(land), g = L0.known.ground, L = { ...L0, truth: { ...L0.truth, sky: steady({ rain, wind: 1, air: L0.truth.sky.air }) } }, w = build(L, { strict: false, people: [] }), G = w.bench.own.ground.read; w.run(soak);
  const from = w.bench.from, R = { n: 0, slow: 0, v: [] }; const h = G.half;
  /* 걸을 만한 데를 고르게 훑어 거기서 한 걸음 앞으로 낼 수 있는 빠르기를 본다 */ let mu = [];
  for (let x = -h + 2; x < h - 2; x += 1.5) for (let z = -h + 2; z < h - 2; z += 1.5) { const y = G.y(x, z); if (y === null || G.level(x, z) !== null) continue; mu.push(from.grips ? from.grips(w.bench.own.things.read.all()[0].k, 0, [x, y, z]) : NaN); }
  mu.sort((a, b) => a - b); console.log(`${land} 비 ${rain}mm ${soak}초: 땅의 문질림(물건 하나와) 가운데 ${mu[mu.length >> 1]?.toFixed(3)} 가장 작은 ${mu[0]?.toFixed(3)} 데 ${mu.length}`);
}
