// 힘이 조각을 따라 땅까지 내려간다. 무엇이 누르고 미는지는 묻지 않는다: 힘은 어디에(p) 얼마나(F) 누가(by) 로만 온다
// 조각은 길이와 굵기나 넓이, 무게, 무엇에 기댔나, 몇 번 감았나, 얼마나 박았나만 안다. 무엇으로 지은 무엇인지는 모른다
const sqrt = Math.sqrt,
  abs = Math.abs,
  PI = 3.14159265,
  G = 9.8,
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  len = (a) => sqrt(dot(a, a)),
  cl = (v, a, b) => (v < a ? a : v > b ? b : v);
// 조각 하나의 몸. flat 이면 { w 반 너비, th 반 두께, n 넓은 면이 보는 쪽 }, 아니면 둥근 막대
export const piece = (q) => {
  const d = sub(q.b, q.a),
    L = len(d) || 1;
  return { ...q, L, u: [d[0] / L, d[1] / L, d[2] / L], load: [] };
};
const at = (o, s) => add(o.a, o.u, s),
  along = (o, p) => dot(sub(p, o.a), o.u);
// 두 축이 가장 가까운 데: o 쪽의 길이 s 와 그때의 두 점
function meet(o, k) {
  const w = sub(o.a, k.a),
    b = dot(o.u, k.u),
    d = dot(o.u, w),
    e = dot(k.u, w),
    D = 1 - b * b;
  let s = D < 1e-6 ? 0 : (b * e - d) / D;
  s = cl(s, 0, o.L);
  let t = cl(dot(sub(at(o, s), k.a), k.u), 0, k.L);
  s = cl(along(o, at(k, t)), 0, o.L);
  return { s, p: at(o, s), y: at(k, t)[1] };
}
// 흐르는 것이 미는 힘. 공기든 물이든 같다: 무거울수록, 빠를수록, 넓을수록 세고, 잠긴 만큼 띄운다
// rho 무게(kg/m3), v 빠르기 [x, z], face 앞뒤 가운데 트인 몫. 판이 비스듬히 받는 힘은 Hoerner(1965)의 식, 크기는 잠정으로 0.6 을 곱한다
export function drag(o, l, { rho, v, face = 1 }) {
  const s = sqrt(v[0] * v[0] + v[1] * v[1]),
    V = o.flat ? 4 * o.flat.w * o.flat.th * l : PI * o.r * o.r * l,
    F = [0, rho * G * V, 0];
  if (s < 0.05) return F;
  const d = [v[0] / s, 0, v[1] / s],
    q = 0.5 * rho * s * s;
  if (o.flat) {
    const c = dot(d, o.flat.n),
      k = abs(c);
    if (k < 0.04) return F;
    return add(F, o.flat.n, q * 2 * o.flat.w * l * (0.6 / (0.222 + 0.283 / k)) * face * (c > 0 ? 1 : -1));
  }
  const c = dot(d, o.u),
    k = sqrt(Math.max(0, 1 - c * c));
  return add(F, d, q * 2 * o.r * l * 1.1 * k);
}
// 부딪힌 것: 받는 막대가 휘며 멈춘다. 빠르기 v, 무게 m, 막대의 뻣뻣함에서 힘이 나온다
export const blow = (o, m, v) =>
  v * sqrt(m * (o.flat ? (o.flat.stiff ?? 3000) : ((o.post ? 3 : 48) * o.stiff * PI * o.r * o.r * o.r * o.r) / 4 / (o.L * o.L * o.L)));
