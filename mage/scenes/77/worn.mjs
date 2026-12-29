// 검토 77. 옷에 저절로 불이 붙는다(밖에서 데우지 않는다): 곁의 불이 옷에 옮는다. 붙은 몫 · 통째의 온도 · 살의 아픔과 상처. 마음 없이 누워만 있다. MAGE=<딴 판의 mage> 로 견준다. node scenes/77/worn.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, { scene } = await import(M + '/engine/test/kit4.js'), { man, rest } = await import(M + '/engine/test/kit.js');
console.log('판', M);
for (const [n, z, x] of [['맨몸', 0, 0.55], ['옷', 1, 0.55], ['옷', 1, 0.75]]) {
  const w = scene([{ kind: '짚단', n: 1, at: { p: [x, 0, 0] } }], { sky: { wind: 0 }, light: [['짚단', 0]], people: [man(1, [0, 0, 0], { at: { p: [0, 0, 0], dir: [0, 1], pose: 'lie' }, ...(z ? { clad: [{ kind: '옷' }] } : {}) })], plans: { 1: [[rest(1e6)]] } }), k = w.k(1), B = () => w.own.bodies.read.of(k), c = z ? w.T.worn(k)[0].k : 0, L = []; let was = '';
  for (let t = 1; t <= 600; t++) { w.run(1); const o = c && w.T.of(c), f = o && w.own.fire.read.of(c), s = `${o ? `옷 ${Math.round(o.s.heat / 5) * 5}도` : c ? '옷 없음' : ''}${f ? ` 불 ${((f.on ?? 1) * 100).toFixed(0)}% 겉 ${(f.hot ?? o.s.heat).toFixed(0)}도 ${(f.W / 1000).toFixed(1)}kW` : ''} 아픔 ${(100 * Math.max(0, ...Object.values(B().sear ?? {}).map((q) => q.p))).toFixed(0)} 상처 ${Object.entries(B().wounds).map(([p, v]) => p[0] + v.toFixed(0)).join('/')}${B().alive ? '' : ' 숨짐'}`; if (t % 60 === 0 || (f && was !== s && t % 60 === 1)) L.push(`${t}초 ${s}`); was = s; if (!B().alive) break; }
  console.log(`${n}, 불에서 ${x}m\n   ` + L.join('\n   '));
}
