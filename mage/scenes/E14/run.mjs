// 달려오는 사람을 비키나: 겁 · 창의력 · 성미 · 빠르기 · 무게 · 옆으로 비낀 만큼. 돌과 견준다. node scenes/E14/run.mjs
import { fileURLToPath } from 'node:url';
import { K, RAW, L } from '../tmp/kit.mjs';
import { come } from '../Y/coming.mjs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
export const run = ({ pace = 1, kg = 63, sec = 6, n = {}, body = {}, far = 7, off = 0 } = {}) => {
  const w = home([man(1, [0, 0, 0], { dir: [0, 1], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, 창의력: 0, ...n }, body: { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0, ...body } }), { ...man(2, [off, 0, far], { dir: [0, -1], nature: {} }), kg }], [], { sky: { air: { day: 30, night: 30 } }, start: 10 * 3600, force: { 2: [[{ act: { do: 'go', path: [[off, 0, -7]], pace } }, { act: { do: 'rest' }, for: 1e5 }]] }, more: { known: { lived: RAW }, kinds: Object.fromEntries([...new Set(L.map((l) => l.like))].map((x) => [x, K.kinds[x]])) } });
  const W = (i) => Object.values(w.own.bodies.read.of(w.k(i)).wounds).reduce((a, b) => a + b, 0), did = new Set(), R = [];
  for (let s = 1; s <= sec; s++) { w.run(1); const m = w.mind(1); if (m.doing) did.add(m.doing.what); R.push(w.T.at(w.k(1), w.own.time.read.now()).p.filter((_, i) => i !== 1).map((v) => v.toFixed(1)).join()); }
  return { did: [...did].join(), at: R.join(' '), hurt: W(1), his: W(2) };
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const c = come({ v: 4.5, far: 7, sec: 6 }); console.log('돌 63kg 4.5m/s'.padEnd(20), '한 것', c.한것, '간 만큼', c.간만큼, '상처', c.상처);
  for (const [l, o] of [['달려오는 63kg', {}], ['120kg', { kg: 120 }], ['겁 0.1', { n: { 겁: 0.1 } }], ['겁 0.9', { n: { 겁: 0.9 } }], ['창의력 0.5', { n: { 창의력: 0.5 } }], ['성미 0.9 배고픔 60', { n: { 성미: 0.9 }, body: { hunger: 60 } }], ['걸어오는 63kg', { pace: 0.3, sec: 10 }], ['걸어오는, 옆으로 0.15', { pace: 0.3, sec: 10, off: 0.15 }], ['빨리 걸어 0.5', { pace: 0.5, sec: 8, off: 0.15 }]]) { const r = run(o); console.log(l.padEnd(20), '한 것', r.did, '자리', r.at, '상처', r.hurt.toFixed(1), '온 이', r.his.toFixed(1)); }
  process.exit();
}
