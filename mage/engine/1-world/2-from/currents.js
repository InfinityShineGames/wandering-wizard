// 바람과 흐르는 물이 이것을 미는 힘. 물에 잠긴 데는 물이, 나온 데는 바람이 민다. 바람이 오는 쪽을 무엇이 가리면 잔잔하다
import { drag } from '../../0-kernel/strain.js';
import { spin } from '../../0-kernel/shape.js';
const AIR = 1.2,
  WATER = 1000,
  /* 바람막이 뒤로 잔잔한 거리(m) · 겉에서 이만큼 떨어진 데에서 바람을 본다(m). 옛 push.js, 잠정 */ LEE = 4.5,
  OFF = 0.15;
// float.hulls(k) 물을 밀어내는 덩이들. stream(x, z) 그 데의 물이 흐르는 빠르기 [vx, vz] m/s. 물 묶음이 땅에 달면 그것을 쓴다
export const make = ({ things, ground, sky, hold, clear, stream, float, kinds }) => {
  // [[점, 힘(N), 물이 미나], …]. v 와 d 는 바람의 세기와 쪽을, at 은 놓인 데를 바꿔 물을 때
  return (k, v = sky.wind(), { d = sky.blows(), at = things.at(k, 0) } = {}) => {
    const L = [],
      o = things.of(k),
      parts = things.form(k).parts,
      n = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 1,
      w = [d[0] / n, 0, d[1] / n];
    /* 바람도 물도 없으면 셀 것이 없다 */ if (v < 0.05 && !(ground.water(at.p[0], at.p[2]) > 0)) return L;
    if (ground.water(at.p[0], at.p[2]) > 0)
      for (const g of float.hulls(k)) {
        const [a, b, e3] = [g.u, g.v, g.w].map((x) => spin(at.q, x)),
          c = spin(at.q, g.c).map((x, i) => x + at.p[i]),
          e = Math.abs(a[1]) * g.h[0] + Math.abs(b[1]) * g.h[1] + Math.abs(e3[1]) * g.h[2],
          top = ground.level(c[0], c[2]),
          /* 잠긴 만큼만 띄우고 민다 */ deep = top === null ? 0 : Math.max(0, Math.min(1, (top - c[1] + e) / (2 * e)));
        if (!deep) continue;
        /* 바닥 가까이는 물이 느리다 */ const slow = c[1] - (ground.y(c[0], c[2]) ?? 0) < 0.2 * ground.water(c[0], c[2]) ? 0.6 : 1,
          s = stream(c[0], c[2]).map((x) => x * slow);
        L.push([c, drag({ c, h: g.h, u: a, v: b, w: e3, round: g.round }, { rho: WATER, v: [s[0], 0, s[1]], m3: g.m3 }).map((x) => x * deep), 1]);
      }
    if (v < 0.05) return L;
    for (const b of hold.boxes(k)) {
      const part = parts[b.i],
        fill = part.fill ?? kinds[o.kind].fill ?? 1,
        /* 성긴 것은 바람이 지나간다. 잎은 센 바람에 휘어 넓이가 준다(Mayhead 1973의 0.2 ~ 0.3) */ thick = part.rod ? 1 : Math.min(1, 0.25 + fill),
        y0 = ground.y(b.c[0], b.c[2]) ?? 0;
      if (b.c[1] + b.e[1] < y0 || b.c[1] < (ground.level(b.c[0], b.c[2]) ?? -Infinity)) continue;
      const g = v * Math.max(0.25, Math.min(1, 0.25 + (b.c[1] - y0) * 0.85)),
        /* 넓은 면의 앞과 뒤. 한쪽만 트였으면 반만 민다 */ X = [
          [b.u, b.h[0]],
          [b.v, b.h[1]],
          [b.w, b.h[2]],
        ].sort((p, q) => Math.abs(q[0][0] * w[0] + q[0][2] * w[2]) - Math.abs(p[0][0] * w[0] + p[0][2] * w[2]))[0],
        s = X[0][0] * w[0] + X[0][2] * w[2] > 0 ? -1 : 1,
        /* m 쪽 겉에서 바람이 오거나(-1) 가는(1) 쪽이 트였나 */ see = (m, to) => {
          const p = b.c.map((q, i) => q + X[0][i] * (X[1] + OFF) * m);
          return clear(p, [p[0] + to * w[0] * LEE, p[1], p[2] + to * w[2] * LEE]);
        };
      /* 들이치는 데가 트여야 민다. 뒤가 막혔으면 바람이 고여 덜 민다. 잠정 */ if (!see(s, -1)) continue;
      const open = see(-s, 1) ? 1 : 0.7;
      L.push([b.c, drag(b, { rho: AIR, v: [w[0] * g, 0, w[2] * g], open, fill: thick })]);
    }
    return L;
  };
};
