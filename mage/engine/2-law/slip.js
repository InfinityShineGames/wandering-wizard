// 젖은 비탈과 젖은 널 위에서 미끄러진다. 넘어지며 쥔 것을 놓치고, 널 위에서는 옆으로 떨어진다
import { chance } from '../0-kernel/rand.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.held', 'things.form', 'things.load', 'things.kg', 'things.boxes', 'bodies.all', 'time.now', 'time.seed', 'sky.rain', 'ground.y', 'ground.cellOf', 'ground.runny', 'ground.damp', 'from.floors', 'from.up'],
  submit: ['things.let', 'things.move', 'things.shape', 'bodies.need', 'bodies.feel'],
};
// 이보다 가파른 데서 미끄러진다(기울기) · 젖은 비탈에서 한 분에 미끄러질 몫 · 좁은 널 위에서의 몫. 옛 엔진의 값. 널 하나를 건너는 데 10초쯤이라 한 분의 몫으로 여섯 배 했다
const STEEP = 0.25,
  SLOPE = 0.024,
  PLANK = 0.004 * 6;
export const make = (read, submit) => {
  const { things, bodies, time, sky, ground, from } = read;
  return {
    run: (T) => {
      const t = time.now();
      for (const b of bodies.all()) {
        const o = things.of(b.k);
        if (!b.alive || !b.feet || !o.at.way || o.at.falls || o.at.floats) continue;
        const w = things.at(b.k, t),
          p = w.p,
          deck = from.floors(p[0], p[2], b.k).find((s) => s.k && Math.abs(s.y - p[1]) < 0.1),
          load = things.load(b.k) - things.kg(b.k),
          old = b.age > 60 || b.age < 12 ? 1.3 : 1,
          c = ground.cellOf(p[0], p[2]);
        let n = 0,
          side = null;
        if (deck && p[1] > (ground.y(p[0], p[2]) ?? p[1]) + 0.3) {
          /* 널의 좁은 쪽 너비 */ const f = things.boxes(deck.k)[0],
            e = [f.e[0], f.e[2]].sort((x, z) => x - z)[0] * 2,
            wet = Math.max(things.of(deck.k).s.wet ?? 0, sky.rain() ? 1 : 0);
          n = PLANK * Math.min(4, (0.15 / Math.max(0.05, e)) * (0.15 / Math.max(0.05, e)) * 4) * (1 + wet) * (1 + load / 10) * (0.7 + 0.5 * (b.g.tired / 100)) * old;
          side = [w.q[3] * w.q[3] - w.q[1] * w.q[1], -2 * w.q[1] * w.q[3], e / 2 + 0.25];
        } else if (c >= 0) {
          const gx = ((ground.y(p[0] + 0.3, p[2]) ?? 0) - (ground.y(p[0] - 0.3, p[2]) ?? 0)) / 0.6,
            gz = ((ground.y(p[0], p[2] + 0.3) ?? 0) - (ground.y(p[0], p[2] - 0.3) ?? 0)) / 0.6,
            wet = ground.runny(c) ? 1 : ground.damp(c) > 0.85 ? 0.7 : 0;
          if (gx * gx + gz * gz >= STEEP * STEEP) n = SLOPE * wet * (1 + load / 9) * old * (b.feet.pace > 0.5 ? 1.8 : 1);
        }
        if (!n || chance(time.seed(), t, b.key, '미끄러짐') >= (n * T) / 60) continue;
        const s = side && (chance(time.seed(), t, b.key, '미끄러짐', 1) < 0.5 ? 1 : -1),
          to = side ? [p[0] + side[0] * side[2] * s, p[1], p[2] + side[1] * side[2] * s] : p;
        for (const h of things.held(b.k)) {
          const a = things.at(h.k, t);
          submit([['things.let', h.k, b.k, { p: a.p, q: a.q }]], b.k);
        }
        submit([['things.move', b.k, 1, o.at, { p: to, q: w.q }], ['things.shape', b.k, from.up(b.k, 'sit')], ['bodies.need', b.k, { tired: 3 }], ['bodies.feel', b.k, { what: 'slip' }]], b.k);
      }
    },
  };
};
