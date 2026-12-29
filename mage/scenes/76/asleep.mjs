// 검토 76. 자는 이의 옷에 불이 붙는다(정각에): 깨우는 아픔을 다시 재는 것은 언제인가. 짝: 이웃이 한 초마다 뜨거운 돌을 옮겨 그 몸을 자주 세게 한다. MAGE=<딴 판의 mage> 로 견준다. node scenes/76/asleep.mjs
const { yard } = await import((process.env.MAGE ?? new URL('../..', import.meta.url).pathname) + '/scenes/tmp/kit.mjs');
for (const [name, T, often] of [['400도', 400, 0], ['400도, 초마다 세게', 400, 1], ['200도', 200, 0], ['200도, 초마다 세게', 200, 1]]) {
  const w = yard({ H: 0, h: 1, n: 4, who: { p: [-3, 0.42, 2], clad: [{ kind: '옷' }], at: { bed: 0, pose: 'lie' }, body: { sleepy: 75, tired: 60 } } }), k = w.k(1), B = () => w.own.bodies.read.of(k), R = w.own.things.read; w.own.bodies.do.sleep(k, w.own.time.read.now()); w.run(59); const c = R.worn(k)[0], t0 = w.own.time.read.now(), L = []; let last = '';
  if (!B().asleep) { console.log(name, '벌써 깼다'); continue; }
  w.bench.sub.submit([['things.turn', c.k, { heat: T - (c.s.heat ?? 0) }], ['fire.light', { k: c.k, t: t0 }]], 0);
  for (let i = 1; i <= 130; i++) { if (often) { const o = R.of(k); w.bench.sub.submit([['things.move', k, 1, o.at, { ...o.at }]], 0); } w.run(1); const s = `${B().asleep ? '잔다' : '깸'}${B().alive ? '' : ' 숨짐'} 아픔 ${(100 * Math.max(0, ...Object.values(B().sear ?? {}).map((x) => x.p))).toFixed(0)} 상처 ${Object.values(B().wounds).reduce((s, v) => s + v, 0).toFixed(0)} 옷 ${R.worn(k).length}`; if (s !== last) L.push(`${i}초 ${s}`), (last = s); }
  console.log(`${name}: ${L.slice(0, 9).join(' | ')} … ${L.at(-1)}`);
}
