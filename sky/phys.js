// 물건의 몸. 무게와 모양과 재료만 알고, 이름도 사람도 마을도 모른다.
// 떨어지고 구르고 미끄러지고 부서지고 처지는 것은 따로 정한 일이 아니라, 아래의 셈 하나에서 함께 나온다.
// 셈하는 법: 아주 짧은 사이마다 몸을 옮겨 보고, 서로 파고든 만큼 되밀고, 그만큼 빠르기를 고친다(위치 기반 동역학).
// 천은 알갱이를 실로 이은 것이고, 물건은 굳은 몸에 작은 공 여럿을 붙인 것이다. 같은 입력이면 늘 같은 결과가 나온다
const G = 9.81,
  FR = 60,
  SUB = 8,
  H = 1 / FR / SUB,
  sq = (x) => x * x,
  sqrt = Math.sqrt,
  abs = Math.abs,
  cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const rot = (q, v) => {
  const x = q[0],
    y = q[1],
    z = q[2],
    w = q[3],
    a = 2 * (y * v[2] - z * v[1]),
    b = 2 * (z * v[0] - x * v[2]),
    c = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
};
const back = (q, v) => rot([-q[0], -q[1], -q[2], q[3]], v),
  unit = (q) => {
    const l = 1 / sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
    q[0] *= l;
    q[1] *= l;
    q[2] *= l;
    q[3] *= l;
  };
