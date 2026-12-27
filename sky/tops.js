// 받치는 면. 선반도 제단도 바닥도 천도 「얼마나 높은 데에 얼마나 넓은 판판한 데가 있나」 하나로 적는다. 물건 이름은 여기 없다
import { HOMES, STUFF as X, BODY, GROUND, JOIN } from './land.js';
import { FLOOR, local, sq, HW, HD, SHELF, CHEST, OUTER, about, hit, MEMO, FIXED } from './solid.js';
import { keep } from './keep.js';
export { FLOOR };
export const CLOTH = GROUND.CLOTH ?? {},
  high = GROUND.high ?? (() => 0),
  { TOPS = {}, HUNG = {}, ROOTED = {}, MOUND = {}, TALL = {}, FOOT = {} } = GROUND;
// 집 안의 면 [u, 높이, v, 반 너비 u, 반 너비 v, 두께]. 두께가 없으면 바닥까지 막혀 있다
const HOME = [
    [SHELF[0], SHELF[2], SHELF[1], 0.17, 0.49, 0.03, { head: 0.7 }],
    [SHELF[0], 0.425, SHELF[1], 0.17, 0.47, 0.03, { head: 0.38 }],
    [CHEST[0], 0.425, CHEST[1], 0.36, 0.14, 0, { head: 0.7 }],
    ...(GROUND.HOMETOPS ?? []),
  ],
  C = new Map();
// 이 면을 이루는 것이 아직 서 있나. 면은 물건의 윗면이라 물건이 없어지면 함께 없다
const kept = (T) => T.p[1] === null || T.cloth || !about(T.p[0], T.p[2]).some((o) => o.gone && hit(o, T.p[0], T.p[2], 0.1));
// 이 자리의 면들: { p 가운데, a b 반 너비, c s 돌림, th 두께, cloth }
export function tops(ref) {
  let L = C.get(ref);
  if (L) return L;
  const h = ref[0] === 'h' && HOMES[ref];
  if (h)
    L = HOME.map(([u, y, v, a, b, th, more]) => {
      const [x, z] = local(h, u, v);
      return { p: [x, y, z], a, b, c: h.f[1], s: h.f[0], th: th || undefined, ...more };
    }).filter(kept);
  else {
    L = (TOPS[ref] ?? []).filter(kept).map((o) => ({ a: 0.2, b: 0.2, c: 1, s: 0, ...o }));
    const K = CLOTH[ref];
    if (K) L.push({ p: K.at, a: K.half[0], b: K.half[1], c: K.u[0], s: -K.u[1], cloth: 1 });
    if (!L.length || GROUND.BARE?.[ref]) {
      const P = keep(ref, '')?.pts;
      if (P) {
        const X0 = P.map((p) => p[0]),
          Z = P.map((p) => p[2]),
          x0 = Math.min(...X0) - 0.3,
          x1 = Math.max(...X0) + 0.3,
          z0 = Math.min(...Z) - 0.3,
          z1 = Math.max(...Z) + 0.3;
        L.push({ p: [(x0 + x1) / 2, null, (z0 + z1) / 2], a: (x1 - x0) / 2, b: (z1 - z0) / 2, c: 1, s: 0, ground: 1, free: 1 });
      }
    }
  }
  C.set(ref, L);
  return L;
}
export const uv = (T, x, z) => {
    const dx = x - T.p[0],
      dz = z - T.p[2];
    return [dx * T.c - dz * T.s, dx * T.s + dz * T.c];
  },
  xz = (T, u, v) => [T.p[0] + u * T.c + v * T.s, T.p[2] - u * T.s + v * T.c],
  topY = (T, x, z) => (T.p[1] === null ? high(x, z) : T.p[1]);
