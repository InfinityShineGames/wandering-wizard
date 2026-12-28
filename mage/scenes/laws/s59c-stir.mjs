// 법칙 178 의 장면. node scenes/laws/s59c-stir.mjs  뺀 엔진은 ENG=/tmp/s59c/engine CUT=178. 큰 독의 것을 90도로 데워 두고 식는 동안 겉(heat)과 속(core)의 차
const E = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname,
  { scene } = await import(E + '/test/kit4.js'), { tub } = await import(E + '/test/kit.js'), { steady } = await import(E + '/test/skies.js'), { stills } = await import(E + '/0-kernel/heat.js');
const W = { sip: 0, dry: 0, dens: 1000, hard: 200, c: 4190, boils: 100, lead: 0.606 }, r = (v, n = 1) => (v === undefined || v === null ? v : Math.round(v * 10 ** n) / 10 ** n);
console.log('켜(mm)', JSON.stringify([1e-4, 1e-3, 1e-2, 1, 10, 1e4].map((visc) => [visc, r(1e3 * stills({ ...W, visc }), 2)])));
const run = (x, a = 0.2, kg = 20) => {
  const w = scene([{ kind: '독', at: { p: [0, 0, 0] } }, { kind: '국물', n: kg, at: { in: 0 } }], { more: { mats: { 국물감: { ...W, ...x } }, kinds: { 독: { mat: '질그릇', holds: 900, opens: 1, parts: tub([a, a, a], 0.01) }, 국물: { mat: '국물감', flows: 1 } }, truth: { 국물: { of: { 물: 1 } } }, top: { start: 36000, sky: steady({ wind: 0, air: { day: 15, night: 15 } }) } } });
  for (const k of ['국물', '독']) w.own.things.do.turn(w.find(k).k, { heat: 90 });
  w.run(1800);
  const o = w.find('국물');
  return ['겉 ' + r(o.s.heat), '속 ' + r(o.s.core), '차 ' + r((o.s.core ?? o.s.heat) - o.s.heat)];
};
for (const v of (process.env.V ?? '0.001,10,10000,').split(',')) console.log((process.env.CUT ? '[뺌] ' : '') + '끈끈함 ' + (v || '안 적힘'), JSON.stringify(run(v ? { visc: +v } : {})));
