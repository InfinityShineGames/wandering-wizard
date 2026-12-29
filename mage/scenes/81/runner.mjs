// 달려오는 것이 사람이면 비키나, 물건이면 비키나. 같은 줄, 같은 빠르기(4.5m/s), 받는 이는 할 일 없이 선 사람. node scenes/81/runner.mjs
import { K, RAW, L } from '../tmp/kit.mjs';
import { come } from '../Y/coming.mjs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
const run = ({ pace = 1, kg = 63, sec = 6 } = {}) => {
  const n = (p, x) => man(1, p, { nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, 창의력: 0 }, body: { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0 }, ...x }),
    w = home([n([0, 0, 0], { dir: [0, 1] }), { ...n([0, 0, 7], { kg, dir: [0, -1] }), key: 2, face: 1 }], [], { sky: { air: { day: 30, night: 30 } }, start: 10 * 3600, force: { 2: [[{ act: { do: 'go', path: [[0, 0, -7]], pace } }, { act: { do: 'rest' }, for: 1e5 }]] }, more: { known: { lived: RAW }, kinds: Object.fromEntries([...new Set(L.map((l) => l.like))].map((x) => [x, K.kinds[x]])) } });
  const at = (i) => w.T.at(w.k(i), w.own.time.read.now()).p, W = (i) => Object.values(w.own.bodies.read.of(w.k(i)).wounds).reduce((a, b) => a + b, 0), R = [], did = new Set(); let saw = null;
  for (let s = 1; s <= sec; s++) { w.run(1); const m = w.mind(1); if (saw === null && m.movers.some((q) => q.soon !== undefined)) saw = s; if (m.doing) did.add(m.doing.what); R.push(at(1)[0].toFixed(1) + ',' + at(1)[2].toFixed(1)); }
  return { 안때: saw, 한것: [...did].join(), 자리: R.join(' '), 상처: +W(1).toFixed(1), 온이상처: +W(2).toFixed(1) };
};
console.log('돌 63kg 4.5m/s', JSON.stringify(come({ v: 4.5, far: 7, sec: 6 })));
for (const [l, o] of [['달려오는 63kg', {}], ['걸어오는 63kg', { pace: 0.3, sec: 10 }], ['달려오는 120kg', { kg: 120 }]]) try { console.log(l, JSON.stringify(run(o))); } catch (e) { console.log(l, '!!', e.stack.split('\n').slice(0, 4).join(' / ').slice(0, 400)); }
