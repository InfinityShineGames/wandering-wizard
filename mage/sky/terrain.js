// 땅의 생김새. 엔진도 화면도 이 높이 하나를 쓴다. 물건과 사람이 쓰는 평평한 자리를 0 으로 본 높이(m)이고, 층층의 높이는 자료의 lift 가 더한다
import { GROUND, SPOTS } from './land.js';
import { OUTER, sq } from './solid.js';
import { roadAt } from './nav.js';
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  sm = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
// 어느 기계에서나 같은 값이 나오는 잔물결. 정수로만 섞는다
const hash = (i, j) => {
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(j + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};
const wave = (x, z) => {
  const i = Math.floor(x),
    j = Math.floor(z);
  let f = x - i,
    g = z - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  return (hash(i, j) * (1 - f) + hash(i + 1, j) * f) * (1 - g) + (hash(i, j + 1) * (1 - f) + hash(i + 1, j + 1) * f) * g;
};
export const ripple = (x, z) => wave(x, z) * 0.62 + wave(x * 2.1 + 5, z * 2.1 + 3) * 0.28 + wave(x * 4.3, z * 4.3 + 9) * 0.1;
const far = (o, x, z) => {
  const a = x - o.x,
    b = z - o.z;
  if (o.r !== undefined) return Math.sqrt(a * a + b * b) - o.r;
  const u = Math.max(0, Math.abs(a * o.c - b * o.s) - o.w),
    v = Math.max(0, Math.abs(a * o.s + b * o.c) - o.d);
  return Math.sqrt(u * u + v * v);
};
const FIX = OUTER.slice(),
  { WORN = [] } = GROUND;
// 밟혀서 드러난 흙까지의 거리. 0 이면 한가운데다
export const bare = (x, z) => {
  let d = roadAt(x, z) - 0.55;
  for (const [a, b, r] of WORN) d = Math.min(d, Math.max(0.03, Math.sqrt(sq(x - a) + sq((z - b) * 1.1)) - r));
  return d;
};
// 아무도 쓰지 않는 데일수록 1
const calm = (x, z) => {
  let d = bare(x, z) - 0.5;
  for (const k in SPOTS) {
    const s = SPOTS[k];
    d = Math.min(d, Math.sqrt(sq(x - s.x) + sq(z - s.z)) - s.r - 0.6);
    if (d <= 0) return 0;
  }
  for (const o of FIX) {
    d = Math.min(d, far(o, x, z) - 0.35);
    if (d <= 0) return 0;
  }
  return sm(0, 2.6, d);
};
export const height = (x, z) => (GROUND.shape ? GROUND.shape(x, z, { calm: () => calm(x, z), ripple, sm, road: roadAt(x, z) }) : 0),
  lift = GROUND.lift ?? (() => 0);
