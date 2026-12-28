// 쏟은 물은 땅의 물이다. 그릇 밖에 놓이거나 떨어져 닿은 물은 거기 있는 것을 식히고 적시고 땅으로 간다. 뜨거운 것에 닿은 물은 김이 되며 그 열을 앗아 간다: 불이 꺼지는 것도 그래서다.
// 위의 것부터 저마다 받을 수 있는 만큼 받고 남은 것이 밑으로 간다. 같은 초에 쏟은 물은 함께 센다
export const needs = { read: ['things.of', 'things.at', 'things.near', 'things.kept', 'things.sips', 'things.form', 'things.boxes', 'things.still', 'things.open', 'things.room', 'things.bulk', 'bodies.of', 'fire.of', 'time.now', 'ground.cellOf', 'from.burn', 'from.soak'], submit: ['things.lose', 'things.move', 'things.turn', 'ground.pour', 'fire.out', 'bodies.need'], on: ['things.place'] };
import { nearest, sum } from '../0-kernel/heat.js';
import { flow } from '../0-kernel/share.js';
// 쏟은 물이 닿는 너비와 깊이(m) · 이보다 식으면 불이 꺼진다(도, burn 과 같다) · 물 1kg에 씻기는 때 · 떨어진 데서 이만큼은 튀어 오른다(m) · 높이가 이만큼 안이면 함께 맞는다(m). 잠정
const REACH = 0.35,
  DEEP = 2,
  ALIVE = 300,
  WASH = 25,
  SPLASH = 0.1,
  EVEN = 0.02,
  /* 물이 못 지나가는 낯에는 이만한 두께까지 퍼져 머문다(m). 물이 제 무게와 겉의 당김을 견주는 길이 √(γ/ρg) = 2.7mm */ FILM = 0.0027;
