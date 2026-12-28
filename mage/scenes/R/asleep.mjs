// 검토 76의 2: 자는 이의 옷에 정각에 불이 붙는다. 첫 아픔에 못 깨도 아픔이 자라면 정각을 안 기다리고 깨나. node scenes/R/asleep.mjs
const { yard } = await import(new URL('../tmp/kit.mjs', import.meta.url).href);
for (const T of [400, 200]) {
  const w = yard({ H: 0, h: 1, n: 4, who: { p: [-3, 0.42, 2], clad: [{ kind: '옷' }], at: { bed: 0, pose: 'lie' }, body: { sleepy: 75, tired: 60 } } }),
    k = w.k(1),
    B = () => w.own.bodies.read.of(k),
    R = w.own.things.read,
    L = [];
  w.own.bodies.do.sleep(k, w.own.time.read.now());
  w.run(59);
  const c = R.worn(k)[0];
  let last = '';
  w.bench.sub.submit([['things.turn', c.k, { heat: T - (c.s.heat ?? 0) }], ['fire.light', { k: c.k, t: w.own.time.read.now() }]], 0);
  for (let i = 1; i <= 130; i++) {
    w.run(1);
    const s = `${B().asleep ? '잔다' : '깸'}${B().alive ? '' : ' 숨짐'} 아픔 ${(100 * Math.max(0, ...Object.values(B().sear).map((x) => x.p))).toFixed(0)} 상처 ${Object.values(B().wounds).reduce((s, v) => s + v, 0).toFixed(0)} 옷 ${R.worn(k).length}`;
    if (s !== last) L.push(i + '초 ' + s);
    last = s;
  }
  console.log(T, L.slice(0, 9).join(' | '), '…', L.at(-1));
}
