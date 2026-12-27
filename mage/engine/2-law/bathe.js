// 씻기. 물을 제 몸에 끼얹는다: 잇기 { how 얹기, what 물, to { self } }. 때가 물에 씻겨 내려가고 몸이 젖는다
export const needs = { read: ['things.of', 'things.at', 'things.dry', 'things.form', 'bodies.of', 'ground.cellOf', 'time.now', 'from.find', 'from.pool'], submit: ['things.lose', 'things.turn', 'ground.pour', 'bodies.need'] };
// 끼얹는 빠르기(kg/s) · 1kg에 씻기는 때 · 몸에 남는 몫. 옛 엔진은 물 한 되로 다 씻었다. 3kg이면 다 씻기게 잡았다. 잠정
const RATE = 0.3,
  WASH = 33,
  KEEPS = 0.1;
export const make = (read, submit, truth, known) => {
  const { things, bodies, ground, time, from } = read,
    clean = (kind, marks) => known.kinds[kind].use?.includes(known.uses.wash) && !marks?.soil;
  const water = (g, who) => {
    const f = from.find(who, g.what, g.eyes);
    if (f) return things.form(f.k).flows && clean(things.of(f.k).kind, things.of(f.k).marks) ? { on: f.k, have: things.of(f.k).n } : null;
    const w = from.pool(who, g.what);
    return w && clean(w.kind) ? { on: 'pool' + w.on, have: w.kg, pool: w } : null;
  };
  const pour = (g, who, got) => {
    let n = 0;
    for (const w of got) {
      n += w.n;
      if (!(w.n > 1e-9)) continue;
      const wet = things.of(who).s.wet ?? 0,
        full = things.dry(who) * truth.mats[known.kinds[known.body].mat].sip,
        /* 벌써 흠뻑 젖었으면 더 머금지 않는다 */ keep = Math.min(w.n * KEEPS, (1 - wet) * full),
        p = things.at(who, time.now()).p,
        c = ground.cellOf(p[0], p[2]),
        at = !w.pool && things.of(w.on).at;
      submit(
        [
          ...(w.pool ? [['ground.pour', w.pool.on, -keep]] : [['things.lose', w.on, w.n, at], ['ground.pour', c, w.n - keep]]),
          ['things.turn', who, { wet: keep / full }],
          ['bodies.need', who, { dirt: -WASH * w.n }],
        ],
        who,
      );
    }
    return { ...g, n: (g.n ?? 1) - n };
  };
  return {
    begin: () => {},
    due: (g, who) => (water(g, who) ? Math.min(g.n ?? 1, water(g, who).have) / RATE : 1),
    wants: (g, who, sec) => {
      const w = water(g, who);
      return w ? [{ on: w.on, kind: 'flow', n: Math.min(g.n ?? 1, RATE * sec, w.have), rate: RATE, have: w.have, ...(w.pool ? { pool: w.pool } : {}) }] : [];
    },
    done: (g, who, got) => (got.some((w) => w.n > 1e-9) ? pour(g, who, got) : false),
    sofar: pour,
  };
};
