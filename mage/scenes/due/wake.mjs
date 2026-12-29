// 73-5의 셋째를 다시 잰다(V, 12-29): 자는 이의 등 밑 돌이 뜨거워지면 얼마나 데고서 깨나. 졸음 40 · 65 · 78 · 94(이틀 깬 이), 돌 50 · 60 · 75도. 1초마다 본다
//   앞에 적힌 값: 이틀 깬 이가 머리 69가 데도록 안 깬다
//   짝: 찬 돌이면 줄곧 잔다. 졸음이 깊을수록 늦게 깨야 한다(같으면 졸음을 안 읽는 것)
const E = decodeURIComponent(new URL('../../engine/', import.meta.url).pathname);
const { man, rest } = await import(E + 'test/kit.js'), { scene } = await import(E + 'test/kit4.js'), { NAMES, steady } = await import(E + 'test/skies.js');
const r = (v, d = 1) => Math.round(v * 10 ** d) / 10 ** d, mild = steady({ ...NAMES['맑음'], air: { day: 22, night: 20 } }), kinds = { 판돌: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.5, 0.05, 1] }] } };
for (const T of [20, 50, 60, 75]) for (const s of [40, 65, 78, 94]) {
  const p = [0, 0.1, 0], w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [man(1, p, { at: { p, dir: [0, 1], pose: 'lie', asleep: 1 }, clad: [], body: { hunger: 5, thirst: 5, tired: 20, sleepy: s, gut: 0 } })], plans: { 1: [[rest(1e7)]] }, more: { kinds, top: { start: 23 * 3600, sky: mild } } }), B = () => w.own.bodies.read.of(w.k(1));
  w.run(120); const a0 = B().asleep ? '잠' : '깸', o = w.find('판돌'); w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0) });
  let at = null; for (let t = 1; t <= 900 && at == null; t++) { w.run(1); if (!B().asleep) at = t; }
  console.log(`돌 ${T}도 졸음 ${s} | 데우기 앞 ${a0} | ${at == null ? '900초 줄곧 잠' : at + '초에 깸'} | 그때 상처 ${JSON.stringify(Object.fromEntries(Object.entries(B().wounds).map(([k, v]) => [k, r(v)])))}`);
}
