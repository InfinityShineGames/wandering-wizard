// 73-5: 돌 온도 × 졸음마다 몇 초에 깨나, 그때까지 데인 만큼, 그때 살 겉. 짝으로 소리 · 찬물 · 쥔 손 하나(한 데)도 같은 식(feels.up)에서 센다
const E = new URL('../../engine/', import.meta.url).pathname;
const { man, rest } = await import(E + 'test/kit.js'), { scene } = await import(E + 'test/kit4.js'), { NAMES, steady } = await import(E + 'test/skies.js'), { stirs } = await import(E + '0-kernel/press.js'), { wakes } = await import(E + '0-kernel/sleep.js'), { aches } = await import(E + '0-kernel/sear.js');
const mild = steady({ ...NAMES['맑음'], air: { day: 22, night: 20 } }), kinds = { 판돌: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.5, 0.05, 1] }] } }, r = (v) => +v.toFixed(1);
for (const T of [30, 40, 45, 50, 55, 60, 80]) console.log(`돌 ${T}도`, [20, 60, 80, 94, 97].map((s) => {
  const p = [0, 0.1, 0], w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [man(1, p, { at: { p, dir: [0, 1], pose: 'lie', asleep: 1 }, clad: [], body: { hunger: 5, thirst: 5, tired: 20, sleepy: s, gut: 0 } })], plans: { 1: [[rest(1e7)]] }, more: { kinds, top: { start: 23 * 3600, sky: mild } } }), B = () => w.own.bodies.read.of(w.k(1));
  w.run(120); if (!B().asleep) return `졸음 ${s} 데우기 앞에 깸`;
  const o = w.find('판돌'); w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0) });
  /* 옮겨진 뜨거운 것은 그 초에 센다 */ w.own.things.do.move?.(o.k, o.n, o.at, { p: [0, 0, 0] });
  let at = null; for (let t = 1; t <= 1800 && at === null; t++) { w.run(1); if (!B().asleep) at = t; }
  return `졸음 ${s} ${at === null ? '줄곧 잠' : at + '초'} 상처 ${r(Math.max(0, ...Object.values(B().wounds)))}`;
}).join(' | '));
// 깨우는 데 드는 가장 작은 세기: 졸음마다
const least = (f, hi, s) => { let a = 0, b = hi; if (!wakes(s, 0, f(b))) return '끝까지 안 깸'; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; wakes(s, 0, f(m)) ? (b = m) : (a = m); } return r(b * 100) / 100; };
for (const [n, f, hi] of [['살 겉(도, 한 데)', (T) => stirs({}, [100 * aches(T)]), 70], ['살 겉(도, 세 데)', (T) => stirs({}, Array(3).fill(100 * aches(T))), 70], ['소리', (v) => stirs({ loud: v }), 3], ['맞음(J)', (v) => stirs({ hit: v }), 100], ['비(mm)', (v) => stirs({ rain: v }), 50], ['추위', (v) => stirs({ cold: v }), 100]]) console.log(n, [20, 40, 60, 80, 90, 94, 97, 99].map((s) => `졸음 ${s}: ${least(f, hi, s)}`).join(' | '));
