// 길 찾기. 눈금 지도 하나와, 이 사람이 다르게 믿는 칸만 덧댄 것에서 찾는다. 누구의 땅인지 모른다
// map { N 한 줄의 칸, C 한 칸의 길이(m), way 걷기 힘든 만큼(10이 보통), wall 디딜 데가 없는 칸, h 가장 낮은 디딜 면의 높이(m), more 칸 → 디딜 면이 둘 이상일 때의 높이들 }
// 다리 위와 밑처럼 한 칸에 디딜 면이 여럿일 수 있다. 자리는 「칸과 높이」이고, 한 걸음에 오르내릴 수 있는 면으로만 간다
// 한 걸음에 오르내릴 수 있는 높이(m). 층계 한 단의 두 배. 잠정
export const STEP = 0.36;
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
  NONE = [];
export const cellOf = (m, x, z) => {
  const o = (m.N * m.C) / 2,
    i = Math.floor((x + o) / m.C),
    j = Math.floor((z + o) / m.C);
  return i < 0 || j < 0 || i >= m.N || j >= m.N ? -1 : j * m.N + i;
};
export const midOf = (m, c) => {
  const o = (m.N * m.C) / 2;
  return [((c % m.N) + 0.5) * m.C - o, (Math.floor(c / m.N) + 0.5) * m.C - o];
};
// 그 칸에서 디딜 수 있는 높이들. over: 칸 → 다르게 믿는 높이들(막혔으면 빈 목록)
export const floorsOf = (m, over, c) => over?.get(c) ?? m.more?.get(c) ?? (m.wall[c] ? NONE : [m.h?.[c] ?? 0]);
// 높이 y 에서 한 걸음에 디딜 수 있는 면. 여럿이면 가장 가까운 것. 없으면 null
export const stepOn = (m, over, c, y) => {
  let b = null;
  for (const h of floorsOf(m, over, c)) if (Math.abs(h - y) <= STEP && (b === null || Math.abs(h - y) < Math.abs(b - y))) b = h;
  return b;
};
// 그 칸에서 y 에 가장 가까운 면
const level = (m, over, c, y) => {
  let b = null;
  for (const h of floorsOf(m, over, c)) if (b === null || Math.abs(h - y) < Math.abs(b - y)) b = h;
  return b;
};
// 두 점 사이가 곧게 트였나. 트였으면 닿았을 때의 높이, 아니면 null
export function straight(m, a, b, over) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / (m.C * 0.45));
  let was = -1,
    y = a[1];
  for (let i = 0; i <= n; i++) {
    const c = cellOf(m, a[0] + (dx * i) / (n || 1), a[2] + (dz * i) / (n || 1));
    if (c === was) continue;
    const h = c < 0 ? null : was < 0 ? level(m, over, c, y) : stepOn(m, over, c, y);
    if (h === null) return null;
    y = h;
    was = c;
  }
  return y;
}
// 가장 가까운 디딜 칸과 그 높이
function near(m, p, over) {
  const c = cellOf(m, p[0], p[2]),
    h = c < 0 ? null : level(m, over, c, p[1]);
  if (h !== null) return [c, h];
  const o = (m.N * m.C) / 2,
    i0 = Math.floor((p[0] + o) / m.C),
    j0 = Math.floor((p[2] + o) / m.C);
  for (let r = 1; r < 28; r++) {
    let b = null,
      bd = 1e9;
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r || i0 + i < 0 || i0 + i >= m.N || j0 + j < 0 || j0 + j >= m.N) continue;
        const q = (j0 + j) * m.N + i0 + i,
          y = level(m, over, q, p[1]);
        if (y === null) continue;
        const [x, z] = midOf(m, q),
          d = (x - p[0]) * (x - p[0]) + (z - p[2]) * (z - p[2]);
        if (d < bd) {
          bd = d;
          b = [q, y];
        }
      }
    if (b) return b;
  }
  return null;
}
// 지날 점들 [x, y, z]. 막혀서 못 가면 null. 닿을 데가 막힌 칸이면 그 곁까지
// close 손이 닿는 거리(m): 그 안의 칸이면 어디서든 멈춘다. may(x, y, z): 거기 서면 되나(벽 너머가 아닌가)
export function route(m, a, b, over, close = 0, may) {
  if (!close) {
    const y = straight(m, a, b, over);
    if (y !== null && Math.abs(y - b[1]) <= STEP) return [[b[0], y, b[2]]];
  }
  const A = near(m, a, over),
    B0 = close ? [cellOf(m, b[0], b[2]), b[1]] : near(m, b, over);
  if (!A || !B0 || B0[0] < 0) return null;
  const { N } = m,
    /* 자리의 이름: 칸, 그리고 그 칸의 몇째 면 */ NN = N * N,
    of = (c, h) => c + NN * Math.max(0, floorsOf(m, over, c).indexOf(h)),
    high = (n) => floorsOf(m, over, n % NN)[Math.floor(n / NN)],
    end = (n) => {
      const c = n % NN,
        h = high(n);
      if (!close) return c === B0[0] && h === B0[1];
      const [x, z] = midOf(m, c);
      return (x - b[0]) * (x - b[0]) + (z - b[2]) * (z - b[2]) <= close * close && (!may || may(x, h, z));
    },
    s = of(...A),
    /* 거의 모든 칸은 면이 하나라 배열로 두고, 둘째 면부터만 따로 적는다 */ G0 = new Int32Array(NN).fill(1e9),
    F0 = new Int32Array(NN).fill(-1),
    G1 = new Map(),
    F1 = new Map(),
    cost = (n) => (n < NN ? G0[n] : (G1.get(n) ?? 1e9)),
    from = (n) => (n < NN ? F0[n] : F1.get(n)),
    note = (n, g, p) => {
      if (n < NN) {
        G0[n] = g;
        F0[n] = p;
      } else {
        G1.set(n, g);
        F1.set(n, p);
      }
    },
    /* 면이 하나인 칸의 높이. 막혔으면 NaN, 여럿이거나 다르게 믿으면 undefined */ one = (c) => (over?.has(c) || m.more?.has(c) ? undefined : m.wall[c] ? NaN : (m.h?.[c] ?? 0)),
    can = (c, y) => {
      const h = one(c);
      return h === undefined ? stepOn(m, over, c, y) !== null : Math.abs(h - y) <= STEP;
    },
    bx = B0[0] % N,
    bz = Math.floor(B0[0] / N),
    /* 닿는 거리만큼은 덜 가도 되므로 그만큼 뺀다 */ less = Math.ceil(close / m.C),
    est = (c) => {
      const x = Math.max(0, Math.abs((c % N) - bx) - less),
        z = Math.max(0, Math.abs(Math.floor(c / N) - bz) - less),
        k = Math.min(x, z);
      return Math.floor((14 * k + 10 * (Math.max(x, z) - k)) * 0.7);
    },
    Q = [[s, 0]],
    e0 = est(A[0]);
  note(s, 0, -1);
  let goal = -1;
  for (let d = 0; d < Q.length && goal < 0; d++) {
    const L = Q[d];
    if (!L) continue;
    for (let i = 0; i < L.length; i += 2) {
      const n = L[i],
        g = L[i + 1];
      if (cost(n) !== g) continue;
      if (end(n)) {
        goal = n;
        break;
      }
      const c = n % NN,
        y0 = n < NN ? one(c) : undefined,
        y = y0 === undefined ? high(n) : y0,
        x = c % N,
        z = Math.floor(c / N);
      for (const [dx, dz, w] of NB) {
        if (x + dx < 0 || z + dz < 0 || x + dx >= N || z + dz >= N) continue;
        const q = c + dz * N + dx,
          h = one(q);
        if (h !== undefined && !(Math.abs(h - y) <= STEP)) continue;
        if (dx && dz && (!can(c + dx, y) || !can(c + dz * N, y))) continue;
        const t = g + Math.floor((w * m.way[q]) / 10);
        if (h !== undefined) {
          if (G0[q] <= t) continue;
          note(q, t, n);
          (Q[Math.max(d, t + est(q) - e0)] ??= []).push(q, t);
          continue;
        }
        const F = floorsOf(m, over, q);
        for (let l = 0; l < F.length; l++) {
          const o = q + NN * l;
          if (Math.abs(F[l] - y) > STEP || cost(o) <= t) continue;
          note(o, t, n);
          (Q[Math.max(d, t + est(q) - e0)] ??= []).push(o, t);
        }
      }
    }
    Q[d] = undefined;
  }
  if (goal < 0) return null;
  const P = [];
  for (let n = goal; n >= 0; n = from(n)) {
    const [x, z] = midOf(m, n % NN);
    P.push([x, high(n), z]);
  }
  P.reverse();
  const last = !close && cellOf(m, b[0], b[2]) === B0[0] ? [b[0], B0[1], b[2]] : null;
  /* 굽은 데만 남긴다 */ const R = [];
  let p = a;
  for (let i = 0; i < P.length; i++) {
    const n = P[i + 1] ?? last;
    if (n) {
      const y = straight(m, p, n, over);
      if (y !== null && Math.abs(y - n[1]) < 1e-6) continue;
    }
    R.push(P[i]);
    p = P[i];
  }
  if (last) R.push(last);
  return R;
}
export const lengthOf = (a, P) => {
  let d = 0,
    p = a;
  for (const q of P) {
    d += Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2]));
    p = q;
  }
  return d;
};
