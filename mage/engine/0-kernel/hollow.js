// 속. 조각들의 모양에서 무엇이 얼마나 담기나를 센다. 쓰임을 적은 데는 없다: 바닥과 둘레가 있으면 어디에 있던 것이든 담는다
// 위에서 본 칸마다 단단한 데 사이의 빈 켜를 찾고, 켜에서 켜로 물이 넘어 바깥까지 가는 가장 낮은 높이를 센다. 그 밑이 담기는 데다
import { spanAt, fat, bounds } from './shape.js';
// 긴 쪽을 이만큼으로 나눠 본다. 잠정
const FINE = 64,
  /* 그래도 이보다 촘촘히는 보지 않는다(m) */ LEAST = 0.001,
  /* 이보다 얕게 고이는 것은 겉이 조금 울퉁불퉁한 것이다(m) */ FLAT = 0.004;
// 물이 못 빠지는 가장 넓은 틈(m). 통장이가 맞춘 널은 젖으면 붇는다. 잠정
export const TIGHT = 0.005,
  /* 손이나 눈이 들어가려면 이만큼은 트여야 한다(m). 잠정 */ HAND = 0.03;
// 한 칸의 빈 켜들 [바닥, 천장, 바닥이 된 것]. 상자들은 틈의 반만큼 옆으로 부풀린 것이다
const layers = (B, x, z, grain) => {
  const L = [];
  for (const b of B) {
    const s = spanAt(b, x, z);
    if (s) L.push([s[0], s[1], b.k]);
  }
  L.sort((a, b) => a[0] - b[0]);
  const S = [];
  for (const s of L) {
    if (!S.length || s[0] - S.at(-1)[1] > grain) S.push([...s]);
    else if (s[1] > S.at(-1)[1]) [, S.at(-1)[1], S.at(-1)[2]] = s;
  }
  /* 맨 밑의 켜는 바닥이 없다 */ const E = [[-Infinity, S.length ? S[0][0] : Infinity]];
  S.forEach((s, i) => E.push([s[1], S[i + 1]?.[0] ?? Infinity, s[2]]));
  return E;
};
// 상자들이 담는 것 { L 부피(L), low 바닥, top 넘치는 높이, mouth 위로 트인 넓이(m²), wide 트인 데의 너비(m), half 트인 데의 반 크기 [x, z], at 그 가운데 [x, z], by 바닥이 된 것의 k }. 아무것도 안 담으면 null
// grain 담을 것의 가장 작은 크기(m). 이보다 좁은 틈으로는 안 빠진다
export const hollow = (boxes, grain = TIGHT) => {
  /* 조각 하나는 어디도 패어 있지 않다 */ if (boxes.length < 2) return null;
  const { lo, hi } = bounds(boxes),
    s = Math.max(LEAST, Math.max(hi[0] - lo[0], hi[2] - lo[2]) / FINE),
    g = Math.max(TIGHT, grain),
    B = boxes.map((b) => ({ ...fat(b, g / 2), k: b.k })),
    /* 둘레에 한 줄은 바깥이다 */ X = Math.ceil((hi[0] - lo[0] + g) / s) + 2,
    Z = Math.ceil((hi[2] - lo[2] + g) / s) + 2,
    x0 = (lo[0] + hi[0]) / 2 - ((X - 1) * s) / 2,
    z0 = (lo[2] + hi[2]) / 2 - ((Z - 1) * s) / 2,
    G = [];
  for (let j = 0; j < Z; j++) for (let i = 0; i < X; i++) G.push(layers(B, x0 + i * s, z0 + j * s, g).map(([a, b, k]) => ({ a, b, k, e: Infinity })));
  /* 바깥에서부터 낮은 데 차례로 스민다. 켜의 넘치는 높이는 바깥까지 가는 길에서 가장 높은 문턱이다 */ const Q = [],
    push = (n, i, e) => {
      if (e >= n.e) return;
      n.e = e;
      let c = Q.length;
      Q.push([e, n, i]);
      while (c && Q[(c - 1) >> 1][0] > e) {
        Q[c] = Q[(c - 1) >> 1];
        c = (c - 1) >> 1;
      }
      Q[c] = [e, n, i];
    },
    pop = () => {
      const r = Q[0],
        l = Q.pop();
      if (Q.length) {
        let c = 0;
        for (;;) {
          let m = 2 * c + 1;
          if (m >= Q.length) break;
          if (m + 1 < Q.length && Q[m + 1][0] < Q[m][0]) m++;
          if (Q[m][0] >= l[0]) break;
          Q[c] = Q[m];
          c = m;
        }
        Q[c] = l;
      }
      return r;
    };
  G.forEach((L, i) => {
    const x = i % X,
      z = (i - x) / X,
      edge = !x || !z || x === X - 1 || z === Z - 1;
    for (const n of L) if (edge || n.a === -Infinity) push(n, i, n.a);
  });
  const near = (i) => {
    const x = i % X;
    return [x ? i - 1 : -1, x < X - 1 ? i + 1 : -1, i - X, i + X].filter((k) => k >= 0 && k < G.length);
  };
  while (Q.length) {
    const [e, n, i] = pop();
    if (e > n.e) continue;
    for (const k of near(i))
      for (const o of G[k]) {
        /* 두 켜가 틈보다 넓게 마주 트여야 지나간다 */ const a = Math.max(n.a, o.a);
        if (Math.min(n.b, o.b) - a > (a === -Infinity ? 0 : 1e-9)) push(o, k, Math.max(e, o.a));
      }
  }
  let V = 0,
    low = Infinity,
    top = -Infinity,
    open = 0,
    b = [Infinity, -Infinity, Infinity, -Infinity];
  const BY = new Map();
  G.forEach((L, i) => {
    for (const n of L) {
      const d = Math.min(n.e, n.b) - n.a;
      if (!(d > FLAT) || n.a === -Infinity) continue;
      /* 부풀린 벽만큼 좁아진 속을 되돌린다 */ const walls = near(i).filter((k) => !G[k].some((o) => Math.min(n.b, o.b) - Math.max(n.a, o.a) > 1e-9 && o.a < n.e)).length;
      V += d * (s * s + (walls * s * g) / 2);
      BY.set(n.k, (BY.get(n.k) ?? 0) + 1);
      low = Math.min(low, n.a);
      /* 온통 막힌 속은 천장까지 찬다 */ top = Math.max(top, Math.min(n.e, n.b));
      if (n.b !== Infinity) continue;
      const x = x0 + (i % X) * s,
        z = z0 + Math.floor(i / X) * s;
      open += s * s + (walls * s * g) / 2;
      b = [Math.min(b[0], x), Math.max(b[1], x), Math.min(b[2], z), Math.max(b[3], z)];
    }
  });
  if (!(V > 0)) return null;
  /* 네 귀에서 두 번 깎인 만큼 */ V += g * g * (top - low);
  return { L: V * 1000, low, top, mouth: open, wide: open ? Math.min(b[1] - b[0], b[3] - b[2]) + s + g : 0, half: [(b[1] - b[0] + s + g) / 2, (b[3] - b[2] + s + g) / 2], by: [...BY].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0][0], at: open ? [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2] : null };
};
