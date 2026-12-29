// 검토 77. 자는 이의 옷에 저절로 붙은 만큼의 불: 이 판은 붙은 데 5%에서 번지고, 앞 판은 옷이 통째로 붙는 온도가 된다(저마다 제 heat.js 가 붙이는 꼴 그대로). 언제 깨고 얼마나 데나. MAGE=<딴 판>. node scenes/77/asleep.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, old = !!process.env.MAGE, { yard } = await import(M + '/scenes/tmp/kit.mjs');
console.log('판', M);
for (const [name, on] of [['5% 붙음', 0.05], ['30% 붙음', 0.3], ['다 붙음', 1]]) {
  const w = yard({ H: 0, h: 1, n: 4, who: { p: [-3, 0.42, 2], clad: [{ kind: '옷' }], at: { bed: 0, pose: 'lie' }, body: { sleepy: 75, tired: 60 } } }), k = w.k(1), B = () => w.own.bodies.read.of(k), R = w.own.things.read; w.own.bodies.do.sleep(k, w.own.time.read.now()); w.run(59); const c = R.worn(k)[0], t0 = w.own.time.read.now(), L = []; let last = '';
  if (!B().asleep) { console.log(name, '벌써 깼다'); continue; }
  const lights = R.mix(c).lights, at = c.s.heat;
  w.bench.sub.submit(old ? [['things.turn', c.k, { heat: lights - at }], ['fire.light', { k: c.k, t: t0 }]] : [['fire.light', { k: c.k, t: t0, on, hot: lights, at }]], 0);
  for (let i = 1; i <= 400; i++) { w.run(1); const o = R.of(c.k), f = o && w.own.fire.read.of(c.k), s = `${B().asleep ? '잔다' : '깸'}${B().alive ? '' : ' 숨짐'} 아픔 ${(20 * Math.round(5 * Math.max(0, ...Object.values(B().sear ?? {}).map((x) => x.p))))} 상처 ${(5 * Math.round(Object.values(B().wounds).reduce((s, v) => s + v, 0) / 5))} ${R.worn(k).length ? '입음' : '벗음'}${f ? ` 불 ${(100 * (f.on ?? 1)).toFixed(0)}% 겉 ${(f.hot ?? o.s.heat).toFixed(0)}도 통째 ${o.s.heat.toFixed(0)}도` : ''}`; if (s !== last) L.push(`${i}초 ${s}`), (last = s); }
  console.log(`${name}(붙는 온도 ${lights}): ${L.slice(0, 16).join(' | ')} … ${L.at(-1)}`); if (old) break;
}
