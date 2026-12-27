// 담기와 붓기. 흐르는 것을 저기서 여기로 옮겨 담는다: 잇기 { how 얹기, what 저 점의 물이나 내 그릇에 든 것, to { in 그릇 } 이나 { p 땅 } }
// 손에 든 것을 그대로 넣는 것은 얹기(lay) 그대로다. 그릇을 쥐었으면 그릇으로 뜨고, 맨손이면 두 손으로 떠 나른다
import * as lay from './lay.js';
export const needs = {
  read: [...new Set([...lay.needs.read, 'things.held', 'things.in', 'things.dry', 'ground.cellOf', 'ground.y', 'from.pool'])],
  submit: ['things.let', 'things.move', 'things.gain', 'things.lose', 'ground.pour'],
};
// 그릇으로 뜨고 붓는 빠르기 · 두 손으로 떠 나르는 빠르기(kg/s). 양동이 하나를 3초에. 잠정
const SCOOP = 3,
  HANDS = 0.2,
  /* 이만큼은 그릇에 남기지 않는다(kg) */ DREG = 0.01;
export const make = (read, submit, truth, known) => {
  const base = lay.make(read, submit, truth, known),
    { things, ground, from } = read,
    /* 부으면 흙으로 가는 것 */ thin = (kind) => known.kinds[kind].use?.includes(known.uses.drink);
  // 무엇을 어디서: { k | pool, kind, have, by 내 그릇에 든 것인가 }. 손에 바로 쥔 것이면 null: 얹기가 한다
  const src = (g, who) => {
    const w = g.what;
    if (w.hand !== undefined) {
      const h = things.held(who)[w.hand],
        o = h && h.kind !== w.like && things.in(h.k).find((x) => x.kind === w.like);
      return o ? { k: o.k, kind: o.kind, have: o.n, by: 1 } : null;
    }
    const f = from.find(who, w);
    if (f) {
      const o = things.of(f.k);
      return o.at.hand?.includes(who) || !things.form(f.k).flows ? null : { k: f.k, kind: o.kind, have: o.n };
    }
    const p = from.pool(who, w);
    return p ? { pool: p.on, kind: p.kind, have: p.kg } : null;
  };
  // 어디로: { k 그릇, L 빈 데, by 내가 쥔 그릇인가 } 이나 { c 땅의 칸 }
  const dst = (g, who) => {
    if (g.to.in) {
      const c = from.find(who, g.to.in);
      return c && things.form(c.k).holds && things.form(c.k).opens ? { k: c.k, L: things.room(c.k), by: things.of(c.k).at.hand?.includes(who) } : null;
    }
    const c = ground.cellOf(g.to.p[0], g.to.p[2]);
    return c >= 0 && from.can(who, g.to.p) ? { c } : null;
  };
  const plan = (g, who) => {
    const a = src(g, who),
      b = a && dst(g, who);
    /* 땅의 물은 그릇으로 떠야 나른다 */ if (!b || (b.c !== undefined && a.pool !== undefined)) return null;
    const L = (kg) => (kg / truth.mats[known.kinds[a.kind].mat].dens / (known.kinds[a.kind].fill ?? 1)) * 1000;
    return { a, b, rate: a.by || b.by ? SCOOP : HANDS, most: Math.min(a.have, b.L === undefined ? Infinity : b.L / L(1)) };
  };
  const other = (g, who) => !src(g, who);
  const put = (g, who, got) => {
    let n = 0;
    for (const w of got) {
      const m = w.n > 1e-9 && plan(g, who);
      if (!m) continue;
      /* 바닥에 남을 만큼 적으면 마저 턴다 */ const k = m.a.have - w.n < DREG && m.most > m.a.have - 1e-9 ? m.a.have : Math.min(w.n, m.most);
      if (!(k > 1e-9)) continue;
      n += k;
      const { a, b } = m;
      if (b.k !== undefined) submit(a.k !== undefined ? [['things.move', a.k, k, things.of(a.k).at, { in: b.k }]] : [['ground.pour', a.pool, -k], ['things.gain', { kind: a.kind, n: k, s: {} }, { in: b.k }]], who);
      else if (thin(a.kind)) submit([['things.lose', a.k, k, things.of(a.k).at], ['ground.pour', b.c, k]], who);
      /* 스미지 않는 것은 거기 더미로 쌓인다 */ else submit([['things.move', a.k, k, things.of(a.k).at, { p: [g.to.p[0], ground.y(g.to.p[0], g.to.p[2]) ?? g.to.p[1], g.to.p[2]] }]], who);
    }
    return { ...g, n: (g.n ?? 1) - n };
  };
  return {
    begin: base.begin,
    due: (g, who) => {
      if (other(g, who)) return base.due(g, who);
      const m = plan(g, who);
      return m ? Math.min(g.n ?? 1, m.most) / m.rate : 1;
    },
    wants: (g, who, sec) => {
      if (other(g, who)) return base.wants(g, who, sec);
      const m = plan(g, who);
      if (!m) return [];
      const on = m.a.k ?? 'pool' + m.a.pool,
        n = Math.min(g.n ?? 1, m.rate * sec, m.most);
      return n <= 1e-9 && sec > 0 ? [] : [{ on, kind: 'flow', n, rate: m.rate, have: m.a.have }];
    },
    done: (g, who, got) => (other(g, who) ? base.done(g, who, got) : got.some((w) => w.n > 1e-9) ? put(g, who, got) : false),
    sofar: (g, who, got) => (other(g, who) ? g : put(g, who, got)),
  };
};
