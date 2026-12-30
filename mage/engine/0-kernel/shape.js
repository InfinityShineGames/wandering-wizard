// 모양. 막대 · 판 · 덩이를 네모난 상자로 풀고, 놓인 데로 옮기고, 부피와 크기와 윗면을 센다. 무엇의 모양인지 모른다
const sqrt = Math.sqrt,
  abs = Math.abs;
export const NOTURN = Object.freeze([0, 0, 0, 1]);
export const mul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export const spin = (q, v) => {
  const [x, y, z, w] = q,
    a = 2 * (y * v[2] - z * v[1]),
    b = 2 * (z * v[0] - x * v[2]),
    c = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
};
// 위에서 보아 (dx, dz) 쪽을 보게 도는 방향. 각도를 거치지 않는다(기기마다 답이 다를 수 있어서)
export const facing = (dx, dz) => {
  const n = sqrt(dx * dx + dz * dz);
  if (n < 1e-9) return [...NOTURN];
  const c = dz / n,
    w = sqrt((1 + c) / 2);
  return w < 1e-6 ? [0, 1, 0, 0] : [0, dx / n / (2 * w), 0, w];
};
// a 쪽을 b 쪽으로 돌리는 가장 짧은 돌림. 둘 다 길이 1
export const swing = (a, b) => {
  const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    w = 1 + a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (w < 1e-6) return Math.abs(a[1]) < 0.9 ? [0, 1, 0, 0] : [1, 0, 0, 0];
  const n = sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2] + w * w);
  return [c[0] / n, c[1] / n, c[2] / n, w / n];
};
const unit = (v) => {
  const n = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// f 는 같은 수를 한 줄로 편 것: 가운데 · 세계 축으로 잰 반 크기 · 세 축 · 반 크기. 눈길처럼 아주 많이 묻는 데가 쓴다
const box = (c, h, u, v, w) => {
  const e = [0, 1, 2].map((i) => abs(u[i]) * h[0] + abs(v[i]) * h[1] + abs(w[i]) * h[2]);
  return { c, h, u, v, w, e, f: Float64Array.of(c[0], c[1], c[2], e[0], e[1], e[2], u[0], u[1], u[2], v[0], v[1], v[2], w[0], w[1], w[2], h[0], h[1], h[2]) };
};
// 조각 하나를 상자로. 막대는 굵기만 한 네모로 본다
export const boxOf = (o) => {
  if (o.rod) {
    const [a, b] = o.rod,
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = unit(d),
      u = unit(cross(v, abs(v[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    return box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [o.r, sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) / 2, o.r], u, v, cross(u, v));
  }
  if (o.plate) return box(o.plate, [o.a, o.b, o.th], o.u, o.v, unit(cross(o.u, o.v)));
  const q = o.q ?? NOTURN;
  return box(o.block, o.h, spin(q, [1, 0, 0]), spin(q, [0, 1, 0]), spin(q, [0, 0, 1]));
};
// 놓인 데로 옮긴다
export const moved = (b, p, q = NOTURN) => {
  const c = spin(q, b.c);
  return box([c[0] + p[0], c[1] + p[1], c[2] + p[2]], [...b.h], spin(q, b.u), spin(q, b.v), spin(q, b.w));
};
export const volumeOf = (o) => (o.rod ? 3.14159265 * o.r * o.r * 2 * boxOf(o).h[1] : o.plate ? 8 * o.a * o.b * o.th : 8 * o.h[0] * o.h[1] * o.h[2]) * (o.fill ?? 1);
// 세제곱근. 더하고 곱하고 나누기만 한다(기기마다 같게)
export const cbrt = (v) => {
  if (v <= 0) return 0;
  let x = v > 1 ? v : 1;
  for (let i = 0; i < 60; i++) {
    const n = (2 * x + v / (x * x)) / 3;
    if (n === x || abs(n - x) < 1e-15) break;
    x = n;
  }
  return x;
};
// 쌓인 흙이나 낟알의 모양. 부피(m³)에서 나온다: 너비가 높이의 네 배인 나지막한 더미. 잠정
export const heap = (vol) => {
  const a = cbrt(vol / 2);
  return { block: [0, a / 4, 0], h: [a, a / 4, a] };
};
// 상자들을 다 싸는 크기 { lo, hi }
export const bounds = (L) => {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const b of L)
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], b.c[i] - b.e[i]);
      hi[i] = Math.max(hi[i], b.c[i] + b.e[i]);
    }
  return { lo, hi };
};
// 이 점 (x, z)을 지나는 곧은 줄이 이 상자 안에 드는 높이 [아래, 위]. 지나지 않으면 null
export const spanAt = (b, x, z) => {
  if (abs(x - b.c[0]) > b.e[0] || abs(z - b.c[2]) > b.e[2]) return null;
  const o = [x - b.c[0], 0, z - b.c[2]];
  let t0 = -1e9,
    t1 = 1e9;
  for (const [ax, h] of [
    [b.u, b.h[0]],
    [b.v, b.h[1]],
    [b.w, b.h[2]],
  ]) {
    const p = o[0] * ax[0] + o[2] * ax[2],
      r = ax[1];
    if (abs(r) < 1e-9) {
      if (abs(p) > h) return null;
      continue;
    }
    const m = (-h - p) / r,
      n = (h - p) / r;
    t0 = Math.max(t0, Math.min(m, n));
    t1 = Math.min(t1, Math.max(m, n));
    if (t0 > t1) return null;
  }
  return [b.c[1] + t0, b.c[1] + t1];
};
// 상자 a 의 위아래로 난 기둥 안에서 b 의 가장 낮은 밑면. 기울어 기댄 것은 한 끝이 땅에 닿아 있어도 a 의 위를 덮는다. 기둥에 안 걸리면 b 의 바닥
export const lowOver = (b, a) => {
  const [X, Z] = [0, 2].map((i) => [Math.max(b.c[i] - b.e[i], a.c[i] - a.e[i]), Math.min(b.c[i] + b.e[i], a.c[i] + a.e[i])]),
    L = X[0] > X[1] || Z[0] > Z[1] ? [] : [[(X[0] + X[1]) / 2, (Z[0] + Z[1]) / 2], ...X.flatMap((x) => Z.map((z) => [x, z]))].map(([x, z]) => spanAt(b, x, z)).filter((s) => s);
  return L.length ? Math.min(...L.map((s) => s[0])) : b.c[1] - b.e[1];
};
// 옆으로만 r 만큼 부푼 상자. 굵기가 r 인 몸의 가운데가 못 들어가는 데
export const fat = (b, r) => {
  const g = (ax) => r * sqrt(Math.max(0, 1 - ax[1] * ax[1]));
  return box(b.c, [b.h[0] + g(b.u), b.h[1] + g(b.v), b.h[2] + g(b.w)], b.u, b.v, b.w);
};
// 점들을 싸는 가장 작은 테두리 [[x, z]], 한 방향으로 돈다
export const hull = (P) => {
  P.sort((a, c) => a[0] - c[0] || a[1] - c[1]);
  const half = (L) => {
    const H = [];
    for (const p of L) {
      while (H.length > 1 && (H.at(-1)[0] - H.at(-2)[0]) * (p[1] - H.at(-2)[1]) - (H.at(-1)[1] - H.at(-2)[1]) * (p[0] - H.at(-2)[0]) <= 1e-12) H.pop();
      H.push(p);
    }
    H.pop();
    return H;
  };
  return [...half(P), ...half(P.slice().reverse())];
};
// 여덟 귀. 번호의 세 자리가 축마다 어느 쪽인가다
const corners = (b) => [0, 1, 2, 3, 4, 5, 6, 7].map((n) => [0, 1, 2].map((i) => b.c[i] + b.u[i] * b.h[0] * (n & 1 ? 1 : -1) + b.v[i] * b.h[1] * (n & 2 ? 1 : -1) + b.w[i] * b.h[2] * (n & 4 ? 1 : -1)));
// 위에서 본 테두리
export const foot = (b) => hull(corners(b).map((p) => [p[0], p[2]]));
// 높이 lo 와 hi 사이에 든 토막의 테두리. 그 사이에 없으면 빈 목록
export const slab = (b, lo, hi) => {
  if (b.c[1] - b.e[1] >= hi || b.c[1] + b.e[1] <= lo) return [];
  const K = corners(b),
    P = K.filter((p) => p[1] >= lo && p[1] <= hi).map((p) => [p[0], p[2]]);
  for (let n = 0; n < 8; n++)
    for (const d of [1, 2, 4]) {
      if (n & d) continue;
      const a = K[n],
        c = K[n | d];
      for (const y of [lo, hi])
        if ((a[1] < y && c[1] > y) || (a[1] > y && c[1] < y)) {
          const s = (y - a[1]) / (c[1] - a[1]);
          P.push([a[0] + (c[0] - a[0]) * s, a[2] + (c[2] - a[2]) * s]);
        }
    }
  return P.length > 2 ? hull(P) : [];
};
// 점에서 테두리까지의 거리(m). 안에 있으면 가장 가까운 가장자리까지가 음수다
export const apart = (L, x, z) => {
  let out = Infinity,
    inn = Infinity;
  for (let i = 0; i < L.length; i++) {
    const a = L[i],
      b = L[(i + 1) % L.length],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      n = dx * dx + dz * dz,
      s = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / n)),
      u = x - a[0] - dx * s,
      v = z - a[1] - dz * s;
    out = Math.min(out, sqrt(u * u + v * v));
    inn = Math.min(inn, (dx * (z - a[1]) - dz * (x - a[0])) / sqrt(n));
  }
  return inn > 0 ? -inn : out;
};
// 두 테두리가 겹친 데의 테두리. 안 겹치면 빈 목록
export const common = (P, Q) => {
  let L = P;
  for (let i = 0; i < Q.length && L.length; i++) {
    const a = Q[i],
      b = Q[(i + 1) % Q.length],
      s = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]),
      R = [];
    L.forEach((p, n) => {
      const q = L[(n + 1) % L.length],
        u = s(p),
        v = s(q);
      if (u >= 0) R.push(p);
      if (u * v < 0) R.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]);
    });
    L = R;
  }
  return L;
};
// 두 상자가 가장 덜 겹친 축에서 겹친 깊이. 0보다 작으면 그만큼 떨어져 있다
export const overlap = (a, b) => {
  const d = [b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2]],
    A = [a.u, a.v, a.w],
    B = [b.u, b.v, b.w],
    L = [...A, ...B];
  for (const p of A)
    for (const q of B) {
      const c = cross(p, q);
      if (c[0] * c[0] + c[1] * c[1] + c[2] * c[2] > 1e-6) L.push(unit(c));
    }
  let m = 1e9;
  for (const n of L) {
    const on = (o, X) => abs(X[0][0] * n[0] + X[0][1] * n[1] + X[0][2] * n[2]) * o.h[0] + abs(X[1][0] * n[0] + X[1][1] * n[1] + X[1][2] * n[2]) * o.h[1] + abs(X[2][0] * n[0] + X[2][1] * n[1] + X[2][2] * n[2]) * o.h[2];
    m = Math.min(m, on(a, A) + on(b, B) - abs(d[0] * n[0] + d[1] * n[1] + d[2] * n[2]));
  }
  return m;
};
// 위에서 내려다본 두 상자가 겹친 [깊이, b 의 반 너비]. 가장자리마다 하나. 하나라도 깊이가 0보다 작으면 안 겹친다: 비스듬히 누운 것은 저를 싸는 네모가 아니라 제 몸만큼만 자리를 차지한다
export const laps = (a, b) =>
  [a.u, a.v, a.w, b.u, b.v, b.w].flatMap(([x, , z]) => {
    const n = sqrt(x * x + z * z);
    if (n < 1e-3) return [];
    const on = (o) => [o.u, o.v, o.w].reduce((s, d, i) => s + (abs(d[2] * x - d[0] * z) * o.h[i]) / n, 0),
      half = on(b);
    return [[on(a) + half - abs((b.c[2] - a.c[2]) * x - (b.c[0] - a.c[0]) * z) / n, half]];
  });
