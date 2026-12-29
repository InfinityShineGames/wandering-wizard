// 힘이 닿은 데와 이은 데를 따라 땅까지 어떻게 나뉘나. 무엇으로 지은 무엇인지는 모른다. 법칙은 참 물건으로, 마음은 믿는 물건으로 부른다
// 조각은 굳은 덩이이고 닿은 데와 이은 데는 조금 무른 것으로 본다. 모두가 가만히 있는 자리를 한꺼번에 푼다. 그런 자리가 없으면 그 조각은 움직인다
const sqrt = Math.sqrt,
  abs = Math.abs,
  PI = 3.14159265,
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  len = (a) => sqrt(dot(a, a));
export const G = 9.8;
// 닿은 데는 끈보다 훨씬 덜 눌린다: 무게는 닿은 데로 가고, 끈은 닿은 데가 못 막는 것만 받는다. 비율만 뜻이 있다. 잠정
const FIRM = 100,
  /* 옆으로 문지르는 데 */ RUB = 20,
  /* 떠 있는 것을 알아보려는 아주 약한 붙듦 */ FAINT = 1e-9,
  /* 문질림이 가장 물러진 것 */ SOFT = 1e-9,
  /* 버티는 것은 아무리 물러도 모두의 무게의 몇 배까지만 밀린다. 그보다 훨씬 멀리 간 것은 붙든 데가 없는 것이다: 무거운 담 곁의 가는 막대도 놓치지 않게 */ LOOSE = 1e4,
  /* 풀기를 되풀이하는 수 · 이만큼 밀려나면 버티지 못하는 것이다 */ TURNS = 30,
  SLID = 0.5,
  /* 둥근 것은 누르는 힘의 이만큼(m)까지는 구르지 않는다. 풀밭과 거친 나무 위의 통나무. 잠정 */ ROLL = 0.012;
