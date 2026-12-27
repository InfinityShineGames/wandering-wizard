// 어느 눈에서 무엇까지 막히지 않고 보이나, 그 자리는 얼마나 밝은가. 누가 보는지는 모른다
// 같은 데서 여러 번 둘러보므로, 눈의 자리마다 땅의 칸과 처음 그대로인 것들은 한 번만 센다. 눈길을 막는 것이 바뀌면 버린다
import { between, bright, NEED } from '../../0-kernel/sight.js';
// 바닥은 이 칸(m)으로 센다 · 바닥이 보이는 가장 먼 데
export const CELL = 2;
const FAR = 26;
export const make = ({ things, ground, blocks, rev, covers, first, light, fires }) => {
  let EYES = new Map(),
    LIT = new Map(),
    was = -1,
    at = -1;
  const N = Math.ceil((2 * ground.half) / CELL),
    cellAt = (x, z) => {
      const i = Math.floor((x + ground.half) / CELL),
        j = Math.floor((z + ground.half) / CELL);
      return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
    };
  // 한 물건의 다섯 점: 가운데와 가장 긴 쪽의 두 끝과 위아래
  const points = (k, t) => {
    const L = things.boxes(k, t),
      P = [];
    let big = L[0];
    for (const b of L) if (b.h[0] * b.h[1] * b.h[2] > big.h[0] * big.h[1] * big.h[2]) big = b;
    P.push(big.c);
    for (const [ax, h] of [
      [big.u, big.h[0]],
      [big.v, big.h[1]],
      [big.w, big.h[2]],
    ]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2))
      for (const s of [0.85, -0.85]) P.push([big.c[0] + ax[0] * h * s, big.c[1] + ax[1] * h * s, big.c[2] + ax[2] * h * s]);
    return P;
  };
  const open = (eye, p, k) => {
    const b = between(blocks(), eye, p);
    return !b || b.k === k;
  };
  // 이 점의 밝기. 1m 칸과 분마다 한 번
  const lit = (p, t) => {
    const m = Math.floor(t / 60);
    if (m !== at) {
      LIT = new Map();
      at = m;
    }
    const key = Math.floor(p[0]) * 65536 + Math.floor(p[2]) * 64 + Math.floor(p[1] / 0.5);
    if (!LIT.has(key)) LIT.set(key, bright({ sky: light(t), fires: fires() }, p, 1 - covers([p[0], p[1] + 0.1, p[2]])));
    return LIT.get(key);
  };
  const visible = (eye, k, t) => {
    const f = things.form(k);
    for (const p of points(k, t)) {
      const d = Math.sqrt((p[0] - eye[0]) * (p[0] - eye[0]) + (p[1] - eye[1]) * (p[1] - eye[1]) + (p[2] - eye[2]) * (p[2] - eye[2]));
      if (d * NEED < f.wide && open(eye, p, k)) return { p, r: Math.max(0.2, d) / f.wide };
    }
    return null;
  };
  const ok = (r, b) => b > 0.004 && 1 / r > NEED / Math.min(1, 0.12 + b * 1.6);
  const fixed = (eye) => {
    if (was !== rev()) {
      EYES = new Map();
      was = rev();
    }
    const e = [Math.floor(eye[0] * 2) / 2 + 0.25, Math.floor(eye[1] * 4) / 4 + 0.125, Math.floor(eye[2] * 2) / 2 + 0.25],
      key = e.join();
    if (EYES.has(key)) return EYES.get(key);
    const cells = [],
      R = Math.ceil(FAR / CELL),
      c0 = cellAt(e[0], e[2]),
      i0 = c0 % N,
      j0 = Math.floor(c0 / N);
    for (let j = Math.max(0, j0 - R); j <= Math.min(N - 1, j0 + R); j++)
      for (let i = Math.max(0, i0 - R); i <= Math.min(N - 1, i0 + R); i++) {
        const x = (i + 0.5) * CELL - ground.half,
          z = (j + 0.5) * CELL - ground.half,
          y = (ground.y(x, z) ?? -99) + 0.05;
        if ((x - e[0]) * (x - e[0]) + (z - e[2]) * (z - e[2]) < FAR * FAR && y > -90 && open(e, [x, y, z])) cells.push([j * N + i, x, y, z]);
      }
    const L = [];
    for (const k of first.keys()) {
      const v = first.same(k) && visible(e, k);
      if (v) L.push([k, first.of(k), v.p, v.r]);
    }
    const o = { cells, L };
    EYES.set(key, o);
    return o;
  };
  return {
    N,
    cellAt,
    lit,
    open,
    // 이 눈에서 지금 보이는 바닥 칸과 밝기 [[칸, 밝기]]
    floor: (eye, t) => fixed(eye).cells.map(([c, x, y, z]) => [c, lit([x, y, z], t)]),
    // 처음 그대로인 것 가운데 보이는 것 [처음 표의 몇째, 번호]
    still: (eye, t) => fixed(eye).L.filter(([k, , p, r]) => first.same(k) && ok(r, lit(p, t))),
    // 그 밖의 것 하나
    sees: (eye, k, t) => {
      const v = visible(eye, k, t);
      return !!v && ok(v.r, lit(v.p, t));
    },
  };
};
