// 흐르는 것을 떠 담고 붓는다. 고인 물과 그릇 속의 것을 그릇으로, 든 그릇의 것을 저 점에. 끊기면 그때까지 옮긴 만큼은 옮겨져 있다
export const needs = { read: ['things.of', 'things.at', 'things.form', 'things.room', 'things.bulk', 'things.held', 'time.now', 'from.find', 'from.pool', 'from.can'], submit: ['things.move', 'things.gain', 'things.lose', 'ground.pour'] };
// 떠 담는 빠르기와 기울여 붓는 빠르기(L/s): 양동이 하나를 3 ~ 5초에. 잠정
const DIP = 3,
  TILT = 2;
export const make = (read, submit, truth, known) => {
  const { things, time, from } = read;
  // 어디서 { k 물건 } 이나 { pool } · 어디로 { into 그릇 } 이나 { p }
  const plan = (g, who) => {
    const f = from.find(who, g.what, g.eyes),
      o = f && things.of(f.k),
      flows = o && known.kinds[o.kind].flows,
      pool = f ? null : from.pool(who, g.what);
    if (f ? !flows : !pool) return null;
    /* 여럿이 쥔 것은 혼자 못 기울인다 */ if (o?.at.hand?.length > 1) return null;
    if (g.to.in) {
      const c = from.find(who, g.to.in),
        F = c && things.form(c.k);
      if (!c || !F.holds || !known.kinds[things.of(c.k).kind].opens || c.k === o?.at.in) return null;
      return { k: f?.k, pool, o, into: c.k, one: o ? things.bulk(f.k, 1) : 1, have: o ? o.n : pool.kg, rate: DIP, room: things.room(c.k) };
    }
    /* 부을 수 있는 것은 손에 든 그릇의 것이다 */ if (!o || !g.to.p || !from.can(who, g.to.p, { k: o.at.in }) || !things.held(who).some((h) => h.k === o.at.in)) return null;
    return { k: f.k, o, p: g.to.p, one: things.bulk(f.k, 1), have: o.n, rate: TILT };
  };
  const wants = (g, who, sec) => {
    const x = plan(g, who);
    if (!x) return [];
    const n = Math.min(g.n ?? Infinity, x.have, (x.rate * sec) / x.one);
    if (n <= 1e-9 && sec > 0) return [];
    const L = [x.pool ? { on: 'pool' + x.pool.on, kind: 'flow', n, rate: x.rate, have: x.pool.kg } : { on: x.k, kind: 'flow', n, rate: x.rate / x.one }];
    if (x.into) L.push({ on: 'room' + x.into, kind: 'flow', n: n * x.one, rate: x.rate, have: x.room });
    return L;
  };
  const done = (g, who, got) => {
    const x = plan(g, who);
    if (!x) return { ...g };
    const n = Math.min(...got.map((w) => (typeof w.on === 'string' && w.on.startsWith('room') ? w.n / x.one : w.n)));
    if (!(n > 1e-9)) return { ...g };
    if (x.pool) submit([['ground.pour', x.pool.on, -n], ['things.gain', { kind: x.pool.kind, n }, { in: x.into }]], who);
    else submit([['things.move', x.k, n, x.o.at, x.into ? { in: x.into } : { p: [x.p[0], x.p[1] + 0.05, x.p[2]] }]], who);
    return { ...g, ...(g.n === undefined ? {} : { n: g.n - n }) };
  };
  return {
    begin: () => {},
    due: (g, who) => {
      const x = plan(g, who);
      return x ? Math.min(g.n ?? Infinity, x.have, x.into ? x.room / x.one : Infinity) / (x.rate / x.one) : 1;
    },
    wants,
    done: (g, who, got) => (got.length && got.every((w) => w.n > 1e-9) ? done(g, who, got) : false),
    sofar: done,
  };
};
