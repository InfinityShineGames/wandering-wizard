// 비킴. 부딪힌 힘은 받는 쪽도 움직인다. 땅과 물은 들어온 것만큼 밀려나고, 그 가운데 얼마는 튀어 둘레에 떨어지고, 제 무게로 무너지지 않을 만큼 단단하면 자국이 남는다
// 땅인지 물인지 묻지 않는다: 단단함과 빽빽함과 깊이가 가른다(0-kernel/yields.js). 튄 물은 거기 쏟은 물이다. 적시고 불을 끄고 스미는 것은 그 법칙이 한다(puddle)
import { parted, swell } from '../0-kernel/yields.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.kg', 'things.form', 'things.near', 'things.still', 'things.boxes', 'time.now', 'ground.C', 'ground.cellOf', 'ground.midOf', 'ground.y', 'ground.low', 'ground.pool', 'blows.all', 'from.bed', 'from.pond', 'from.clear', 'from.between', 'from.float'],
  submit: ['ground.dig', 'ground.pour', 'things.gain', 'things.move', 'blows.put', 'news.put'],
  on: ['blows.put'],
};
const /* 튄 것을 이만한 데로 나눠 떨어뜨린다 */ WAYS = [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]],
  /* 물결을 따라가 보는 거리(m) */ ROLL = 8,
  /* 마흔다섯 도로 떨어지는 물이 보는 몫 · 튀는 데서 보아 이만큼(크기 ÷ 거리) 넘는 것은 물을 막는다. 잠정 */ SLANT = 0.7071,
  SHIELD = 0.3,
  /* 이보다 옅은 물방울은 세지 않는다(kg). 셈의 찌꺼기다 */ DUST = 1e-3;