const X3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const sides = (n) => {
  const s = abs(n[1]) < 0.9 ? cross(n, [0, 1, 0]) : cross(n, [1, 0, 0]),
    l = len(s),
    u = [s[0] / l, s[1] / l, s[2] / l];
  return [u, cross(n, u)];
};
// 대칭인 행렬을 풀기. 앞의 빈 칸은 건너뛴다
const solve = (K, N, f) => {
  const first = new Int32Array(N),
    D = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    let j = 0;
    while (j < i && K[i * N + j] === 0) j++;
    first[i] = j;
  }
  for (let i = 0; i < N; i++) {
    const a = i * N;
    for (let j = first[i]; j < i; j++) {
      const b = j * N;
      let s = K[a + j];
      for (let k = Math.max(first[i], first[j]); k < j; k++) s -= K[a + k] * K[b + k];
      K[a + j] = s;
    }
    let d = K[a + i];
    for (let j = first[i]; j < i; j++) {
      const s = K[a + j],
        l = s / D[j];
      d -= s * l;
      K[a + j] = l;
    }
    D[i] = d > 1e-13 ? d : 1e-13;
  }
  const x = Float64Array.from(f);
  for (let i = 0; i < N; i++) for (let k = first[i]; k < i; k++) x[i] -= K[i * N + k] * x[k];
  for (let i = 0; i < N; i++) x[i] /= D[i];
  for (let i = N - 1; i >= 0; i--) for (let k = first[i]; k < i; k++) x[k] -= K[i * N + k] * x[i];
  return x;
};
// P 조각 [{ c 무게중심, kg, push [[점, 힘(N) [x, y, z]], …], fix 움직이지 않는 것으로 친다 }]
// L 붙든 데 [{ a 몇째, b 몇째나 -1(땅), p 점, kind, … }]
//   'lean' 닿았다. n b 가 a 를 미는 쪽, mu 문질림, part 한 자리를 나눠 이루는 점의 수, roll 둥근 것
//   'tie'  이었다. cap 버티는 힘(N), r 이은 데의 반 너비(m)
//   'root' 땅에 박혔다. cap { up, down, turn } 뽑히는 힘 · 꺼지는 힘(N) · 넘어가는 힘(N·m), r 깊이(m)
// 돌려주는 것 { f 붙든 데마다 a 가 받는 힘, m 비트는 힘, r 걸린 힘 ÷ 버티는 힘, off 떨어졌거나 미끄러지나, moves 조각마다 가만히 못 있나, lean 기울려는 쪽 }
const rub0 = (l) => (l.kind === 'lean' ? RUB / (l.part ?? 1) : 1);
export const balance = (P, L) => {
  const N = P.length * 6,
    S = L.map((l) => ({ open: 0, k: rub0(l), w: l.kind === 'lean' ? 0 : l.kind === 'root' ? (l.r * l.r) / 3 : l.r * l.r, slips: 0, rolls: null, t: l.n ? sides(l.n) : null })),
    out = { f: L.map(() => [0, 0, 0]), m: L.map(() => [0, 0, 0]), r: L.map(() => 0), off: L.map(() => 0), moves: P.map(() => 0), lean: P.map(() => [0, 0, 0]) };
  if (!N) return out;
  const load = new Float64Array(N);
  let all = 0;
  const pushOn = (V, i, p, F) => {
    const T = cross(sub(p, P[i].c), F);
    for (let k = 0; k < 3; k++) {
      V[i * 6 + k] += F[k];
      V[i * 6 + 3 + k] += T[k];
    }
  };
  P.forEach((o, i) => {
    load[i * 6 + 1] -= o.kg * G;
    all += o.kg * G;
    for (const [p, F] of o.push ?? []) {
      pushOn(load, i, p, F);
      all += len(F);
    }
  });
  let x = null;
  const Q = new Float64Array(12),
    /* 쪽 d 로 k 만큼 무르게 붙든다. turn 이면 도는 것을 붙든다 */ hold = (K, l, d, k, turn) => {
      Q.fill(0);
      const one = (i, s, at) => {
        if (turn) for (let j = 0; j < 3; j++) Q[at + 3 + j] = s * d[j];
        else {
          const w = cross(sub(l.p, P[i].c), d);
          for (let j = 0; j < 3; j++) {
            Q[at + j] = s * d[j];
            Q[at + 3 + j] = s * w[j];
          }
        }
      };
      one(l.a, 1, 0);
      if (l.b >= 0) one(l.b, -1, 6);
      const I = [l.a * 6, l.b * 6];
      for (let i = 0; i < (l.b >= 0 ? 12 : 6); i++) {
        if (!Q[i]) continue;
        const r = I[i < 6 ? 0 : 1] + (i % 6);
        for (let j = 0; j < (l.b >= 0 ? 12 : 6); j++) {
          const c = I[j < 6 ? 0 : 1] + (j % 6);
          if (c <= r && Q[j]) K[r * N + c] += k * Q[i] * Q[j];
        }
      }
    },
    /* 붙든 데가 벌어진 만큼 */ gap = (l) => {
      const at = (i) => {
        if (i < 0) return [0, 0, 0];
        const o = i * 6,
          w = [x[o + 3], x[o + 4], x[o + 5]];
        return add([x[o], x[o + 1], x[o + 2]], cross(w, sub(l.p, P[i].c)));
      };
      return sub(at(l.a), at(l.b));
    },
    twist = (l) => {
      const at = (i) => (i < 0 ? [0, 0, 0] : [x[i * 6 + 3], x[i * 6 + 4], x[i * 6 + 5]]);
      return sub(at(l.a), at(l.b));
    };
  const stiff = (l) => (l.kind === 'lean' ? FIRM / (l.part ?? 1) : 1),
    square = (v) => dot(v, v);
  // 지금 붙들린 것들이 d 만큼 가는 데 드는 일의 두 배
  const work = (d) => {
    const was = x;
    x = d;
    let n = 0;
    for (let i = 0; i < N; i++) n += (FAINT + (P[Math.floor(i / 6)].fix ? 1e6 : 0)) * d[i] * d[i];
    L.forEach((l, i) => {
      const s = S[i];
      if (l.kind !== 'lean') return void (n += square(gap(l)) + s.w * square(twist(l)));
      if (s.open) return;
      const g = gap(l),
        a = dot(g, l.n);
      n += stiff(l) * a * a;
      for (const e of s.t) n += s.k * dot(g, e) * dot(g, e);
      if (l.roll && !s.rolls) for (const e of s.t) n += 0.02 * dot(twist(l), e) * dot(twist(l), e);
    });
    x = was;
    return n;
  };
  // 푼 데까지 다 가지 않고, 가는 동안 닿거나 떨어지는 데까지 쳐서 가장 편한 만큼만 간다. 다 가면 닿은 데를 한꺼번에 놓쳐, 눌린 채 떠 있는 줄 안다
  const step = (from, to) => {
    const d = to.map((v, i) => v - from[i]),
      all = work(d),
      side = (at) => {
        const was = x;
        x = at;
        const n = L.map((l) => (l.kind === 'lean' ? dot(gap(l), l.n) : 0));
        x = was;
        return n;
      },
      g0 = side(from),
      g1 = side(to),
      /* 이만큼 갔을 때 더 가려는 힘. 0보다 작으면 더 간다 */ still = (a) => {
        let n = (a - 1) * all;
        L.forEach((l, i) => {
          if (l.kind !== 'lean') return;
          const e = g1[i] - g0[i],
            g = g0[i] + a * e;
          n += stiff(l) * (Math.min(0, g) - (S[i].open ? 0 : g)) * e;
        });
        return n;
      };
    if (still(1) <= 1e-9 * all) return [to, 1];
    let a = 0,
      b = 1;
    for (let n = 0; n < 40; n++) {
      const m = (a + b) / 2;
      if (still(m) < 0) a = m;
      else b = m;
    }
    return [from.map((v, i) => v + a * d[i]), a];
  };
  let cur = new Float64Array(N);
  for (let n = 0; n < TURNS; n++) {
    const K = new Float64Array(N * N),
      f = Float64Array.from(load);
    for (let i = 0; i < N; i++) K[i * N + i] = FAINT;
    for (const [i, o] of P.entries()) if (o.fix) for (let k = 0; k < 6; k++) K[(i * 6 + k) * (N + 1)] += 1e6;
    L.forEach((l, i) => {
      const s = S[i];
      if (l.kind === 'lean') {
        if (s.open) return;
        hold(K, l, l.n, stiff(l));
        for (const d of s.t) hold(K, l, d, s.k);
        if (l.roll && s.rolls) {
          for (const [j, k] of [
            [l.a, 1],
            [l.b, -1],
          ])
            if (j >= 0) for (let c = 0; c < 3; c++) f[j * 6 + 3 + c] += k * s.rolls[c];
        } else if (l.roll) for (const d of s.t) hold(K, l, d, 0.02, 1);
        return;
      }
      for (const d of X3) hold(K, l, d, 1);
      /* 이은 데도 너비가 있어 비트는 힘을 버틴다 */ for (const d of X3) hold(K, l, d, s.w, 1);
    });
    const [to, part] = step(cur, solve(K, N, f));
    x = cur = to;
    let change = part < 1 ? 1 : 0;
    L.forEach((l, i) => {
      const s = S[i];
      /* 매듭은 버티는 만큼보다 세게 비틀면 풀리지 않고 돌아간다: 강가에 묶어 둔 통나무가 물을 따라 돈다 */ if (l.kind === 'tie') {
        const t = len(twist(l)),
          w = t > 1e-15 ? Math.min(l.r * l.r, (l.cap * l.r) / t) : l.r * l.r;
        if (abs(w - s.w) * t > 0.02 * l.cap * l.r + 1e-7 * all) change = 1;
        s.w = w;
        return;
      }
      if (l.kind !== 'lean') return;
      const g = gap(l),
        N1 = -stiff(l) * dot(g, l.n);
      if (N1 < -1e-9 * all) {
        if (!s.open) change = 1;
        s.open = 1;
        return;
      }
      /* 뗀 데가 도로 눌리면 다시 닿은 것이다 */ if (s.open) {
        if (N1 < 1e-9 * all) return;
        s.open = 0;
        s.rolls = null;
        change = 1;
      }
      /* 누르는 힘이 버티는 만큼보다 세게 당기면 그만큼 물러져 미끄러진다. 용수철이라 문지르는 힘은 늘 가는 쪽을 거스른다 */ const most = l.mu * Math.max(0, N1),
        c = dot(g, l.n),
        t = len(add(g, l.n, -c)),
        /* 버티지 못하는 것은 되풀이할수록 더 밀려난다. 늦게까지 안 맞으면 두 배로 물러 빨리 드러낸다 */ x1 = t > 1e-15 ? most / t : 1e9,
        k = Math.max(SOFT, Math.min(rub0(l), n < 12 || x1 > s.k ? x1 : (x1 * x1) / s.k));
      if (abs(k - s.k) * t > 0.02 * most + 1e-6 * all) change = 1;
      s.k = k;
      s.slips = k < 0.999 * rub0(l) ? 1 : 0;
      if (l.roll) {
        const lim = ROLL * Math.max(0, N1);
        if (s.rolls) {
          const was = len(s.rolls);
          if (abs(was - lim) > 1e-4 * all + 0.02 * lim) {
            s.rolls = was > 1e-12 ? s.rolls.map((v) => (v * lim) / was) : s.rolls;
            change = 1;
          }
        } else {
          const w = twist(l),
            M = [0, 0, 0];
          for (const d of s.t) {
            const v = -0.02 * dot(w, d);
            for (let k = 0; k < 3; k++) M[k] += v * d[k];
          }
          const t = len(M);
          if (t > lim + 1e-7 * all) {
            s.rolls = M.map((v) => (v * lim) / t);
            change = 1;
          }
        }
      }
    });
    out.turns = n + 1;
    if (!change) break;
  }
  const far = LOOSE * all;
  /* 문질림이 끝내 못 따라잡고 자꾸 밀려나는 것도 움직이는 것이다. 정말 그런지는 흘려 보고 안다. 두 조각이 서로 누르는 힘에 대고 잰다: 곁에 무거운 것이 있다고 늦게 미끄러지지 않는다 */ const skid = P.map(() => 0);
  if (out.turns >= TURNS) {
    const M = new Map();
    L.forEach((l, i) => {
      if (l.kind !== 'lean' || S[i].open) return;
      const g = gap(l),
        c = dot(g, l.n),
        m = M.get(l.a + ' ' + l.b) ?? { a: l.a, b: l.b, t: 0, N: 0 };
      m.t = Math.max(m.t, len(add(g, l.n, -c)));
      m.N += Math.max(0, -stiff(l) * c);
      M.set(l.a + ' ' + l.b, m);
    });
    for (const m of M.values()) for (const i of [m.a, m.b]) if (i >= 0 && m.t > SLID * m.N) skid[i] = 1;
  }
  P.forEach((o, i) => {
    let m = 0;
    for (let k = 0; k < 6; k++) m = Math.max(m, abs(x[i * 6 + k]));
    if ((!(m <= far) || skid[i]) && !o.fix) {
      out.moves[i] = 1;
    }
    out.lean[i] = [x[i * 6 + 3], x[i * 6 + 4], x[i * 6 + 5]];
  });
  L.forEach((l, i) => {
    const s = S[i],
      g = gap(l),
      f = [0, 0, 0],
      put = (d, k) => {
        const v = -k * dot(g, d);
        for (let j = 0; j < 3; j++) f[j] += v * d[j];
      };
    out.off[i] = s.open || s.slips || s.rolls ? 1 : 0;
    if (l.kind === 'lean') {
      if (s.open) return;
      put(l.n, stiff(l));
      for (const d of s.t) put(d, s.k);
      out.f[i] = f;
      return;
    }
    for (const d of X3) put(d, 1);
    const M = twist(l).map((v) => -v * s.w);
    out.f[i] = f;
    out.m[i] = M;
    if (l.kind === 'tie') out.r[i] = l.cap > 0 ? len(f) / l.cap : 99;
    else {
      const t = sqrt(M[0] * M[0] + M[2] * M[2]);
      out.r[i] = Math.max(t / Math.max(1e-6, l.cap.turn), f[1] < 0 ? -f[1] / Math.max(1e-6, l.cap.up) : 0);
    }
  });
  return out;
};
// 여러 데가 받치는 막대 하나. 굳은 것이 아니라 휘는 것으로 보고, 받치는 데마다 얼마를 받나를 푼다. 받치는 데는 밀기만 하고 당기지 못한다
// l 반 길이, S 받치는 데 [가운데에서 잰 점, …], Q 누르는 힘 [[점, N], …], w 고르게 실린 무게(N/m). 돌려주는 것 받치는 데마다의 힘. 받쳐지지 않으면 null
// 막대를 토막 내지 않고 푼다: 한 점을 누르면 어디가 얼마나 처지는지는 두 점의 거리만의 식이라, 거의 같은 데를 둘이 받쳐도 나눌 것이 없다
export const props = (l, S, Q, w) => {
  const /* 받치는 데도 조금은 눌린다. 막대가 휘는 만큼의 백만분의 일. 아주 가까운 둘은 그래서 고르게 나눠 받는다 */ soft = 1e-6 * l * l * l,
    cube = (a) => abs(a * a * a) / 12,
    all = Q.reduce((n, q) => n + q[1], 2 * l * w),
    turn = Q.reduce((n, q) => n + q[1] * q[0], 0),
    sag = (x) => Q.reduce((n, q) => n + q[1] * cube(x - q[0]), (w * ((x + l) * (x + l) * (x + l) * (x + l) + (l - x) * (l - x) * (l - x) * (l - x))) / 48),
    on = S.map(() => 1);
  for (let n = 0; n < 4 * S.length + 4; n++) {
    const A = S.map((_, i) => i).filter((i) => on[i]).sort((a, b) => S[a] - S[b]),
      [p, q] = [S[A[0]], S[A.at(-1)]],
      d = q - p;
    if (!(d > 0)) return null;
    /* 양 끝의 둘이 받치고, 그 사이의 것들이 거드는 것으로 본다. 두 끝이 나눠 받는 몫 */ const ends = (x) => [(q - x) / d, (x - p) / d],
      /* G 만큼 처지게 하는 짐을 두 끝이 U, V 로 받칠 때 x 가 내려가는 만큼 */ down = (x, G, U, V) => (([a, b]) => G(x) - a * G(p) - b * G(q) - U * cube(x - p) - V * cube(x - q) + (a * V + b * U) * cube(d) + soft * (a * U + b * V))(ends(x)),
      one = (x, y) => down(x, (z) => cube(z - y), ...ends(y)),
      U = (q * all - turn) / d,
      V = (turn - p * all) / d,
      M = A.slice(1, -1),
      N = M.length,
      K = new Float64Array(N * N);
    M.forEach((a, i) => M.slice(0, i + 1).forEach((b, j) => (K[i * N + j] = one(S[a], S[b]) + (i === j ? soft : 0))));
    const r = solve(K, N, Float64Array.from(M, (a) => down(S[a], sag, U, V))),
      R = S.map(() => 0);
    R[A[0]] = U;
    R[A.at(-1)] = V;
    M.forEach((a, i) => {
      const [u, v] = ends(S[a]);
      R[a] = r[i];
      R[A[0]] -= r[i] * u;
      R[A.at(-1)] -= r[i] * v;
    });
    /* 당기는 데는 떼고, 뗀 데로 내려앉았으면 도로 받친다 */ const bad = A.reduce((m, i) => (R[i] < R[m] ? i : m), A[0]);
    if (R[bad] < -1e-6 * all) {
      on[bad] = 0;
      continue;
    }
    const back = S.findIndex((x, i) => !on[i] && n < 3 * S.length && down(x, sag, U, V) - M.reduce((m, a, j) => m + r[j] * one(x, S[a]), 0) > 1e-6 * all * soft);
    if (back < 0) return R.map((x) => Math.max(0, x));
    on[back] = 1;
  }
  return null;
};
// 긴 것이 받은 힘들에 얼마나 휘나. 어디가 가장 버거운가 { r 걸린 힘 ÷ 버티는 힘, s 가운데에서 잰 점(m), sag 휜 만큼(m) }
// o { c 가운데, v 긴 쪽, l 반 길이, n 넓은 면이 보는 쪽, kg, stiff 뻣뻣함(Pa), cuts [s, …] 견주어 볼 데, at(s) 그 자리를 지나는 조각들 [{ A 넓이, p [n 으로, 옆으로] 벗어난 만큼, h 그 두 쪽의 반 굵기, round, hold 버티는 세기(Pa) }, …] }
// F [[점, 힘, 비트는 힘], …] 무게는 여기서 고르게 싣는다
export const bends = (o, F) => {
  const A = F.map(([p, f, m]) => ({ s: Math.max(-o.l, Math.min(o.l, dot(sub(p, o.c), o.v))), f, m })),
    w = [0, (-o.kg * G) / (2 * o.l), 0],
    /* 그 자리의 조각들이 함께 버티는 크기 [넓은 면으로, 모로] { I 단면의 이차 모멘트, Z 그것 ÷ 가장 먼 겉 }. 네모는 A·h²/3, 둥근 것은 A·r²/4 */ girth = (L) =>
      [0, 1].map((q) => {
        const mid = L.reduce((n, x) => n + x.A * x.p[q], 0) / L.reduce((n, x) => n + x.A, 0),
          I = L.reduce((n, x) => n + x.A * ((x.h[q] * x.h[q]) / (x.round ? 4 : 3) + (x.p[q] - mid) * (x.p[q] - mid)), 0);
        return { I, Z: I / Math.max(...L.map((x) => Math.abs(x.p[q] - mid) + x.h[q])) };
      });
  let best = { r: 0, s: 0, M: 0 };
  /* 한 점의 한쪽(far 가 -1이면 앞쪽, 1이면 뒤쪽)에 걸린 힘들이 거기를 비트는 만큼. 비틀림은 뺀다 */ const side = (s, left, far) => {
    const [vx, vy, vz] = o.v,
      /* 그쪽 토막의 길이와, 거기서 그 가운데까지 */ d = far < 0 ? s + o.l : o.l - s,
      half = (far * d) / 2;
    let x = 0,
      y = 0,
      z = 0;
    for (const { s: q, f, m } of A)
      if (far < 0 ? q < s || (q === s && left) : q > s || (q === s && !left)) {
        const e = q - s;
        x += vy * e * f[2] - vz * e * f[1];
        y += vz * e * f[0] - vx * e * f[2];
        z += vx * e * f[1] - vy * e * f[0];
        if (m) ((x += m[0]), (y += m[1]), (z += m[2]));
      }
    /* 제 무게는 고르게 눌린다 */ x -= vz * half * w[1] * d;
    z += vx * half * w[1] * d;
    const t = x * vx + y * vy + z * vz;
    return [x - vx * t, y - vy * t, z - vz * t];
  };
  /* 가만히 있는 것은 두 쪽이 같다. 붙든 데가 돌아가 버려 한쪽이 덜 주면 그 자리는 덜 주는 쪽만큼만 비틀린다: 못이 버티는 만큼보다 세게는 못 꺾인다 */ const at = (s, left) => ((a, b) => (dot(b, b) < dot(a, a) ? b : a))(side(s, left, -1), side(s, left, 1));
  let seen = null,
    K = null;
  const ask = (s, left) => {
    const L = o.at(s);
    if (!L.length) return;
    /* 단면이 앞과 같으면 다시 세지 않는다 */ if (L !== seen) ((seen = L), (K = { G: girth(L), hold: Math.min(...L.map((x) => x.hold)) }));
    const M = at(s, left),
      [wide, edge] = K.G,
      t = dot(M, o.n),
      e = L.length === 1 && L[0].round ? len(M) / wide.Z : len(add(M, o.n, -t)) / wide.Z + abs(t) / edge.Z,
      r = e / K.hold;
    if (r > best.r) best = { r, s, M: len(M), I: wide.I };
  };
  const C = [...new Set([...A.map((a) => a.s), 0, ...o.cuts])].sort((a, b) => a - b);
  for (const s of C) {
    ask(s, 0);
    ask(s, 1);
  }
  for (let i = 1; i < C.length; i++) if (C[i] - C[i - 1] > 0.3) ask((C[i] + C[i - 1]) / 2, 0);
  /* 가운데가 처진 만큼: 두 끝을 받친 들보로 보아 M l²/(EI) 의 8분의 1쯤 */ return { r: best.r, s: best.s, sag: o.stiff && best.M ? (best.M * 4 * o.l * o.l) / (8 * o.stiff * best.I) : 0 };
};
// 땅에 박힌 것이 버티는 힘. deep 묻힌 깊이, box 의 옆 둘레 around(m), foot 밑넓이(m²), grip 흙이 붙드는 세기, hard 흙의 단단함
export const rooted = ({ deep, around, foot, grip, hard }) => {
  const skin = grip * 1.6 * around * deep;
  return { up: skin, down: skin + hard * foot, turn: grip * deep * deep * deep };
};
// 토막과 판이 흐르는 것을 붙드는 모양의 수. 힘은 ½ρCd × 넓이 × 빠르기²
export const DRAG = 1.1;
// 흐르는 것이 미는 힘(N). 공기든 물이든 같다: 무거울수록, 빠를수록, 넓을수록 세고, 잠긴 만큼 띄운다
// b 상자, rho 무게(kg/m³), v 빠르기 [x, y, z], open 앞뒤 가운데 트인 몫. 판이 비스듬히 받는 힘은 Hoerner(1965)의 식, 크기의 0.6은 잠정
export const drag = (b, { rho, v, open = 1, fill = 1, m3 = 8 * b.h[0] * b.h[1] * b.h[2] * fill }) => {
  const s = len(v),
    F = [0, rho * G * m3, 0];
  if (s < 0.05) return F;
  const d = [v[0] / s, v[1] / s, v[2] / s],
    q = 0.5 * rho * s * s;
  if (b.round) {
    const c = dot(d, b.v);
    return add(F, d, q * 4 * b.h[0] * b.h[1] * DRAG * sqrt(Math.max(0, 1 - c * c)) * fill);
  }
  /* 납작한 것은 넓은 면으로, 덩이는 마주 보는 넓이로 */ const H = [
    [b.u, b.h[0], 4 * b.h[1] * b.h[2]],
    [b.v, b.h[1], 4 * b.h[0] * b.h[2]],
    [b.w, b.h[2], 4 * b.h[0] * b.h[1]],
  ].sort((x, y) => x[1] - y[1]);
  if (H[0][1] < 0.3 * H[1][1]) {
    const c = dot(d, H[0][0]),
      k = abs(c);
    if (k < 0.04) return F;
    return add(F, H[0][0], q * H[0][2] * (0.6 / (0.222 + 0.283 / k)) * open * fill * (c > 0 ? 1 : -1));
  }
  return add(F, d, q * H.reduce((n, [x, , a]) => n + a * abs(dot(d, x)), 0) * 1.05 * open * fill);
};
