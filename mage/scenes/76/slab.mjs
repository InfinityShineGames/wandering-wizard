// 검토 76. 닿은 뜨거운 것에 데기: 판을 조금 기울이거나 둘로 가르거나, 정각 사이에 옷에 불이 붙으면. node scenes/76/slab.mjs
import { scene } from '../../engine/test/kit4.js';
import { man, rest } from '../../engine/test/kit.js';
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }), kinds = { 판돌: box('돌', [0.5, 0.05, 1]), 반판: box('돌', [0.5, 0.05, 0.5]), 반판2: box('돌', [0.5, 0.0505, 0.5]) },
  who = (p, pose, x = {}) => man(1, p, { body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0 }, at: { p, dir: [0, 1], pose }, ...x }), B = (w) => w.own.bodies.read.of(w.k(1)), W = (w) => JSON.stringify(Object.fromEntries(Object.entries(B(w).wounds).map(([n, v]) => [n, +v.toFixed(2)])));
const lie = (name, first, sec = 120, T = 70, y = 0.1) => {
  const w = scene(first, { sky: '맑음', plans: { 1: [[rest(1e6)]] }, people: [who([0, y, 0], 'lie')], more: { kinds } });
  for (const o of w.own.things.read.all()) if (/판/.test(o.kind)) w.own.things.do.turn(o.k, { heat: T - (o.s.heat ?? 0) });
  const k = w.k(1); w.run(sec); const L = Object.keys(B(w).sear).map((x) => x.split(':')[1] + ' ' + B(w).sear[x].a.toFixed(3)); console.log(`${name}: 상처 ${W(w)} 앓음 ${B(w).sick.toFixed(1)} 닿은 데 ${L.join(' · ')} 이어진 넓이 ${w.bench.from.bonds.of(k).filter((x) => x.k).map((x) => x.C.toFixed(4))}`);
};
const tilt = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];
lie('반듯한 판 하나', [{ kind: '판돌', at: { p: [0, 0, 0] } }]);
lie('같은 판을 둘로', [{ kind: '반판', at: { p: [0, 0, 0.5] } }, { kind: '반판', at: { p: [0, 0, -0.5] } }]);
lie('둘 가운데 하나가 1mm 높음', [{ kind: '반판2', at: { p: [0, 0, 0.5] } }, { kind: '반판', at: { p: [0, 0, -0.5] } }], 120, 70, 0.101);
for (const T of [60, 80, 100, 200]) lie(`반듯한 판 ${T}도`, [{ kind: '판돌', at: { p: [0, 0, 0] } }], 120, T);
// 옷에 불이 붙는다: 정각에서 몇 초 뒤에 붙나에 따라
for (const at of [1, 10, 50, 59]) {
  const w = scene([], { sky: '맑음', plans: { 1: [[rest(1e6)]] }, people: [who([0, 0, 0], 'stand', { clad: [{ kind: '옷' }] })], more: { kinds } }); w.run(at);
  const c = w.own.things.read.worn(w.k(1))[0]; if (!c) { console.log('옷이 없다'); break; }
  w.bench.sub.submit([['things.turn', c.k, { heat: 500 - (c.s.heat ?? 0) }], ['fire.light', { k: c.k, t: w.own.time.read.now() }]], 0); const R = []; for (let i = 1; i <= 90; i++) { w.run(1); if ([5, 15, 30, 60, 90].includes(i)) R.push(`${i}초 ${Object.values(B(w).wounds).reduce((s, v) => s + v, 0).toFixed(1)}(아픔 ${(100 * Math.max(0, ...Object.values(B(w).sear).map((x) => x.p))).toFixed(0)})`); } console.log(`정각에서 ${at}초에 옷에 불이 붙음: ${R.join(' · ')}`);
}
