// 달려오는 것이 사람이면 비키나, 물건이면 비키나. 같은 줄 · 같은 빠르기. 맞은 상처까지. node scenes/81/runner.mjs
import { yard } from '../tmp/kit.mjs';
const go = (label, { thing, pace = 1, body = 'stand', other = {} } = {}) => {
  const w = yard({ n: 4, food: ['익은 마'], H: 0, h: 10, x: 60, who: [{ face: 0, at: {}, p: [0, 0, 0], dir: [1, 0], body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5 } }, ...(thing ? [] : [{ face: 1, at: {}, p: [6, 0, 0], dir: [-1, 0], body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5 }, ...other }])], force: { 2: [[{ act: { do: 'go', path: [[-6, 0, 0]], pace } }, { act: { do: 'rest' }, for: 1e5 }]] }, more: thing ? [{ kind: '돌', at: { p: [6, 0.3, 0] } }] : [] });
  const T = w.own.things, now = () => w.own.time.read.now(), k = w.k(1);
  if (thing) { const o = T.read.all().find((x) => x.kind === '돌'); w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [T.read.at(o.k, now()).p], from: now(), v: 0, end: now() + 1, falls: 1, go: { v: [-5, 1.2, 0], w: [0, 0, 0] } }]], 0); }
  const W = () => Object.values(w.own.bodies.read.of(k).wounds).reduce((a, b) => a + b, 0), L = []; let off = 0, saw = null;
  for (let s = 1; s <= 6; s++) { w.run(1); const p = T.read.at(k, now()).p, m = w.mind(1); off = Math.max(off, Math.abs(p[2])); if (saw === null && m.movers?.some((q) => q.soon !== undefined)) saw = s; L.push(m.doing?.what); }
  console.log(label.padEnd(22), '닿을 줄 본 초', saw, '옆으로 비킨 만큼', off.toFixed(2), '상처', W().toFixed(1), '까닭', L.join());
};
go('돌 5m/s', { thing: 1 }); go('달려오는 어른', {}); go('걸어오는 어른', { pace: 0.3 }); go('달려오는 120kg', { other: { kg: 120 } });