// 두 상자가 가장 멀리 떨어진 축에서 떨어진 만큼(overlap 의 반대). 어느 축에서든 most 에 닿으면 거기서 그친다: 여럿 가운데 가장 가까운 것을 찾을 때 더 가까울 수 없는 것을 끝까지 재지 않는다
export const rift = (a, b, most = Infinity) => {
  const x = b.c[0] - a.c[0],
    y = b.c[1] - a.c[1],
    z = b.c[2] - a.c[2],
    { u: p, v: q, w: r, h } = a,
    { u: s, v: t, w: k, h: g } = b;
  let far = -1e9;
  const on = (n) => {
    const i = n[0],
      j = n[1],
      l = n[2],
      d = -(abs(p[0] * i + p[1] * j + p[2] * l) * h[0] + abs(q[0] * i + q[1] * j + q[2] * l) * h[1] + abs(r[0] * i + r[1] * j + r[2] * l) * h[2] + (abs(s[0] * i + s[1] * j + s[2] * l) * g[0] + abs(t[0] * i + t[1] * j + t[2] * l) * g[1] + abs(k[0] * i + k[1] * j + k[2] * l) * g[2]) - abs(x * i + y * j + z * l));
    if (d > far) far = d;
    return far >= most;
  };
  if (on(p) || on(q) || on(r) || on(s) || on(t) || on(k)) return far;
  for (const e of [p, q, r])
    for (const f of [s, t, k]) {
      const c = cross(e, f);
      if (c[0] * c[0] + c[1] * c[1] + c[2] * c[2] > 1e-6 && on(unit(c))) return far;
    }
  return far;
};
// 높이를 맞춰 놓고 보면 두 상자가 겹치나(overlap 이 0보다 큰가). 떨어진 축이 하나라도 있으면 거기서 그친다
export const meets = (a, b) => {
  const x = b.c[0] - a.c[0],
    z = b.c[2] - a.c[2];
  /* 세계 축으로 벌써 떨어져 있으면 재 볼 것도 없다 */ if (abs(x) > a.e[0] + b.e[0] + 1e-9 || abs(z) > a.e[2] + b.e[2] + 1e-9) return false;
  const A = [a.u, a.v, a.w],
    B = [b.u, b.v, b.w],
    on = (o, X, n) => abs(X[0][0] * n[0] + X[0][1] * n[1] + X[0][2] * n[2]) * o.h[0] + abs(X[1][0] * n[0] + X[1][1] * n[1] + X[1][2] * n[2]) * o.h[1] + abs(X[2][0] * n[0] + X[2][1] * n[1] + X[2][2] * n[2]) * o.h[2],
    clear = (n) => !(on(a, A, n) + on(b, B, n) - abs(x * n[0] + 0 * n[1] + z * n[2]) > 0);
  for (let i = 0; i < 3; i++) if (clear(A[i]) || clear(B[i])) return false;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const c = cross(A[i], B[j]);
      if (c[0] * c[0] + c[1] * c[1] + c[2] * c[2] > 1e-6 && clear(unit(c))) return false;
    }
  return true;
};
// n 개가 모여 있으면 눈에 띄는 너비(m). wide 하나의 너비, bulk 하나의 부피(㎥). 여럿은 한 더미로 보인다
export const heaped = (wide, bulk, n) => (n > 1 ? Math.max(wide, 2 * heap(n * bulk).h[0]) : wide);
