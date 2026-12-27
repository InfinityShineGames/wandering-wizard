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
  LOOSE = 1e6,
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
export const balance = (P, L) => {
  const N = P.length * 6,
    S = L.map((l) => ({ open: 0, slide: null, rolls: null, t: l.n ? sides(l.n) : null })),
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
    rub = (l) => (l.kind === 'lean' ? RUB / (l.part ?? 1) : 1);
  for (let n = 0; n < 24; n++) {
    const K = new Float64Array(N * N),
      f = Float64Array.from(load);
    for (let i = 0; i < N; i++) K[i * N + i] = FAINT;
    for (const [i, o] of P.entries()) if (o.fix) for (let k = 0; k < 6; k++) K[(i * 6 + k) * (N + 1)] += 1e6;
    L.forEach((l, i) => {
      const s = S[i];
      if (l.kind === 'lean') {
        if (s.open) return;
        hold(K, l, l.n, stiff(l));
        if (s.slide) {
          pushOn(f, l.a, l.p, s.slide);
          if (l.b >= 0) pushOn(f, l.b, l.p, [-s.slide[0], -s.slide[1], -s.slide[2]]);
        } else for (const d of s.t) hold(K, l, d, rub(l));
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
      /* 이은 데도 너비가 있어 비트는 힘을 버틴다 */ const w = l.kind === 'root' ? (l.r * l.r) / 3 : l.r * l.r;
      for (const d of X3) hold(K, l, d, w, 1);
    });
    x = solve(K, N, f);
    let change = 0;
    L.forEach((l, i) => {
      const s = S[i];
      if (l.kind !== 'lean') return;
      const g = gap(l),
        N1 = -stiff(l) * dot(g, l.n);
      if (s.open) {
        /* 뗀 데가 도로 눌리면 다시 닿은 것이다 */ if (n < 12 && N1 > 1e-7 * all) {
          s.open = 0;
          s.slide = s.rolls = null;
          change = 1;
        }
        return;
      }
      if (N1 < -1e-9 * all) {
        s.open = 1;
        change = 1;
        return;
      }
      const most = l.mu * Math.max(0, N1);
      if (s.slide) {
        /* 누르는 힘이 달라지면 문지르는 힘도 달라진다 */ const was = len(s.slide);
        if (abs(was - most) > 0.01 * all * 0.01 + 0.02 * most) {
          s.slide = was > 1e-12 ? s.slide.map((v) => (v * most) / was) : s.slide;
          change = 1;
        }
      } else {
        const T = [0, 0, 0];
        for (const d of s.t) {
          const v = -rub(l) * dot(g, d);
          for (let k = 0; k < 3; k++) T[k] += v * d[k];
        }
        const t = len(T);
        if (t > most + 1e-7 * all) {
          s.slide = T.map((v) => (v * most) / t);
          change = 1;
        }
      }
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
  P.forEach((o, i) => {
    let m = 0;
    for (let k = 0; k < 6; k++) m = Math.max(m, abs(x[i * 6 + k]));
    if (m > far && !o.fix) {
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
    out.off[i] = s.open || s.slide || s.rolls ? 1 : 0;
    if (l.kind === 'lean') {
      if (s.open) return;
      put(l.n, stiff(l));
      if (s.slide) for (let j = 0; j < 3; j++) f[j] += s.slide[j];
      else for (const d of s.t) put(d, rub(l));
      out.f[i] = f;
      return;
    }
    for (const d of X3) put(d, 1);
    const w = l.kind === 'root' ? (l.r * l.r) / 3 : l.r * l.r,
      M = twist(l).map((v) => -v * w);
    out.f[i] = f;
    out.m[i] = M;
    /* 이은 데는 당기는 힘과 비트는 힘을 함께 받는다 */ if (l.kind === 'tie') out.r[i] = l.cap > 0 ? (len(f) + len(M) / l.r) / l.cap : 99;
    else {
      const t = sqrt(M[0] * M[0] + M[2] * M[2]);
      out.r[i] = Math.max(t / Math.max(1e-6, l.cap.turn), f[1] < 0 ? -f[1] / Math.max(1e-6, l.cap.up) : 0);
    }
  });
  return out;
};
// 막대나 판 하나가 받은 힘들에 얼마나 휘나. 어디가 가장 버거운가 { r 걸린 힘 ÷ 버티는 힘, s 가운데에서 잰 점(m), sag 휜 만큼(m) }
// o { c 가운데, v 긴 쪽, l 반 길이, rod 반지름 | b 반 너비와 th 반 두께와 n 넓은 면이 보는 쪽, kg, hold 버티는 세기(Pa), stiff 뻣뻣함(Pa), thin [[s, 남은 몫], …] 파인 데 }
// F [[점, 힘, 비트는 힘], …] 무게는 여기서 고르게 싣는다
export const bends = (o, F) => {
  const A = F.map(([p, f, m]) => ({ s: Math.max(-o.l, Math.min(o.l, dot(sub(p, o.c), o.v))), f, m })),
    w = [0, (-o.kg * G) / (2 * o.l), 0],
    /* 버티는 크기: 둥근 막대 πr³/4, 판은 너비와 두께에서 */ Z = o.rod ? (PI * o.rod * o.rod * o.rod) / 4 : (4 * o.b * o.th * o.th) / 3,
    Zb = o.rod ? Z : (4 * o.th * o.b * o.b) / 3;
  let best = { r: 0, s: 0, M: 0 };
  const at = (s, left) => {
    let M = [0, 0, 0];
    for (const a of A)
      if (a.s < s || (a.s === s && left)) {
        M = add(M, cross([o.v[0] * (a.s - s), o.v[1] * (a.s - s), o.v[2] * (a.s - s)], a.f));
        if (a.m) M = add(M, a.m);
      }
    const d = s + o.l;
    M = add(M, cross([(-o.v[0] * d) / 2, (-o.v[1] * d) / 2, (-o.v[2] * d) / 2], w), d);
    /* 비틀림은 뺀다 */ return add(M, o.v, -dot(M, o.v));
  };
  const ask = (s, left) => {
    const M = at(s, left);
    let k = 1;
    for (const [q, z] of o.thin ?? []) if (abs(q - s) < 0.03) k = Math.min(k, z);
    let e;
    if (o.rod) e = len(M) / Z;
    else {
      /* 넓은 면이 휘는 쪽과 모로 휘는 쪽 */ const t = dot(M, o.n),
        y = len(add(M, o.n, -t));
      e = y / Z + abs(t) / Zb;
    }
    const r = o.hold > 0 ? e / (o.hold * sqrt(k) * k) : 0;
    if (r > best.r) best = { r, s, M: len(M) };
  };
  const C = [...new Set([...A.map((a) => a.s), 0, ...(o.thin ?? []).map((t) => t[0])])].sort((a, b) => a - b);
  for (const s of C) {
    ask(s, 0);
    ask(s, 1);
  }
  for (let i = 1; i < C.length; i++) if (C[i] - C[i - 1] > 0.3) ask((C[i] + C[i - 1]) / 2, 0);
  /* 가운데가 처진 만큼: 두 끝을 받친 들보로 보아 M l²/(EI) 의 8분의 1쯤 */ const I = o.rod ? (Z * o.rod) : Z * o.th;
  return { ...best, sag: o.stiff && best.M ? (best.M * 4 * o.l * o.l) / (8 * o.stiff * I) : 0 };
};
// 땅에 박힌 것이 버티는 힘. deep 묻힌 깊이, box 의 옆 둘레 around(m), foot 밑넓이(m²), grip 흙이 붙드는 세기, hard 흙의 단단함
export const rooted = ({ deep, around, foot, grip, hard }) => {
  const skin = grip * 1.6 * around * deep;
  return { up: skin, down: skin + hard * foot, turn: grip * deep * deep * deep };
};
// 흐르는 것이 미는 힘(N). 공기든 물이든 같다: 무거울수록, 빠를수록, 넓을수록 세고, 잠긴 만큼 띄운다
// b 상자, rho 무게(kg/m³), v 빠르기 [x, y, z], open 앞뒤 가운데 트인 몫. 판이 비스듬히 받는 힘은 Hoerner(1965)의 식, 크기의 0.6은 잠정
export const drag = (b, { rho, v, open = 1, fill = 1 }) => {
  const s = len(v),
    F = [0, rho * G * 8 * b.h[0] * b.h[1] * b.h[2] * fill, 0];
  if (s < 0.05) return F;
  const d = [v[0] / s, v[1] / s, v[2] / s],
    q = 0.5 * rho * s * s;
  if (b.round) {
    const c = dot(d, b.v);
    return add(F, d, q * 4 * b.h[0] * b.h[1] * 1.1 * sqrt(Math.max(0, 1 - c * c)) * fill);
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
