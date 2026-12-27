// 길 찾기. 눈금 지도 하나와, 이 사람이 다르게 믿는 칸만 덧댄 것에서 찾는다. 누구의 땅인지 모른다
// map { N 한 줄의 칸, C 한 칸의 길이(m), wall 막힌 칸, way 걷기 힘든 만큼(10이 보통), h 딛는 높이(m) }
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
];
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
// over: 칸 → 딛는 높이, 막혔으면 null. 없는 칸은 지도대로
const shut = (m, over, c) => (over?.has(c) ? over.get(c) === null : !!m.wall[c]),
  high = (m, over, c) => over?.get(c) ?? m.h?.[c] ?? 0;
// 두 점 사이가 곧게 트였나
export function straight(m, a, b, over) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / (m.C * 0.45));
  let was = -1;
  for (let i = 0; i <= n; i++) {
    const c = cellOf(m, a[0] + (dx * i) / (n || 1), a[1] + (dz * i) / (n || 1));
    if (c < 0 || shut(m, over, c) || (was >= 0 && steep(m, over, was, c))) return false;
    was = c;
  }
  return true;
}
const steep = (m, over, c, q) => Math.abs(high(m, over, c) - high(m, over, q)) > STEP;
// 가장 가까운 트인 칸
function near(m, p, over) {
  const c = cellOf(m, p[0], p[1]);
  if (c >= 0 && !shut(m, over, c)) return c;
  const o = (m.N * m.C) / 2,
    i0 = Math.floor((p[0] + o) / m.C),
    j0 = Math.floor((p[1] + o) / m.C);
  for (let r = 1; r < 28; r++) {
    let b = -1,
      bd = 1e9;
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r || i0 + i < 0 || i0 + i >= m.N || j0 + j < 0 || j0 + j >= m.N) continue;
        const q = (j0 + j) * m.N + i0 + i;
        if (shut(m, over, q)) continue;
        const [x, z] = midOf(m, q),
          d = (x - p[0]) * (x - p[0]) + (z - p[1]) * (z - p[1]);
        if (d < bd) {
          bd = d;
          b = q;
        }
      }
    if (b >= 0) return b;
  }
  return -1;
}
// 지날 점들. 막혀서 못 가면 null. 닿을 데가 막힌 칸이면 그 곁까지
// close 손이 닿는 거리(m): 그 안의 칸이면 어디서든 멈춘다. may(x, z): 거기 서면 되나(벽 너머가 아닌가)
export function route(m, a, b, over, close = 0, may) {
  if (!close && straight(m, a, b, over)) return [b];
  const A = near(m, a, over);
  let B = close ? cellOf(m, b[0], b[1]) : near(m, b, over);
  if (A < 0 || B < 0) return null;
  const end = (c) => {
    if (!close) return c === B;
    const [x, z] = midOf(m, c);
    return (x - b[0]) * (x - b[0]) + (z - b[1]) * (z - b[1]) <= close * close && (!may || may(x, z, high(m, over, c)));
  };
  const { N } = m,
    cost = new Map([[A, 0]]),
    from = new Map([[A, -1]]),
    bx = B % N,
    bz = Math.floor(B / N),
    est = (c) => {
      const x = Math.abs((c % N) - bx),
        z = Math.abs(Math.floor(c / N) - bz),
        k = Math.min(x, z);
      return Math.floor((14 * k + 10 * (Math.max(x, z) - k)) * 0.7);
    } /* 닿는 거리만큼 덜 가도 되지만, 모두 똑같이 덜므로 고르는 차례는 그대로다 */,
    Q = [[A, 0]],
    e0 = est(A);
  let ok = end(A);
  if (ok) B = A;
  for (let d = 0; d < Q.length && !ok; d++) {
    const L = Q[d];
    if (!L) continue;
    for (let i = 0; i < L.length; i += 2) {
      const c = L[i],
        g = L[i + 1];
      if (cost.get(c) !== g) continue;
      if (end(c)) {
        ok = true;
        B = c;
        break;
      }
      const x = c % N,
        z = Math.floor(c / N);
      for (const [dx, dz, w] of NB) {
        if (x + dx < 0 || z + dz < 0 || x + dx >= N || z + dz >= N) continue;
        const q = c + dz * N + dx;
        if (shut(m, over, q) || steep(m, over, c, q) || (dx && dz && (shut(m, over, c + dx) || shut(m, over, c + dz * N)))) continue;
        const n = g + Math.floor((w * m.way[q]) / 10);
        if ((cost.get(q) ?? 1e9) <= n) continue;
        cost.set(q, n);
        from.set(q, c);
        (Q[Math.max(d, n + est(q) - e0)] ??= []).push(q, n);
      }
    }
    Q[d] = undefined;
  }
  if (!ok) return null;
  const P = [];
  for (let c = B; c >= 0; c = from.get(c)) P.push(midOf(m, c));
  P.reverse();
  /* 굽은 데만 남긴다 */ const R = [];
  let p = a;
  for (let i = 0; i < P.length; i++) {
    const n = P[i + 1] ?? (!close && cellOf(m, b[0], b[1]) === B ? b : null);
    if (n && straight(m, p, n, over)) continue;
    R.push(P[i]);
    p = P[i];
  }
  if (!close && cellOf(m, b[0], b[1]) === B) R.push(b);
  return R;
}
export const lengthOf = (a, P) => {
  let d = 0,
    p = a;
  for (const q of P) {
    d += Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]));
    p = q;
  }
  return d;
};
