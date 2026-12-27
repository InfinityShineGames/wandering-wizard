// 불과 물과 지붕에 대해 믿는 것. 불을 다루고 비를 피하고 물을 긷는 갈래들이 함께 묻는다. 모두 제 기억에서 나온다
import { between } from '../0-kernel/sight.js';
import { spin, facing, bounds } from '../0-kernel/shape.js';
import { gap } from './memory.js';
// 머리 높이 · 지붕을 찾아보는 높이 · 지붕 밑을 짚어 보는 눈금(m) · 불이 났던 데는 이만큼 지나면 꺼졌으리라 여긴다(초). 잠정
const HEAD = 1.7,
  SKY = 8,
  GRID = 1,
  OLD = 5400,
  /* 화덕에서 이 안이면 화덕의 불이다(m) */ PIT = 0.5;
export const make = (C, M, W) => {
  const { kinds } = C,
    /* 한 번 고르는 동안 거듭 묻는 것은 한 번만 센다. 기억이 바뀌면 forget 이 비운다. 저장하지 않는다 */ MEMO = new WeakMap(),
    once = (m, what, f) => {
      const o = MEMO.get(m) ?? MEMO.set(m, {}).get(m);
      return (o[what] ??= { v: f() }).v;
    },
    up = (p) => [p[0], p[1] + SKY, p[2]];
  // 이 점 위에 덮인 것이 있다고 믿나
  const lid = (m, p, B = M.blocks(m)) => {
    const a = [p[0], p[1] + HEAD, p[2]];
    return !!between(C.see, a, up(a), B.skip, 0.999, 1) || !!(B.more && between(B.more, a, up(a), null, 0.999, 1));
  };
  // 처음 땅에서 지붕 밑인 데들 [[점, 덮은 것의 몇째]]. 한 번만 짚어 본다
  const ROOFS = (() => {
    let L = null;
    return () => {
      if (L) return L;
      L = [];
      const half = (C.land.size ?? 48) / 2;
      for (let x = -half + GRID / 2; x < half; x += GRID)
        for (let z = -half + GRID / 2; z < half; z += GRID) {
          const y = C.y(x, z);
          if (y === null) continue;
          const b = between(C.see, [x, y + HEAD, z], [x, y + HEAD + SKY, z]);
          if (b) L.push([[x, y, z], b.i]);
        }
      return L;
    };
  })();
  // 가까운 지붕 밑 몇 곳
  const roofs = (m, n = 3) => {
    const L = ROOFS()
      .filter(([, i]) => m.on[i] === 1)
      .map(([p]) => [gap(m.self.p, p), p])
      .sort((a, b) => a[0] - b[0] || a[1][0] - b[1][0] || a[1][2] - b[1][2]);
    return L.filter(([, p], i) => L.slice(0, i).every(([, q]) => gap(p, q) > 1.5)).slice(0, n).map(([, p]) => p);
  };
  // 불을 담는 것들 { i, kind, p 불 놓는 데, u 트인 쪽, in 안쪽 깊이, y 바닥 }. 놓인 데는 안 바뀐다고 믿는 동안만
  const PITS = C.first.filter((o) => o.p && kinds[o.kind].pit);
  const pits = (m) => once(m, 'pits', () => PITS
      .filter((o) => m.on[o.i] === 1)
      .map((o) => {
        const K = kinds[o.kind].pit,
          q = o.q ?? [0, 0, 0, 1],
          s = spin(q, K.p),
          u = spin(q, [K.dir[0], 0, K.dir[1]]);
        return { i: o.i, kind: o.kind, p: [o.p[0] + s[0], o.p[1] + s[1], o.p[2] + s[2]], u: [u[0], u[2]], in: K.in, y: o.p[1] };
      }));
  // 타고 있다고 믿는 것들 { p, lit, t, like, pit 화덕이면 그것 }
  const fires = (m) => once(m, 'fires', () => {
    const P = pits(m),
      L = [],
      put = (p, l, like) => {
        if (l?.lit && m.t - l.t < OLD) L.push({ p, lit: l.lit, t: l.t, like, pit: P.find((h) => gap(h.p, p) < PIT) ?? null });
      };
    for (const o of C.first) if (o.p && m.on[o.i] === 1 && m.look[o.i]?.lit) put(o.p, m.look[o.i], o.kind);
    for (const o of m.more) if (o.n > 0) put(o.p, o.look && { ...o.look, t: o.t }, o.like);
    return L.sort((a, b) => gap(m.self.p, a.p) - gap(m.self.p, b.p) || a.p[0] - b.p[0]);
  });
  // 그 화덕에 불이나 불씨가 살아 있다고 믿나
  const alive = (m, h) => {
    const e = m.embers[h.i];
    return fires(m).some((f) => f.pit?.i === h.i) || (e !== undefined && e.until > m.t);
  };
  // 제 집의 화덕: 잠자리에서 가장 가까운 것
  const hearth = (m) => {
    const b = m.bed === null || m.bed === undefined ? null : C.first[m.bed]?.p;
    return b ? (pits(m).map((h) => [gap(h.p, b), h]).filter(([d]) => d < 6).sort((x, y) => x[0] - y[0])[0]?.[1] ?? null) : null;
  };
  // 땔감을 불 놓는 데에 넣는 자리와 방향. 긴 것은 트인 쪽으로 삐져나온다
  const feed = (h, like) => {
    const b = bounds(C.form({ like }).boxes),
      half = Math.max(b.hi[0] - b.lo[0], b.hi[2] - b.lo[2]) / 2,
      out = Math.max(0, half - h.in);
    return { p: [h.p[0] + h.u[0] * out, h.p[1], h.p[2] + h.u[1] * out], q: facing(h.u[0], h.u[1]) };
  };
  // 불 앞에 앉을 데 { p, dir 불을 보는 쪽 }. 화덕은 트인 앞, 한데의 불은 가까운 쪽부터
  const seat = (m, f) => {
    const y = f.pit ? f.pit.y : C.y(f.p[0], f.p[2]),
      far = f.lit > 2 ? [2, 2.6] : [0.95, 1.15, 1.4],
      D = f.pit
        ? [0, 0.6, -0.6].map((k) => {
            const u = f.pit.u,
              x = u[0] - u[1] * k,
              z = u[1] + u[0] * k,
              n = Math.sqrt(x * x + z * z);
            return [x / n, z / n];
          })
        : [[1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]].sort((a, b) => b[0] * (m.self.p[0] - f.p[0]) + b[1] * (m.self.p[2] - f.p[2]) - a[0] * (m.self.p[0] - f.p[0]) - a[1] * (m.self.p[2] - f.p[2]));
    for (const r of far)
      for (const u of D) {
        const p = [f.p[0] + u[0] * r, y, f.p[2] + u[1] * r];
        if (gap(m.self.p, p) < 0.35 || W.flat(m, p[0], y, p[2])) return { p, dir: [-u[0], -u[1]] };
      }
    return null;
  };
  // 물이라고 부르는 흐르는 것
  const water = (like) => kinds[like]?.flows && C.can(like, 'wash');
  // 담는 것들: 놓인 데와 담긴 물 { like, p, i | id, holds, n 물(L), of 물의 이름, other 다른 것이 들었나 }
  const POTS = C.first.filter((o) => o.p && kinds[o.kind].holds && kinds[o.kind].opens);
  const vessels = (m) => once(m, 'vessels', () => {
    const L = [],
      put = (like, p, I, id) => {
        const K = kinds[like];
        if (!K?.holds || !K.opens || K.mat === undefined) return;
        const w = I.find((c) => water(c.like) && c.n > 0.05);
        L.push({ like, p, ...id, holds: K.holds, n: w?.n ?? 0, of: w?.like, other: I.some((c) => !water(c.like) && c.n > 0.05) });
      };
    for (const o of POTS) if (m.on[o.i] === 1) put(o.kind, o.p, m.look[o.i] ? (m.look[o.i].in ?? []) : (C.holds.get(o.i) ?? []), { i: o.i });
    for (const o of m.more) if (o.n > 0) put(o.like, o.p, o.look?.in ?? [], { id: o.id });
    return L.sort((a, b) => gap(m.self.p, a.p) - gap(m.self.p, b.p) || a.p[0] - b.p[0] || a.p[2] - b.p[2]);
  });
  // 손에 든 그릇 { i, like, holds, n, of }. 없으면 null
  const held = (m) => {
    const i = m.self.hands.findIndex((o) => kinds[o.like]?.holds && kinds[o.like].opens);
    if (i < 0) return null;
    const o = m.self.hands[i],
      w = (o.in ?? []).find((c) => water(c.like));
    return { i, like: o.like, holds: kinds[o.like].holds, n: w?.n ?? 0, of: w?.like };
  };
  // 새지 않는 그릇인가: 짚과 천으로 엮은 것은 물이 샌다
  const tight = (like) => !(C.leaky ?? []).includes(kinds[like].mat);
  // 이 자리가 남의 잠자리 곁인가. 거기 있는 것은 남의 살림이다
  const BEDS = C.first.filter((o) => o.p && C.can(o.kind, 'lie'));
  const others = (m, p) => {
    let b = null,
      d = 4;
    for (const o of BEDS) {
      const n = gap(o.p, p);
      if (n < d) {
        d = n;
        b = o;
      }
    }
    return !!b && b.i !== m.bed && !(C.first[m.bed] && gap(b.p, C.first[m.bed].p) < 5);
  };
  return { forget: (m) => MEMO.delete(m), others, lid, roofs, pits, fires, alive, hearth, feed, seat, water, vessels, held, tight, gap };
};
