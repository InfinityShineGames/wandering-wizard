// 젖은 비탈과 젖은 널 위에서 미끄러진다. 넘어지며 쥔 것을 놓치고, 널 위에서는 옆으로 떨어진다
import { chance } from '../0-kernel/rand.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.held', 'things.load', 'things.kg', 'things.boxes', 'things.pose', 'things.seat', 'bodies.all', 'time.now', 'time.seed', 'sky.rain', 'ground.y', 'from.floors', 'from.up', 'from.glide'],
  submit: ['things.let', 'things.move', 'things.shape', 'bodies.need', 'bodies.feel'],
};
// 좁은 널 위에서 한 분에 발을 헛디딜 몫. 옛 엔진의 값. 널 하나를 건너는 데 10초쯤이라 한 분의 몫으로 여섯 배 했다
const PLANK = 0.004 * 6;
export const make = (read, submit) => {
  const { things, bodies, time, sky, ground, from } = read;
  // 미끄러져 거기로 간다. 섰던 몸은 주저앉으며 쥔 것을 놓친다
  const tumble = (b, o, at, t) => {
    const up = !['sit', 'lie'].includes(things.pose(b.k));
    if (up)
      for (const h of things.held(b.k)) {
        const a = things.at(h.k, t);
        submit([['things.let', h.k, b.k, { p: a.p, q: a.q }]], b.k);
      }
    submit([['things.move', b.k, 1, o.at, at], ...(up ? [['things.shape', b.k, from.up(b.k, 'sit')], ['bodies.need', b.k, { tired: 3 }]] : []), ['bodies.feel', b.k, { what: 'slip' }]], b.k);
  };
  return {
    run: (T) => {
      const t = time.now();
      for (const b of bodies.all()) {
        const o = things.of(b.k);
        /* 들렸거나 업혔거나 떨어지거나 떠 있으면 딛는 데가 없다 */ if (!b.alive || !(o.at.p || o.at.way) || o.at.hand || o.at.back !== undefined || o.at.falls || o.at.way?.falls || o.at.floats) continue;
        const w = things.at(b.k, t),
          p = w.p;
        /* 디딘 데의 기울기가 문질림을 넘으면 선 몸도 걷는 몸도 누운 몸도 미끄러져 내려간다 */ if (from.glide.slips(b.k)) {
          const g = from.glide.to(b.k);
          tumble(b, o, g.base === null ? { p: g.p, q: w.q } : things.seat(g.base, g.p, w.q, t), t);
          continue;
        }
        if (!b.feet || !o.at.way) continue;
        const
          deck = from.floors(p[0], p[2], b.k).find((s) => s.k && Math.abs(s.y - p[1]) < 0.1),
          load = things.load(b.k) - things.kg(b.k),
          old = b.age > 60 || b.age < 12 ? 1.3 : 1;
        let n = 0,
          side = null;
        if (deck && p[1] > (ground.y(p[0], p[2]) ?? p[1]) + 0.3) {
          /* 널의 좁은 쪽 너비 */ const f = things.boxes(deck.k)[0],
            e = [f.e[0], f.e[2]].sort((x, z) => x - z)[0] * 2,
            wet = Math.max(things.of(deck.k).s.wet ?? 0, sky.rain() ? 1 : 0);
          n = PLANK * Math.min(4, (0.15 / Math.max(0.05, e)) * (0.15 / Math.max(0.05, e)) * 4) * (1 + wet) * (1 + load / 10) * (0.7 + 0.5 * (b.g.tired / 100)) * old;
          side = [w.q[3] * w.q[3] - w.q[1] * w.q[1], -2 * w.q[1] * w.q[3], e / 2 + 0.25];
        }
        if (!n || chance(time.seed(), t, b.key, '미끄러짐') >= (n * T) / 60) continue;
        const s = side && (chance(time.seed(), t, b.key, '미끄러짐', 1) < 0.5 ? 1 : -1);
        tumble(b, o, { p: [p[0] + side[0] * side[2] * s, p[1], p[2] + side[1] * side[2] * s], q: w.q }, t);
      }
    },
  };
};
