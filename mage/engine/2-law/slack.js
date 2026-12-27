// 힘이 빠진 몸. 잠들거나 숨지면 손이 풀리고, 서 있지도 앉아 있지도 못하고, 걷던 것이 선다. 까닭이 무엇이든 같다
import { overlap, boxOf, moved, mul, facing } from '../0-kernel/shape.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.held', 'things.pose', 'things.seat', 'things.near', 'things.boxes', 'bodies.of', 'time.now', 'from.floors', 'from.up'],
  submit: ['things.let', 'things.move', 'things.shape'],
  on: ['bodies.sleep', 'bodies.die'],
};
// 쓰러질 쪽 여덟. 몸이 보던 쪽부터
const WAYS = [
  [0, 1],
  [0.7071, 0.7071],
  [-0.7071, 0.7071],
  [1, 0],
  [-1, 0],
  [0.7071, -0.7071],
  [-0.7071, -0.7071],
  [0, -1],
];
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const fall = (k) => {
    const t = time.now(),
      b = bodies.of(k),
      w = things.at(k, t);
    for (const o of things.held(k)) {
      const h = things.at(o.k, t);
      submit([['things.let', o.k, k, { p: h.p, q: h.q }]], k);
    }
    const lies = things.pose(k) === 'lie';
    /* 남이 안거나 업은 몸과 떨어지는 몸은 거기 있는 채로 늘어진다 */ if (things.of(k).at.hand || things.of(k).at.back !== undefined || things.of(k).at.way?.falls) return void (lies || submit([['things.shape', k, from.up(k, 'lie')]], k));
    const f = from.floors(w.p[0], w.p[2], k).find((s) => !s.slight && s.y <= w.p[1] + 0.1);
    if (lies && !things.of(k).at.way) return;
    const p = [w.p[0], f?.y ?? w.p[1], w.p[2]],
      seat = (q) => things.seat(f ? f.k : 0, p, q, t);
    if (lies) return void submit([['things.move', k, 1, things.of(k).at, seat(w.q)]], k);
    /* 누울 만큼 트인 쪽으로 쓰러진다. 어디도 안 트였으면 그 자리에 무너진다 */ const L = from.up(k, 'lie'),
      near = things.near(p, 1.2, t).filter((o) => o.k !== k && things.of(o.k).at.on !== k),
      turn = ([x, z]) => mul(w.q, facing(x, z)),
      ok = (q) => !near.some((o) => things.boxes(o.k, t).some((c) => c.c[1] + c.e[1] > p[1] + 0.1 && L.some((r) => overlap(moved(boxOf(r), p, q), c) > 0.05))),
      q = WAYS.map(turn).find(ok) ?? w.q;
    submit([['things.move', k, 1, things.of(k).at, seat(q)], ['things.shape', k, L]], k);
  };
  return {
    run: (moves, names) => {
      for (const k of [...new Set([...(names.get('bodies.sleep') ?? []), ...(names.get('bodies.die') ?? [])])].sort((a, b) => a - b)) if (bodies.of(k) && things.of(k)) fall(k);
    },
  };
};
