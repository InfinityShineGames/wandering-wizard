// 열과 공기가 겉을 드나드는 셈. 온도는 도, 열은 W/㎡. 무엇의 열인지 모른다. 불꽃도 달군 돌도 쇠도 살도 이 식들 하나를 지난다
import { cbrt } from './shape.js';
const sqrt = Math.sqrt,
  /* 잔잔한 공기가 데려가는 열(W/㎡·도) · 뜨거운 겉이 내는 빛: 슈테판과 볼츠만의 5.67e-8 에 겉이 내는 몫 0.9. 공학 표의 값 */ AIRY = 8,
  RAD = 5.1e-8,
  /* 가린 것을 지나는 열을 셀 때 겉 하나가 막는 만큼. 수백 도의 겉에서 드나드는 열이 1도에 이쯤이다(W/㎡·도) */ HOT = 35,
  /* 재거나 데운 뒤 이만큼 사이에 열이 스민 깊이까지를 한 덩이로 본다(초). 잠정 */ SOAK = 1800;
// 물 1kg 을 데워 김으로 만드는 데 드는 열(J): 여느 물을 80도 올리는 0.33 과 김으로 바꾸는 2.26MJ
export const STEAM = 2.6e6;
const four = (T) => (T + 273) * (T + 273) * (T + 273) * (T + 273);
// T 도의 겉이 air 도의 둘레에 내주는 열
export const loses = (T, air) => AIRY * (T - air) + RAD * (four(T) - four(air));
// 열 q 를 줄곧 받는 겉이 이르는 온도: 받는 만큼 내주게 되는 데. 붙는 온도도 끓을 수 있는지도 이것 하나로 센다
export const level = (q, air) => {
  if (q <= 0) return air;
  /* 위에서부터 내려오며 맞춘다 */ let T = air + q / (AIRY + 5);
  for (let i = 0; i < 24; i++) {
    const K = T + 273,
      d = (loses(T, air) - q) / (AIRY + 4 * RAD * K * K * K);
    T -= d;
    if (d < 0.01) break;
  }
  return T;
};
// 두 온도 사이에서 겉 1㎡ 가 1도에 주고받는 열
export const rate = (a, b) => (Math.abs(a - b) < 0.01 ? AIRY + 4 * RAD * (a + 273) * (a + 273) * (a + 273) : loses(a, b) / (a - b));
// 겉에서 이만큼 깊이까지가 함께 뜨거워진다(m). lead 열이 지나가는 빠르기(W/m·도), dens 무게(kg/㎥), c 1kg 을 1도 데우는 열
export const depth = (lead, dens, c) => sqrt((lead * SOAK) / (dens * c));
// 두께 ÷ 빠르기를 더한 R 을 맞닿아 지나는 몫 · 떨어져 가린 것을 지나 그 뒤로 나오는 몫: 얇은 가리개도 받은 빛의 반은 도로 내준다
export const touching = (R) => 1 / (1 + HOT * R),
  behind = (R) => 1 / (2 + HOT * R);
// 두께 d(m)에 빈틈이 gaps(0 ~ 1)인 것을 지나 드는 공기의 몫. 트인 겉에는 0.01m/s 로 들고, 빈틈으로는 뜨거운 공기 속의 6.7e-5㎡/s 에 빈틈의 1.5제곱을 곱한 빠르기로 번진다(Bruggeman)
export const seeps = (d, gaps) => (gaps < 1e-3 ? 0 : 1 / (1 + (150 * d) / (gaps * sqrt(gaps))));
// 불길이 닿는 높이(m). 세기의 0.4 제곱쯤
const fifth = (K) => {
  const c = cbrt(K);
  return c * sqrt(sqrt(c));
};
export const tall = (W) => 0.23 * fifth(W / 1000);
// 바람 v(m/s) 속의 몸이 공기에 내주는 열(W/㎡·도): 8.3 × v 의 0.6 제곱, 잔잔하면 3.1(ASHRAE 55 · Mitchell 1974)
export const breezy = (v) => Math.max(3.1, v > 0.1 ? (8.3 * v) / fifth(v) : 0);
// 맑은 밤하늘이 땅에 되돌리는 빛은 이 온도의 것이다(도). Swinbank 1963: 0.0552 × 절대온도의 1.5제곱
export const heavens = (air) => 0.0552 * (air + 273) * sqrt(air + 273) - 273;
// 불의 바로 위 z(m)가 받는 열. 불길 속 · 불길이 들락거리는 데 · 더운 김만 오르는 데가 이어진다(McCaffrey 1979, NBSIR 79-1910 의 797 · 62.9 · 21.6)
export const plume = (W, z) => {
  const s = Math.max(1e-3, z) / fifth(W / 1000),
    s13 = cbrt(s),
    up = s < 0.08 ? 797 : s < 0.2 ? 62.9 / s : 21.6 / (s * s13 * s13);
  /* 더운 김이 스치며 25W/㎡·도, 불길의 빛이 검은 겉의 열에 셋 */ return 25 * up + (RAD / 3) * (four(20 + up) - four(20));
};
// a 에서 쪽 u(길이 1)로 n m 를 가는 동안 상자 속에 든 토막 [처음, 끝]. 안 지나면 null
export const chord = (b, a, u, n) => {
  let t0 = 0,
    t1 = n;
  const x = a[0] - b.c[0],
    y = a[1] - b.c[1],
    z = a[2] - b.c[2],
    f = b.f;
  for (let i = 0; i < 3; i++) {
    const k = 6 + i * 3,
      h = f[15 + i],
      p = x * f[k] + y * f[k + 1] + z * f[k + 2],
      r = u[0] * f[k] + u[1] * f[k + 1] + u[2] * f[k + 2];
    if (r < 1e-9 && r > -1e-9) {
      if (p > h || p < -h) return null;
      continue;
    }
    const m = (-h - p) / r,
      q = (h - p) / r;
    t0 = Math.max(t0, Math.min(m, q));
    t1 = Math.min(t1, Math.max(m, q));
    if (t0 >= t1) return null;
  }
  return [t0, t1];
};
// 상자에서 그 점에 가장 가까운 데
export const nearest = (b, p) => {
  const d = [p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]],
    r = [...b.c];
  for (const [ax, h] of [
    [b.u, b.h[0]],
    [b.v, b.h[1]],
    [b.w, b.h[2]],
  ]) {
    const s = Math.max(-h, Math.min(h, d[0] * ax[0] + d[1] * ax[1] + d[2] * ax[2]));
    for (let i = 0; i < 3; i++) r[i] += ax[i] * s;
  }
  return r;
};