const spin = (q, w, k) => {
  const x = w[0] * k,
    y = w[1] * k,
    z = w[2] * k,
    [a, b, c, d] = q;
  q[0] += 0.5 * (x * d + y * c - z * b);
  q[1] += 0.5 * (y * d + z * a - x * c);
  q[2] += 0.5 * (z * d + x * b - y * a);
  q[3] += 0.5 * (-x * a - y * b - z * c);
  unit(q);
};
// 모양: 반 크기 셋으로 작은 공들을 붙인다. 둥근 것은 모서리가 없어 구르고, 납작한 것은 눕고, 긴 것은 옆으로 구른다
const FORMS = {
  // 공: 하나면 매끈하게 구른다. 울퉁불퉁한 돌은 어긋난 공 여럿이라 몇 번 구르다 선다
  ball: ([a]) => [[0, 0, 0, a]],
  stone: ([a, b, c]) => {
    const r = Math.min(a, b, c) * 0.72,
      u = a - r,
      v = b - r,
      w = c - r;
    return [
      [u, -v * 0.6, w * 0.5, r],
      [-u, -v * 0.8, w * 0.7, r * 0.96],
      [u * 0.3, -v * 0.7, -w, r],
      [-u * 0.7, v * 0.5, -w * 0.5, r * 0.94],
      [u * 0.6, v, w * 0.1, r * 0.9],
      [-u * 0.1, v * 0.7, w, r * 0.9],
      [0, 0, 0, Math.min(a, c) * 0.8],
    ];
  },
  // 납작한 것. 두툼하면 여덟 모서리로 앉는다
  slab: ([a, b, c]) => {
    if (b > a * 0.45) {
      const r = b * 0.6,
        L = [[0, 0, 0, b]];
      for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) L.push([(a - r) * i, (b - r) * j, (c - r) * k, r]);
      return L;
    }
    const r = Math.min(a, b, c),
      u = a - r,
      w = c - r,
      L = [];
    for (const i of [-1, 0, 1]) for (const k of [-1, 0, 1]) L.push([u * i, 0, w * k, r]);
    return L;
  },
  // 긴 것
  log: ([a, b, c]) => {
    const z = c > a,
      l = z ? c : a,
      n = Math.max(3, Math.min(7, Math.round(l / b))),
      L = [];
    for (let i = 0; i < n; i++) {
      const u = (l - b) * ((2 * i) / (n - 1) - 1);
      L.push(z ? [0, 0, u, b] : [u, 0, 0, b]);
    }
    return L;
  },
  // 바닥이 있고 테가 벌어진 것
  bowl: ([a, b]) => {
    const r = b * 0.42,
      L = [[0, -b + r, 0, r]];
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [0.707, 0.707],
      [-0.707, 0.707],
      [0.707, -0.707],
      [-0.707, -0.707],
    ]) {
      L.push([x * (a - r), b - r, z * (a - r), r]);
    }
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      L.push([x * a * 0.42, -b + r, z * a * 0.42, r]);
    return L;
  },
};
// b: { size [m, m, m] 반 크기, form, w kg, mu 마찰, bounce 튐, crush 이만큼 세게 부딪히면(J) 깨진다, air 바람 받는 넓이(m²) }
export const makeBody = (id, b, at, q = [0, 0, 0, 1], v = [0, 0, 0]) => {
  const a = b.size[0],
    h = b.size[1] ?? a,
    c = b.size[2] ?? h,
    m = Math.max(0.005, b.w),
    S = FORMS[b.form ?? 'slab']([a, h, c]),
    k = b.form === 'ball' ? 0.4 : 0.3,
    I =
      b.form === 'ball'
        ? [k * m * a * a, k * m * a * a, k * m * a * a]
        : [(m / 3) * (h * h + c * c), (m / 3) * (a * a + c * c), (m / 3) * (a * a + h * h)];
  return {
    id,
    p: [...at],
    q: [...q],
    v: [...v],
    w: [0, 0, 0],
    im: 1 / m,
    m,
    iI: I.map((x) => 1 / Math.max(1e-7, x)),
    S,
    R: Math.max(...S.map((s) => sqrt(s[0] * s[0] + s[1] * s[1] + s[2] * s[2]) + s[3])),
    mu: b.mu ?? 0.5,
    e: b.bounce ?? 0.1,
    crush: b.crush ?? b.mash ?? 0,
    air: b.air ?? 0,
    roll: b.roll ?? 0.6,
    still: 0,
    hit: 0,
    box: (b.form ?? 'slab') === 'slab' ? [a, h, c] : null,
  };
};
// 네 귀를 말뚝에 맨 천. nx × nz 알갱이, 두께 없이 무게만 있다. tie 는 매듭이 버티는 힘(N)
export const makeCloth = ({ at, u, v, half, nx = 11, nz = 7, kg = 0.55, slack = 1.012, tie = 22, mu = 0.8, len = 0.02 }) => {
  const n = nx * nz,
    P = new Float64Array(n * 3),
    V = new Float64Array(n * 3),
    O = new Float64Array(n * 3),
    E = [],
    dx = ((2 * half[0]) / (nx - 1)) * slack,
    dz = ((2 * half[1]) / (nz - 1)) * slack;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = half[0] * ((2 * i) / (nx - 1) - 1),
        b = half[1] * ((2 * j) / (nz - 1) - 1),
        k = (j * nx + i) * 3,
        s = 0.06 * (1 - sq(a / half[0])) + 0.04 * (1 - sq(b / half[1]));
      P[k] = at[0] + u[0] * a + v[0] * b;
      P[k + 1] = at[1] - s;
      P[k + 2] = at[2] + u[1] * a + v[1] * b;
    }
  const d = sqrt(dx * dx + dz * dz),
    add = (a, b, l, c) => E.push([a, b, l, c]);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (i < nx - 1) add(k, k + 1, dx, 0);
      if (j < nz - 1) add(k, k + nx, dz, 0);
      if (i < nx - 1 && j < nz - 1) {
        add(k, k + nx + 1, d, 2e-4);
        add(k + 1, k + nx, d, 2e-4);
      }
      if (i < nx - 2) add(k, k + 2, dx * 2, 2e-3);
      if (j < nz - 2) add(k, k + 2 * nx, dz * 2, 2e-3);
    }
  const c = [0, nx - 1, (nz - 1) * nx, n - 1],
    Ei = new Int32Array(E.length * 2),
    El = new Float64Array(E.length),
    Ec = new Float64Array(E.length);
  E.forEach(([a, b, l, k], i) => {
    Ei[i * 2] = a * 3;
    Ei[i * 2 + 1] = b * 3;
    El[i] = l;
    Ec[i] = k;
  });
  return {
    nx,
    nz,
    n,
    P,
    V,
    O,
    Ei,
    El,
    Ec,
    im: n / kg,
    kg,
    mu,
    c,
    tie,
    ties: c.map((k) => ({ k, a: [P[k * 3], at[1], P[k * 3 + 2]], len, on: 1, f: 0, slip: 0 })),
  };
};
// 멈춰 선 것: { p 가운데, h 반 크기, c, s 돌림, mu } 네모 / ground(x, z) 땅의 높이
const SOIL = { g: 1 }; // 땅도 맞는다
export class Phys {
  constructor({ ground = () => 0, boxes = [], cloth = null, wind = null, mud = 0.7, top = 0.12 } = {}) {
    this.top = top;
    this.ground = ground;
    this.boxes = boxes;
    this.cloth = cloth;
    this.wind = wind;
    this.mud = mud;
    this.B = [];
    this.t = 0;
    this.ev = [];
    this.tri = [];
  }
  add(b) {
    b.y0 = b.p[1];
    b.k0 = 0.5 * b.m * dot(b.v, b.v);
    this.B.push(b);
    return b;
  }
  gust() {
    const w = this.wind;
    if (!w) return 0;
    const u = this.t * 0.9 + (w.at ?? 0),
      i = Math.floor(u),
      f = u - i,
      r = (k) => {
        let x = (k * 1103515245 + 12345 + (w.seed ?? 0) * 7919) >>> 0;
        x = ((x ^ (x >>> 13)) * 1274126177) >>> 0;
        return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
      },
      e = f * f * (3 - 2 * f);
    return w.v * (0.55 + 0.75 * (r(i) + (r(i + 1) - r(i)) * e));
  }
  // 1/60 초를 흘린다
  frame() {
    const B = this.B,
      C = this.cloth,
      g = this.gust(),
      d = this.wind?.d ?? [1, 0];
    this.near(C);
    for (const b of B) b.hit = 0;
    for (let s = 0; s < SUB; s++) this.sub(B, C, g, d);
    for (const b of B) {
      const e = dot(b.v, b.v) + sq(b.R) * dot(b.w, b.w);
      b.still = e < 0.0012 ? b.still + 1 : 0;
      if (b.still > 8) {
        b.v[0] *= 0.8;
        b.v[1] *= 0.8;
        b.v[2] *= 0.8;
        b.w[0] *= 0.7;
        b.w[1] *= 0.7;
        b.w[2] *= 0.7;
      }
      if (b.crush && b.hit > b.crush && !b.broken) {
        b.broken = this.t;
        this.ev.push({ t: this.t, s: '깨짐', id: b.id, b, e: b.hit });
      }
    }
    this.t += 1 / FR;
  }
  // 이번 1/60 초 동안 닿을 만한 것만 추린다
  near(C) {
    this.pair = [];
    const B = this.B;
    for (let i = 0; i < B.length; i++)
      for (let j = i + 1; j < B.length; j++) {
        const a = B[i],
          b = B[j],
          r = a.R + b.R + 0.08;
        if (sq(a.p[0] - b.p[0]) + sq(a.p[1] - b.p[1]) + sq(a.p[2] - b.p[2]) < r * r) this.pair.push(a.p[1] > b.p[1] ? [a, b] : [b, a]);
      }
    if (this.pair.length > 1) this.pair.sort((x, y) => x[1].p[1] - y[1].p[1]); // 아래에서 위로 받친다
    this.hitT = [];
    if (!C) return;
    const P = C.P,
      nx = C.nx;
    for (const b of B)
      for (const s of b.S) {
        const r = rot(b.q, s),
          x = b.p[0] + r[0],
          y = b.p[1] + r[1],
          z = b.p[2] + r[2],
          m = s[3] + 0.03 + 0.02 * sqrt(dot(b.v, b.v)),
          L = [];
        for (let j = 0; j < C.nz - 1; j++)
          for (let i = 0; i < nx - 1; i++) {
            const k = (j * nx + i) * 3,
              u = k + 3,
              w = k + nx * 3,
              t = w + 3;
            if (
              Math.min(P[k], P[u], P[w], P[t]) > x + m ||
              Math.max(P[k], P[u], P[w], P[t]) < x - m ||
              Math.min(P[k + 2], P[u + 2], P[w + 2], P[t + 2]) > z + m ||
              Math.max(P[k + 2], P[u + 2], P[w + 2], P[t + 2]) < z - m ||
              Math.min(P[k + 1], P[u + 1], P[w + 1], P[t + 1]) > y + m ||
              Math.max(P[k + 1], P[u + 1], P[w + 1], P[t + 1]) < y - m
            )
              continue;
            L.push(k, w, u, u, w, t);
          }
        if (L.length) this.hitT.push([b, s, L]);
      }
  }
  sub(B, C, g, d) {
    for (const b of B) {
      b.o = [...b.p];
      b.oq = [...b.q];
      b.v[1] -= G * H;
      if (g && b.air) {
        const k0 = cl(0.25 + b.p[1] * 0.85, 0.25, 1),
          rx = k0 * g * d[0] - b.v[0],
          rz = k0 * g * d[1] - b.v[2],
          l = sqrt(rx * rx + rz * rz),
          lift = this.lee(b) ? 0 : 1;
        if (lift) {
          const f = 0.5 * 1.2 * 1.1 * b.air * l * b.im * H;
          b.v[0] += rx * f;
          b.v[2] += rz * f;
          b.v[1] += l * f * 0.35;
        }
      }
    }
    for (const b of B) {
      b.p[0] += b.v[0] * H;
      b.p[1] += b.v[1] * H;
      b.p[2] += b.v[2] * H;
      spin(b.q, b.w, H);
    }
    if (C) this.weave(C, g, d);
    for (const b of B) this.floor(b);
    for (const [a, b] of this.pair) this.bump(a, b);
    if (!C && this.pair.length) {
      for (const b of B) this.floor(b);
      for (let i = this.pair.length - 1; i >= 0; i--) this.bump(...this.pair[i]);
    }
    if (C) for (const [b, s, L] of this.hitT) this.drape(b, s, L, C);
    const iH = 1 / H;
    for (const b of B) {
      if (b.still > 9 && !C && !g) {
        b.p[0] = b.o[0];
        b.p[1] = b.o[1];
        b.p[2] = b.o[2];
        b.q = b.oq;
        b.v[0] = b.v[1] = b.v[2] = b.w[0] = b.w[1] = b.w[2] = 0;
        b.land = 0;
        continue;
      }
      /* 가만히 멎은 것은 문지르는 힘이 붙든다. 무엇이 와서 부딪히면 다시 움직인다 */ const vy = b.v[1];
      b.v[0] = (b.p[0] - b.o[0]) * iH;
      b.v[1] = (b.p[1] - b.o[1]) * iH;
      b.v[2] = (b.p[2] - b.o[2]) * iH;
      const o = b.oq,
        q = b.q,
        x = q[0] * o[3] - q[3] * o[0] - q[1] * o[2] + q[2] * o[1],
        y = q[1] * o[3] - q[3] * o[1] - q[2] * o[0] + q[0] * o[2],
        z = q[2] * o[3] - q[3] * o[2] - q[0] * o[1] + q[1] * o[0],
        w = q[3] * o[3] + q[0] * o[0] + q[1] * o[1] + q[2] * o[2],
        k = (w < 0 ? -2 : 2) * iH;
      b.w[0] = x * k;
      b.w[1] = y * k;
      b.w[2] = z * k;
      if (b.land) {
        const dv = b.v[1] - vy;
        if (vy < -0.35 && dv > 0 && b.e) b.v[1] += -vy * b.e * cl(dv / -vy, 0, 1) * 0.5;
        const j = cl(1 - b.roll * b.land * H * 6, 0, 1);
        b.w[0] *= j;
        b.w[1] *= j;
        b.w[2] *= j;
      }
      b.land = 0;
      const m = 40;
      for (let i = 0; i < 3; i++) {
        b.v[i] = cl(b.v[i], -34, 34);
        b.w[i] = cl(b.w[i], -m, m);
      }
    }
    if (C) {
      const P = C.P,
        V = C.V,
        O = C.O,
        D = this.t < 2.2 || this.wind ? 0.996 : 0.985;
      for (let i = 0; i < C.n * 3; i++) V[i] = cl((P[i] - O[i]) * iH, -9, 9) * D;
    }
  }
  // 모두가 지닌 힘(높이와 빠르기). 서로 닿고 밀어내는 것만으로는 늘지 않는다
  live(still) {
    let e = 0;
    for (const b of this.B) {
      const m = 1 / b.im;
      e += m * G * b.p[1];
      if (still) continue;
      const w = back(b.q, b.w);
      e += 0.5 * (m * dot(b.v, b.v) + (w[0] * w[0]) / b.iI[0] + (w[1] * w[1]) / b.iI[1] + (w[2] * w[2]) / b.iI[2]);
    }
    return e;
  }
  // 위에 무거운 것이 얹혀 있으면 바람이 들치지 못한다
  lee(b) {
    for (const [a, c] of this.pair) {
      const o = a === b ? c : c === b ? a : null;
      if (o && o.p[1] > b.p[1] && o.m > 0.2 && sq(o.p[0] - b.p[0]) + sq(o.p[2] - b.p[2]) < sq(b.R)) return true;
    }
    return false;
  }
  // 한 점 r(몸에서 잰 자리)을 n 쪽으로 d 만큼 밀 때 드는 값
  gain(b, r, n) {
    const c = back(b.q, cross(r, n));
    return b.im + c[0] * c[0] * b.iI[0] + c[1] * c[1] * b.iI[1] + c[2] * c[2] * b.iI[2];
  }
  push(b, r, n, l) {
    b.p[0] += n[0] * l * b.im;
    b.p[1] += n[1] * l * b.im;
    b.p[2] += n[2] * l * b.im;
    const c = back(b.q, cross(r, n)),
      w = rot(b.q, [c[0] * b.iI[0], c[1] * b.iI[1], c[2] * b.iI[2]]);
    spin(b.q, w, l);
  }
  // 처음부터 파묻혀 있던 만큼은 자리만 옮긴다. 옮긴 것은 빠르기가 되지 않는다
  ease(b, r, n, l) {
    this.push(b, r, n, l);
    b.o[0] += n[0] * l * b.im;
    b.o[1] += n[1] * l * b.im;
    b.o[2] += n[2] * l * b.im;
    const c = back(b.q, cross(r, n)),
      w = rot(b.q, [c[0] * b.iI[0], c[1] * b.iI[1], c[2] * b.iI[2]]);
    if (b.oq === b.q) b.oq = [...b.q];
    spin(b.oq, w, l);
  }
  // 닿은 점이 방금 전에서 얼마나 밀렸나
  slid(b, r) {
    const l = back(b.q, r),
      o = rot(b.oq, l);
    return [b.p[0] + r[0] - b.o[0] - o[0], b.p[1] + r[1] - b.o[1] - o[1], b.p[2] + r[2] - b.o[2] - o[2]];
  }
  // 멈춰 선 것에 닿았다: 파고든 만큼 되밀고, 문지르는 힘은 누르는 힘의 mu 배를 넘지 못한다
  fixed(b, r, n, d, mu) {
    const w = this.gain(b, r, n),
      vn = dot(b.v, n) + dot(cross(b.w, r), n),
      l = Math.min(d, Math.max(0, -vn) * H * 1.02) / w,
      sunk = Math.min(d, 0.0015 + Math.max(0, -vn) * H * 1.5) / w - l;
    /* 처음부터 파묻혀 있던 것은 튀어 오르지 않고 천천히 밀려 나온다 */ if (vn < -0.25) b.hit = Math.max(b.hit, (0.5 * vn * vn) / w);
    this.push(b, r, n, l);
    if (sunk > 0) this.ease(b, r, n, sunk);
    const s = this.slid(b, r),
      k = dot(s, n),
      t = [s[0] - n[0] * k, s[1] - n[1] * k, s[2] - n[2] * k],
      tl = sqrt(dot(t, t));
    if (tl > 1e-9) {
      t[0] /= tl;
      t[1] /= tl;
      t[2] /= tl;
      const m = Math.min(tl / this.gain(b, r, t), mu * l);
      this.push(b, r, t, -m);
    }
    b.land = 1;
  }
  // 사람의 몸에 닿았다: 부위마다 가장 세게 부딪힌 한 번을 적는다
  felt(o, b, r, n, a) {
    const vn = dot(b.v, n) + dot(cross(b.w, r), n);
    if (vn > -0.25) return;
    /* 떨어진 높이만큼보다 세게 때릴 수는 없다 */ const e = Math.min(
        (0.5 * vn * vn) / this.gain(b, r, n),
        b.m * G * Math.max(0, b.y0 - b.p[1]) + b.k0,
      ),
      L = (this.hits ??= []),
      M = (this.hm ??= new Map()),
      K = (this.hk ??= new Map());
    let k = K.get(o);
    if (k === undefined) K.set(o, (k = `${o.who}|${o.part}|${o.k}|${o.g}`));
    let N = M.get(b);
    if (!N) M.set(b, (N = new Map()));
    const h = N.get(k);
    if (h && e <= h.e) return;
    const i = h ? h.i : this.B.indexOf(b),
      z = o.k || o.g ? { ...(o.k ? { k: o.k } : { g: 1 }), n: n.slice(), p: [b.p[0] + r[0], b.p[1] + r[1], b.p[2] + r[2]] } : {};
    if (h) Object.assign(h, { e, a }, z);
    else {
      const q = { who: o.who, part: o.part, i, e, a, ...z };
      L.push(q);
      N.set(k, q);
    }
  }
  // 이 물건에 닿을 수 있는 상자만 먼저 고른다. 답은 같다
  hem(b) {
    const X = this.boxes;
    if (this.hemOf !== X || this.hemN !== X.length) {
      this.hemOf = X;
      this.hemN = X.length;
      this.hemR = X.map((o) => sqrt(dot(o.h, o.h)));
    }
    if (X.length < 4) return X;
    const r = (this.reach ??= new Map());
    let m = r.get(b);
    if (m === undefined) {
      m = 0;
      for (const s of b.S) m = Math.max(m, sqrt(s[0] * s[0] + s[1] * s[1] + s[2] * s[2]) + s[3]);
      r.set(b, (m += 0.08));
    }
    const L = [];
    for (let i = 0; i < X.length; i++) {
      const p = X[i].p,
        dx = p[0] - b.p[0],
        dy = p[1] - b.p[1],
        dz = p[2] - b.p[2],
        k = this.hemR[i] + m;
      if (dx * dx + dy * dy + dz * dz <= k * k) L.push(X[i]);
    }
    return L;
  }
  floor(b) {
    const gr = this.ground,
      near = this.hem(b);
    for (const s of b.S) {
      const r = rot(b.q, s),
        x = b.p[0] + r[0],
        y = b.p[1] + r[1],
        z = b.p[2] + r[2],
        R = s[3];
      if (y - R < this.top) {
        const h = gr(x, z);
        if (y - R < h) {
          const e = 0.04,
            n = [(gr(x - e, z) - gr(x + e, z)) / (2 * e), 1, (gr(x, z - e) - gr(x, z + e)) / (2 * e)],
            l = 1 / sqrt(dot(n, n));
          n[0] *= l;
          n[1] *= l;
          n[2] *= l;
          const d = (h - (y - R)) * n[1];
          if (d > 0) this.felt(SOIL, b, [r[0] - n[0] * R, r[1] - n[1] * R, r[2] - n[2] * R], n, 0);
          if (d > 0) this.fixed(b, [r[0] - n[0] * R, r[1] - n[1] * R, r[2] - n[2] * R], n, d, sqrt(this.mud * b.mu));
        }
      }
      for (const o of near) {
        const dx = x - o.p[0],
          dz = z - o.p[2],
          a = dx * o.c - dz * o.s,
          c = dx * o.s + dz * o.c,
          y2 = y - o.p[1];
        if (abs(a) > o.h[0] + R || abs(c) > o.h[2] + R || abs(y2) > o.h[1] + R) continue;
        const q = [cl(a, -o.h[0], o.h[0]), cl(y2, -o.h[1], o.h[1]), cl(c, -o.h[2], o.h[2])],
          e = [a - q[0], y2 - q[1], c - q[2]],
          l2 = dot(e, e);
        let n, d;
        if (l2 > 1e-12) {
          if (l2 > R * R) continue;
          const l = sqrt(l2);
          n = [e[0] / l, e[1] / l, e[2] / l];
          d = R - l;
        } else {
          const i = [o.h[0] - abs(a), o.h[1] - abs(y2), o.h[2] - abs(c)],
            k = i[1] <= i[0] + 0.05 && i[1] <= i[2] + 0.05 ? 1 : i[0] < i[2] ? 0 : 2;
          n = [0, 0, 0];
          n[k] = [a, y2, c][k] < 0 ? -1 : 1;
          d = i[k] + R;
        }
        const N = [n[0] * o.c + n[2] * o.s, n[1], -n[0] * o.s + n[2] * o.c];
        if (o.who || o.g) this.felt(o, b, [r[0] - N[0] * R, r[1] - N[1] * R, r[2] - N[2] * R], N, a);
        this.fixed(b, [r[0] - N[0] * R, r[1] - N[1] * R, r[2] - N[2] * R], N, Math.min(d, 0.02), sqrt((o.mu ?? 0.6) * b.mu));
      }
    }
  }
  // 공 하나하나가 상대의 어디에 닿았나. 판판한 것은 판으로, 나머지는 공으로 본다
  bump(a, b) {
    this.meet(a, b);
    if (a.box) this.meet(b, a, 1);
  }
  meet(a, b, only) {
    for (const s of a.S) {
      const r = rot(a.q, s),
        x = a.p[0] + r[0],
        y = a.p[1] + r[1],
        z = a.p[2] + r[2];
      if (sq(x - b.p[0]) + sq(y - b.p[1]) + sq(z - b.p[2]) > sq(b.R + s[3] + 0.02)) continue;
      if (b.box) {
        const c = back(b.q, [x - b.p[0], y - b.p[1], z - b.p[2]]),
          h = b.box,
          q = [cl(c[0], -h[0], h[0]), cl(c[1], -h[1], h[1]), cl(c[2], -h[2], h[2])],
          e = [c[0] - q[0], c[1] - q[1], c[2] - q[2]],
          l2 = dot(e, e);
        let n, d;
        if (l2 > 1e-12) {
          if (l2 >= s[3] * s[3]) continue;
          const l = sqrt(l2);
          n = [e[0] / l, e[1] / l, e[2] / l];
          d = s[3] - l;
        } else {
          const i = [h[0] - abs(c[0]), h[1] - abs(c[1]), h[2] - abs(c[2])],
            k = i[1] <= i[0] + 0.02 && i[1] <= i[2] + 0.02 ? 1 : i[0] < i[2] ? 0 : 2;
          n = [0, 0, 0];
          n[k] = c[k] < 0 ? -1 : 1;
          d = i[k] + s[3];
        }
        n = rot(b.q, n);
        this.touch(a, [r[0] - n[0] * s[3], r[1] - n[1] * s[3], r[2] - n[2] * s[3]], b, rot(b.q, q), n, Math.min(d, 0.03));
        continue;
      }
      if (only) continue;
      const v = back(b.q, [x - b.p[0], y - b.p[1], z - b.p[2]]);
      for (const k of b.S) {
        const a0 = v[0] - k[0],
          a1 = v[1] - k[1],
          a2 = v[2] - k[2];
        if (a0 * a0 + a1 * a1 + a2 * a2 > sq(s[3] + k[3]) + 1e-6) continue;
        const u = rot(b.q, k),
          n = [x - b.p[0] - u[0], y - b.p[1] - u[1], z - b.p[2] - u[2]],
          l2 = dot(n, n),
          R = s[3] + k[3];
        if (l2 >= R * R || l2 < 1e-12) continue;
        const l = sqrt(l2);
        n[0] /= l;
        n[1] /= l;
        n[2] /= l;
        this.touch(
          a,
          [r[0] - n[0] * s[3], r[1] - n[1] * s[3], r[2] - n[2] * s[3]],
          b,
          [u[0] + n[0] * k[3], u[1] + n[1] * k[3], u[2] + n[2] * k[3]],
          n,
          R - l,
        );
      }
    }
  }
  touch(a, ra, b, rb, n, d) {
    const wa = this.gain(a, ra, n),
      wb = this.gain(b, rb, n),
      va = cross(a.w, ra),
      vb = cross(b.w, rb),
      vn = (a.v[0] + va[0] - b.v[0] - vb[0]) * n[0] + (a.v[1] + va[1] - b.v[1] - vb[1]) * n[1] + (a.v[2] + va[2] - b.v[2] - vb[2]) * n[2],
      L = Math.min(d, Math.max(0, -vn) * H * 1.02) / (wa + wb),
      sunk = Math.min(d, 0.0015 + Math.max(0, -vn) * H * 1.5) / (wa + wb) - L;
    if (vn < -0.12 && !(a.still > 9 && b.still > 9)) a.still = b.still = 0;
    if (vn < -0.25) {
      const e = (0.5 * vn * vn) / (wa + wb);
      a.hit = Math.max(a.hit, e);
      b.hit = Math.max(b.hit, e);
    }
    this.push(a, ra, n, L);
    this.push(b, rb, n, -L);
    if (sunk > 0) {
      this.ease(a, ra, n, sunk);
      this.ease(b, rb, n, -sunk);
    }
    const sa = this.slid(a, ra),
      sb = this.slid(b, rb),
      t = [sa[0] - sb[0], sa[1] - sb[1], sa[2] - sb[2]],
      c = dot(t, n);
    t[0] -= n[0] * c;
    t[1] -= n[1] * c;
    t[2] -= n[2] * c;
    const tl = sqrt(dot(t, t));
    if (tl > 1e-9) {
      t[0] /= tl;
      t[1] /= tl;
      t[2] /= tl;
      const m = Math.min(tl / (this.gain(a, ra, t) + this.gain(b, rb, t)), sqrt(a.mu * b.mu) * L);
      this.push(a, ra, t, -m);
      this.push(b, rb, t, m);
    }
    a.land = b.land = 0.6;
  }
  // 천: 실은 늘어나지 않고, 매듭은 버틸 만큼만 버틴다. 넘으면 고리가 말뚝을 타고 미끄러지다 빠진다
  weave(C, g, d) {
    const { P, V, O, nx, nz } = C,
      iH2 = 1 / (H * H);
    for (let i = 0; i < C.n; i++) {
      const o = i * 3;
      let ax = 0,
        ay = -G,
        az = 0;
      if (g) {
        const f = (0.16 * g * g * C.im) / C.n,
          k = ((i % nx) * 7 + Math.floor(i / nx) * 5 + Math.floor(this.t * 11)) % 9;
        ax = d[0] * f * 0.22;
        az = d[1] * f * 0.22;
        ay += f * (0.1 + 0.05 * (k - 4));
      }
      V[o] += ax * H;
      V[o + 1] += ay * H;
      V[o + 2] += az * H;
      O[o] = P[o];
      O[o + 1] = P[o + 1];
      O[o + 2] = P[o + 2];
      P[o] += V[o] * H;
      P[o + 1] += V[o + 1] * H;
      P[o + 2] += V[o + 2] * H;
    }
    const w = C.im,
      { Ei, El, Ec } = C,
      N = El.length,
      one = (e) => {
        const i = Ei[e * 2],
          j = Ei[e * 2 + 1],
          x = P[i] - P[j],
          y = P[i + 1] - P[j + 1],
          z = P[i + 2] - P[j + 2],
          L2 = x * x + y * y + z * z,
          l = El[e],
          c = Ec[e];
        if (L2 < 1e-16 || (c === 0 && L2 < l * l)) return;
        const L = sqrt(L2),
          k = (((L - l) / (2 * w + c * iH2)) * w) / L;
        P[i] -= x * k;
        P[i + 1] -= y * k;
        P[i + 2] -= z * k;
        P[j] += x * k;
        P[j + 1] += y * k;
        P[j + 2] += z * k;
      };
    for (let e = 0; e < N; e++) one(e);
    for (let e = N - 1; e >= 0; e--) one(e);
    for (let e = 0; e < N; e++) if (Ec[e] === 0) one(e);
    for (const T of C.ties) {
      if (!T.on) continue;
      const o = T.k * 3,
        x = P[o] - T.a[0],
        y = P[o + 1] - T.a[1],
        z = P[o + 2] - T.a[2],
        L = sqrt(x * x + y * y + z * z),
        l = T.len + T.slip;
      if (L > l) {
        const k = (L - l) / L;
        P[o] -= x * k;
        P[o + 1] -= y * k;
        P[o + 2] -= z * k;
        T.f += (((L - l) / w) * iH2 - T.f) * 0.006;
      } else T.f += (0 - T.f) * 0.006;
      if (T.f > C.tie) {
        T.slip += (T.f / C.tie - 1) * 0.1 * H + 0.02 * H;
        if (T.slip > 0.12) {
          T.on = 0;
          T.f = 0;
          this.ev.push({ t: this.t, s: '풀림', k: C.ties.indexOf(T) });
        }
      }
    }
    const gr = this.ground;
    for (let i = 0; i < C.n; i++) {
      const o = i * 3;
      if (P[o + 1] > this.top) continue;
      const h = gr(P[o], P[o + 2]) + 0.012;
      if (P[o + 1] < h) {
        P[o + 1] = h;
        P[o] = O[o] + (P[o] - O[o]) * 0.25;
        P[o + 2] = O[o + 2] + (P[o + 2] - O[o + 2]) * 0.25;
      }
    }
    void nz;
  }
  // 물건과 천이 닿았다: 세모 하나하나에 가까운 점을 찾아 서로 민다
  drape(b, s, L, C) {
    const P = C.P,
      O = C.O,
      w = C.im,
      TH = 0.012;
    {
      const r = rot(b.q, s),
        c = [b.p[0] + r[0], b.p[1] + r[1], b.p[2] + r[2]],
        R = s[3] + TH;
      for (let i = 0; i < L.length; i += 3) {
        const a = L[i],
          e = L[i + 1],
          f = L[i + 2];
        if (P[a + 1] < c[1] - R && P[e + 1] < c[1] - R && P[f + 1] < c[1] - R) continue;
        const B = bary(c, P, a, e, f),
          x = P[a] * B[0] + P[e] * B[1] + P[f] * B[2],
          y = P[a + 1] * B[0] + P[e + 1] * B[1] + P[f + 1] * B[2],
          z = P[a + 2] * B[0] + P[e + 2] * B[1] + P[f + 2] * B[2];
        let n = [c[0] - x, c[1] - y, c[2] - z];
        const l2 = dot(n, n);
        if (l2 >= R * R || l2 < 1e-12) continue;
        const l = sqrt(l2),
          d = R - l;
        n = [n[0] / l, n[1] / l, n[2] / l];
        const rb = [r[0] - n[0] * s[3], r[1] - n[1] * s[3], r[2] - n[2] * s[3]],
          wb = this.gain(b, rb, n),
          wc = w * (B[0] * B[0] + B[1] * B[1] + B[2] * B[2]),
          K = d / (wb + wc);
        this.push(b, rb, n, K);
        const mv = (o, g, D, v) => {
          P[o] -= D[0] * v * g * w;
          P[o + 1] -= D[1] * v * g * w;
          P[o + 2] -= D[2] * v * g * w;
        };
        mv(a, B[0], n, K);
        mv(e, B[1], n, K);
        mv(f, B[2], n, K);
        const sb = this.slid(b, rb),
          g = (o, i2) => P[o + i2] - O[o + i2],
          t = [0, 1, 2].map((i2) => sb[i2] - g(a, i2) * B[0] - g(e, i2) * B[1] - g(f, i2) * B[2]),
          q = dot(t, n);
        t[0] -= n[0] * q;
        t[1] -= n[1] * q;
        t[2] -= n[2] * q;
        const tl = sqrt(dot(t, t));
        if (tl > 1e-9) {
          t[0] /= tl;
          t[1] /= tl;
          t[2] /= tl;
          const m = Math.min(tl / (this.gain(b, rb, t) + wc), sqrt(C.mu * b.mu) * K);
          this.push(b, rb, t, -m);
          mv(a, B[0], t, -m);
          mv(e, B[1], t, -m);
          mv(f, B[2], t, -m);
        }
        b.land = Math.max(b.land ?? 0, 1);
        c[0] = b.p[0] + r[0];
        c[1] = b.p[1] + r[1];
        c[2] = b.p[2] + r[2];
      }
    }
  }
  get quiet() {
    if (this.cloth) for (const T of this.cloth.ties) if (T.on && T.f > this.cloth.tie * 0.98) return false;
    return this.B.every((b) => b.still > 12);
  }
  // 다 가라앉을 때까지. sec 를 넘기면 거기서 멈춘다
  settle(sec = 5, least = 0.3) {
    const T = this.t + sec,
      t0 = this.t + least;
    while (this.t < T && !(this.t >= t0 && this.quiet)) this.frame();
    return this;
  }
}
// 세모에서 점 c 에 가장 가까운 자리의 몫
function bary(c, P, a, e, f) {
  const ax = P[a],
    ay = P[a + 1],
    az = P[a + 2],
    ux = P[e] - ax,
    uy = P[e + 1] - ay,
    uz = P[e + 2] - az,
    vx = P[f] - ax,
    vy = P[f + 1] - ay,
    vz = P[f + 2] - az,
    wx = c[0] - ax,
    wy = c[1] - ay,
    wz = c[2] - az,
    d1 = ux * wx + uy * wy + uz * wz,
    d2 = vx * wx + vy * wy + vz * wz;
  if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
  const uu = ux * ux + uy * uy + uz * uz,
    vv = vx * vx + vy * vy + vz * vz,
    uv = ux * vx + uy * vy + uz * vz,
    d3 = d1 - uu,
    d4 = d2 - uv;
  if (d3 >= 0 && d4 <= d3) return [0, 1, 0];
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const t = d1 / (d1 - d3);
    return [1 - t, t, 0];
  }
  const d5 = d1 - uv,
    d6 = d2 - vv;
  if (d6 >= 0 && d5 <= d6) return [0, 0, 1];
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const t = d2 / (d2 - d6);
    return [1 - t, 0, t];
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const t = (d4 - d3) / (d4 - d3 + (d5 - d6));
    return [0, 1 - t, t];
  }
  const k = 1 / (va + vb + vc);
  return [1 - (vb + vc) * k, vb * k, vc * k];
}
