// 막는 것과 덮은 것. 안과 밖은 이름이 아니다: 두 점 사이에 선 벽이 몇 겹인가, 바로 위에 덮은 것이 있나, 둘레가 얼마나 막혔나
// 집 벽도 신전 돌벽도 사람이 두른 억새도 같은 조각이다. 조각이 쓰러지면 막던 것이 없어진다
import { sq } from './solid.js';
import { KIND } from './stuff.js';
import { JOIN } from './land.js';
const abs = Math.abs,
  sqrt = Math.sqrt,
  RAY = [
    [1, 0],
    [0.7071, 0.7071],
    [0, 1],
    [-0.7071, 0.7071],
    [-1, 0],
    [-0.7071, -0.7071],
    [0, -1],
    [0.7071, -0.7071],
  ];
const crossed = (P, ax, az, bx, bz) => {
  const ex = P.x1 - P.x0,
    ez = P.z1 - P.z0,
    dx = bx - ax,
    dz = bz - az,
    d = dx * ez - dz * ex;
  if (abs(d) < 1e-9) return -1;
  const t = ((P.x0 - ax) * ez - (P.z0 - az) * ex) / d,
    u = ((P.x0 - ax) * dz - (P.z0 - az) * dx) / d;
  return t > 0.001 && t < 0.999 && u >= 0 && u <= 1 ? t : -1;
};
let WHO = null,
  VER = -1,
  G = [],
  L2 = [],
  MC = new Map(),
  MN = new Map();
