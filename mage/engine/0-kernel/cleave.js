// 모양을 가른다. 어디를 갈랐는지만 알고, 톱으로 썰었는지 휘어 부러졌는지는 모른다
import { boxOf, overlap, volumeOf, spin } from './shape.js';
const sqrt = Math.sqrt,
  /* 둥근 것과 넓이가 같은 네모의 반 너비 ÷ 반지름 */ SQUARE = sqrt(3.14159265) / 2,
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
// 조각의 긴 쪽 { c 가운데, x 긴 쪽, l 반 길이, area 가른 자리의 넓이(m²), deep 가르려면 지나야 하는 굵기(m) }
export const longOf = (o) => {
  const b = boxOf(o);
  /* 갈라지는 것은 넓이가 작은 쪽으로다. 납작한 원판은 두께로 벗겨지지 않고 지름을 따라 쪼개진다 */ if (o.rod && 4 * b.h[1] < 3.14159265 * o.r) return { c: b.c, x: b.u, l: o.r, area: 4 * o.r * b.h[1] * (o.fill ?? 1), deep: 2 * b.h[1], k: 0, flat: b };
  const k = o.rod ? 1 : b.h[0] >= b.h[1] && b.h[0] >= b.h[2] ? 0 : b.h[1] >= b.h[2] ? 1 : 2,
    [i, j] = [0, 1, 2].filter((n) => n !== k);
  return { c: b.c, x: [b.u, b.v, b.w][k], l: b.h[k], area: (o.rod ? 3.14159265 * b.h[0] * b.h[0] : 4 * b.h[i] * b.h[j]) * (o.fill ?? 1), deep: 2 * Math.min(b.h[i], b.h[j]), k };
};
// 그 자리를 V로 파내어 다 가르는 데 드는 일(J). Y 단단함(Pa). 어느 날로 베었든 이 잣대로 쌓아 두면, 쌓인 일 ÷ 이것이 베인 몫이다
export const notchOf = (g, Y) => g.area * Y * 0.5 * g.deep;
// 이 점(제 자리에서 잰)이 가장 가까운 조각이 몇째이고, 그 긴 쪽의 어디쯤인가 { i, s }
export const spotOn = (parts, p) => {
  let best = null;
  parts.forEach((o, i) => {
    const b = boxOf(o),
      d = [p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]],
      e = [b.u, b.v, b.w].reduce((s, x, n) => {
        const v = Math.max(0, Math.abs(dot(d, x)) - b.h[n]);
        return s + v * v;
      }, 0);
    if (!best || e < best.e - 1e-9) {
      const g = longOf(o);
      best = { e, i, s: Math.max(-g.l, Math.min(g.l, dot([p[0] - g.c[0], p[1] - g.c[1], p[2] - g.c[2]], g.x))), far: sqrt(e) };
    }
  });
  return best;
};
// 긴 쪽을 따라 쪼갤 자리 { x 벌어지는 쪽, w 그쪽 반 너비, area 새로 드러나는 넓이(m²), n 몇째 축 }. 가로 두 쪽 가운데 넓은 쪽이 벌어진다. 둥근 막대는 넓이가 같은 네모 막대로 친다. s 가운데에서 벗어난 만큼
export const ripOf = (o) => {
  const g = longOf(o),
    b = boxOf(o),
    H = o.rod ? b.h.map((h, i) => (i === g.k ? h : SQUARE * h)) : b.h,
    [n, m] = [0, 1, 2].filter((i) => i !== g.k).sort((i, j) => H[j] - H[i] || i - j);
  /* 원판에는 긴 쪽이 없다 */ return g.flat ? null : { c: b.c, x: [b.u, b.v, b.w][n], w: H[n], area: 4 * g.l * H[m] * (o.fill ?? 1), n, H, long: [b.u, b.v, b.w][g.k], l: g.l, m };
};
// 조각 하나를 긴 쪽의 s 에서 둘로. along 이면 긴 쪽을 따라 쪼갠다
const halve = (o, s, along) => {
  const g = longOf(o);
  if (along) {
    const r = ripOf(o),
      { rod, r: _, plate, u, v, a, b, th, block, h, q, ...rest } = o,
      /* 넓은 쪽부터 적은 판으로 둘 다 적는다 */ half = (at, w) => ({ ...rest, plate: add(r.c, r.x, at), u: r.long, v: r.x, a: r.l, b: w, th: r.H[r.m] });
    return [half((s - r.w) / 2, (r.w + s) / 2), half((s + r.w) / 2, (r.w - s) / 2)];
  }
  if (g.flat) {
    /* 원판의 두 도막은 넓이가 같은 네모판으로 적는다 */ const { rod, r, ...rest } = o,
      e = SQUARE * r,
      A = (e * (r + s)) / (2 * r),
      half = (at, a) => ({ ...rest, plate: add(g.c, g.x, at), u: g.x, v: g.flat.w, a, b: e, th: g.flat.h[1] });
    return [half(A - e, A), half(A, e - A)];
  }
  const A = (g.l + s) / 2,
    B = (g.l - s) / 2,
    ca = add(g.c, g.x, s - A),
    cb = add(g.c, g.x, s + B);
  if (o.rod) {
    const m = add(g.c, g.x, s);
    return [
      { ...o, rod: [o.rod[0], m] },
      { ...o, rod: [m, o.rod[1]] },
    ];
  }
  if (o.plate) {
    /* 판의 긴 쪽은 a(u) · b(v) · 두께(th) 가운데 하나다 */ const n = ['a', 'b', 'th'][g.k];
    return [
      { ...o, plate: ca, [n]: A },
      { ...o, plate: cb, [n]: B },
    ];
  }
  const h = (v) => o.h.map((x, i) => (i === g.k ? v : x));
  return [
    { ...o, block: ca, h: h(A) },
    { ...o, block: cb, h: h(B) },
  ];
};
// i 째 조각을 s 에서 가른 뒤 서로 떨어지는 무리들. 하나면 아직 한 덩이다. 첫 무리가 [긴 쪽의 앞(s 보다 작은 쪽)]을 가진 것이다
// along 이면 긴 쪽을 따라 쪼갠 것이다. out 이면 가른 두 도막 가운데 작은 쪽이 빠져나온다: 둘러 이어진 그릇의 한 조각이 깨지면 나머지는 서로 붙어 있고 거기만 뚫린다
export const cleave = (parts, i, s, out, along) => {
  const [a, b] = halve(parts[i], s, along),
    P = parts.map((o, n) => (n === i ? a : o)).concat([b]),
    X = P.map(boxOf),
    G = P.map((_, n) => n),
    off = out ? (s > 0 ? P.length - 1 : i) : -1,
    top = (n) => {
      while (G[n] !== n) n = G[n];
      return n;
    };
  for (let m = 0; m < P.length; m++)
    for (let n = m + 1; n < P.length; n++) {
      if (m === off || n === off || (m === i && n === P.length - 1) || overlap(X[m], X[n]) < -0.01) continue;
      /* 가른 두 도막 가운데 더 깊이 닿은 쪽에 붙어 간다 */ if (!out && m === i && overlap(X[n], X[P.length - 1]) > overlap(X[m], X[n])) continue;
      if (!out && n === P.length - 1 && overlap(X[m], X[i]) >= overlap(X[m], X[n])) continue;
      G[top(m)] = top(n);
    }
  const R = new Map();
  P.forEach((o, n) => (R.get(top(n)) ?? R.set(top(n), []).get(top(n))).push(o));
  const first = R.get(top(i));
  return [first, ...[...R.values()].filter((g) => g !== first)];
};
// out 째 조각들이 저마다 떨어져 나오고, 남은 것은 서로 닿은 것끼리 한 덩이다. 첫 무리가 남은 것이다
export const apiece = (parts, out) => {
  const X = parts.map(boxOf),
    left = parts.map((_, n) => n).filter((n) => !out.includes(n)),
    L = [];
  while (left.length) {
    const g = [left.shift()];
    for (let i = 0; i < g.length; i++)
      for (let j = left.length - 1; j >= 0; j--) if (overlap(X[g[i]], X[left[j]]) >= -0.01) g.push(...left.splice(j, 1));
    L.push(g.sort((a, b) => a - b).map((n) => parts[n]));
  }
  return [...L, ...out.map((n) => [parts[n]])];
};
// 조각 하나를 거의 정육면체인 도막 n 개 남짓으로 { n 정말 나온 수, part 그 하나 }. 가장 긴 쪽부터 하나씩 더 나눈다. 부피의 합은 그대로다
export const crumbs = (o, n) => {
  const b = boxOf(o),
    /* 둥근 것은 넓이가 같은 네모로 친다 */ H = b.h.map((h, i) => (o.rod && i !== 1 ? SQUARE * h : h)),
    N = [1, 1, 1],
    size = (i) => H[i] / N[i];
  while (N[0] * N[1] * N[2] < n - 0.5) N[[0, 1, 2].reduce((a, i) => (size(i) > size(a) + 1e-9 ? i : a))] += 1;
  const all = N[0] * N[1] * N[2];
  if (all < 2) return { n: 1, part: o };
  if (o.rod && all === N[1]) {
    const v = [0, 1, 2].map((i) => (o.rod[1][i] - o.rod[0][i]) / (2 * all));
    return { n: all, part: { ...o, rod: [b.c.map((c, i) => c - v[i]), b.c.map((c, i) => c + v[i])] } };
  }
  const { rod, r, plate, block, h, q, u, v, a, b: _, th, ...rest } = o,
    A = [b.u, b.v, b.w],
    [t, m, l] = [0, 1, 2].sort((i, j) => size(i) - size(j) || i - j);
  return { n: all, part: { ...rest, plate: b.c, u: A[l], v: A[m], a: size(l), b: size(m), th: size(t) } };
};
// 무리를 제 밑의 가운데로 옮겨 적는다 { parts, off 옮긴 만큼 }
export const settle = (parts) => {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const b of parts.map(boxOf))
    for (let i = 0; i < 3; i++) {
      lo[i] = Math.min(lo[i], b.c[i] - b.e[i]);
      hi[i] = Math.max(hi[i], b.c[i] + b.e[i]);
    }
  const f = (v) => Math.round(v * 1e6) / 1e6,
    off = [f((lo[0] + hi[0]) / 2), f(lo[1]), f((lo[2] + hi[2]) / 2)],
    go = (p) => [p[0] - off[0], p[1] - off[1], p[2] - off[2]];
  return { off, parts: parts.map((o) => (o.rod ? { ...o, rod: o.rod.map(go) } : o.plate ? { ...o, plate: go(o.plate) } : { ...o, block: go(o.block) })) };
};
export const bulkOf = (parts) => parts.reduce((s, o) => s + volumeOf(o), 0);
export const shifted = (p, q, off) => {
  const d = spin(q, off);
  return [p[0] + d[0], p[1] + d[1], p[2] + d[2]];
};
