// 쏟은 물은 땅의 물이다. 그릇 밖에 놓이거나 떨어져 닿은 물은 거기 불을 끄고 몸을 적시고 땅으로 간다. 떨어지며 기운 그릇의 것은 쏟아진다
export const needs = { read: ['things.of', 'things.at', 'things.in', 'things.still', 'things.near', 'things.kept', 'things.dry', 'things.form', 'bodies.of', 'fire.all', 'time.now', 'ground.cellOf', 'from.burn'], submit: ['things.lose', 'things.move', 'things.turn', 'ground.pour', 'fire.damp', 'bodies.need'], on: ['things.place'] };
// 물 1kg이 김이 되며 앗아 가는 열(J) · 불에 끼얹은 물이 닿는 거리(m) · 그 가운데 김이 되는 몫 · 물 1kg에 씻기는 때 · 이보다 높은 데서 떨어진 그릇은 쏟는다(m). 잠정
const STEAM = 2.3e6,
  REACH = 0.35,
  HISS = 0.8,
  WASH = 25,
  TIP = 0.25;
export const make = (read, submit, truth, known) => {
  const { things, bodies, ground, time, from } = read,
    { kinds } = known;
  const wets = (o) => kinds[o.kind].flows && truth.mats[kinds[o.kind].mat].boils;
  // top 쏟아지기 시작한 높이. 떨어지는 동안 지나온 것이 모두 맞는다
  const spill = (o, top) => {
    const p = things.at(o.k, time.now()).p,
      c = ground.cellOf(p[0], p[2]);
    if (c < 0) return submit([['things.lose', o.k, o.n, o.at, truth.why.gone]], o.k);
    let left = o.n;
    const F = from.burn.fires().filter((f) => (f.p[0] - p[0]) * (f.p[0] - p[0]) + (f.p[2] - p[2]) * (f.p[2] - p[2]) < REACH * REACH && Math.abs(f.p[1] - p[1]) < 0.6),
      ops = [];
    /* 불에 닿은 물은 끄는 데 드는 만큼까지 김이 된다 */ for (const f of F) {
      const kg = Math.min((left * HISS) / F.length, (Math.max(1, f.W) * 200) / STEAM + 0.02);
      ops.push(['fire.damp', f.k, kg * STEAM]);
      ops.push(['things.lose', o.k, kg, o.at, truth.why.air]);
      left -= kg;
    }
    /* 몸에 끼얹은 물은 때를 씻고 몸을 적신다 */ for (const b of things.near(p, REACH, time.now()).filter((q) => bodies.of(q.k) && top > things.at(q.k, time.now()).p[1] + 0.3)) {
      const full = things.dry(b.k) * (truth.mats[kinds[b.kind].mat].sip ?? 0),
        d = Math.min(1 - (b.s.wet ?? 0), 0.2 * o.n);
      ops.push(['bodies.need', b.k, { dirt: -WASH * o.n }]);
      if (d > 0 && full * d < left) {
        ops.push(['things.turn', b.k, { wet: d }]);
        left -= full * d;
        if (full) ops.push(['things.lose', o.k, full * d, o.at]);
      }
    }
    /* 입은 것과 거기 놓인 것도 맞는다. 부드러운 것은 다 머금고 단단한 것은 겉만 젖는다 */ const under = things.near(p, REACH, time.now()).flatMap((q) => (bodies.of(q.k) ? things.kept(q.k).filter((x) => x.at.worn !== undefined) : things.still(q.k) && !kinds[q.kind].flows && things.at(q.k, time.now()).p[1] < top + 0.01 ? [q] : []));
    for (const x of under) {
      const m = truth.mats[kinds[x.kind].mat],
        full = things.dry(x.k) * (m.sip ?? 0),
        kg = Math.min(left, (left / under.length) * (m.soft ? 1 : 0.1), full * (1 - (x.s.wet ?? 0)));
      if (!(kg > 1e-6)) continue;
      ops.push(['things.turn', x.k, { wet: kg / full }], ['things.lose', o.k, kg, o.at]);
      left -= kg;
    }
    ops.push(['things.lose', o.k, left, o.at], ['ground.pour', c, left]);
    submit(ops, o.k);
  };
  return {
    run: (moves) => {
      const S = new Set();
      for (const m of moves) {
        const o = things.of(m.k);
        if (!o || S.has(o.k)) continue;
        S.add(o.k);
        /* 떨어진 높이만큼 기운다 */ if (m.from?.falls && things.still(o.k) && kinds[o.kind].holds && kinds[o.kind].opens && m.from.way[0][1] - m.from.way.at(-1)[1] > TIP) {
          const w = things.at(o.k, 0);
          for (const x of things.in(o.k)) if (kinds[x.kind].flows) submit([['things.move', x.k, x.n, x.at, { p: [w.p[0], w.p[1] + 0.02, w.p[2]] }]], o.k);
        }
        if (o.at.p && wets(o)) spill(o, m.from?.falls ? Math.max(m.from.way[0][1], things.at(o.k, 0).p[1]) : things.at(o.k, 0).p[1]);
      }
    },
  };
};
