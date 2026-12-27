// 자세. 앉고 눕고 선다. 몸도 자리를 차지하므로, 누울 데가 모자라면 자세가 바뀌지 않는다
import { overlap, boxOf, moved, facing } from '../0-kernel/shape.js';
import { bodyShape } from '../0-kernel/body.js';
export const needs = { read: ['things.of', 'things.at', 'things.near', 'things.boxes', 'things.kg', 'bodies.of', 'time.now', 'from.floors', 'from.can'], submit: ['things.move', 'things.shape', 'bodies.pose'] };
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, from } = read;
  const fits = (who, p, q, shape) => {
    const L = shape.map((o) => moved(boxOf(o), p, q));
    for (const o of things.near(p, 1, time.now())) {
      if (o.k === who || !bodies.of(o.k)) continue;
      for (const b of things.boxes(o.k, time.now())) if (L.some((a) => overlap(a, b) > 0.05)) return false;
    }
    return true;
  };
  return {
    begin: () => {},
    due: (g) => (g.pose === 'lie' ? 3 : 2),
    wants: () => [],
    done: (g, who) => {
      const b = bodies.of(who),
        o = things.of(who),
        here = things.at(who, time.now()),
        dir = g.dir ?? b.dir,
        q = facing(dir[0], dir[1]);
      let p = here.p;
      if (g.at) {
        const x = g.at[0] - p[0],
          z = g.at[2] - p[2];
        if (x * x + z * z > 1.1) return;
        const s = from.floors(g.at[0], g.at[2], who).find((y) => y.y <= g.at[1] + 0.2 && y.y <= p[1] + 0.8 && !bodies.of(y.k));
        if (!s) return;
        p = [g.at[0], s.y, g.at[2]];
      }
      const shape = bodyShape(g.pose, b.tall, things.kg(who), truth.mats[known.kinds[o.kind].mat].rho);
      if (!fits(who, p, q, shape)) return;
      submit([['things.move', who, 1, o.at, { p, q }], ['things.shape', who, shape], ['bodies.pose', who, g.pose, dir]], who);
    },
  };
};
