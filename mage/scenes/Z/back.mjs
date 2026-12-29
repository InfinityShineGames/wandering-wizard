// 몸이 향한 쪽에서 눈에 드는 데만 보이나. 돌이 앞에서 · 등 뒤에서 · 옆에서 오고, 등 뒤의 먹을 것은 기억으로 찾아간다
// node scenes/Z/back.mjs [이름의 앞머리]
import { K, yard } from '../tmp/kit.mjs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { facing } from '../../engine/0-kernel/shape.js';
const cool = { sky: { air: { day: 30, night: 30 } }, start: 10 * 3600 },
  calm = { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0 },
  kinds = { 돌63: { ...K.kinds['돌'], parts: [{ rod: [[-0.2, 0.3, 0], [0.2, 0.3, 0]], r: 0.3 }] } },
  put = (w, q, op) => w.bench.sub.submit([['things.move', w.k(1), 1, w.T.of(w.k(1)).at, { p: w.T.at(w.k(1), 0).p, q }], ...(op ?? [])]);
// deg 돌이 몸의 앞에서 몇 도 돌아간 데서 오나 · turn 몸을 몇 도 돌려 놓나 · turnAt 몇 초에 돌리나
export const roll = ({ deg = 0, turn = 0, turnAt = 0, far = 10, v = 8, sec = 6 } = {}) => {
  const w = home([man(1, [0, 0, 0], { body: calm })], [{ kind: '돌63', at: { p: [6, 0, 6] } }], { ...cool, more: { kinds } });
  w.run(20);
  const me = w.k(1), now = () => w.own.time.read.now(), at = () => w.T.at(me, now()).p, p = at(), o = w.T.all().find((q) => q.kind === '돌63'),
    rad = (d) => (d * Math.PI) / 180, face = (d) => put(w, facing(Math.sin(rad(d)), Math.cos(rad(d)))), u = [Math.sin(rad(deg)), Math.cos(rad(deg))], P = [p[0] + u[0] * far, p[1] + 0.05, p[2] + u[1] * far],
    wound = () => Object.values(w.own.bodies.read.of(me).wounds).reduce((s, x) => s + x, 0), a0 = wound();
  face(turnAt ? 0 : turn);
  w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [P, [...P]], from: now(), v: 0, end: now() + 1, q: facing(u[0], u[1]), falls: 1, go: { v: [-u[0] * v, 0, -u[1] * v], w: [(-u[1] * v) / 0.3, 0, (u[0] * v) / 0.3] } }]]);
  let seen = null, moved = 0;
  for (let s = 1; s <= sec; s++) {
    if (s === turnAt) face(turn);
    w.run(1);
    if (seen === null && w.mind(1).movers.some((q) => q.like === '돌63')) seen = s;
    moved = Math.max(moved, Math.hypot(at()[0] - p[0], at()[2] - p[2]));
  }
  return { '본 때': seen, '간 만큼': +moved.toFixed(2), 상처: +(wound() - a0).toFixed(1) };
};
// 등 뒤 4m의 익은 마. 처음에 한 번 둘러보았다. gone 그 사이 등 뒤에서 없앤다
export const bread = ({ gone = 0, hungry = 70 } = {}) => {
  /* 스물다섯 초는 시키는 대로 쉰다. 그 뒤는 제 마음이다 */ const w = yard({ H: 0, h: 10, food: [], who: { p: [0, 0, 0], body: { ...calm, hunger: hungry } }, more: [{ kind: '익은 마', at: { p: [0, 0, -4] } }], force: { 1: [[{ act: { do: 'rest' }, for: 25 }]] } });
  w.run(20);
  const me = w.k(1), b = w.T.all().find((q) => q.at.p?.[2] === -4), i = [...w.bench.from.first.now()].find(([, k]) => k === b.k)[0], on = () => w.mind(1).on[i] === 1;
  put(w, facing(0, 1), gone ? [['things.lose', b.k, 1, b.at, '시험']] : []);
  w.run(4);
  const knows = on();
  let near = 9, back = null;
  for (let s = 0; s < 300; s++) {
    w.run(1);
    const p = w.T.at(me, w.own.time.read.now()).p;
    near = Math.min(near, Math.hypot(p[0], p[2] + 4));
    if (back === null && !on()) back = s + 4;
  }
  return { '4초 뒤에도 거기 있다고 아나': knows, '가장 가까이 간 데': +near.toFixed(2), '없는 줄 안 때': back, 먹음: w.did(1).some((d) => d.do === 'gulp' && d.n > 0) };
};
export const S = {
  '앞에서 오는 돌': () => roll(),
  '등 뒤에서 오는 돌': () => roll({ deg: 180 }),
  '돌아서면 등 뒤였던 돌': () => roll({ deg: 180, turn: 180 }),
  '반쯤 온 때에 돌아서면': () => roll({ deg: 180, turn: 180, turnAt: 2 }),
  '옆 90도에서 오는 돌': () => roll({ deg: 90 }),
  '옆 110도에서 오는 돌': () => roll({ deg: 110 }),
  '등 뒤의 마': () => bread(),
  '등 뒤의 마가 없어짐': () => bread({ gone: 1 }),
  '등 뒤의 마, 배부름': () => bread({ hungry: 5 }),
};
if (process.argv[1].endsWith('back.mjs')) for (const [n, f] of Object.entries(S)) if (n.startsWith(process.argv[2] ?? '')) console.log(n, JSON.stringify(f()));
