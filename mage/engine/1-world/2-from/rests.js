// 무엇이 무엇에 얹혔나. 적어 두지 않고 모양과 자리에서 센다
import { spanAt, moved, foot, common, overlap, NOTURN } from '../../0-kernel/shape.js';
// 이만큼 떨어져도 닿은 것으로 본다(m) · 땅은 굽었으므로 밑면을 이만큼마다 짚어 본다(m)
const TOUCH = 0.03,
  STEP = 0.5,
  FULL = 24 /* 한 쪽으로 짚는 가장 많은 수 */,
  /* 이만큼까지 파묻힌 것은 닿은 것으로 본다(m) */ SUNK = 0.03;
export const make = ({ things, floors, ground }) => {
  const low = (b, x, z) => spanAt(b, x, z)?.[0] ?? b.c[1] - b.e[1];
  // 이 상자가 닿을 수 있는 점들 [x, 밑면의 높이, z]: 밑에 있는 것과 위에서 보아 겹치는 데의 귀와 가운데, 그리고 땅을 짚어 볼 점들. 겹치는 데로 세므로 받침이 아무리 좁아도 빠지지 않는다
  const feet = (b, under) => {
    const P = [],
      F = foot(b),
      put = (x, z) => P.push([x, low(b, x, z), z]);
    put(b.c[0], b.c[2]);
    for (const c of under) {
      const I = common(F, foot(c));
      if (I.length < 3) continue;
      const x = I.reduce((s, p) => s + p[0], 0) / I.length,
        z = I.reduce((s, p) => s + p[1], 0) / I.length;
      put(x, z);
      /* 귀는 겹친 데의 안쪽으로 조금 당긴다 */ for (const p of I) put(p[0] + (x - p[0]) * 0.03, p[1] + (z - p[1]) * 0.03);
    }
    const ax = [
        [b.u, b.h[0]],
        [b.v, b.h[1]],
        [b.w, b.h[2]],
      ]
        .map(([u, h]) => [u[0] * h, u[2] * h, Math.sqrt(u[0] * u[0] + u[2] * u[2]) * h])
        .sort((p, q) => q[2] - p[2]),
      at = (h) => {
        const n = Math.min(FULL, Math.max(1, Math.ceil((2 * h) / STEP)));
        return Array.from({ length: n + 1 }, (_, i) => 0.97 * ((2 * i) / n - 1));
      };
    for (const u of at(ax[0][2])) for (const v of at(ax[1][2])) put(b.c[0] + ax[0][0] * u + ax[1][0] * v, b.c[2] + ax[0][1] * u + ax[1][1] * v);
    return P;
  };
  // 둘레에 가만히 있는 것들의 상자. k 는 뺀다. flesh 는 그것이 몸이라는 뜻이다
  const round = (k, L) => {
    const lo = [1e9, 1e9],
      hi = [-1e9, -1e9];
    for (const b of L)
      [0, 2].forEach((i, j) => {
        lo[j] = Math.min(lo[j], b.c[i] - b.e[i]);
        hi[j] = Math.max(hi[j], b.c[i] + b.e[i]);
      });
    const p = [(lo[0] + hi[0]) / 2, L[0].c[1], (lo[1] + hi[1]) / 2],
      B = [];
    for (const o of things.near(p, Math.sqrt((hi[0] - lo[0]) * (hi[0] - lo[0]) + (hi[1] - lo[1]) * (hi[1] - lo[1])) / 2))
      if (o.k !== k && things.still(o.k)) for (const b of things.boxes(o.k)) if (b.c[0] - b.e[0] < hi[0] && b.c[0] + b.e[0] > lo[0] && b.c[2] - b.e[2] < hi[1] && b.c[2] + b.e[2] > lo[1]) B.push({ ...b, k: o.k, flesh: !!things.pose(o.k), held: !things.lies(o.k) });
    return B;
  };
  // 받치는 것들 [{ k 또는 0, p }]
  // any 하나라도 있으면 그만 센다
  const rests = (k, boxes = things.boxes(k), any) => {
    const L = [],
      B = round(k, boxes),
      /* 누운 몸과 매달린 것 위에는 얹힌다. 묽은 것은 둥근 몸을 타고 내린다 */ laid = things.visc(k) !== undefined ? [] : B.filter((c) => (c.flesh && Math.abs(c.v[1]) < 0.7) || c.held);
    for (const b of boxes) {
      const lo = b.c[1] - b.e[1];
      for (const p of feet(b, B.filter((c) => c.c[1] + c.e[1] > lo - TOUCH && c.c[1] - c.e[1] < b.c[1] + b.e[1]))) {
        const f = [...floors(p[0], p[2], k), ...laid.flatMap((c) => ((s) => (s ? [{ y: s[1], lo: s[0], k: c.k }] : []))(spanAt(c, p[0], p[2])))].find((s) => s.y <= p[1] + TOUCH && s.y >= p[1] - TOUCH && /* 제 위에 놓인 얇은 것은 저를 못 받친다 */ !(s.lo >= p[1])) ?? (ground.y(p[0], p[2]) > p[1] ? { k: 0 } : null);
        if (f) L.push({ k: f.k, p });
        if (any && L.length) return L;
      }
    }
    return L;
  };
  // 이 모양을 그대로 내리면 얼마 만에 처음 닿나(m). 밑에 아무것도 없으면 null. slack 만큼 파묻힌 것은 그 위로 친다. 몸은 디딜 면은 아니지만 받친다. bare 면 몸은 치지 않는다
  const gap = (k, boxes, slack = TOUCH, bare) => {
    let best = null;
    const B = round(k, boxes),
      also = bare ? [] : B.filter((c) => c.flesh || c.held);
    for (const b of boxes)
      for (const p of feet(b, B.filter((c) => c.c[1] - c.e[1] < b.c[1] + b.e[1]))) {
        const y = [floors(p[0], p[2], k).find((s) => s.y <= p[1] + slack)?.y, ...also.map((c) => spanAt(c, p[0], p[2])?.[1])].filter((y) => y !== undefined && y <= p[1] + slack);
        for (const v of y) if (best === null || p[1] - v < best) best = p[1] - v;
      }
    return best;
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
  // 상자들 L 이 차지할 데에 온전한 것이 벌써 있나. 단단한 것 둘은 한 데에 있을 수 없다. 몸도 같다. but(물건) 치지 않는 것
  const full = (k, L, at, t, but = () => false) => things.near(at, things.form(k).reach, t).some((o) => o.k !== k && !things.form(o.k).flows && !but(o) && things.boxes(o.k, t).some((c) => L.some((b) => overlap(b, c) > SUNK)));
  return {
    base,
    rests,
    gap,
    full,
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
