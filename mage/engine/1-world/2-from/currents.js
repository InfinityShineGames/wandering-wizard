// 바람과 흐르는 물이 이것을 미는 힘. 물에 잠긴 데는 물이, 나온 데는 바람이 민다. 얼마나 잠겼나는 2-from/sunk 가, 거기 스치는 바람은 2-from/breeze 가 준다
import { drag } from '../../0-kernel/strain.js';
import { AIR } from '../../0-kernel/air.js';
const /* 뒤가 이 안에서 막혔으면 바람이 고여 덜 민다(m) · 겉에서 이만큼 떨어진 데에서 바람을 본다(m). 옛 push.js, 잠정 */ LEE = 4.5,
  OFF = 0.15;
// stream(x, z) 그 데의 물이 흐르는 빠르기 [vx, vz] m/s
export const make = ({ things, ground, sky, hold, clear, stream, sunk, breeze, kinds }) => {
  // [[점, 힘(N), 물이 미나], …]. v 와 d 는 바람의 세기와 쪽을, at 은 놓인 데를 바꿔 물을 때. gust 면 몰아칠 때의 바람으로
  return (k, v = sky.wind(), { d = sky.blows(), at, gust } = {}) => {
    const L = [],
      o = things.of(k),
      parts = things.form(k).parts,
      n = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 1,
      w = [d[0] / n, 0, d[1] / n];
    for (const g of sunk.sunk(k, at)) {
      /* 그릇에 담긴 것은 그릇이 받는다 */ if (g.c0 === undefined) continue;
      /* 바닥 가까이는 물이 느리다 */ const slow = g.c[1] - (ground.y(g.c[0], g.c[2]) ?? 0) < 0.2 * ground.water(g.c[0], g.c[2]) ? 0.6 : 1,
        s = stream(g.c[0], g.c[2]).map((x) => x * slow);
      /* 잠긴 만큼만 띄우고 민다 */ L.push([g.c, drag(g, { rho: g.dens, v: [s[0], 0, s[1]], m3: g.m3 / g.part }).map((x) => x * g.part), 1]);
    }
    if (v < 0.05) return L;
    for (const b of hold.boxes(k)) {
      const part = parts[b.i],
        fill = part.fill ?? kinds[o.kind].fill ?? 1,
        /* 성긴 것은 바람이 지나간다. 잎은 센 바람에 휘어 넓이가 준다(Mayhead 1973의 0.2 ~ 0.3) */ thick = part.rod ? 1 : Math.min(1, 0.25 + fill),
        y0 = ground.y(b.c[0], b.c[2]) ?? 0;
      if (b.c[1] + b.e[1] < y0 || b.c[1] < (ground.level(b.c[0], b.c[2]) ?? -Infinity)) continue;
      const /* 넓은 면의 앞과 뒤. 한쪽만 트였으면 반만 민다 */ X = [
          [b.u, b.h[0]],
          [b.v, b.h[1]],
          [b.w, b.h[2]],
        ].sort((p, q) => Math.abs(q[0][0] * w[0] + q[0][2] * w[2]) - Math.abs(p[0][0] * w[0] + p[0][2] * w[2]))[0],
        s = X[0][0] * w[0] + X[0][2] * w[2] > 0 ? -1 : 1,
        /* 바람이 들이치는 겉과 그 뒤 */ face = (m) => b.c.map((q, i) => q + X[0][i] * (X[1] + OFF) * m),
        a = breeze.wind(face(s), { k, sky: v, way: d }),
        g = gust ? a.gust : a.v;
      if (!(g > 0)) continue;
      const p = face(-s),
        /* 뒤가 막혔으면 바람이 고여 덜 민다. 잠정 */ open = clear(p, [p[0] + w[0] * LEE, p[1], p[2] + w[2] * LEE]) ? 1 : 0.7;
      L.push([b.c, drag(b, { rho: AIR, v: [w[0] * g, 0, w[2] * g], open, fill: thick })]);
    }
    return L;
  };
};
