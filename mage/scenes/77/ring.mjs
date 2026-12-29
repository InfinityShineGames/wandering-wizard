// 검토 77. 하나하나는 여린 불 여럿이 둘러 있다: 하나가 20W/㎡ 를 넘나 못 넘나로 받는 열이 뚝 갈리나. MAGE=<딴 판>. node scenes/77/ring.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, { scene } = await import(M + '/engine/test/kit4.js'), { man, rest } = await import(M + '/engine/test/kit.js');
console.log('판', M);
for (const N of [1, 8]) for (const r of [2, 3, 4, 5, 6, 7]) {
  const F = Array.from({ length: N }, (_, i) => ({ kind: '가지', at: { p: [r * Math.cos((2 * Math.PI * i) / N), 0, r * Math.sin((2 * Math.PI * i) / N)] } }));
  const w = scene([...F, { kind: '돌', at: { p: [0, 0, 0.6] } }], { sky: { wind: 0 }, people: [man(1, [0, 0, 0])], plans: { 1: [[rest(1e6)]] }, light: F.map((_, i) => ['가지', i]), more: { top: { start: 23 * 3600 } } }); w.run(61);
  const m = w.bench.from.mantle, f = w.fires(); const q = m.lit(w.k(1)); console.log(`불 ${N}개 ${r}m (하나 ${(f[0]?.W / 1000).toFixed(1)}kW, 거기서 ${(f[0].W / (12.57 * r * r)).toFixed(0)}W/㎡): 몸이 받는 열 ${q.W.toFixed(1)}W, 닿는 넓이 ${q.lit.toFixed(2)}㎡ · 돌 ${m.lit(w.find('돌').k).W.toFixed(2)}W`);
}
