import { armOf, dives } from '../0-kernel/arm.js';
// 몸에 얹기: 입고 입히고, 지고 업고, 등에서 내려놓는다. 때가 차야 끝나고, 그동안은 아무것도 옮겨지지 않는다
// 셋보다 많은 함수를 내는 까닭: 손이나 땅에서 몸으로, 등에서 땅으로 옮기는 한 가지 일이 받는 데마다 다른 자리를 갖는다
export const needs = {
  read: ['things.of', 'things.at', 'things.load', 'things.back', 'things.seat', 'bodies.of', 'time.now', 'from.find', 'from.can', 'from.floors', 'from.up', 'from.float', 'ground.level', 'ground.y'],
  submit: ['things.let', 'things.grip', 'things.move', 'things.shape', 'bodies.feel'],
};
// 등에 질 수 있는 무게(kg, 힘 1). 옛 엔진(limbs.HOW 얹음)의 5.7 × 12
const BACK = 68,
  /* 옷 한 벌을 입거나 입히는 초 · 사람을 업거나 짐을 지는 초. 잠정 */ DRESS = 15,
  LIFT = 3,
  /* 키의 이만큼 넘게 잠기면 진 것을 물이 함께 받친다. 잠정 */ WAIST = 0.6;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, ground, from } = read,
    wears = (k) => !!known.kinds[things.of(k).kind].use?.includes(known.uses.wear);
  // 손에 든 것, 등에 진 것, 손이 닿는 데 있는 것
  const what = (g, who) => {
    const f = from.find(who, g.what),
      o = f && things.of(f.k);
    return o ? { k: f.k, d: f.d ?? 0, o, n: Math.min(g.n ?? o.n, o.n) } : null;
  };
  const mine = (x, who) => x.o.at.hand?.length === 1 && x.o.at.hand[0] === who;
  // 입힌다. 옷이 아닌 것은 걸쳐지지 않는다
  const dress = (g, who, x) => {
    const q = g.to.worn === 1 ? who : from.find(who, g.to.worn, g.eyes)?.k;
    if (!q || !bodies.of(q) || !mine(x, who) || !wears(x.k)) return false;
    submit([['things.let', x.k, who, { worn: q }, 1], ...(q === who ? [] : [['bodies.feel', q, { what: 'touch' }]])], who);
  };
  // 등에서 내려 바닥에 눕히거나 놓는다
  const down = (g, who, x) => {
    const t = time.now(),
      f = from.floors(g.to.p[0], g.to.p[2], x.k).find((s) => s.y <= g.to.p[1] + 0.3),
      p = f && [g.to.p[0], f.y, g.to.p[2]];
    if (x.o.at.back !== who || !f || !from.can(who, p)) return false;
    const soft = bodies.of(x.k)
      ? [
          ['things.shape', x.k, from.up(x.k, 'lie')],
          ['bodies.feel', x.k, { what: 'touch' }],
        ]
      : [];
    submit([['things.move', x.k, x.o.n, x.o.at, things.seat(f.k, p, g.to.q ?? things.at(x.k, t).q, t)], ...soft], who);
  };
  // 손이 그 몸에 닿나. 물에 뜬 이는 물속으로 고개를 박는다
  const near = (who, k) => {
    const t = time.now(),
      p = things.at(who, t).p,
      q = things.at(k, t).p;
    if (from.can(who, [q[0], q[1] + 0.15, q[2]], { k })) return true;
    const y = ground.level(p[0], p[2]),
      a = armOf(bodies.of(who).tall);
    return y !== null && y > p[1] + 0.3 && p[1] > ground.y(p[0], p[2]) + 0.3 && (p[0] - q[0]) * (p[0] - q[0]) + (p[2] - q[2]) * (p[2] - q[2]) <= a * a && dives(bodies.of(who).tall, y, q[1]) && q[1] <= p[1] + 1;
  };
  // 이 사람이 지면 어깨에 걸리는 무게(kg). 허리 넘는 물속에서는 그것이 밀어내는 물만큼 가볍다
  const felt = (who, k, part = 1) => {
    const p = things.at(who, time.now()).p,
      y = ground.level(p[0], p[2]),
      deep = y !== null && y - ground.y(p[0], p[2]) > WAIST * bodies.of(who).tall;
    return part * Math.max(0, things.load(k) - (deep ? 1000 * from.float.hull(k) : 0));
  };
  // 진다. 걷는 사람과 남이 쥔 것과 힘에 부치는 것은 못 진다
  const lift = (g, who, x) => {
    const load = things.back(who).reduce((s, o) => s + felt(who, o.k), 0) + felt(who, x.k, x.n / x.o.n);
    if (bodies.of(x.k) && !near(who, x.k)) return false;
    if (x.k === who || x.o.at.way || (x.o.at.hand && !mine(x, who)) || x.o.at.back !== undefined || load > BACK * bodies.of(who).strong) return false;
    submit([mine(x, who) ? ['things.let', x.k, who, { back: who }, x.n] : ['things.move', x.k, x.n, x.o.at, { back: who }], ...(bodies.of(x.k) ? [['bodies.feel', x.k, { what: 'touch', up: 1 }]] : [])], who);
  };
  return {
    begin: () => {},
    due: (g) => (g.to.worn ? DRESS : LIFT),
    wants: (g, who) => {
      const x = what(g, who);
      return x ? [{ on: x.k, kind: 'whole', n: g.to.worn ? 1 : x.n, d: x.d }] : [];
    },
    done: (g, who, got) => {
      const x = what(g, who),
        w = got.find((o) => o.both);
      if (!x) return false;
      /* 똑같이 가까운 둘이 한 초에 한 몸을 지려 했다. 누구의 등에도 못 얹고 함께 맞든 채다 */ if (w && !x.o.at.hand && !x.o.at.way && x.o.at.back === undefined) {
        if (w.both[0] === who) submit([['things.grip', w.on, w.bothN, w.both]], who);
        return;
      }
      if (!got.some((o) => o.n > 0)) return false;
      return g.to.worn ? dress(g, who, x) : g.to.p ? down(g, who, x) : lift(g, who, x);
    },
  };
};
