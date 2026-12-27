// 떠 담고 붓는다. 흐르는 것을 저기서 여기로: 고인 물과 그릇 속의 것과 쌓인 것을 그릇으로, 든 그릇의 것을 저 점에. 끊기면 그때까지 옮긴 만큼은 옮겨져 있다
// 든 그릇을 기울이면 온전한 것도 굴러 나온다. 하나씩이고, 거기 쌓인 것 위에 얹힌다
// 땅에 쏟은 물이 흙과 불과 몸에 하는 일은 puddle 이 한다. 물이 아닌 것은 거기 더미로 쌓인다
import { moved, NOTURN } from '../0-kernel/shape.js';
export const needs = { read: ['things.of', 'things.form', 'things.room', 'things.bulk', 'bodies.of', 'from.find', 'from.pool', 'from.can', 'from.gap'], submit: ['things.move', 'things.gain', 'ground.pour'] };
// 그릇으로 뜨고 붓는 빠르기(L/s): 양동이 하나를 3초에 · 그릇 없이 두 손으로 떠 나르는 빠르기 · 이만큼은 그릇에 남기지 않는다(kg). 잠정
const DIP = 3,
  PALMS = 0.2,
  DREG = 0.01,
  /* 온전한 것이 굴러 나오는 높이(m). 허리께에 든 그릇의 가장자리. 잠정 */ SPOUT = 0.9;
export const make = (read, submit, truth, known) => {
  const { things, bodies, from } = read,
    /* 온전한 것은 하나씩만 나온다 */ whole = (x, n) => (x.solid && n < x.have - 1e-9 ? Math.floor(n + 1e-9) : n);
  // 어디서 { k 물건 } 이나 { pool } · 어디로 { into 그릇 } 이나 { p }. one 하나의 부피(L)
  const plan = (g, who) => {
    const f = from.find(who, g.what, g.eyes),
      o = f && things.of(f.k),
      pool = f ? null : from.pool(who, g.what),
      /* 이 그릇을 내가 쥐었나. 여럿이 쥔 것은 혼자 못 기울인다 */ mine = (k) => ((H) => (H?.includes(who) ? (H.length > 1 ? -1 : 1) : 0))(things.of(k)?.at.hand),
      by = o?.at.in === undefined ? 0 : mine(o.at.in);
    const solid = f && !known.kinds[o.kind].flows ? 1 : 0;
    if ((f ? solid && !by : !pool) || o?.at.hand || by < 0) return null;
    const src = { k: f?.k, solid, pool, o, one: o ? things.bulk(f.k, 1) : 1, have: o ? o.n : pool.kg };
    if (g.to.in) {
      const c = from.find(who, g.to.in),
        F = c && things.form(c.k);
      if (!c || !F.holds || !F.opens || c.k === o?.at.in) return null;
      return { ...src, into: c.k, rate: by || mine(c.k) ? DIP : PALMS, room: things.room(c.k) };
    }
    /* 부을 수 있는 것은 손에 든 그릇의 것이다 */ return by && g.to.p && from.can(who, g.to.p, { k: o.at.in }) ? { ...src, p: g.to.p, rate: DIP } : null;
  };
  // 굴러 나온 것이 멎는 데: 그 위에서 내려오다 처음 닿는 데
  const rolls = ({ k, p }) => {
    const y = p[1] + SPOUT,
      h = from.gap(k, things.form(k).boxes.map((b) => moved(b, [p[0], y, p[2]], NOTURN)), 0, (i) => i && bodies.of(i));
    return [p[0], h === null ? p[1] : y - h, p[2]];
  };
  const wants = (g, who, sec) => {
    const x = plan(g, who);
    if (!x) return [];
    const m = Math.min(g.n ?? Infinity, x.have, (x.rate * sec) / x.one),
      /* 바닥에 남을 만큼 적으면 마저 턴다 */ n = whole(x, x.k && m > 1e-9 && x.have - m < DREG ? x.have : m);
    if (n <= 1e-9 && sec > 0) return [];
    const L = [x.pool ? { on: 'pool' + x.pool.on, kind: 'flow', n, rate: x.rate, have: x.pool.kg } : { on: x.k, kind: 'flow', n, rate: x.rate / x.one }];
    if (x.into) L.push({ on: 'room' + x.into, kind: 'flow', n: n * x.one, rate: x.rate, have: x.room });
    return L;
  };
  const put = (g, who, got) => {
    const x = plan(g, who),
      n = x ? whole(x, Math.min(...got.map((w) => (typeof w.on === 'string' && w.on.startsWith('room') ? w.n / x.one : w.n)))) : 0;
    if (!(n > 1e-9) || n === Infinity) return { ...g };
    if (x.pool) submit([['ground.pour', x.pool.on, -n], ['things.gain', { kind: x.pool.kind, n, s: {} }, { in: x.into }]], who);
    else submit([['things.move', x.k, n, x.o.at, x.into ? { in: x.into } : { p: x.solid ? rolls(x) : [x.p[0], x.p[1] + 0.05, x.p[2]] }]], who);
    return { ...g, ...(g.n === undefined ? {} : { n: Math.max(0, g.n - n) }) };
  };
  return {
    begin: () => {},
    due: (g, who) => {
      const x = plan(g, who);
      return x ? Math.min(g.n ?? Infinity, x.have, x.into ? x.room / x.one : Infinity) / (x.rate / x.one) : 1;
    },
    wants,
    done: (g, who, got) => (got.length && got.every((w) => w.n > 1e-9) ? put(g, who, got) : false),
    sofar: put,
  };
};