export const make = (read, submit) => {
  const { things, time, ground, blows, from } = read;
  // 그 점 둘레 r 안의 칸들. 적어도 하나
  const cells = (p, r) => {
    const C = ground.C,
      L = new Set();
    for (let x = -r; x <= r + 1e-9; x += Math.min(C, Math.max(r, 1e-3)))
      for (let z = -r; z <= r + 1e-9; z += Math.min(C, Math.max(r, 1e-3))) {
        const c = ground.cellOf(p[0] + x, p[2] + z);
        if (c >= 0) L.add(c);
      }
    return [...L].sort((a, b) => a - b);
  };
  // 자국이 남는다: 닿은 넓이만큼 파이고 밀려난 흙은 그 둘레에 쌓인다. 흙은 늘거나 사라지지 않는다
  const dent = (b, V) => {
    const half = Math.sqrt(b.foot) / 2,
      A = ground.C * ground.C,
      IN = cells(b.p, half * 0.99),
      OUT = cells(b.p, half + ground.C).filter((c) => !IN.includes(c));
    if (!IN.length || !OUT.length) return;
    submit([...IN.map((c) => ['ground.dig', c, -V / A / IN.length]), ...OUT.map((c) => ['ground.dig', c, V / A / OUT.length])], 0);
  };
  // 튄다: 물기둥이 솟았다가 둘레에 떨어진다. 그 둘레의 것은 가려지지 않았으면 비스듬히 떨어지는 물에 보이는 넓이만큼 맞는다. 그릇의 물은 입을 넘어간 것만 나온다
  const fling = (b, M, r) => {
    const c = ground.cellOf(b.p[0], b.p[2]),
      pool = M.pot ? M : ground.pool(c),
      /* 45도로 튀어 l 만큼 가는 물방울이 그쪽 가장자리에서 입보다 높은가 */ over = (x, z) => {
        if (!M.pot) return true;
        const l = r.far * 0.6,
          [dx, dz] = [b.p[0] - M.c[0], b.p[2] - M.c[1]],
          k = dx * x + dz * z,
          rim = Math.sqrt(Math.max(0, k * k + M.R * M.R - dx * dx - dz * dz)) - k;
        return l > rim && rim * (1 - rim / l) >= M.free;
      },
      GO = WAYS.filter(([x, z]) => over(x, z));
    /* 거기 있는 것보다 많이 튀지는 못한다 */ let left = (Math.min(r.flung, 0.5 * (pool?.kg ?? 0)) * GO.length) / WAYS.length;
    if (!pool || left < DUST) return 0;
    const all = left,
      ops = M.pot ? [] : [['ground.pour', c, -all]],
      /* 그릇에서 나온 것은 거기 있던 물 그대로다 */ OF = M.pot ? M.of.map((k) => [things.of(k), things.of(k).n]) : [],
      out = (n, p) => {
        if (!M.pot) return void ops.push(['things.gain', { kind: pool.kind, n, s: {} }, { p }]);
        for (const o of OF) {
          const kg = Math.min(n, o[1]);
          if (!(kg > 0)) continue;
          ops.push(['things.move', o[0].k, kg, o[0].at, { p }]);
          o[1] -= kg;
          n -= kg;
        }
      },
      around = 3.1416 * r.far * r.far;
    const Q = things.near(b.p, r.far, time.now()).flatMap((o) => {
        const f = things.form(o.k),
          { p } = things.at(o.k, time.now()),
          top = Math.max(...things.boxes(o.k, time.now()).map((x) => x.c[1] + x.e[1])),
          [w, d, h] = [f.hi[0] - f.lo[0], f.hi[2] - f.lo[2], f.hi[1] - f.lo[1]],
          n = (all * SLANT * (w * d + Math.max(w, d) * h)) / around;
        return f.flows || o.k === M.pot || n < DUST || from.between([b.p[0], b.p[1] + 0.5, b.p[2]], [p[0], top + 0.02, p[2]], { but: M.pot ? [o.k, M.pot] : o.k, least: SHIELD }).length ? [] : [[o, [p[0], top + 0.02, p[2]], n]];
      }),
      /* 맞을 것이 많아도 튄 것보다 많이 맞지는 못한다 */ part = Math.min(1, all / Math.max(1e-9, Q.reduce((s, x) => s + x[2], 0)));
    for (const [, p, n] of Q) {
      out(n * part, p);
      left -= n * part;
    }
    if (left >= DUST) for (const [x, z] of GO) {
      const q = [b.p[0] + x * r.far * 0.6, 0, b.p[2] + z * r.far * 0.6],
        y = ground.y(q[0], q[2]),
        n = left / GO.length;
      /* 벽에 막히면 거기까지다 */ const go = y !== null && from.clear([b.p[0], b.p[1] + 0.5, b.p[2]], [q[0], Math.max(y, b.p[1]) + 0.5, q[2]]);
      const to = go ? ground.cellOf(q[0], q[2]) : c;
      if (M.pot && !go) continue;
      /* 물에 도로 떨어진 것은 그 물이고, 땅에 떨어진 것은 거기 쏟은 물이다 */ if (M.pot || (to >= 0 && !ground.pool(to))) out(n, [q[0], y, q[2]]);
      else ops.push(['ground.pour', to < 0 ? c : to, n]);
    }
    if (ops.length) submit(ops, 0);
    return all;
  };
  // 물결이 퍼져 떠 있는 것을 민다
  const roll = (b, M, r) => {
    const wide = 2 * Math.max(r.far, Math.sqrt(b.foot)),
      ops = [];
    for (const o of things.near(b.p, ROLL, time.now())) {
      const q = things.at(o.k, time.now()).p,
        y = things.still(o.k) ? from.float.at(o.k, q) : null;
      if (y === null || q[1] > y + 0.03) continue;
      const d = [q[0] - b.p[0], 0, q[2] - b.p[2]],
        l = Math.sqrt(d[0] * d[0] + d[2] * d[2]);
      if (l < 0.05) continue;
      /* 물낯의 물이 도는 빠르기: 높이 × √(2πg/길이) */ const u = swell(M, r.J, l, wide) * Math.sqrt((2 * 3.1416 * 9.8) / wide),
        kg = things.kg(o.k);
      ops.push(['blows.put', { on: o.k, p: q, dir: [d[0] / l, 0, d[2] / l], J: 0.5 * kg * u * u, P: kg * u, E: 0, round: Infinity, hard: M.hard }]);
    }
    if (ops.length) submit(ops, 0);
  };
  return {
    run: () => {
      for (const b of blows.all()) {
        if (b.on !== 0 || !(b.J > 0) || b.seen) continue;
        /* 그릇의 물이면 거기 고인 것이 받는다. 그사이 쏟아졌으면 없다 */ const M = b.pot ? things.of(b.pot) && from.pond(b.pot, b.p) : from.bed(b.p, b.sea),
          r = M && parted(M, b);
        if (!(r?.V > 0)) continue;
        if (r.stays) dent(b, r.V);
        else {
          fling(b, M, r);
          if (!M.pot) roll(b, M, r);
          submit([['news.put', { t: time.now(), kind: 'event', p: b.p, what: { like: M.kind, n: Math.round(r.flung * 10) / 10, how: 'splash', wide: Math.round(r.far * 10) / 10 }, loud: Math.min(1, 0.02 * Math.sqrt(r.J)) }]], 0);
        }
      }
    },
  };
};
