// 길찾기. 0.2m 눈금. 집 안과 밖이 한 눈금이고, 벽 조각이 막고 문 자리가 비어 있을 뿐이다
import { HOMES, SPOTS, LAMPS, PLOTS, THATCH, GROUND } from './land.js';
import { HW, HD, TEMPLE, MILL, local, clear, seated, sat, OUTER, disc, padOf, forget, FIXED } from './solid.js';
export { HW, HD, TEMPLE, MILL, local };
const { ROADS = [], HALL = {}, land, slow = () => false } = GROUND;
export { ROADS };
const sq = (v) => v * v;
const C = 0.2,
  N = 330,
  O = (N * C) / 2,
  cell = (x, z) => Math.floor((z + O) / C) * N + Math.floor((x + O) / C),
  mid = (c) => [((c % N) + 0.5) * C - O, (Math.floor(c / N) + 0.5) * C - O];
const way = new Uint8Array(N * N).fill(10),
  wall = new Uint8Array(N * N),
  base = new Uint8Array(N * N);
const seg = (x, z, a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.sqrt(sq(x - a[0] - dx * t) + sq(z - a[1] - dz * t));
};
export const roadAt = (x, z) => {
  let d = 99;
  for (const p of ROADS) for (let i = 1; i < p.length; i++) d = Math.min(d, seg(x, z, p[i - 1], p[i]));
  return d;
};
const solid = (c) => {
  const [x, z] = mid(c);
  return !land(x, z, 1.5) || !clear(x, z, 0.22) ? 1 : 0;
};
for (let c = 0; c < N * N; c++) {
  const [x, z] = mid(c);
  base[c] = solid(c);
  if (roadAt(x, z) < 0.9) way[c] = 7;
  else if (slow(x, z)) way[c] = 16;
}
wall.set(base);
export const free = (x, z) => {
  const c = cell(x, z);
  return c >= 0 && c < N * N && !wall[c];
};
// 나중에 선 기둥과 벽. 땅의 것은 그대로 두고 그 위에 덧댄다. 집 벽도 사람이 두른 억새도 같은 조각이라 같은 길로 온다
let dyn = 0,
  CM = null,
  WB = null,
  PANE = [];
const area = (o) => (o.r ?? Math.max(o.w, o.d)) + 0.6,
  box9 = (x0, x1, z0, z1, fn) => {
    const i0 = Math.max(0, Math.floor((x0 + O) / C)),
      i1 = Math.min(N - 1, Math.floor((x1 + O) / C)),
      j0 = Math.max(0, Math.floor((z0 + O) / C)),
      j1 = Math.min(N - 1, Math.floor((z1 + O) / C));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * N + i);
  };
const cross = (P, ax, az, bx, bz) => {
  const [x0, z0, x1, z1] = P,
    d = (bx - ax) * (z1 - z0) - (bz - az) * (x1 - x0);
  if (Math.abs(d) < 1e-9) return false;
  const t = ((x0 - ax) * (z1 - z0) - (z0 - az) * (x1 - x0)) / d,
    u = ((x0 - ax) * (bz - az) - (z0 - az) * (bx - ax)) / d;
  return t > 0.001 && t < 0.999 && u >= 0 && u <= 1;
};
// 두 점 사이에 벽이 있나
export const parted = (ax, az, bx, bz) => {
  for (const P of PANE) if (cross(P, ax, az, bx, bz)) return true;
  return false;
};
export function posts(L, wet = null, lost = null, panes = []) {
  const CH = OUTER.slice(0, FIXED).filter((o, i) => !!o.gone !== !!lost?.has(i));
  OUTER.length -= dyn;
  for (const o of CH) o.gone = o.gone ? 0 : 1;
  for (const o of CH) {
    const R = area(o);
    box9(o.x - R, o.x + R, o.z - R, o.z + R, (c) => (base[c] = solid(c)));
  }
  wall.set(base);
  CM = null;
  WB = null;
  PANE = panes;
  for (const [x0, z0, x1, z1, th] of panes) {
    const g = 0.22 + (th ?? 0.05);
    box9(Math.min(x0, x1) - g, Math.max(x0, x1) + g, Math.min(z0, z1) - g, Math.max(z0, z1) + g, (c) => {
      if (!wall[c] && seg(...mid(c), [x0, z0], [x1, z1]) < g) wall[c] = 1;
    });
  }
  for (const [x, z] of L) {
    OUTER.push(disc(x, z, 0.05, { name: '기둥' }));
    box9(x - 0.32, x + 0.32, z - 0.32, z + 0.32, (c) => {
      const [a, b] = mid(c);
      if (sq(a - x) + sq(b - z) < 0.09) wall[c] = 1;
    });
  }
  dyn = L.length;
  let dug = [];
  if (wet) {
    const pw = [],
      wd = [];
    for (let c = 0; c < N * N; c++)
      if (!wall[c]) {
        const v = wet(...mid(c));
        if (v) {
          wall[c] = 1;
          wd.push(c);
          if (v > 1) pw.push(c);
        }
      }
    /* 한 걸음에 넘을 만큼 좁은 물(두 칸, 40cm)은 길을 끊지 않는다 */ if (wd.length) {
      const D = new Set(wd),
        over = wd.filter((c) =>
          [1, N].some(
            (d) => (!wall[c - d] && (!wall[c + d] || (D.has(c + d) && !wall[c + 2 * d]))) || (!wall[c + d] && D.has(c - d) && !wall[c - 2 * d]),
          ),
        );
      for (const c of over) wall[c] = 0;
    }
    dug = pw; /* 못 본 사람의 땅: 새로 파인 데가 없는 줄 안다 */
  }
  nooks();
  if (dug.length) {
    WB = wall.slice();
    for (const c of dug) WB[c] = 0;
  }
  TR.clear();
  for (const k in SL) delete SL[k];
  forget();
}
// 사방이 막힌 좁은 틈(1m2 남짓)은 설 데가 아니다. 가구 사이에 갇히지 않는다
const seenC = new Int32Array(N * N),
  stack = new Int32Array(N * N);
