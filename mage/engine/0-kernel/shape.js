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
// 옆으로만 r 만큼 부푼 상자. 굵기가 r 인 몸의 가운데가 못 들어가는 데
export const fat = (b, r) => {
  const g = (ax) => r * sqrt(Math.max(0, 1 - ax[1] * ax[1]));
  return box(b.c, [b.h[0] + g(b.u), b.h[1] + g(b.v), b.h[2] + g(b.w)], b.u, b.v, b.w);
};
// 위에서 본 테두리 [[x, z]], 한 방향으로 돈다
export const foot = (b) => {
  const P = [];
  for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) P.push([b.c[0] + b.u[0] * b.h[0] * i + b.v[0] * b.h[1] * j + b.w[0] * b.h[2] * k, b.c[2] + b.u[2] * b.h[0] * i + b.v[2] * b.h[1] * j + b.w[2] * b.h[2] * k]);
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
