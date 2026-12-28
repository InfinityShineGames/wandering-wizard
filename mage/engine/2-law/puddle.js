// 쏟은 물은 땅의 물이다. 그릇 밖에 놓이거나 떨어져 닿은 물은 거기 있는 것을 식히고 적시고 땅으로 간다. 뜨거운 것에 닿은 물은 김이 되며 그 열을 앗아 간다: 불이 꺼지는 것도 그래서다. 떨어지며 기운 그릇의 것은 쏟아진다
export const needs = { read: ['things.of', 'things.at', 'things.in', 'things.still', 'things.near', 'things.kept', 'things.dry', 'things.form', 'things.boxes', 'bodies.of', 'fire.of', 'time.now', 'ground.cellOf', 'from.burn'], submit: ['things.lose', 'things.move', 'things.turn', 'ground.pour', 'fire.out', 'bodies.need'], on: ['things.place'] };
import { nearest } from '../0-kernel/heat.js';
// 끼얹은 물이 닿는 거리(m) · 이보다 식으면 불이 꺼진다(도, burn 과 같다) · 물 1kg에 씻기는 때 · 이보다 높은 데서 떨어진 그릇은 쏟는다(m) · 한 번 끼얹은 물이 스미는 몫. 잠정
const REACH = 0.35,
  ALIVE = 300,
  WASH = 25,
  TIP = 0.25,
  SOAK = 0.5;
export const make = (read, submit, truth, known) => {
  const { things, bodies, fire, ground, time, from } = read,
    { kinds } = known,
    mat = (o) => truth.mats[kinds[o.kind].mat];
  const wets = (o) => kinds[o.kind].flows && mat(o).boils;
  // 물이 닿는 것들. 몸에 닿으면 그 몸의 것에도 닿는다
  const under = (p, t) =>
    things
      .near(p, REACH, t)
      .filter((q) => !kinds[q.kind].flows && things.at(q.k, t).p[1] < p[1] + 0.1)
      .filter((q) => things.boxes(q.k, t).some((b) => ((c) => (c[0] - p[0]) * (c[0] - p[0]) + (c[2] - p[2]) * (c[2] - p[2]) < REACH * REACH && c[1] > p[1] - 2)(nearest(b, p))))
      .flatMap((q) => [q, ...(bodies.of(q.k) ? things.kept(q.k).filter((x) => x.at.worn !== undefined || x.at.back !== undefined || x.at.hand) : [])]);
  const spill = (o) => {
    const t = time.now(),
      p = things.at(o.k, t).p,
      c = ground.cellOf(p[0], p[2]);
    if (c < 0) return submit([['things.lose', o.k, o.n, o.at, truth.why.gone]], o.k);
    let left = o.n;
    const ops = [],
      L = under(p, t),
      hot = L.filter((q) => (q.s.heat ?? 0) > 100);
    /* 뜨거운 것에 닿은 물은 그것을 100도까지 식히는 데 드는 만큼까지 김이 된다 */ hot.forEach((q, i) => {
      const [kg, d] = from.burn.quench(q.k, left / (hot.length - i));
      if (kg < 1e-9 || left < 1e-9) return;
      left -= kg;
      ops.push(['things.turn', q.k, { heat: -d }], ['things.lose', o.k, kg, o.at, truth.why.air]);
      if (fire.of(q.k) && q.s.heat - d < ALIVE) ops.push(['fire.out', q.k]);
    });
    /* 남은 물은 때를 씻고 스민다 */ for (const b of left > 1e-9 ? L : []) {
      if (bodies.of(b.k)) ops.push(['bodies.need', b.k, { dirt: -WASH * left }]);
      const full = things.dry(b.k) * (mat(b).sip ?? 0),
        d = Math.min(1 - (b.s.wet ?? 0), (SOAK * left) / Math.max(1e-9, full * L.length));
      if (!(full > 0) || d < 1e-6 || full * d >= left) continue;
      ops.push(['things.turn', b.k, { wet: d }], ['things.lose', o.k, full * d, o.at]);
      left -= full * d;
    }
    if (left > 1e-9) ops.push(['things.lose', o.k, left, o.at], ['ground.pour', c, left]);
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
        if (o.at.p && wets(o)) spill(o);
      }
    },
  };
};