let round = 0;
function nooks() {
  round++;
  for (let c = 0; c < N * N; c++)
    if (!wall[c] && seenC[c] !== round) {
      let h = 0,
        n = 0;
      stack[h++] = c;
      seenC[c] = round;
      const few = [];
      while (h) {
        const q = stack[--h];
        if (n++ < 30) few.push(q);
        for (const d of [1, -1, N, -N]) {
          const e = q + d;
          if (e >= 0 && e < N * N && !wall[e] && seenC[e] !== round) {
            seenC[e] = round;
            stack[h++] = e;
          }
        }
      }
      if (n < 30) for (const q of few) wall[q] = 1;
    }
}
nooks();
// 걸어서 이어진 땅끼리 같은 번호를 준다
export function part(x, z) {
  if (!CM) {
    CM = new Int32Array(N * N);
    let n = 0;
    const Q = new Int32Array(N * N);
    for (let c = 0; c < N * N; c++)
      if (!wall[c] && !CM[c]) {
        n++;
        let h = 0;
        Q[h++] = c;
        CM[c] = n;
        while (h) {
          const q = Q[--h];
          for (const d of [1, -1, N, -N]) {
            const e = q + d;
            if (e >= 0 && e < N * N && !wall[e] && !CM[e]) {
              CM[e] = n;
              Q[h++] = e;
            }
          }
        }
      }
  }
  return CM[near(x, z)];
}
export const GATE = {},
  POS = {};
for (const k in HOMES) {
  const h = HOMES[k];
  GATE[k] = local(h, 0, HD + 0.9);
  POS[k] = [h.x, h.z];
}
for (const k in SPOTS) {
  if (SPOTS[k].gate) GATE[k] = SPOTS[k].gate;
  POS[k] = [SPOTS[k].x, SPOTS[k].z];
}
LAMPS.forEach((p, i) => (POS['l' + i] = p));
PLOTS.forEach((p, i) => (POS['f' + i] = [p.x, p.z]));
for (const r of THATCH) POS[r] = local(HOMES['h' + r.slice(1)], HW + 0.75, 0.5);
const NB = [
    [1, 0, 10],
    [-1, 0, 10],
    [0, 1, 10],
    [0, -1, 10],
    [1, 1, 14],
    [1, -1, 14],
    [-1, 1, 14],
    [-1, -1, 14],
  ],
  TR = new Map();
// 가장 가까운 빈 칸. 벽 너머의 칸은 가까워도 아니다
function near(x, z, W = wall) {
  const c = cell(x, z);
  if (c >= 0 && c < N * N && !W[c]) return c;
  for (const thru of [0, 1])
    for (let r = 1; r < 28; r++) {
      let b = -1,
        bd = 1e9;
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
          const q = c + j * N + i;
          if (q < 0 || q >= N * N || W[q]) continue;
          const [a, b2] = mid(q),
            d = sq(a - x) + sq(b2 - z);
          if (d < bd && (thru || !parted(x, z, a, b2))) {
            bd = d;
            b = q;
          }
        }
      if (b >= 0) return b;
    }
  return c;
}
const sees = (a, b, W = wall) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / 0.09);
  for (let i = 1; i < n; i++) if (W[cell(a[0] + (dx * i) / n, a[1] + (dz * i) / n)]) return false;
  return true;
};
const cost = new Int32Array(N * N),
  mark2 = new Int32Array(N * N),
  from = new Int32Array(N * N);
