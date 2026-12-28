// 쏟은 물은 땅의 물이다. 그릇 밖에 놓이거나 떨어져 닿은 물은 거기 있는 것을 식히고 적시고 땅으로 간다. 뜨거운 것에 닿은 물은 김이 되며 그 열을 앗아 간다: 불이 꺼지는 것도 그래서다
// 무엇을 만나 얼마나 주는지는 비와 같은 데서 센다(1-world/2-from/falls.js). 떨어지는 동안은 제 부피만 한 줄기이고, 땅에 닿은 뒤에 퍼지는 것은 땅의 물이 한다(flow). 같은 초에 쏟은 물은 함께 센다
export const needs = { read: ['things.of', 'things.at', 'things.near', 'things.form', 'things.sips', 'fire.of', 'time.now', 'ground.cellOf', 'from.burn', 'from.falls'], submit: ['things.lose', 'things.move', 'things.turn', 'ground.pour', 'fire.out', 'bodies.need'], on: ['things.place'] };
import { sum } from '../0-kernel/heat.js';
import { cbrt } from '../0-kernel/shape.js';
import { DOT, dot, mid } from '../1-world/2-from/falls.js';
// 쏟은 물이 스치는 동안(초) · 이보다 식으면 불이 꺼진다(도, burn 과 같다) · 물 1kg에 씻기는 때. 잠정
const FLASH = 1,
  ALIVE = 300,
  WASH = 25,
  /* 이보다 적은 물은 없는 것과 같다(kg) */ DROP = 1e-8;
export const make = (read, submit, truth, known) => {
  const { things, fire, ground, time, from } = read,
    { kinds } = known,
    wets = (o) => kinds[o.kind].flows && truth.mats[kinds[o.kind].mat].boils;
  // 가운데 p, 반지름 r 안의 눈금에 kg 을 고루
  const disc = (p, r, kg) => {
    const L = [];
    for (let i = Math.floor((p[0] - r) / DOT); i * DOT <= p[0] + r; i++)
      for (let j = Math.floor((p[2] - r) / DOT); j * DOT <= p[2] + r; j++) {
        const q = dot((i + 0.5) * DOT, (j + 0.5) * DOT),
          [x, z] = mid(q);
        if ((x - p[0]) * (x - p[0]) + (z - p[2]) * (z - p[2]) <= r * r) L.push(q);
      }
    if (!L.length) L.push(dot(p[0], p[2]));
    return new Map(L.map((q) => [q, kg / L.length]));
  };
  const spill = (W) => {
    const t = time.now(),
      /* 막힌 낯에 떨어진 물은 그 가장자리까지 간다. 거기 있는 것까지 본다 */ around = (w, r) => things.near(w.p, r, t).filter((o) => !wets(o)),
      near = [...new Map(W.flatMap((w) => around(w, Math.max(w.wide, ...around(w, w.wide + DOT).map((o) => 2 * things.form(o.k).reach)) + 2 * DOT).map((o) => [o.k, o]))).values()],
      fall = W.map((w) => ({ W: disc(w.p, w.wide, w.o.n), top: w.top, at: [w.p[0], w.p[2]], kg: w.o.n })),
      { got, past } = from.falls.meet(fall, near, FLASH),
      cool = new Map([...got.values()].filter((g) => !g.pit).map((g) => [g.k, from.burn.quench(g.k, g.kg)]));
    /* 물마다 따로 낸다 */ W.forEach(({ o }, i) => {
      const ops = past.filter((x) => x.by[i] > 0).map((x) => ['bodies.need', x.k, { dirt: -WASH * x.by[i] }]),
        into = [],
        /* 간 데마다 모아 한 번에 뺀다: 김 · 밴 것과 땅 · 땅 끝 밖 */ off = [0, 0, 0];
      let left = o.n;
      const lose = (kg, to) => ((left -= kg), (off[to] += kg));
      for (const g of got.values()) {
        const n = g.by[i];
        if (!(n > DROP)) continue;
        if (g.pit) {
          left -= n;
          into.push(['things.move', o.k, n, o.at, { in: g.k }]);
          continue;
        }
        const [steam, d] = cool.get(g.k),
          x = things.of(g.k),
          part = n / g.kg,
          wet = n - steam * part;
        if (steam > 0) {
          ops.push(['things.turn', g.k, { heat: -d * part }]);
          lose(steam * part, 0);
          if (fire.of(g.k) && x.s.heat - d * part < ALIVE) ops.push(['fire.out', g.k]);
        }
        if (wet > DROP) ops.push(['things.turn', g.k, { wet: wet / things.sips(g.k) }]), lose(wet, 1);
      }
      /* 땅은 닿은 칸마다 받는다 */ const C = new Map();
      for (const [q, kg] of fall[i].W) if (kg > 0) ((c) => C.set(c, (C.get(c) ?? 0) + kg))(ground.cellOf(...mid(q)));
      const all = sum([...C.values()]),
        rest = left;
      if (rest > DROP)
        for (const [c, kg] of C) {
          lose((rest * kg) / all, c < 0 ? 2 : 1);
          if (c >= 0) ops.push(['ground.pour', c, (rest * kg) / all]);
        }
      /* 한 방울도 안 되는 것은 따로 안 뺀다: 앞줄에서 다 없어진 것을 다시 뺄 수 없다 */ [truth.why.air, undefined, truth.why.gone].forEach((why, j) => off[j] > DROP && ops.push(['things.lose', o.k, off[j], o.at, ...(why ? [why] : [])]));
      ops.push(...into);
      submit(ops, o.k);
    });
  };
  return {
    run: (moves) => {
      const t = time.now(),
        S = new Set(),
        W = [];
      for (const m of moves) {
        const o = things.of(m.k);
        if (!o || S.has(o.k)) continue;
        S.add(o.k);
        if (!o.at.p || !wets(o)) continue;
        const p = things.at(o.k, t).p;
        /* 쏟아지기 시작한 높이. 떨어지는 동안 지나온 것이 모두 맞는다 */ W.push({ o, p, wide: cbrt((3 * o.n) / 12566), top: Math.max(p[1], m.from?.falls ? m.from.way[0][1] : -Infinity) });
      }
      /* 낸 차례가 번호를 따르지 않게 자리로 늘어놓는다 */ if (W.length) spill(W.sort((a, b) => a.o.n - b.o.n || a.p[0] - b.p[0] || a.p[2] - b.p[2] || a.p[1] - b.p[1]));
    },
  };
};
