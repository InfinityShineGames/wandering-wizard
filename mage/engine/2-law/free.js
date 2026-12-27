// 남의 등이나 손에서 제 몸을 빼 내려선다. 등에서는 미끄러져 내리면 되고, 붙든 손에서는 버티는 손들보다 세야 한다
import { overlap, boxOf, moved } from '../0-kernel/shape.js';
export const needs = { read: ['things.of', 'things.at', 'things.near', 'things.boxes', 'things.seat', 'bodies.of', 'time.now', 'from.floors', 'from.up', 'from.clear'], submit: ['things.move', 'things.let', 'things.shape', 'bodies.feel'] };
// 붙들고만 있는 손의 몫(tug 와 같다) · 내려서는 데까지(m) · 걸리는 초. 잠정
const HOLD = 0.6,
  STEP = 0.55,
  SEC = 2;
const WAYS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7071, 0.7071],
  [-0.7071, 0.7071],
  [0.7071, -0.7071],
  [-0.7071, -0.7071],
];
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  // 내려설 자리 { p, k }. 바닥이 한 걸음 안에 있고 아무것과도 안 겹치는 데
  const spot = (who, by, L) => {
    const t = time.now(),
      c = things.at(by, t).p;
    for (const [x, z] of WAYS) {
      const f = from.floors(c[0] + x * STEP, c[2] + z * STEP, who).find((s) => Math.abs(s.y - c[1]) < 0.5 && !s.slight && !bodies.of(s.k));
      if (!f) continue;
      const p = [c[0] + x * STEP, f.y, c[2] + z * STEP];
      if (!from.clear([c[0], c[1] + 0.9, c[2]], [p[0], p[1] + 0.9, p[2]])) continue;
      if (things.near(p, 1.2, t).some((o) => o.k !== who && things.boxes(o.k, t).some((b) => b.c[1] + b.e[1] > p[1] + 0.1 && L.some((r) => overlap(moved(boxOf(r), p, [0, 0, 0, 1]), b) > 0.03)))) continue;
      return { p, k: f.k };
    }
    return null;
  };
  return {
    begin: () => {},
    due: () => SEC,
    wants: () => [],
    done: (g, who) => {
      const o = things.of(who),
        H = o.at.back !== undefined ? [o.at.back] : (o.at.hand ?? []);
      if (!H.length) return false;
      const might = (h) => bodies.of(h).strong * (1 - Math.min(0.5, bodies.of(h).sick / 150));
      if (o.at.hand && might(who) < HOLD * H.reduce((s, h) => s + might(h), 0)) return false;
      const L = from.up(who, 'stand'),
        s = spot(who, H[0], L);
      if (!s) return false;
      const at = things.seat(s.k, s.p, things.at(H[0], time.now()).q, time.now());
      submit([...(o.at.back !== undefined ? [['things.move', who, 1, o.at, at]] : H.map((h) => ['things.let', who, h, at])), ['things.shape', who, L], ...H.map((h) => ['bodies.feel', h, { what: 'touch' }])], who);
    },
  };
};
