// 무엇이 무엇에 얹혔나. 적어 두지 않고 모양과 자리에서 센다
import { spanAt } from '../../0-kernel/shape.js';
// 이만큼 떨어져도 닿은 것으로 본다(m)
const TOUCH = 0.03;
import { moved, NOTURN } from '../../0-kernel/shape.js';
export const make = ({ things, floors, ground }) => {
  // 밑면의 점들: 가장 낮은 상자들의 가운데와 네 귀
  const feet = (k, L = things.boxes(k)) => {
    const lo = Math.min(...L.map((b) => b.c[1] - b.e[1])),
      P = [];
    for (const b of L) {
      if (b.c[1] - b.e[1] > lo + TOUCH) continue;
      /* 두 쪽으로 50cm마다, 끝에서는 겉까지. 긴 널은 끝만 걸쳐도 받친다 */ const steps = (h) => {
          const n = Math.max(1, Math.ceil(h / 0.25));
          return Array.from({ length: 2 * Math.min(n, 12) + 1 }, (_, i) => 0.97 * (i / Math.min(n, 12) - 1));
        },
        U = steps(b.h[0] * Math.sqrt(1 - b.u[1] * b.u[1])),
        V = steps(Math.max(b.h[1] * Math.sqrt(1 - b.v[1] * b.v[1]), b.h[2] * Math.sqrt(1 - b.w[1] * b.w[1])));
      for (const [u, v] of U.flatMap((u) => V.map((v) => [u, v]))) {
        const x = b.c[0] + b.u[0] * b.h[0] * u + b.v[0] * b.h[1] * v + b.w[0] * b.h[2] * v,
          z = b.c[2] + b.u[2] * b.h[0] * u + b.v[2] * b.h[1] * v + b.w[2] * b.h[2] * v,
          s = spanAt(b, x, z);
        P.push([x, s ? s[0] : b.c[1] - b.e[1], z]);
      }
    }
    return P;
  };
  // 받치는 것들 [{ k 또는 0, p }]
  // any 하나라도 있으면 그만 센다
  const rests = (k, boxes, any) => {
    const L = [];
    for (const p of feet(k, boxes)) {
      const f = floors(p[0], p[2], k).find((s) => s.y <= p[1] + TOUCH && s.y >= p[1] - TOUCH) ?? (ground.y(p[0], p[2]) > p[1] ? { k: 0 } : null);
      if (f) L.push({ k: f.k, p });
      if (any && L.length) break;
    }
    return L;
  };
  // k 를 세계의 (p, q)에 놓으면 무엇에서 잰 자리로 적나. 하나가 받치면 그것, 여럿이 받치면 그것들이 함께 딛고 있는 것. 없으면 땅(0)
  const base = (k, p, q = NOTURN) => {
    const S = [...new Set(rests(k, things.form(k).boxes.map((b) => moved(b, p, q))).map((r) => r.k))];
    if (!S.length || S.includes(0)) return 0;
    const up = (i) => {
      const L = [i];
      for (let j = things.of(i).at.on; j !== undefined; j = things.of(j).at.on) L.push(j);
      return L;
    };
    const [a, ...rest] = S.map(up);
    return a.find((i) => rest.every((L) => L.includes(i))) ?? 0;
  };
  return {
    base,
    rests,
    // 무엇이라도 받치나
    borne: (k) => rests(k, undefined, 1).length > 0,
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