// 가운데가 얼마나 휘나: 받친 두 점 사이와 밖으로 나온 데를 함께 본다
function bend(o, S, R) {
  const cuts = [...o.load.map((f) => f.s), ...S.map((k) => k.s)],
    side = (F) =>
      sqrt(
        F[0] * F[0] + F[1] * F[1] + F[2] * F[2] - (F[0] * o.u[0] + F[1] * o.u[1] + F[2] * o.u[2]) * (F[0] * o.u[0] + F[1] * o.u[1] + F[2] * o.u[2]),
      );
  let m = 0;
  o.peak = o.L / 2;
  for (const c of cuts) {
    let M = [0, 0, 0];
    for (const f of o.load) if (f.s < c) M = add(M, f.F, c - f.s);
    S.forEach((k, i) => {
      if (k.s < c) M = add(M, R[i], -(c - k.s));
    });
    const v = side(M);
    if (v > m) {
      m = v;
      o.peak = c;
    }
  }
  return m;
}
// P: piece 들(기댄 것이 먼저). env: { tie 끈 한 번이 버티는 힘, soil(x, z) 흙이 버티는 힘, floor(x, z) 땅의 높이 }. 이음매마다 받는 힘 F 와 버티는 힘 cap 을 돌려준다
export function strain(P, env) {
  const ROOT = [],
    G2 = P.map((_, i) => i),
    top = (i) => {
      while (G2[i] !== i) i = G2[i];
      return i;
    };
  P.forEach((o, i) => {
    if (!o.gone) for (const r of [...o.rests, ...(o.lash !== undefined ? [o.lash] : [])]) if (r >= 0 && P[r] && !P[r].gone) G2[top(i)] = top(r);
  });
  const hold = P.map(() => 0);
  P.forEach((o) => {
    if (!o.gone) for (const r of o.rests) if (r >= 0) hold[r] += env.tie * o.ties * o.q;
  });
  const out = [],
    MU = 0.4,
    most = (L) => {
      const K = new Map();
      for (const f of L) K.set(f.by, (K.get(f.by) ?? 0) + len(f.F));
      let b = null,
        v = 0;
      for (const [k, n] of K)
        if (n > v) {
          v = n;
          b = k;
        }
      return b;
    },
    push = (i, how, F, cap, by) => out.push({ i, how, F, cap, by, ...(how === 'break' && P[i].peak ? { s: P[i].peak } : {}) });
  const share = (o, S) => {
    const R = S.map(() => [0, 0, 0]),
      T = S.map(() => []);
    if (!S.length) return { R, T };
    const Z = S.map((k, i) => [k.s, i]).sort((a, b) => a[0] - b[0]);
    for (const f of o.load) {
      let a = Z[0],
        b = null;
      if (Z.length > 1) {
        let j = 0;
        while (j < Z.length - 2 && f.s > Z[j + 1][0]) j++;
        a = Z[j];
        b = Z[j + 1];
      }
      const d = b ? b[0] - a[0] : 0,
        k = b && d > 0.05 ? (f.s - a[0]) / d : b ? 0.5 : 0;
      for (const [z, w] of b
        ? [
            [a, 1 - k],
            [b, k],
          ]
        : [[a, 1]])
        if (abs(w) > 1e-6) {
          const F = [f.F[0] * w, f.F[1] * w, f.F[2] * w];
          R[z[1]] = add(R[z[1]], F);
          T[z[1]].push({ F, by: f.by });
        }
    }
    return { R, T };
  };
  // 얹힌 것부터 받치는 것 차례로 짐을 넘긴다. 겹쳐 묶은 둘은 한 막대이니, 둘 가운데 어느 쪽에 얹힌 것도 먼저 넘긴 뒤에 함께 따진다. 적힌 차례는 묻지 않는다
  const above = P.map(() => []),
    /* 서로를 가리키는 둘만 한 막대다. 셋째는 제 받침으로 선다 */ mate = (i) => {
      const m = P[i].lash;
      return m !== undefined && P[m] && !P[m].gone && P[m].lash === i ? m : -1;
    },
    Q = [],
    seen = new Set(),
    lay = (i) => {
      const m = mate(i),
        h = Math.max(i, m);
      if (seen.has(h)) return;
      seen.add(h);
      for (const j of [...above[i], ...(m >= 0 ? above[m] : [])].sort((a, b) => b - a)) if (j !== i && j !== m) lay(j);
      Q.push(h);
    };
  P.forEach((o, i) => {
    if (!o.gone) for (const r of o.rests) if (r >= 0) above[r].push(i);
  });
  for (let i = P.length - 1; i >= 0; i--) if (!P[i].gone) lay(i);
  for (const i of Q) {
    const o = P[i];
    if (o.gone) continue;
    if (o.post) {
      // 박은 것: 밑동에서 땅이 붙든다
      const y0 = env.floor(o.a[0], o.a[2]),
        H = o.load.reduce((m, f) => add(m, [f.F[0], 0, f.F[2]], Math.max(0, f.p[1] - y0 + (y0 - o.a[1]) * 0.4)), [0, 0, 0]),
        M = len(H),
        up = o.load.reduce((n, f) => n + f.F[1], 0),
        by = most(o.load.map((f) => ({ by: f.by, F: [f.F[0], Math.max(0, f.F[1]), f.F[2]] }))),
        so = env.soil(o.a[0], o.a[2]);
      const dp = Math.max(0, y0 - o.a[1]);
      /* 지금 흙에 묻힌 만큼만 버틴다 */ ROOT.push({
        i,
        M,
        cap: so * dp * dp * dp + (o.base ? o.w * 9.8 * o.base : 0),
        h: Math.max(0.3, ...o.load.map((f) => f.p[1] - y0)),
        by,
      });
      if (dp <= 0 && !o.base) push(i, 'root', Math.abs(up), 0, by);
      /* 디딜 흙이 없다 */ if (up > 0) push(i, 'root', up, so * 1.6 * o.r * 6.28 * dp + (o.base ? o.w * 9.8 : 0), by);
      push(i, 'break', M / ((PI * o.r * o.r * o.r) / 4), o.hold, by);
      if (o.flat?.tear) {
        const H = o.load.filter((f) => f.by === 'hit').reduce((n, f) => n + len(f.F), 0);
        if (H) push(i, 'break', H, o.flat.tear, 'hit');
      }
      continue;
    }
    // 겹쳐 묶은 둘은 한 막대처럼 휘고, 겹친 데가 벌어진다
    const k2 = P[mate(i)] ?? null,
      S = [];
    const foot = (c, j) => {
      const sup = c.rests.filter((r) => r >= 0).map((r) => ({ to: r, ...meet(c, P[r]) })),
        g = c.rests.length - sup.length;
      if (g === 1) {
        const e = [0, c.L].sort((a, b) => (sup.length ? abs(b - sup[0].s) - abs(a - sup[0].s) : at(c, a)[1] - at(c, b)[1]))[0];
        sup.push({ to: -1, s: e, p: at(c, e), y: -9 });
      } else if (g > 1) for (const e of [0, c.L]) sup.push({ to: -1, s: e, p: at(c, e), y: -9 });
      void j;
      return sup;
    };
    if (k2) {
      k2.gone = 1;
      const A = foot(o),
        B = foot(k2);
      for (const s of B) {
        s.s = along(o, s.p);
      }
      for (const f of k2.load) o.load.push({ ...f, s: along(o, f.p) });
      /* 겹친 쪽 끝은 받침이 아니다 */ const far = [...A, ...B].filter((s) => s.to >= 0 || true).sort((a, b) => a.s - b.s);
      S.push(far[0], far.at(-1));
      const { R } = share(o, S),
        c = (Math.max(0, along(o, k2.a), 0) + Math.min(o.L, Math.max(along(o, k2.a), along(o, k2.b)))) / 2,
        lo = Math.max(0, Math.min(along(o, k2.a), along(o, k2.b))),
        hi = Math.min(o.L, Math.max(along(o, k2.a), along(o, k2.b))),
        mid = (lo + hi) / 2;
      void c;
      let M = [0, 0, 0];
      for (const f of o.load) if (f.s < mid) M = add(M, f.F, mid - f.s);
      S.forEach((k, j) => {
        if (k.s < mid) M = add(M, R[j], -(mid - k.s));
      });
      push(i, 'lash', len(M) / (o.lap ?? 1), env.tie * Math.max(o.ties, k2.ties) * o.q, most(o.load));
    } else S.push(...foot(o));
    const { R, T } = share(o, S);
    if (!S.length) continue;
    const low = Math.min(o.a[1], o.b[1]),
      lo = o.a[1] < o.b[1] ? o.a : o.b,
      stood = !!o.flat && low < env.floor(lo[0], lo[2]) + 0.12; // 제 발로 땅을 딛고 선 것은 무게를 끈에 맡기지 않는다
    S.forEach((k, j) => {
      let F = R[j];
      if (stood && F[1] < 0) F = [F[0], 0, F[2]];
      const h = sqrt(F[0] * F[0] + F[2] * F[2]),
        on = k.to < 0 || (!o.flank && k.p[1] > k.y + 0.01),
        need = on ? sqrt(Math.max(0, F[1]) * Math.max(0, F[1]) + Math.max(0, h + F[1] * MU) * Math.max(0, h + F[1] * MU)) : len(F);
      push(i, 'tie', need, env.tie * o.ties * o.q, most(T[j]));
      if (k.to >= 0) {
        const t = P[k.to],
          p = k.p;
        t.load.push(...T[j].map((f) => ({ p, s: cl(along(t, p), 0, t.L), F: stood && f.F[1] < 0 ? [f.F[0], 0, f.F[2]] : f.F, by: f.by })));
      }
    });
    if (o.flat?.tear) {
      const H = o.load.filter((f) => f.by === 'hit').reduce((n, f) => n + len(f.F), 0);
      if (H) push(i, 'break', H, o.flat.tear, 'hit');
    }
    if (!o.flat) push(i, 'break', bend(o, S, R) / ((PI * o.r * o.r * o.r) / 4), o.hold, most(o.load));
  }
  // 서로 묶인 기둥은 함께 기운다. 흙이 물러나며 옆 기둥이 나눠 받고, 넘겨줄 수 있는 것은 이음매가 버티는 만큼이다
  for (const g of new Set(ROOT.map((o) => top(o.i)))) {
    const L = ROOT.filter((o) => top(o.i) === g),
      M = L.reduce((n, o) => n + o.M, 0),
      C = L.reduce((n, o) => n + o.cap, 0);
    for (const o of L) {
      const own = o.cap + hold[o.i] * o.h,
        r = Math.max(C > 0 ? M / C : 0, own > 0 ? o.M / own : 0);
      push(o.i, 'root', r * o.cap, o.cap, o.by);
    }
  }
  return out;
}
