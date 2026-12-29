// 저에게 오는 것을 닿기 앞에 알고 비키나. 돌과 짚단, 비껴 가는 것, 감은 눈, 등 뒤
// node scenes/Y/coming.mjs [보이기]
import { K } from '../tmp/kit.mjs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
// what 무엇이 · off 옆으로 비껴 가는 만큼(m) · v 빠르기(m/s) · asleep 눈을 감았나 · from 어느 쪽에서(1 앞, -1 뒤) · fall 이만큼 위에서 떨어지나
export const come = ({ what = '돌63', off = 0, v = 8, asleep = 0, from = 1, fall = 0, far = 10, R = 0.3, sec = 8, wait = 20, show, 성미 = 0.5 } = {}) => {
  const round = { ...K.kinds['돌'], parts: [{ rod: [[-0.2, R, 0], [0.2, R, 0]], r: R }] },
    w = home([man(1, [0, 0, 0], { nature: { 부지런: 0.5, 성미, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 10, sleepy: asleep ? 95 : 5, gut: 0 } })], [{ kind: what, at: { p: [6, 0, 6] } }], { sky: { air: { day: 30, night: 30 } }, start: 10 * 3600, more: { kinds: { 돌63: round, 짚63: { ...round, mat: '마른풀', fill: 0.4 } } } });
  w.run(wait);
  if (asleep) w.bench.sub.submit([['things.shape', w.k(1), w.bench.from.up(w.k(1), 'lie')], ['bodies.sleep', w.k(1), w.own.time.read.now()]]);
  const now = () => w.own.time.read.now(), me = w.k(1), o = w.T.all().find((q) => q.kind === what), p = w.T.at(me, now()).p, z = p[2] + from * (fall ? 0 : far), S = [];
  const P = [p[0] + off, p[1] + fall + 0.05, z];
  w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [P, [P[0], P[1], P[2]]], from: now(), v: 0, end: now() + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, fall ? 0 : -from * v], w: [fall ? 0 : (-from * v) / R, 0, 0] } }]]);
  const wound = () => Object.values(w.own.bodies.read.of(me).wounds).reduce((s, x) => s + x, 0), a0 = wound();
  let hit = 0, seen = null, moved = 0;
  for (let s = 1; s <= sec; s++) {
    w.run(1);
    const m = w.mind(1), q = m.movers.find((q) => q.like === what), at = w.T.at(me, now()).p, went = Math.hypot(at[0] - p[0], at[2] - p[2]);
    if (q?.soon !== undefined && seen === null) seen = s;
    if (wound() > a0 + 0.01 && !hit) hit = s;
    moved = Math.max(moved, went);
    if (show) console.log(s, '돌', w.T.at(o.k, now()).p.map((x) => +x.toFixed(2)).join(), '본 것', JSON.stringify(q ?? null), '몸', at.map((x) => +x.toFixed(2)).join(), m.doing?.what, (m.doing?.acts ?? []).map((x) => x.act.do + (x.mend ? '*' : '')).join('/'), '잠', w.own.bodies.read.of(me).asleep ? 1 : 0, '상처', wound().toFixed(1));
  }
  return { 안때: seen, 간만큼: +moved.toFixed(2), 다친때: hit, 상처: +(wound() - a0).toFixed(1) };
};
if (process.argv[1].endsWith('coming.mjs')) {
  const P = (n, o) => console.log(n, JSON.stringify(come(o)));
  if (process.argv[2]) P('앞에서', { show: 1 });
  else {
    P('앞에서 돌', {});
    P('옆으로 2m 비껴', { off: 2 });
    P('짚단', { what: '짚63' });
    P('등 뒤에서 돌', { from: -1 });
    P('위에서 돌 5m', { fall: 5 });
    P('위에서 돌 15m', { fall: 15 });
    P('자는 이', { asleep: 1 });
    P('성미 센 이(0.95)', { 성미: 0.95 });
  }
}