// 물건 하나의 몸. 자료에 없으면 무게만 보고 물에 뜰 만한 덩이로 친다
const S = new Map();
export function bodyOf(x) {
  let b = S.get(x);
  if (b) return b;
  const o = BODY[x],
    w = o?.w ?? X[x]?.w ?? 0.3;
  if (o) b = { mu: 0.55, form: 'slab', ...o, w: w * (o.per ?? 1) };
  else {
    let s = 0.05;
    while (s * s * s * 8 * 0.6 * 900 < w) s += 0.005;
    b = { size: [s * 1.2, s * 0.6, s], w, mu: 0.55, form: 'slab' };
  }
  const z = b.size;
  b.size = [z[0], z[1] ?? z[0], z[2] ?? z[1] ?? z[0]];
  if (X[x]?.mat?.mash) b.mash = X[x].mat.mash * (b.per ?? 1);
  S.set(x, b);
  return b;
}
// 이 자리의 이 물건은 놓이는 것인가. 그릇에 담긴 것(pour), 못에 건 것, 아직 땅과 나무에 달린 것, 흙더미가 된 것은 아니다
const Q = {};
export const kindAt = (ref, x) => {
    const o = (Q[ref] ??= {});
    return (o[x] ??=
      BODY[x]?.pour || X[x]?.air || ref[0] === 'r' || ref[0] === 'l' || HUNG[ref[0] === 'h' ? 'h' : ref]?.includes(x)
        ? 1
        : ROOTED[ref]?.includes(x) || MOUND[ref]
          ? 2
          : 3);
  },
  laid = (ref, x, l) => {
    const k = kindAt(ref, x);
    return k === 3 || (k === 2 && !!l?.at);
  };
// 떨어지는 것이 부딪히는 것들: 면과, 그 둘레에 서 있는 것과, 집의 벽
const W = new Map();
export function around3(ref, x, z) {
  x = Math.round(x);
  z = Math.round(z);
  const key = `${ref} ${x} ${z}`; // 먼저 부른 쪽이 누구든 같은 목록이 나오게 한 칸 단위로 모은다
  let L = W.get(key);
  if (L) return L;
  L = [];
  const T = tops(ref),
    box = (p, h, c = 1, s = 0, mu) => L.push({ p, h, c, s, mu });
  /* 면도 어느 물건의 윗면이다. 맞으면 그 물건이 맞는다 */ const who = (t) => {
    let b = -1,
      d0 = 0.7;
    for (let i = 0; i < FIXED; i++) {
      const o = OUTER[i];
      if (o.gone || !o.made) continue;
      const d = Math.sqrt(sq(o.x - t.p[0]) + sq(o.z - t.p[2]));
      if (d < d0 && (d < 0.3 || hit(o, t.p[0], t.p[2], 0.05))) {
        d0 = d;
        b = i;
      }
    }
    return b < 0 ? {} : { who: 'f', k: 'o:' + b, part: '0' };
  };
  for (const t of T)
    if (!t.cloth && !t.ground && !t.rim && t.p[1] > 0.05) {
      const th = t.th ?? t.p[1];
      box([t.p[0], t.p[1] - th / 2, t.p[2]], [t.a + 0.01, th / 2, t.b + 0.01], t.c, t.s);
      if (JOIN) Object.assign(L.at(-1), who(t));
    } else if (t.cloth) {
      const K = CLOTH[ref];
      for (const [a, b] of posts(K)) {
        box([a, K.at[1] / 2, b], [0.035, K.at[1] / 2, 0.035]);
        if (JOIN) Object.assign(L.at(-1), who(t));
      }
    }
  for (const [i, o] of OUTER.entries()) {
    if (
      i >= FIXED ||
      o.gone ||
      sq(o.x - x) + sq(o.z - z) > 18 ||
      T.some((t) => !t.ground && t.p[1] > 0.05 && !t.rim && sq(t.p[0] - o.x) + sq(t.p[2] - o.z) < 0.09) ||
      (CLOTH[ref] && o.name === CLOTH[ref].name)
    )
      continue;
    const y = o.made?.high ?? TALL[o.name] ?? 0.9;
    if (y > 0) {
      box([o.x, y / 2, o.z], o.r !== undefined ? [o.r * 0.86, y / 2, o.r * 0.86] : [o.w, y / 2, o.d], o.c ?? 1, o.s ?? 0);
      if (JOIN && o.made) Object.assign(L.at(-1), { who: 'f', k: 'o:' + i, part: '0' });
      else L.at(-1).g = 1; /* 이랑처럼 땅인 것 */
    }
  }
  if (W.size > 400) W.clear();
  W.set(key, L);
  return L;
}
MEMO.push(C, W);
export const posts = (K) =>
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].map(([i, j]) => [
    K.at[0] + K.u[0] * i * (K.half[0] + 0.05) + K.v[0] * j * (K.half[1] + 0.05),
    K.at[2] + K.u[1] * i * (K.half[0] + 0.05) + K.v[1] * j * (K.half[1] + 0.05),
  ]);
