// 놓는다. 쥐고 쥐인 사이를 푼다. 쥔 것은 그 손 밑으로 떨어지기 시작하고, 제 몸이면 남의 등과 손에서 빠져 고른 쪽(dir)으로 내려선다: 등에서는 미끄러져 내리면 되고, 붙든 손에서는 버티는 손들보다 세야 한다
import { overlap, boxOf, moved } from '../0-kernel/shape.js';
import { haul } from '../0-kernel/arm.js';
export const needs = { read: ['things.of', 'things.at', 'things.near', 'things.boxes', 'things.seat', 'bodies.of', 'time.now', 'from.find', 'from.clear', 'from.floors', 'from.up'], submit: ['things.move', 'things.let', 'things.shape', 'bodies.feel'] };
// 붙들고만 있는 손의 몫(tug 와 같다) · 내려서는 데까지(m). 잠정
const HOLD = 0.6,
  STEP = 0.55;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  // 그쪽에 내려설 자리가 있나 { p, k }. 바닥이 한 걸음 안에 있고 아무것과도 안 겹쳐야 한다. 어느 쪽이 좋은지는 따지지 않는다
  const spot = (who, by, L, [x, z]) => {
    const t = time.now(),
      c = things.at(by, t).p;
    const f = from.floors(c[0] + x * STEP, c[2] + z * STEP, who).find((s) => Math.abs(s.y - c[1]) < 0.5 && !s.slight && !bodies.of(s.k));
    if (!f) return null;
    const p = [c[0] + x * STEP, f.y, c[2] + z * STEP];
    if (!from.clear([c[0], c[1] + 0.9, c[2]], [p[0], p[1] + 0.9, p[2]])) return null;
    if (things.near(p, 1.2, t).some((o) => o.k !== who && things.boxes(o.k, t).some((b) => b.c[1] + b.e[1] > p[1] + 0.1 && L.some((r) => overlap(moved(boxOf(r), p, [0, 0, 0, 1]), b) > 0.03)))) return null;
    return { p, k: f.k };
  };
  const slip = (g, who) => {
    const o = things.of(who),
      H = o.at.back !== undefined ? [o.at.back] : (o.at.hand ?? []);
    if (!H.length) return false;
    const might = (h) => bodies.of(h).strong * (1 - Math.min(0.5, bodies.of(h).sick / 150));
    if (o.at.hand && might(who) < HOLD * H.reduce((s, h) => s + might(h), 0)) return false;
    const L = from.up(who, 'stand'),
      s = g.dir && spot(who, H[0], L, g.dir);
    if (!s) return false;
    const at = things.seat(s.k, s.p, things.at(H[0], time.now()).q, time.now());
    submit([...(o.at.back !== undefined ? [['things.move', who, 1, o.at, at]] : H.map((h) => ['things.let', who, h, at])), ['things.shape', who, L], ...H.map((h) => ['bodies.feel', h, { what: 'touch' }])], who);
  };
  return {
    begin: () => {},
    /* 손을 펴는 데는 시계의 한 칸이 안 걸린다. 내려서는 데는 내려가는 만큼 걸린다 */ due: (g, who) => {
      const o = things.of(who).at,
        h = o.back ?? o.hand?.[0];
      return g.what?.self && h !== undefined ? haul(things.at(who, time.now()).p[1] - things.at(h, time.now()).p[1] + STEP) : 0;
    },
    wants: () => [],
    done: (g, who) => {
      if (g.what?.self) return slip(g, who);
      const f = from.find(who, g.what);
      /* 제 손에 있는 것만 놓는다 */ if (!f || !things.of(f.k).at.hand?.includes(who)) return false;
      const t = time.now(),
        w = things.at(f.k, t),
        me = things.at(who, t).p,
        /* 손과 몸 사이에 벽이 있으면 팔을 거둔 채다 */ p = from.clear([me[0], w.p[1], me[2]], w.p) ? w.p : [me[0], w.p[1], me[2]];
      submit([['things.let', f.k, who, { p, q: w.q }, g.n]], who);
    },
  };
};
