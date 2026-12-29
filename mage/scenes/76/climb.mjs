// 검토 76. 오르막에서 거의 서는 것: 젖은 땅의 여느 걸음, 가는 동안의 토막, 앞 판과 견줌. MAGE=<딴 판의 mage> 로 견준다. node scenes/76/climb.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, { scene, ground } = await import(M + '/engine/test/kit4.js'), { man } = await import(M + '/engine/test/kit.js');
const go = (pace, ...path) => ({ act: { do: 'go', path, pace } });
const run = (s, pace, { sky = '맑음', soak = 0, show, back } = {}) => {
  const y = (x) => (x + 7) * 100 * s, a = back ? 4 : -6, b = back ? -6 : 4, w = scene([], { sky, ground: ground(y), people: [man(1, [a, y(a) / 100, 0.25], { dir: [b - a, 0] })], plans: { 1: [[{ act: { do: 'rest' }, for: soak + 1 }, go(pace, [b, y(b) / 100, 0.25])]] } }), k = w.k(1);
  w.run(soak + 1); const x0 = w.at(1)[0]; let t = 0, S = []; while (t < 200) { w.run(1); t++; const o = w.T.of(k).at; if (o.way && S.length < 6 && S.at(-1)?.from !== o.from) S.push({ from: o.from, v: o.v, len: Math.abs(o.way.at(-1)[0] - o.way[0][0]) }); if (Math.abs(w.at(1)[0] - b) < 0.05) break; }
  const mu = w.bench.from.glide?.foot?.(k)?.mu; console.log(`${back ? '내리막' : '오르막'} ${s} · 걸음 ${pace} · ${JSON.stringify(sky)} ${soak}초 맞은 뒤: ${Math.abs(w.at(1)[0] - x0).toFixed(1)}m에 ${t}초(${(Math.abs(w.at(1)[0] - x0) / t).toFixed(2)}m/s) 문질림 ${mu?.toFixed(3)} 지침 ${w.own.bodies.read.of(k).g.tired.toFixed(1)}` + (show ? ' 처음 토막들 ' + S.map((q) => `${q.len.toFixed(2)}m를 ${q.v.toFixed(2)}m/s로`).join(' · ') : ''));
};
console.log('판', M); run(0.25, 1); run(0.3, 1, { show: 1 }); run(0.45, 0.3, { show: 1 }); for (const s of [0.05, 0.1, 0.15, 0.2, 0.25]) run(s, 0.3, { sky: { rain: 20, wind: 1 }, soak: 1800, show: s === 0.2 }); run(0.2, 0.3, { sky: { rain: 20, wind: 1 }, soak: 1800, back: 1 });
