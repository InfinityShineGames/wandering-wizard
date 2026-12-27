// 자세. 앉고 눕고 선다. 몸도 자리를 차지하므로 남과 겹치면 물러난 데에 하고, 물러난 데에 받칠 것이 없으면 그 자세가 되지 않는다
import { overlap, boxOf, moved, facing } from '../0-kernel/shape.js';
export const needs = { read: ['things.of', 'things.at', 'things.near', 'things.boxes', 'things.seat', 'bodies.of', 'time.now', 'from.floors', 'from.up', 'from.clear'], submit: ['things.move', 'things.shape'] };
// 일어나 옮겨 앉으며 갈 수 있는 거리(m). 침대 하나를 넘어 내려서는 만큼. 잠정
const SHIFT = 1.25;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  // 어디에 어떻게 할 셈인가
  const plan = (g, who) => {
    const here = things.at(who, time.now()),
      q = g.dir ? facing(g.dir[0], g.dir[1]) : here.q,
      p = g.at ?? here.p,
      x = p[0] - here.p[0],
      z = p[2] - here.p[2];
    /* 한 걸음 안에서만 */ return x * x + z * z > SHIFT * SHIFT ? null : { p, q, from: here.p, shape: from.up(who, g.pose) };
  };
  return {
    begin: () => {},
    due: (g) => (g.pose === 'lie' ? 3 : 2),
    wants: (g, who) => {
      const m = plan(g, who);
      return m ? [{ on: 'room', kind: 'room', from: m.from, p: m.p, boxes: m.shape.map((o) => moved(boxOf(o), m.p, m.q)) }] : [];
    },
    done: (g, who, got) => {
      const m = plan(g, who),
        o = things.of(who),
        t = time.now();
      if (!m || !got.length) return false;
      const p = got[0].p,
        here = m.from,
        s = from.floors(p[0], p[2], who).find((y) => y.y <= p[1] + 0.2 && y.y <= here[1] + 0.8 && !y.slight && !bodies.of(y.k));
      /* 가슴 높이로 곧게 트여 있어야 한다: 벽 너머에 앉을 수 없다 */ if (!s || s.y < p[1] - 0.3 || !from.clear([here[0], Math.max(here[1], s.y) + 0.9, here[2]], [p[0], Math.max(here[1], s.y) + 0.9, p[2]])) return false;
      const at = [p[0], s.y, p[2]],
        L = m.shape.map((r) => moved(boxOf(r), at, m.q));
      /* 먼저 있던 몸은 물러나지 않는다 */ for (const b of things.near(at, 1, t)) if (b.k !== who && bodies.of(b.k) && !b.at.way) for (const c of things.boxes(b.k, t)) if (L.some((a) => overlap(a, c) > 0.05)) return false;
      submit([['things.move', who, 1, o.at, things.seat(s.k, at, m.q, t)], ['things.shape', who, m.shape]], who);
    },
  };
};
