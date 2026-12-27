// 무엇이 무엇에 얹혔나. 적어 두지 않고 모양과 자리에서 센다
import { spanAt } from '../../0-kernel/shape.js';
// 이만큼 떨어져도 닿은 것으로 본다(m)
const TOUCH = 0.03;
export const make = ({ things, floors, ground }) => {
  // 밑면의 점들: 가장 낮은 상자들의 가운데와 네 귀
  const feet = (k) => {
    const L = things.boxes(k),
      lo = Math.min(...L.map((b) => b.c[1] - b.e[1])),
      P = [];
    for (const b of L) {
      if (b.c[1] - b.e[1] > lo + TOUCH) continue;
      for (const [u, v] of [
        [0, 0],
        [0.8, 0.8],
        [0.8, -0.8],
        [-0.8, 0.8],
        [-0.8, -0.8],
      ]) {
        const x = b.c[0] + b.u[0] * b.h[0] * u + b.v[0] * b.h[1] * v + b.w[0] * b.h[2] * v,
          z = b.c[2] + b.u[2] * b.h[0] * u + b.v[2] * b.h[1] * v + b.w[2] * b.h[2] * v,
          s = spanAt(b, x, z);
        P.push([x, s ? s[0] : b.c[1] - b.e[1], z]);
      }
    }
    return P;
  };
  // 받치는 것들 [{ k 또는 0, p }]
  const rests = (k) => {
    const L = [];
    for (const p of feet(k)) {
      const f = floors(p[0], p[2], k).find((s) => s.y <= p[1] + TOUCH && s.y >= p[1] - TOUCH) ?? (ground.y(p[0], p[2]) > p[1] ? { k: 0 } : null);
      if (f) L.push({ k: f.k, p });
    }
    return L;
  };
  return {
    rests,
    // 그 위에 얹힌 것들
    on: (k) => {
      const o = things.of(k);
      if (!o || !things.still(k)) return [];
      return things
        .near(things.at(k, 0).p, things.form(k).reach)
        .filter((b) => b.k !== k && things.still(b.k) && rests(b.k).some((r) => r.k === k))
        .map((b) => b.k);
    },
  };
};
