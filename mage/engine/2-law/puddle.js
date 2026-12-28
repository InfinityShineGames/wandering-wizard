// 쏟은 물은 땅의 물이다. 그릇 밖에 놓이거나 떨어져 닿은 물은 거기 있는 것을 식히고 적시고 땅으로 간다. 뜨거운 것에 닿은 물은 김이 되며 그 열을 앗아 간다: 불이 꺼지는 것도 그래서다.
export const needs = { read: ['things.of', 'things.at', 'things.near', 'things.kept', 'things.dry', 'things.form', 'things.boxes', 'bodies.of', 'fire.of', 'time.now', 'ground.cellOf', 'from.burn'], submit: ['things.lose', 'things.turn', 'ground.pour', 'fire.out', 'bodies.need'], on: ['things.place'] };
import { nearest, sum } from '../0-kernel/heat.js';
// 끼얹은 물이 닿는 거리(m) · 이보다 식으면 불이 꺼진다(도, burn 과 같다) · 물 1kg에 씻기는 때 · 단단한 것은 맞은 물의 이만큼만 머금는다 · 떨어진 데서 이만큼은 튀어 오른다(m). 잠정
const REACH = 0.35,
  ALIVE = 300,
  WASH = 25,
  SKIM = 0.1,
  SPLASH = 0.1;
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
  // top 쏟아지기 시작한 높이. 떨어지는 동안 지나온 것이 모두 맞는다
  const spill = (o, top) => {
    const t = time.now(),
      p = things.at(o.k, t).p,
      c = ground.cellOf(p[0], p[2]);
    if (c < 0) return submit([['things.lose', o.k, o.n, o.at, truth.why.gone]], o.k);
    let left = o.n;
    const ops = [],
      L = under(p, t),
      hot = L.filter((q) => (q.s.heat ?? 0) > 100);
    /* 뜨거운 것에 닿은 물은 그것을 100도까지 식히는 데 드는 만큼까지 김이 된다. 덜 드는 것부터 세어, 모자라면 남은 것이 고루 나눈다 */ const wants = hot.map((q) => [from.burn.quench(q.k, Infinity)[0], q]).sort((a, b) => a[0] - b[0]);
    wants.forEach(([, q], i) => {
      const [kg, d] = from.burn.quench(q.k, left / (wants.length - i));
      if (kg < 1e-9 || left < 1e-9) return;
      left -= kg;
      ops.push(['things.turn', q.k, { heat: -d }], ['things.lose', o.k, kg, o.at, truth.why.air]);
      if (fire.of(q.k) && q.s.heat - d < ALIVE) ops.push(['fire.out', q.k]);
    });
    const rest = left,
      drunk = [],
      /* 떨어지는 물이 지나온 만큼만 맞는다. 몸에 딸린 것은 그 몸과 함께 맞는다 */ met = (b) => {
        const h = b.at.worn ?? b.at.back ?? b.at.hand?.[0] ?? b.k,
          f = things.form(h);
        return Math.max(0, Math.min(1, (top + SPLASH - things.at(h, t).p[1] - f.lo[1]) / Math.max(0.01, f.hi[1] - f.lo[1])));
      };
    /* 남은 물은 때를 씻고 스민다. 부드러운 것은 다 머금고 단단한 것은 겉만 젖는다 */ for (const b of rest > 1e-9 ? L : []) {
      if (bodies.of(b.k)) ops.push(['bodies.need', b.k, { dirt: -WASH * rest * met(b) }]);
      const full = things.dry(b.k) * (mat(b).sip ?? 0),
        kg = Math.min((rest / L.length) * met(b) * (mat(b).soft ? 1 : SKIM), full * (1 - (b.s.wet ?? 0)));
      if (!(kg > 1e-6)) continue;
      ops.push(['things.turn', b.k, { wet: kg / full }], ['things.lose', o.k, kg, o.at]);
      drunk.push(kg);
    }
    left -= sum(drunk);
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
        if (o.at.p && wets(o)) spill(o, Math.max(things.at(o.k, 0).p[1], m.from?.falls ? m.from.way[0][1] : -Infinity));
      }
    },
  };
};