let turn = 0;
// 한 점에서 한 점으로. 안과 밖을 가리지 않는다. 벽이 막으면 돌고, 틈이 있으면 지난다
export function route(a, b, blind) {
  const W = (blind && WB) || wall;
  if (sq(a[0] - b[0]) + sq(a[1] - b[1]) < 30 && sees(a, b, W) && !W[cell(...a)] && !W[cell(...b)]) return [b];
  const A = near(a[0], a[1], W),
    B = near(b[0], b[1], W),
    key = A * 131072 + B + (W === wall ? 0 : 0.5);
  let P = TR.get(key);
  if (P === undefined) {
    turn++;
    const bx = B % N,
      bz = (B / N) | 0,
      est = (c) => {
        const x = Math.abs((c % N) - bx),
          z = Math.abs(((c / N) | 0) - bz),
          m = Math.min(x, z);
        return Math.floor((14 * m + 10 * (Math.max(x, z) - m)) * 0.7);
      },
      Q = [];
    cost[A] = 0;
    mark2[A] = turn;
    from[A] = -1;
    const e0 = est(A);
    Q[0] = [A, 0];
    let ok = A === B;
    for (let d = 0; d < Q.length && !ok; d++) {
      const L = Q[d];
      if (!L) continue;
      for (let i = 0; i < L.length; i += 2) {
        const c = L[i],
          g = L[i + 1];
        if (cost[c] !== g) continue;
        if (c === B) {
          ok = true;
          break;
        }
        const x = c % N,
          z = (c / N) | 0;
        if (x < 1 || z < 1 || x >= N - 1 || z >= N - 1) continue;
        for (const [dx, dz, w] of NB) {
          const q = c + dz * N + dx;
          if (W[q] || (dx && dz && (W[c + dx] || W[c + dz * N]))) continue;
          const n = g + (((w * way[q]) / 10) | 0);
          if (mark2[q] === turn && cost[q] <= n) continue;
          mark2[q] = turn;
          cost[q] = n;
          from[q] = c;
          (Q[Math.max(d, n + est(q) - e0)] ??= []).push(q, n);
        }
      }
      Q[d] = undefined;
    }
    if (ok) {
      P = [];
      for (let c = B; c >= 0; c = from[c]) P.push(mid(c));
      P.reverse();
    } else P = null;
    if (TR.size > 3000) TR.clear();
    TR.set(key, P);
  }
  if (!P) return [a];
  /* 이어진 길이 없으면 떠나지 않는다 */ const out = [];
  let k = a,
    i = 0;
  if (W[cell(...a)]) {
    out.push(P[0]);
    k = P[0];
    i = 1;
  }
  while (i < P.length) {
    let j = Math.min(P.length - 1, i + 22);
    while (j > i && !sees(k, P[j], W)) j = j > i + 4 ? j - 3 : j - 1;
    out.push(P[j]);
    k = P[j];
    i = j + 1;
  }
  out.push(b);
  return out;
}
// ---- 앉을 데와 설 데. 따로 적어 두지 않는다. 걸터앉을 물건이 서 있으면 그 위가 앉을 데이고, 그 둘레의 빈 땅이 설 데다. 어느 것부터 차는지는 온 사람이 저에게서 가까운 것으로 고른다
const SL = {},
  lattice = (x, z, r, g = 0.78) => {
    const L = [];
    for (let j = -12; j <= 12; j++)
      for (let i = -12; i <= 12; i++) {
        const a = x + (i + (j % 2 ? 0.5 : 0)) * g,
          b = z + j * g * 0.87;
        if (sq(a - x) + sq(b - z) <= r * r && free(a, b) && clear(a, b, 0.28)) L.push([a, b]);
      }
    return L;
  },
  far = (L, S, d = 0.36) => L.filter(([x, z]) => S.every((q) => sq(q[0] - x) + sq(q[1] - z) > d));
// 걸터앉는 것 위에 몇이 앉나: 긴 쪽으로 어깨너비마다 하나
const perch = (o) => {
  const w = o.r ?? o.w,
    d = o.r ?? o.d,
    wide = w >= d,
    L = Math.max(w, d) * 2,
    n = Math.max(1, Math.floor((L + 0.12) / 0.72));
  return Array.from({ length: n }, (_, i) => {
    const u = (i - (n - 1) / 2) * 0.72;
    if (!u || o.r !== undefined) return [o.x, o.z];
    const [a, b] = wide ? [u, 0] : [0, u];
    return [o.x + o.c * a + o.s * b, o.z - o.s * a + o.c * b];
  });
};
const LAID = GROUND.PLACE ?? {};
export function slots(ref) {
  if (SL[ref]) return SL[ref];
  const S = SPOTS[ref],
    c = POS[ref],
    pad = padOf(c[0], c[1]) === ref,
    R = S ? Math.max(S.r + 0.4, 2.2) : pad ? 4.5 : 1.5,
    here = pad ? (x, z) => padOf(x, z) === ref : (x, z) => sq(x - c[0]) + sq(z - c[1]) < sq(R + 0.3);
  const A = OUTER.filter((o) => o.sit && !o.gone && here(o.x, o.z)).flatMap(perch),
    on = Object.values(LAID[ref] ?? {})
      .flat()
      .filter(Array.isArray)
      .map((p) => [p[0], p.at(-1)]);
  const B = far(
      far(far(lattice(c[0], c[1], R, S ? 0.78 : 0.62), A), on, 0.09),
      PLOTS.map((p) => [p.x, p.z]),
      1.1,
    ).filter((p) => !pad || here(...p)),
    g = GATE[ref],
    C = g ? lattice(g[0], g[1], 2.6, 0.74).filter((p) => sq(p[0] - g[0]) + sq(p[1] - g[1]) > 0.36) : [];
  return (SL[ref] = { A, B, C });
}
