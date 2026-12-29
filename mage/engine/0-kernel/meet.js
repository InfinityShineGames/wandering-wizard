// 같은 초에 걷는 몸들이 어디까지 가나. 모두의 걸음을 함께 놓고, 가장 먼저 닿는 짝이나 벽까지만 모두 옮긴 뒤 닿은 면을 따라 미끄러진다
// 몸 하나는 { p [x, z], d 이 초에 가려는 만큼 [x, z], r 반지름, y 딛고 선 높이 }. 차례를 바꿔 넣어도 답이 같다. 밀어내지는 않는다: 미는 것은 힘이다
const sqrt = Math.sqrt,
  EPS = 1e-6,
  /* 높이가 이만큼 다르면 스치지 않는다(m). 다리 위와 밑. 선 몸의 가슴쯤. 잠정 */ APART = 1.4;
// 두 몸이 닿는 때(0 ~ 남은 몫). 안 닿으면 끝없음
const when = (a, b, left) => {
  if (Math.abs((a.y ?? 0) - (b.y ?? 0)) > APART) return Infinity;
  const x = b.p[0] - a.p[0],
    z = b.p[1] - a.p[1],
    vx = b.v[0] - a.v[0],
    vz = b.v[1] - a.v[1],
    R = a.r + b.r,
    c = x * x + z * z - R * R,
    k = x * vx + z * vz;
  if (k >= -1e-12) return Infinity;
  if (c <= EPS) return 0;
  const A = vx * vx + vz * vz,
    D = k * k - A * c;
  if (D < 0) return Infinity;
  const t = (-k - sqrt(D)) / A;
  return t <= left ? t : Infinity;
};
// 가려던 v 에 가장 가까우면서 모든 쪽 u 로 most 만큼만 다가가는 걸음. L [[u, most], …]. 넣은 차례와 상관없다
const bend = (v, L) => {
  const ok = (w) => L.every(([u, m]) => w[0] * u[0] + w[1] * u[1] <= m + 1e-9);
  if (ok(v)) return v;
  let b = [0, 0],
    bd = Infinity;
  const near = (w) => {
    if (!ok(w)) return;
    const d = (w[0] - v[0]) * (w[0] - v[0]) + (w[1] - v[1]) * (w[1] - v[1]);
    /* 똑같이 가까운 둘이면 오른쪽으로 */ if (d < bd - 1e-12 || (d < bd + 1e-12 && w[0] * v[1] - w[1] * v[0] > b[0] * v[1] - b[1] * v[0])) {
      bd = d;
      b = w;
    }
  };
  L.forEach(([u, m], i) => {
    const k = v[0] * u[0] + v[1] * u[1];
    if (k > m) near([v[0] - u[0] * (k - m), v[1] - u[1] * (k - m)]);
    for (let j = i + 1; j < L.length; j++) {
      const [w, n] = L[j],
        D = u[0] * w[1] - u[1] * w[0];
      if (Math.abs(D) > 1e-6) near([(m * w[1] - n * u[1]) / D, (n * u[0] - m * w[0]) / D]);
    }
  });
  return b;
};
// along(a, b, y, i): i째 몸이 높이 y 에서 a 에서 b 로 가면 { f 벽과 땅 때문에 갈 수 있는 몫 0 ~ 1, y 닿은 데의 높이 }
export function meet(L, along = (a, b, y) => ({ f: 1, y })) {
  const B = L.map((o) => ({ p: [...o.p], v: [...o.d], r: o.r, y: o.y ?? 0, met: new Set() }));
  let left = 1;
  for (let n = 0; n < 12 + 6 * B.length && left > EPS; n++) {
    let t = left;
    const P = [],
      walls = [],
      first = (s, f) => {
        if (s > t + EPS) return;
        if (s < t - EPS) {
          t = s;
          P.length = 0;
          walls.length = 0;
        }
        f();
      };
    B.forEach((b, i) => {
      if (!b.v[0] && !b.v[1]) return;
      const q = [b.p[0] + b.v[0] * left, b.p[1] + b.v[1] * left],
        { f } = along(b.p, q, b.y, i);
      if (f < 1 - 1e-9) first(f * left, () => walls.push(i));
    });
    for (let i = 0; i < B.length; i++)
      for (let j = i + 1; j < B.length; j++) {
        const s = when(B[i], B[j], left);
        if (s <= left) first(s, () => P.push([i, j]));
      }
    if (t > 0)
      B.forEach((b, i) => {
        if (!b.v[0] && !b.v[1]) return;
        const q = [b.p[0] + b.v[0] * t, b.p[1] + b.v[1] * t];
        b.y = along(b.p, q, b.y, i).y;
        b.p = q;
      });
    left -= t;
    if (!P.length && !walls.length) break;
    for (const i of walls) {
      B[i].v = [0, 0];
      B[i].wall = 1;
    }
    /* 닿은 짝마다 서로에게 다가가는 몫을 없앤다. 앞서 가는 몸을 따라잡았으면 그 빠르기까지만 */ const cut = B.map(() => []);
    for (const [i, j] of P) {
      const a = B[i],
        b = B[j],
        x = b.p[0] - a.p[0],
        z = b.p[1] - a.p[1],
        d = sqrt(x * x + z * z) || 1,
        u = [x / d, z / d],
        va = a.v[0] * u[0] + a.v[1] * u[1],
        vb = b.v[0] * u[0] + b.v[1] * u[1];
      a.met.add(j);
      b.met.add(i);
      if (va <= vb) continue;
      const na = va > 0 && vb < 0 ? 0 : va > 0 ? vb : va,
        nb = va > 0 && vb < 0 ? 0 : va > 0 ? vb : va;
      cut[i].push([u, na]);
      cut[j].push([[-u[0], -u[1]], -nb]);
    }
    /* 벌써 닿아 있는 다른 짝도 함께 지킨다: 하나를 피하다 다른 하나로 파고들지 않는다 */ for (let i = 0; i < B.length; i++)
      if (cut[i].length) {
        for (const j of B[i].met) {
          const x = B[j].p[0] - B[i].p[0],
            z = B[j].p[1] - B[i].p[1],
            d = sqrt(x * x + z * z) || 1;
          if (d < B[i].r + B[j].r + 1e-4 && !P.some(([a, b]) => (a === i && b === j) || (a === j && b === i))) cut[i].push([[x / d, z / d], Math.max(0, (B[j].v[0] * x + B[j].v[1] * z) / d)]);
        }
      }
    const V = B.map((b, i) => (cut[i].length ? bend(b.v, cut[i]) : b.v));
    B.forEach((b, i) => (b.v = V[i]));
  }
  return B.map((b) => ({ p: b.p, y: b.y, met: [...b.met].sort((x, y) => x - y), wall: !!b.wall }));
}
// 두 몸이 지금 걸음대로면 몇 초 뒤에 닿나. within 초 안에 안 닿으면 null. v 는 m/s
export const soon = (a, b, within) => {
  const t = when(a, b, within);
  return t > within ? null : t;
};
// 위아래까지 보면 몇 초 뒤에 닿나. 옆으로 겹쳐 있는 동안과 위아래로 겹쳐 있는 동안이 만나는 첫 때다. span [밑, 위], v [x, y, z]. 멀어지는 것과 스쳐 지나는 것은 null
export const strikes = (a, b, within) => {
  const x = b.p[0] - a.p[0],
    z = b.p[1] - a.p[1],
    [vx, vy, vz] = b.v.map((v, i) => v - a.v[i]),
    R = a.r + b.r,
    A = vx * vx + vz * vz,
    k = x * vx + z * vz,
    c = x * x + z * z - R * R,
    D = k * k - A * c,
    /* 두 끝이 lo 에서 hi 로 가는 줄이 0 을 지나는 동안 */ side = A < 1e-12 ? (c <= EPS ? [-Infinity, Infinity] : null) : D < 0 ? null : [(-k - sqrt(D)) / A, (-k + sqrt(D)) / A],
    lo = a.span[0] - b.span[1],
    hi = a.span[1] - b.span[0],
    up = Math.abs(vy) < 1e-6 ? (lo <= EPS && hi >= -EPS ? [-Infinity, Infinity] : null) : [Math.min(lo / vy, hi / vy), Math.max(lo / vy, hi / vy)];
  if (!side || !up) return null;
  const from = Math.max(side[0], up[0]),
    to = Math.min(side[1], up[1]);
  /* 벌써 닿아 있으면, 다가드는 쪽일 때만 */ if (from <= 0) return to > 0 && k < -1e-12 ? 0 : null;
  return from <= to && from <= within ? from : null;
};