export const make = (read, submit, truth, known) => {
  const { things, bodies, fire, ground, time, from } = read,
    { kinds } = known,
    mat = (o) => truth.mats[kinds[o.kind].mat],
    wets = (o) => kinds[o.kind].flows && mat(o).boils;
  // 이 물(w)이 지나며 닿는 것 [{ k, y 맞는 낯의 높이, met 지나온 만큼만 맞는다, pot 물을 담나, area 맞는 낯의 넓이 }]. 몸에 닿으면 그 몸의 것에도 닿는다
  const hits = ({ o, p, top }, t) =>
    things.near(p, REACH, t).flatMap((q) => {
      if (things.form(q.k).flows || things.at(q.k, t).p[1] >= p[1] + 0.1) return [];
      const B = things.boxes(q.k, t).filter((b) => ((c) => (c[0] - p[0]) * (c[0] - p[0]) + (c[2] - p[2]) * (c[2] - p[2]) < REACH * REACH && c[1] > p[1] - DEEP)(nearest(b, p)));
      if (!B.length) return [];
      const f = things.form(q.k),
        w = things.at(q.k, t).p,
        met = Math.max(0, Math.min(1, (top + SPLASH - w[1] - f.lo[1]) / Math.max(0.01, f.hi[1] - f.lo[1])));
      if (bodies.of(q.k)) return [q, ...things.kept(q.k).filter((x) => x.at.worn !== undefined || x.at.back !== undefined || x.at.hand)].map((x) => ({ k: x.k, y: w[1] + f.hi[1], met, area: Infinity }));
      const over = B.filter((b) => Math.abs(p[0] - b.c[0]) < b.e[0] && Math.abs(p[2] - b.c[2]) < b.e[2]),
        up = (b) => b.c[1] + b.e[1],
        /* 바로 밑이면 그 낯이, 곁이면 가장 높은 낯이 맞는다. 물보다 높이 선 것은 옆이 닿는다 */ L = (over.length ? over : B).filter((b) => up(b) < top + 0.05),
        side = L.length ? null : B.filter((b) => b.c[1] - b.e[1] < top + 0.05);
      if (side) return side.length ? [{ k: q.k, y: top, met, pot: 0, area: sum(side.map((b) => 2 * Math.max(b.e[0], b.e[2]) * SPLASH)) }] : [];
      const y = Math.max(...L.map(up));
      return [{ k: q.k, y, met, pot: over.length > 0 && !mat(q).soft && things.still(q.k) && things.open(q.k) ? things.bulk(o.k, 1) : 0, /* 낯에 떨어진 물은 그 낯을 따라 퍼진다 */ area: sum(things.boxes(q.k, t).filter((b) => Math.abs(up(b) - y) < EVEN).map((b) => 4 * b.e[0] * b.e[2])) }];
    });
  // 이것이 이 물을 얼마나 받을 수 있나(kg): 100도까지 식으며 김이 될 만큼, 담을 만큼, 스밀 만큼. 엮고 짠 것은 물이 속까지 지나가고, 막힌 낯은 거기 머문 물만 먹는다
  const wants = (h, o) => {
    const film = () => ((v) => (mat(things.of(h.k)).soft ? v : Math.min(v, h.area * FILM * mat(o).dens)))(from.soak.takes(h.k, Infinity).film * h.met);
    return from.burn.quench(h.k, Infinity)[0] + (h.pot ? Math.max(0, things.room(h.k)) / h.pot : film());
  };
  const spill = (W) => {
    const t = time.now(),
      got = new Map(),
      had = (k) => got.get(k) ?? 0;
    /* 높은 낯부터 한 층씩. 한 층에서는 바라는 만큼에 비례해 나누고, 한 물건에 온 물이 넘치면 온 만큼에 비례해 덜 받는다 */ for (let i = 0; W.some((w) => w.left > 1e-9 && w.L[i]); i++) {
      const ask = new Map();
      for (const w of W) {
        if (!(w.left > 1e-9) || !w.L[i]) continue;
        const Q = w.L[i].map((h) => ({ h, n: Math.max(0, wants(h, w.o) - had(h.k)) })).sort((a, b) => a.n - b.n),
          F = flow(w.left, Q.map((q, by) => ({ by, n: q.n, rate: q.n })));
        for (const { h } of Q) if (bodies.of(h.k)) w.wash.push([h.k, w.left * h.met]);
        Q.forEach(({ h, n }, by) => F.get(by) > 1e-9 && (ask.get(h.k) ?? ask.set(h.k, []).get(h.k)).push({ w, n: F.get(by), max: n, h }));
      }
      for (const [k, A] of ask) {
        const f = Math.min(1, Math.max(...A.map((a) => a.max)) / sum(A.map((a) => a.n)));
        for (const a of A) {
          a.w.left -= a.n * f;
          a.w.in.push([k, a.n * f, a.h]);
        }
        got.set(k, had(k) + sum(A.map((a) => a.n * f)));
      }
    }
    const cool = new Map([...got].map(([k, kg]) => [k, from.burn.quench(k, kg)]));
    /* 물마다 따로 낸다 */ for (const w of W) {
      const { o } = w,
        ops = w.wash.map(([k, kg]) => ['bodies.need', k, { dirt: -WASH * kg }]);
      let left = o.n;
      const lose = (kg, ...why) => ((left -= kg), ops.push(['things.lose', o.k, kg, o.at, ...why]));
      for (const [k, kg, h] of w.in) {
        const x = things.of(k),
          part = kg / got.get(k),
          [steam, d] = cool.get(k),
          wet = kg - steam * part;
        if (steam > 0) {
          ops.push(['things.turn', k, { heat: -d * part }]);
          lose(steam * part, truth.why.air);
          if (fire.of(k) && x.s.heat - d * part < ALIVE) ops.push(['fire.out', k]);
        }
        if (!(wet > 1e-6)) continue;
        if (h.pot) (left -= wet), ops.push(['things.move', o.k, wet, o.at, { in: k }]);
        else ops.push(['things.turn', k, { wet: wet / things.sips(k) }]), lose(wet);
      }
      if (left > 1e-9) ops.push(['things.lose', o.k, left, o.at], ['ground.pour', w.c, left]);
      submit(ops, o.k);
    }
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
        const p = things.at(o.k, t).p,
          c = ground.cellOf(p[0], p[2]),
          /* 쏟아지기 시작한 높이. 떨어지는 동안 지나온 것이 모두 맞는다 */ top = Math.max(p[1], m.from?.falls ? m.from.way[0][1] : -Infinity);
        if (c < 0) submit([['things.lose', o.k, o.n, o.at, truth.why.gone]], o.k);
        else W.push({ o, p, c, top, left: o.n, in: [], wash: [] });
      }
      for (const w of W) {
        const H = hits(w, t).sort((a, b) => b.y - a.y);
        w.L = [];
        for (const h of H) {
          const G = w.L.at(-1);
          if (G && G[0].y - h.y < EVEN) G.push(h);
          else w.L.push([h]);
        }
      }
      /* 낸 차례가 번호를 따르지 않게 자리로 늘어놓는다 */ if (W.length) spill(W.sort((a, b) => a.left - b.left || a.p[0] - b.p[0] || a.p[2] - b.p[2] || a.p[1] - b.p[1]));
    },
  };
};
