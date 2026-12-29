// 73-5: 자는 이의 등 밑 돌이 뜨거울 때 초마다 살 겉의 온도 · 아픔 · 깨우는 힘 · 견딜 힘
const E = new URL('../../engine/', import.meta.url).pathname;
const { man, rest } = await import(E + 'test/kit.js'), { scene } = await import(E + 'test/kit4.js'), { NAMES, steady } = await import(E + 'test/skies.js');
const mild = steady({ ...NAMES['맑음'], air: { day: 22, night: 20 } }), kinds = { 판돌: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.5, 0.05, 1] }] } }, r = (v) => +v.toFixed(2);
for (const T of (process.argv[2] ?? '40,45,50,60,80').split(',').map(Number)) {
  const p = [0, 0.1, 0], w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [man(1, p, { at: { p, dir: [0, 1], pose: 'lie', asleep: 1 }, clad: [], body: { hunger: 5, thirst: 5, tired: 20, sleepy: 97, gut: 0 } })], plans: { 1: [[rest(1e7)]] }, more: { kinds, top: { start: 23 * 3600, sky: mild } } }), k = w.k(1), B = () => w.own.bodies.read.of(k);
  w.run(120); const o = w.find('판돌'); w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0) });
  let t = 0; for (const s of [1, 60, 61, 70, 90, 120, 180, 300, 600, 900]) { w.run(s - t); t = s; const b = B(); console.log(T + '도', s + '초', b.asleep ? '잠' : '깸', '살', Object.values(b.sear ?? {}).map((x) => `${x.w}:${x.F && r(x.F)}/${r(100 * x.p)}`).join(' '), '깨우는 힘', r(w.bench.from.feels.stir(k, {})), '상처', JSON.stringify(Object.values(b.wounds).map(r)), '돌', r(w.find('판돌').s.heat)); }
}
