// 길 찾기. 눈금 지도 하나에서 찾는다. 누구의 땅인지, 참인지 믿음인지 모른다
// map { N 한 줄의 칸, C 한 칸의 길이(m), way 걷기 힘든 만큼(10이 보통), wall 0 디딜 면 하나 · 1 디딜 데가 없다 · 2 둘 이상, h 가장 낮은 디딜 면의 높이(m), more 칸 → 둘 이상일 때의 높이들 }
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
// 그 칸에서 디딜 수 있는 높이들
export const floorsOf = (m, c) => (m.wall[c] === 0 ? [m.h[c]] : m.wall[c] === 1 ? NONE : m.more.get(c));
// 그 칸의 디딜 높이들을 적는다
export const setFloors = (m, c, F) => {
  m.wall[c] = F.length === 1 ? 0 : F.length ? 2 : 1;
  m.h[c] = F.length ? F[0] : -1e3;
  if (F.length > 1) m.more.set(c, F);
  else m.more.delete(c);
  m.group = null;
};
// 몇 칸만 다른 지도. L [[칸, 높이들], …]. 앞 지도는 그대로다
export const mapWith = (m, L) => {
  const o = { ...m, wall: Uint8Array.from(m.wall), h: Float64Array.from(m.h), more: new Map(m.more), group: null };
  for (const [c, F] of L) setFloors(o, c, F);
  return o;
};
// 높이 y 에서 한 걸음에 디딜 수 있는 면. 여럿이면 가장 가까운 것. 없으면 null
export const stepOn = (m, c, y) => {
  let b = null;
  for (const h of floorsOf(m, c)) if (Math.abs(h - y) <= STEP && (b === null || Math.abs(h - y) < Math.abs(b - y))) b = h;
  return b;
};
// 그 칸에서 y 에 가장 가까운 면
const level = (m, c, y) => {
  let b = null;
  for (const h of floorsOf(m, c)) if (b === null || Math.abs(h - y) < Math.abs(b - y)) b = h;
  return b;
};
// 두 점 사이가 곧게 트였나. 트였으면 닿았을 때의 높이, 아니면 null
export function straight(m, a, b) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / (m.C * 0.45));
  let was = -1,
    y = a[1];
  for (let i = 0; i <= n; i++) {
    const c = cellOf(m, a[0] + (dx * i) / (n || 1), a[2] + (dz * i) / (n || 1));
    if (c === was) continue;
    const h = c < 0 ? null : was < 0 ? level(m, c, y) : stepOn(m, c, y);
    if (h === null) return null;
    y = h;
    was = c;
  }
  return y;
}
// 이만큼 넘게 위나 아래에 있는 면은 거기 있는 것이 아니다(m). 침대 곁의 바닥과 지붕을 가른다. 잠정
const APART = 0.7;
// 가장 가까운 디딜 칸과 그 높이
function near(m, p) {
  const c = cellOf(m, p[0], p[2]),
    h = c < 0 ? null : level(m, c, p[1]);
  if (h !== null && Math.abs(h - p[1]) <= APART) return [c, h];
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
          y = level(m, q, p[1]);
        if (y === null || Math.abs(y - p[1]) > APART) continue;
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
// 걸어서 오갈 수도 있는 칸끼리의 무리. 다른 무리면 길이 없다. 지도 하나에 한 번, 처음 물을 때 센다
const groups = (m) => {
  if (m.group) return m.group;
  const { N, wall, h } = m,
    NN = N * N,
    id = new Int32Array(NN),
    up = new Map() /* 면이 여럿인 칸은 면마다 */,
    size = [0],
    can = (c, y) => (wall[c] === 0 ? Math.abs(h[c] - y) <= STEP : wall[c] === 2 && stepOn(m, c, y) !== null),
    of = (n) => (n < NN && wall[n] !== 2 ? id[n] : (up.get(n) ?? 0)),
    S = [];
  const set = (n, g) => {
    if (n < NN && wall[n] !== 2) id[n] = g;
    else up.set(n, g);
    size[g]++;
    S.push(n);
  };
  for (let c = 0; c < NN; c++) {
    if (wall[c] === 1) continue;
    for (let l = 0; l < (wall[c] === 2 ? m.more.get(c).length : 1); l++) {
      if (of(c + NN * l)) continue;
      const g = size.push(0) - 1;
      set(c + NN * l, g);
      while (S.length) {
        const n = S.pop(),
          a = n % NN,
          y = wall[a] === 0 ? h[a] : m.more.get(a)[Math.floor(n / NN)],
          x = a % N,
          z = Math.floor(a / N);
        for (const [dx, dz] of NB) {
          if (x + dx < 0 || z + dz < 0 || x + dx >= N || z + dz >= N) continue;
          const q = a + dz * N + dx;
          if (wall[q] === 1) continue;
          const F = wall[q] === 0 ? null : m.more.get(q);
          for (let i = 0; i < (F ? F.length : 1); i++) {
            const o = q + NN * i,
              v = F ? F[i] : h[q];
            if (Math.abs(v - y) > STEP || of(o)) continue;
            /* 모서리를 돌 때는 두 옆이 다 디딜 데여야 한다. 어느 쪽에서 보든 되면 이어진 것으로 친다 */ if (dx && dz && !(can(a + dx, y) && can(a + dz * N, y)) && !(can(a + dx, v) && can(a + dz * N, v))) continue;
            set(o, g);
          }
        }
      }
    }
  }
  return (m.group = { of, size });
};
// 이 칸의 이 높이에서 걸어 다닐 수 있는 넓이(m²)
export const roomOf = (m, c, y) => {
  const F = floorsOf(m, c),
    i = F.indexOf(y),
    G = groups(m);
  return i < 0 ? 0 : G.size[G.of(c + m.N * m.N * i)] * m.C * m.C;
};
// 지날 점들 [x, y, z]. 막혀서 못 가면 null. 닿을 데가 막힌 칸이면 그 곁까지
// close 손이 닿는 거리(m): 그 안의 칸이면 어디서든 멈춘다. may(x, y, z): 거기 서면 되나(벽 너머가 아닌가)
export function route(m, a, b, close = 0, may) {
  if (!close) {
    const y = straight(m, a, b);
    if (y !== null && Math.abs(y - b[1]) <= STEP) return [[b[0], y, b[2]]];
  }
  const A = near(m, a),
    B0 = close ? [cellOf(m, b[0], b[2]), b[1]] : near(m, b);
  if (!A || !B0 || B0[0] < 0) return null;
  const { N } = m,
    /* 자리의 이름: 칸, 그리고 그 칸의 몇째 면 */ NN = N * N,
    of = (c, h) => c + NN * Math.max(0, floorsOf(m, c).indexOf(h)),
    high = (n) => floorsOf(m, n % NN)[Math.floor(n / NN)],
    s = of(...A),
    G = groups(m),
    mine = G.of(s),
    /* 닿으면 되는 자리들. 걸어서 못 갈 무리는 처음부터 뺀다 */ ends = new Set();
  if (!close) {
    if (G.of(of(...B0)) !== mine) return null;
    ends.add(of(...B0));
  } else {
    const o = (N * m.C) / 2,
      r = Math.ceil(close / m.C);
    for (let j = Math.max(0, Math.floor((b[2] + o) / m.C) - r); j <= Math.min(N - 1, Math.floor((b[2] + o) / m.C) + r); j++)
      for (let i = Math.max(0, Math.floor((b[0] + o) / m.C) - r); i <= Math.min(N - 1, Math.floor((b[0] + o) / m.C) + r); i++) {
        const c = j * N + i,
          [x, z] = midOf(m, c);
        if ((x - b[0]) * (x - b[0]) + (z - b[2]) * (z - b[2]) > close * close) continue;
        floorsOf(m, c).forEach((h, l) => {
          if (G.of(c + NN * l) === mine && (!may || may(x, h, z))) ends.add(c + NN * l);
        });
      }
    if (!ends.size) return null;
  }
  const
    /* 거의 모든 칸은 면이 하나라 배열로 두고, 둘째 면부터만 따로 적는다. 배열은 찾을 때마다 새로 만들지 않고 몇 번째 찾기에서 적었는지로 가린다 */ tmp = (m.tmp ??= { G: new Int32Array(NN), F: new Int32Array(NN), S: new Uint32Array(NN), n: 0 }),
    turn = ++tmp.n,
    { G: G0, F: F0, S: S0 } = tmp,
    G1 = new Map(),
    F1 = new Map(),
    cost = (n) => (n < NN ? (S0[n] === turn ? G0[n] : 1e9) : (G1.get(n) ?? 1e9)),
    from = (n) => (n < NN ? F0[n] : F1.get(n)),
    note = (n, g, p) => {
      if (n < NN) {
        S0[n] = turn;
        G0[n] = g;
        F0[n] = p;
      } else {
        G1.set(n, g);
        F1.set(n, p);
      }
    },
    { wall, h: tall, way } = m,
    /* 면이 하나인 칸의 높이. 막혔으면 NaN, 여럿이면 undefined */ one = (c) => (wall[c] === 0 ? tall[c] : wall[c] === 1 ? NaN : undefined),
    can = (c, y) => {
      const h = one(c);
      return h === undefined ? stepOn(m, c, y) !== null : Math.abs(h - y) <= STEP;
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
      if (ends.has(n)) {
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
        const t = g + Math.floor((w * way[q]) / 10);
        if (h !== undefined) {
          if (S0[q] === turn && G0[q] <= t) continue;
          note(q, t, n);
          (Q[Math.max(d, t + est(q) - e0)] ??= []).push(q, t);
          continue;
        }
        const F = floorsOf(m, q);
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
      const y = straight(m, p, n);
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
