// 두 물건이 어디서 닿나. 겉과 겉이 닿은 쪽과 점을 상자에서 센다. 얹힌 것도 기댄 것도 끼인 것도 이 하나다. 무엇인지는 모른다
// 법칙은 참 물건으로, 마음은 믿는 물건으로 부른다
const sqrt = Math.sqrt,
  abs = Math.abs,
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// 이만큼 떨어져도 닿은 것으로 본다(m). 얹힘을 세는 자와 같다 · 이보다 얕게 묻힌 것은 땅에 놓인 것이다(m). 울퉁불퉁한 땅에 놓이면 그만큼은 묻힌다. 잠정
export const TOUCH = 0.03,
  SUNK = 0.08,
  /* 땅에 선 둥근 밑면은 안에 든 네모의 네 귀로 짚는다. 반지름에 대한 몫 */ ROUND = 0.7;
const AX = ['u', 'v', 'w'],
  half = (b, n) => abs(dot(b.u, n)) * b.h[0] + abs(dot(b.v, n)) * b.h[1] + abs(dot(b.w, n)) * b.h[2];
// 가장 덜 겹친 쪽. n 은 b 에서 a 로, d 는 겹친 깊이(떨어져 있으면 0보다 작다)
const least = (a, b, tol) => {
  const c = sub(a.c, b.c);
  if (abs(c[0]) > a.e[0] + b.e[0] + tol || abs(c[1]) > a.e[1] + b.e[1] + tol || abs(c[2]) > a.e[2] + b.e[2] + tol) return null;
  let d = 1e9,
    n = null;
  const ask = (x, slack) => {
    const s = dot(c, x),
      m = half(a, x) + half(b, x) - abs(s);
    if (m < -tol) return false;
    /* 모서리끼리의 쪽은 면보다 뚜렷이 얕을 때만. 비슷하면 위아래로 닿은 것을 먼저 친다 */ if (m + slack - 0.004 * abs(x[1]) < d) {
      d = m + slack - 0.004 * abs(x[1]);
      n = s < 0 ? [-x[0], -x[1], -x[2]] : x;
    }
    return true;
  };
  for (const o of [a, b]) for (const k of AX) if (!ask(o[k], 0)) return null;
  for (const p of AX)
    for (const q of AX) {
      const x = cross(a[p], b[q]),
        l = dot(x, x);
      if (l > 1e-4 && !ask([x[0] / sqrt(l), x[1] / sqrt(l), x[2] / sqrt(l)], 0.006)) return null;
    }
  return { n, d: half(a, n) + half(b, n) - abs(dot(c, n)) };
};
// 상자의 면 가운데 n 을 가장 마주 보는 것 { c 가운데, n, s, t 두 축, hs, ht }
const face = (b, n) => {
  let k = 0,
    m = -1;
  AX.forEach((x, i) => {
    const v = abs(dot(b[x], n));
    if (v > m + 1e-9) {
      m = v;
      k = i;
    }
  });
  const s = dot(b[AX[k]], n) < 0 ? -1 : 1,
    x = b[AX[k]].map((v) => v * s),
    i = (k + 1) % 3,
    j = (k + 2) % 3;
  return { m, c: add(b.c, x, b.h[k]), n: x, s: b[AX[i]], t: b[AX[j]], hs: b.h[i], ht: b.h[j] };
};
const corners = (f) => [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
].map(([i, j]) => add(add(f.c, f.s, i * f.hs), f.t, j * f.ht));
// 다각형 L 에서 (p − c)·x ≤ h 인 데만
const clip = (L, c, x, h) => {
  const R = [];
  L.forEach((p, i) => {
    const q = L[(i + 1) % L.length],
      u = dot(sub(p, c), x) - h,
      v = dot(sub(q, c), x) - h;
    if (u <= 0) R.push(p);
    if (u * v < 0) R.push(add(p, sub(q, p), u / (u - v)));
  });
  return R;
};
// 둥근 것은 옆이 아니라 가운데 줄로 닿는다. 그래서 구른다
const round = (b, n, p) => {
  const s = Math.max(-b.h[1], Math.min(b.h[1], dot(sub(p, b.c), b.v))),
    q = add(b.c, b.v, s),
    m = add(n, b.v, -dot(n, b.v)),
    l = sqrt(dot(m, m));
  return l < 0.5 ? p : add(q, m, -b.h[0] / l);
};
// a 와 b 가 닿은 쪽 n(b 에서 a 로)과 점들. 안 닿으면 null. 상자의 round 는 둥근 막대라는 뜻이다
export const touch = (a, b, tol = TOUCH) => {
  const g = least(a, b, tol);
  if (!g) return null;
  const n = g.n,
    m = [-n[0], -n[1], -n[2]],
    A = face(a, m) /* a 의 b 를 보는 면 */,
    B = face(b, n),
    [R, I] = A.m > B.m + 1e-6 ? [A, B] : [B, A];
  let L = corners(I);
  for (const [x, h] of [
    [R.s, R.hs],
    [R.t, R.ht],
  ]) {
    L = clip(L, R.c, x, h);
    L = clip(L, R.c, [-x[0], -x[1], -x[2]], h);
  }
  L = L.filter((p) => dot(sub(p, R.c), R.n) <= tol + 1e-6);
  /* 모서리끼리 만났으면 두 면의 가운데에서 가장 가까운 데 */ if (!L.length) {
    const p = add(a.c, n, -half(a, n));
    L = [p.map((v, i) => Math.max(b.c[i] - b.e[i], Math.min(b.c[i] + b.e[i], v)))];
  }
  if (a.round) L = L.map((p) => round(a, n, p));
  if (b.round) L = L.map((p) => round(b, m, p));
  /* 귀는 조금 안쪽으로 당기고, 겹친 점은 하나로 */ const mid = [0, 1, 2].map((i) => L.reduce((s, p) => s + p[i], 0) / L.length),
    P = [];
  for (const p of L) {
    const q = add(p, sub(mid, p), 0.03);
    if (!P.some((o) => abs(o[0] - q[0]) + abs(o[1] - q[1]) + abs(o[2] - q[2]) < 0.012)) P.push(q);
  }
  return { n, d: g.d, P };
};
// 땅에 닿은 데 { d 가장 깊이 묻힌 만큼, P 닿은 점들, at 땅의 겉을 지나는 데, lean 땅이 기운 쪽 }. y(x, z) 땅의 높이나 null
const EDGE = 0.5; /* 긴 것은 이만큼마다 짚어 본다(m) */
export const grounded = (b, y, tol = TOUCH) => {
  const g = y(b.c[0], b.c[2]);
  if (b.c[1] - b.e[1] > (g ?? -1e9) + b.e[0] + b.e[2] + 1) return null;
  const P = [],
    e = 0.25,
    /* 그 점의 땅이 보는 쪽 */ rise = (x, z) => {
      const h = y(x, z) ?? g ?? 0,
        gx = ((y(x + e, z) ?? h) - (y(x - e, z) ?? h)) / (2 * e),
        gz = ((y(x, z + e) ?? h) - (y(x, z - e) ?? h)) / (2 * e),
        l = sqrt(1 + gx * gx + gz * gz);
      return [-gx / l, 1 / l, -gz / l];
    },
    up = rise(b.c[0], b.c[2]);
  let d = -1e9,
    low = null;
  // 땅에 닿았으면 1
  const ask = (p, under, n = up) => {
    const h = y(p[0], p[2]);
    if (h === null) return 0;
    if (h - p[1] > d) d = h - p[1];
    if (!low || p[1] < low[1]) low = p;
    if (p[1] > h + tol || !under) return 0;
    P.push([p[0], p[1], p[2], n]);
    return 1;
  };
  const steps = (h) => {
    const n = Math.min(8, Math.max(1, Math.ceil((2 * h) / EDGE)));
    return Array.from({ length: n - 1 }, (_, i) => (2 * (i + 1)) / n - 1);
  };
  /* 누운 둥근 막대는 땅을 마주 보는 줄로 */ if (b.round && abs(b.v[1]) <= 0.7) for (const k of [-1, ...steps(b.h[1]), 1]) {
      /* 막대는 닿은 데의 땅을 마주 보되, 제 길이 쪽으로는 밀리지 않는다 */ const o = add(b.c, b.v, b.h[1] * k),
        r = rise(o[0], o[2]),
        c = add(r, b.v, -dot(r, b.v)),
        n = add([0, 0, 0], c, 1 / Math.max(1e-6, sqrt(dot(c, c))));
      ask(round(b, n, o), 1, n);
    }
  else {
    const r = b.round ? ROUND : 1,
      R = [r * b.h[0], b.h[1], r * b.h[2]],
      Y = [b.u[1], b.v[1], b.w[1]],
      a = abs(Y[1]) >= abs(Y[0]) && abs(Y[1]) >= abs(Y[2]) ? 1 : abs(Y[0]) >= abs(Y[2]) ? 0 : 2,
      lo = Y[a] > 0 ? -1 : 1,
      flat = abs(Y[a]) > 0.8,
      /* 밑면의 가운데가 턱에 걸리면 그 면이 보는 쪽으로 받는다. 귀가 닿으면 그 귀의 땅이 보는 쪽이다 */ face = [b.u, b.v, b.w][a].map((v) => -lo * v),
      at = (I) => add(add(add(b.c, b.u, I[0] * R[0]), b.v, I[1] * R[1]), b.w, I[2] * R[2]);
    /* 밑면의 점만 받친다. 묻힌 옆구리의 점은 받치는 점이 아니다. 모로 선 것은 어느 귀든 */ let n = 0;
    for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) n += ask(at([i, j, k]), !flat || [i, j, k][a] === lo, rise(at([i, j, k])[0], at([i, j, k])[2]));
    /* 네 귀가 다 닿지 않았으면 사이도 짚어 본다: 턱에 걸친 바위, 우묵한 데 놓인 널 */ if (!flat || n < 4) {
      const X = [0, 1, 2].map((q) => (q === a && flat ? [lo] : [-1, ...steps(R[q]), 1]));
      for (const i of X[0]) for (const j of X[1]) for (const k of X[2]) if (abs(i * j * k) < 0.999) ask(at([i, j, k]), 1, flat ? face : rise(at([i, j, k])[0], at([i, j, k])[2]));
    }
  }
  if (!P.length) return null;
  const S = [];
  for (const p of P) if (!S.some((o) => abs(o[0] - p[0]) + abs(o[1] - p[1]) + abs(o[2] - p[2]) < 0.012)) S.push(p);
  /* 네 귀가 고르게 앉은 것은 가운데의 땅을 따른다 */ const even = S.every((p) => dot(p[3], up) > 0.97);
  return { d, P: S.map((p) => p.slice(0, 3)), low, n: up, N: S.map((p) => (even ? up : p[3])) };
};