export const Shelter = {
  // 지금 선 벽과 덮은 것을 무리마다 모은다. 무엇이 서거나 쓰러질 때만 다시 센다
  shells() {
    const v = this.fv ?? 0;
    if (WHO === this && VER === v) return G;
    WHO = this;
    VER = v;
    G = [];
    L2 = [];
    MC = new Map();
    MN = new Map();
    for (const f of this.joined()) {
      const W = [],
        C = [];
      f.parts.forEach((q, i) => {
        if (!q.up) return;
        if (q.wall) {
          const k = q.wide,
            n = q.wall;
          W.push({ x0: q.a[0] + n[2] * k, z0: q.a[2] - n[0] * k, x1: q.a[0] - n[2] * k, z1: q.a[2] + n[0] * k, y0: q.a[1], y1: q.b[1], th: q.th, i });
        } else if (q.side && !q.leaf) {
          const K = KIND(q.x),
            s = q.side === 1;
          W.push({
            x0: q.p[0] - (s ? K.a : 0),
            z0: q.p[2] - (s ? 0 : K.a),
            x1: q.p[0] + (s ? K.a : 0),
            z1: q.p[2] + (s ? 0 : K.a),
            y0: q.p[1] - K.b,
            y1: q.p[1] + K.b,
            th: K.th,
            i,
          });
        } else if (q.sheet && !q.bed && !q.leaf && (q.patch || q.lid || f.over || f.rest)) {
          const dx = q.b[0] - q.a[0],
            dz = q.b[2] - q.a[2],
            n = sqrt(dx * dx + dz * dz) || 1,
            K = q.wide ? null : KIND(q.x);
          C.push({
            x: (q.a[0] + q.b[0]) / 2,
            z: (q.a[2] + q.b[2]) / 2,
            u: [dx / n, dz / n],
            l: n / 2 + (K ? 0.03 : 0.1),
            w: K ? K.a + 0.04 : q.wide + 0.3,
            v: q.patch || q.lid || f.tilt >= JOIN.mat.sheds ? 1 : 0.4,
            i,
          });
        }
      });
      if (!W.length && !C.length) continue;
      let R = 0;
      const c = f.g ? [f.g.cx, f.g.cz] : W[0] ? [W[0].x0, W[0].z0] : [C[0].x, C[0].z];
      for (const p of W) R = Math.max(R, sq(p.x0 - c[0]) + sq(p.z0 - c[1]), sq(p.x1 - c[0]) + sq(p.z1 - c[1]));
      for (const p of C) R = Math.max(R, sq(sqrt(sq(p.x - c[0]) + sq(p.z - c[1])) + p.l + p.w));
      G.push({ f, W, C, c, R: sqrt(R) + 0.1 });
    }
    L2 = G.filter((g) => g.W.length);
    return G;
  },
  // 길에 알릴 벽: 바닥까지 내려온 것만
  panes() {
    this.shells();
    return L2.flatMap((g) => g.W.filter((p) => p.y0 < this.soilY(p.x0, p.z0) + 0.5).map((p) => [p.x0, p.z0, p.x1, p.z1, p.th]));
  },
  // 두 점 사이의 벽을 하나씩
  *between(ax, az, bx, bz, y = 1.1, yb = y) {
    this.shells();
    const dx = bx - ax,
      dz = bz - az,
      n = dx * dx + dz * dz || 1e-9;
    for (const g of L2) {
      const t = Math.max(0, Math.min(1, ((g.c[0] - ax) * dx + (g.c[1] - az) * dz) / n));
      if (sq(ax + dx * t - g.c[0]) + sq(az + dz * t - g.c[1]) > g.R * g.R) continue;
      for (const p of g.W) {
        const s = crossed(p, ax, az, bx, bz),
          h = y + (yb - y) * s;
        if (s >= 0 && p.y0 < h && p.y1 > h) yield { g, p, s };
      }
    }
  },
  split(ax, az, bx, bz, y, yb) {
    let n = 0;
    for (const o of this.between(ax, az, bx, bz, y, yb)) {
      void o;
      n++;
    }
    return n;
  },
  // 두 사람 사이가 트였나
  open(a, b) {
    for (const o of this.between(a.x, a.z, b.x, b.z)) {
      void o;
      return false;
    }
    return true;
  },
  // 바로 위에 덮은 것. 1 비가 들지 않는다, 0.4 스며서 떨어진다, 0 하늘이다
  lidAt(x, z) {
    this.shells();
    const k = x + ' ' + z;
    let r = MC.get(k);
    if (r !== undefined) return r;
    r = null;
    for (const g of G) {
      if (!g.C.length || sq(x - g.c[0]) + sq(z - g.c[1]) > g.R * g.R) continue;
      for (const p of g.C) {
        const dx = x - p.x,
          dz = z - p.z;
        if (abs(dx * p.u[0] + dz * p.u[1]) < p.l && abs(dx * p.u[1] - dz * p.u[0]) < p.w && (!r || p.v > r.v)) r = { v: p.v, f: g.f, i: p.i };
      }
    }
    if (MC.size > 20000) MC.clear();
    MC.set(k, r);
    return r;
  },
  over(x, z) {
    return this.lidAt(x, z)?.v ?? 0;
  },
  // 둘레 여덟 쪽 가운데 몇 쪽이 막혔나, 그리고 가장 많이 막은 무리
  ring(x, z) {
    this.shells();
    const k = x + ' ' + z;
    /* 칸으로 뭉뚱그려 외우면 먼저 밟은 사람의 자리가 남의 답이 된다 */ let r = MN.get(k);
    if (r) return r;
    const N = new Map();
    let n = 0;
    if (L2.some((g) => sq(x - g.c[0]) + sq(z - g.c[1]) < g.R * g.R))
      for (const [a, b] of RAY) {
        let s0 = 9,
          f = null;
        for (const o of this.between(x, z, x + a * 9, z + b * 9, 1.1 + this.soilY(x, z)))
          if (o.s < s0) {
            s0 = o.s;
            f = o.g.f;
          }
        if (f) {
          n++;
          N.set(f, (N.get(f) ?? 0) + 1);
        }
      }
    let f = null,
      m = 0;
    for (const [q, c] of N)
      if (c > m) {
        m = c;
        f = q;
      }
    r = { n, f };
    if (MN.size > 20000) MN.clear();
    MN.set(k, r);
    return r;
  },
  // 무엇 안에 있나: 여덟 쪽 가운데 여섯이 막힌 데다. 사람들이 부르는 이름은 그것을 지은 데의 이름이다
  nook(q) {
    const r = this.ring(q.x, q.z);
    return r.n >= 6 ? (r.f.own ?? r.f.hall ?? null) : null;
  },
  // 바람이 얼마나 드나(0~1): 둘레가 막힌 만큼 잔잔하다
  drafty(x, z) {
    return 1 - this.ring(x, z).n / 8;
  },
};
