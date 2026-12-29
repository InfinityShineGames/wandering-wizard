// 디딘 겉이 못 버티면 미끄러진다: 비탈이 끌든, 제가 민 것이 되밀든, 좁은 널 위에서 몸을 바로잡든
import { armOf, shoulderOf } from '../0-kernel/arm.js';
import { chance } from '../0-kernel/rand.js';
import { PLAIN } from '../0-kernel/rub.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.held', 'things.load', 'things.kg', 'things.boxes', 'things.pose', 'things.seat', 'bodies.all', 'bodies.of', 'time.now', 'time.seed', 'ground.y', 'blows.all', 'from.floors', 'from.up', 'from.glide', 'from.pushes'],
  submit: ['things.let', 'things.move', 'things.shape', 'bodies.need', 'bodies.feel'],
  on: ['blows.put'],
};
// 여느 겉(문질림 PLAIN)의 좁은 널 위에서 한 분에 발을 헛디딜 몫. 기운 몸을 바로잡는 것도 발이 옆으로 미는 힘이라, 덜 버티는 겉일수록 자주 헛디딘다. 옛 엔진의 값. 널 하나를 건너는 데 10초쯤이라 한 분의 몫으로 여섯 배 했다
const PLANK = 0.004 * 6;
export const make = (read, submit) => {
  const { things, bodies, time, ground, blows, from } = read;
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
  // 민 힘이 발이 버티는 것보다 세면 남은 만큼 제가 밀려난다. 팔이 다 펴질 때까지 민다
  const back = () => {
    const t = time.now();
    for (const k of new Set(blows.all().filter((b) => b.push && b.on).map((b) => b.on)))
      for (const h of from.pushes(k)) {
        const n = Math.sqrt(h.lost[0] * h.lost[0] + h.lost[2] * h.lost[2]);
        if (!(n > 1e-6)) continue;
        const o = things.of(h.who),
          w = things.at(h.who, t),
          b = bodies.of(h.who),
          s = shoulderOf(w.p, things.pose(h.who), b.tall),
          far = Math.max(0, armOf(b.tall) - Math.sqrt((h.p[0] - s[0]) * (h.p[0] - s[0]) + (h.p[1] - s[1]) * (h.p[1] - s[1]) + (h.p[2] - s[2]) * (h.p[2] - s[2]))),
          v = Math.sqrt((2 * n * far) / things.load(h.who)),
          g = from.glide.to(h.who, [(-h.lost[0] / n) * v, (-h.lost[2] / n) * v]);
        if (!(o.at.p || o.at.on !== undefined) || Math.abs(g.p[0] - w.p[0]) + Math.abs(g.p[2] - w.p[2]) < 0.02) continue;
        submit([['things.move', h.who, 1, o.at, g.base === null ? { p: g.p, q: w.q } : things.seat(g.base, g.p, w.q, t)], ['bodies.feel', h.who, { what: 'slip' }]], h.who);
      }
  };
  return {
    run: (T, names) => {
      if (names) return back();
      const t = time.now();
      for (const b of bodies.all()) {
        const o = things.of(b.k);
        /* 들렸거나 업혔거나 떨어지거나 떠 있으면 딛는 데가 없다. 숨진 몸도 놓인 데의 문질림으로 버틴다 */ if (!(o.at.p || o.at.way) || o.at.hand || o.at.back !== undefined || o.at.falls || o.at.way?.falls || o.at.floats) continue;
        const w = things.at(b.k, t),
          p = w.p;
        /* 디딘 데의 기울기가 문질림을 넘으면 선 몸도 걷는 몸도 누운 몸도 미끄러져 내려간다 */ const f = from.glide.slips(b.k);
        /* 바람과 물이 민 몸은 밀리는 여느 것과 같이 굳은 몸의 셈이 데려간다(fall) */ if (f?.blown) {
          tumble(b, o, { way: [p], from: t, v: 0, end: t + 1, q: w.q, falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0], wind: 1 } }, t);
          continue;
        }
        if (f) {
          const g = from.glide.to(b.k);
          tumble(b, o, g.base === null ? { p: g.p, q: w.q } : things.seat(g.base, g.p, w.q, t), t);
          continue;
        }
        if (!b.feet || !o.at.way) continue;
        const deck = from.floors(p[0], p[2], b.k).find((s) => s.k && Math.abs(s.y - p[1]) < 0.1),
          load = things.load(b.k) - things.kg(b.k),
          old = b.age > 60 || b.age < 12 ? 1.3 : 1;
        let n = 0,
          side = null;
        if (deck && p[1] > (ground.y(p[0], p[2]) ?? p[1]) + 0.3) {
          /* 널의 좁은 쪽 너비 */ const f = things.boxes(deck.k)[0],
            e = [f.e[0], f.e[2]].sort((x, z) => x - z)[0] * 2;
          n = PLANK * Math.min(4, (0.15 / Math.max(0.05, e)) * (0.15 / Math.max(0.05, e)) * 4) * (PLAIN / Math.max(1e-3, from.glide.foot(b.k)?.mu ?? PLAIN)) * (1 + load / 10) * (0.7 + 0.5 * (b.g.tired / 100)) * old;
          side = [w.q[3] * w.q[3] - w.q[1] * w.q[1], -2 * w.q[1] * w.q[3], e / 2 + 0.25];
        }
        if (!n || chance(time.seed(), t, b.key, '미끄러짐') >= (n * T) / 60) continue;
        const s = side && (chance(time.seed(), t, b.key, '미끄러짐', 1) < 0.5 ? 1 : -1);
        tumble(b, o, { p: [p[0] + side[0] * side[2] * s, p[1], p[2] + side[1] * side[2] * s], q: w.q }, t);
      }
    },
  };
};
