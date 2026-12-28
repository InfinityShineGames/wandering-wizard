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
// 겉에서 이만큼 깊이까지가 함께 뜨거워진다(m). lead 열이 지나가는 빠르기(W/m·도), dens 무게(kg/㎥), c 1kg 을 1도 데우는 열
export const depth = (lead, dens, c) => sqrt((lead * SOAK) / (dens * c));
// 흐르는 것은 찬 쪽이 내려앉아 섞인다. 끈끈한 만큼 얇은 켜는 못 돈다. 그 켜의 두께(m): 부력이 끈끈함과 번짐을 1708배 이기는 데(Rayleigh). visc 걸쭉함(Pa·s), 없으면 흐르지 않거나 알갱이라 안 섞인다. 1도 차이로, 불어나는 몫은 물의 2e-4 로 센다
export const stills = (m) => (m.visc === undefined ? Infinity : cbrt((1708 * m.visc * m.lead) / (9.8 * 2e-4 * m.dens * m.dens * m.c)));
// 두께 ÷ 빠르기를 더한 R 을 맞닿아 지나는 몫 · 떨어져 가린 것을 지나 그 뒤로 나오는 몫: 얇은 가리개도 받은 빛의 반은 도로 내준다
export const touching = (R) => 1 / (1 + HOT * R),
  behind = (R) => 1 / (2 + HOT * R);
// 잔 빈틈을 지나 드는 공기의 몫. 트인 겉에는 0.01m/s 로 들고, 빈틈으로는 뜨거운 공기 속의 6.7e-5㎡/s 로 번진다. d 는 두께(m)를 빈틈의 1.5제곱으로 나눈 것이다(Bruggeman)
export const seeps = (d) => 1 / (1 + 150 * d);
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
// 오르는 더운 김에서 옆으로 d m 벗어난 데에 남는 몫. 가운데가 가장 세고 종 모양으로 약해지며, z m 오르면 그 폭이 0.12z 만큼 넓어진다(Heskestad 1984). 불의 겉에 붙은 김의 두께 2cm 는 잠정
export const strays = (d, z) => {
  if (d <= 0) return 1;
  const b = 0.02 + 0.12 * Math.max(0, z),
    x = (d / b) * (d / b);
  /* e 의 -x 제곱을 나눗셈으로 */ return 1 / (1 + x * (1 + (x / 2) * (1 + (x / 3) * (1 + x / 4))));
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
// 물낯에서 나가는 김이 가져가는 열(W/㎡). 물의 증기압을 여덟 제곱으로 어림한 식(Bosen 1960, 0 ~ 100도에서 몇 % 안)과 루이스의 비(16.5 × 스치는 열)
const press = (T) => {
  const x = 1.098 + T / 100,
    y = x * x,
    z = y * y;
  return 288.68 * z * z;
};
export const steams = (T, air) => 0.0165 * AIRY * Math.max(0, press(Math.min(110, T)) - 0.7 * press(air));
// 작은 것부터 더한다: 번호의 차례가 끝자리에 새지 않게
export const sum = (L) => L.sort((a, b) => a - b).reduce((s, v) => s + v, 0);
// 잔잔한 데서도 더운 겉은 제 둘레의 공기를 끌어올린다(W/㎡·도): 온도 차의 넷째 제곱근을 따른다. 1.6 은 30cm 쯤인 겉의 값(공학 표의 1.42 × (차 ÷ 높이)의 넷째 제곱근)
const lifts = (d) => 1.6 * sqrt(sqrt(Math.abs(d)));
// 여럿이 sec 초 동안 열을 주고받는다. 준 만큼 받는다: 하나가 잃은 열은 다른 것이 얻었거나 바깥으로 나갔다
// N [{ T 도, C 1도 데우는 열(J), A 공기에 드러난 넓이(㎡), W 불에서 껍질까지 든 열(W), sky 겉에 닿은 볕과 하늘의 열(W), wet 젖은 넓이, fix 온도가 안 변하는 것(타는 것, 산 몸),
//   air 둘레의 공기(도), hc 스치는 바람이 데려가는 열(W/㎡·도), Ri 속의 가운데에서 겉까지가 막는 만큼(㎡·도/W), E 땅처럼 온도가 정해진 바깥 [[1도에 건너는 열, 도]],
//   top 물이 끓어 더 못 넘는 온도. 넘치는 열은 나중의 온도에 얹혀 나오고, 김으로 바꾸는 것은 부른 쪽이다 }]
// L [{ i, j, G 맞닿아 1도에 건너는 열(W/도), K 마주 보는 넓이(㎡) }]
// → [{ T 나중의 온도, got 얻은 열(J), air 공기로 나간 열, wet 김이 가져간 열, out 땅으로 나간 열(J) }]. 차례를 바꿔도 같다
export const settle = (N, L, air, sec) => {
  const of = N.map(() => []),
    face = N.map(() => 0);
  for (const l of L) {
    of[l.i].push([l.j, l]);
    of[l.j].push([l.i, l]);
  }
  /* 빛으로 마주 보는 넓이는 제 넓이를 넘지 못한다 */ N.forEach((n, i) => (face[i] = Math.min(1, n.A / Math.max(1e-9, sum(of[i].map(([, l]) => l.K ?? 0))))));
  const K = (l) => (l.K ?? 0) * Math.min(face[l.i], face[l.j]),
    seen = N.map((_, i) => sum(of[i].map(([, l]) => K(l)))),
    at = (n) => n.air ?? air;
  let T = N.map((n) => n.T);
  const flow = (i, t) => {
    const n = N[i],
      a = at(n),
      F = of[i].map(([j, l]) => (l.G ?? 0) * (T[j] - t) + K(l) * RAD * (four(T[j]) - four(t))),
      hc = Math.max(n.hc ?? AIRY, lifts(t - a)),
      open = Math.max(0, n.A - seen[i]),
      /* 겉이 막는 만큼 겉은 속보다 덜 뜨겁다 */ h = n.A * hc + (Math.abs(t - a) > 1e-9 ? (open * RAD * (four(t) - four(a))) / (t - a) : 0),
      b = n.A > 0 ? 1 / (1 + ((n.Ri ?? 0) * h) / n.A) : 1;
    return { in: sum(F), W: (n.W ?? 0) + (n.sky ?? 0) * b, air: h * b * (t - a), wet: ((n.wet ?? 0) * hc * steams(t, a)) / AIRY, out: sum((n.E ?? []).map(([g, T0]) => g * (t - T0))) };
  };
  for (let r = 0; r < 80; r++) {
    let most = 0;
    const next = N.map((n, i) => {
      if (n.fix) return n.T;
      let t = T[i];
      const g = sum(of[i].map(([, l]) => l.G ?? 0)) + sum((n.E ?? []).map((x) => x[0]));
      for (let s = 0; s < 6; s++) {
        const f = flow(i, t),
          x = t + 273,
          d = (n.C * (t - n.T)) / sec - f.W - f.in + f.air + f.wet + f.out,
          m = n.C / sec + g + n.A * Math.max(n.hc ?? AIRY, lifts(t - at(n))) + 4 * RAD * n.A * x * x * x + (n.wet ?? 0) * ((steams(t + 0.5, at(n)) - steams(t - 0.5, at(n))) || 0);
        t -= d / m;
        if (Math.abs(d / m) < 1e-4) break;
      }
      t = Math.min(t, n.top ?? Infinity);
      most = Math.max(most, Math.abs(t - T[i]));
      return t;
    });
    T = next;
    if (most < 1e-3) break;
  }
  /* 마지막에 오간 열로 온도를 정한다. 그래서 합이 맞는다 */ return N.map((n, i) => {
    const f = flow(i, T[i]),
      got = (f.W + f.in - f.air - f.wet - f.out) * sec;
    return { T: n.fix ? n.T : n.T + got / n.C, got, air: f.air * sec, wet: f.wet * sec, out: f.out * sec, W: f.W * sec };
  });
};
// 두 것이 맞닿은 데의 온도: 열을 머금고 내주는 힘(√ 빠르기 × 무게 × 데우는 열)대로 만난다. 쇠는 제 온도 그대로 닿고, 천은 뜨거워도 미지근하다
const pull = (m) => sqrt(m.lead * m.dens * m.c);
export const meet = (a, Ta, b, Tb) => (Ta * pull(a) + Tb * pull(b)) / (pull(a) + pull(b));
// 열 q(W/㎡)를 sec 초 쬔 겉이 붙나. crit 붙기까지 버티는 열, T 지금 온도. 버티는 열을 넘고, 두꺼운 것의 겉이 그 동안 붙는 온도에 이르러야 한다(π/4 × 빠르기 · 무게 · 데우는 열, Quintiere)
export const kindles = (m, crit, T, q, sec) => {
  const at = level(crit, 20);
  return T >= at || (q + loses(T, 20) >= crit && q * sqrt(sec) >= sqrt(0.785) * pull(m) * Math.max(0, at - T));
};
// 추위 1 은 몸 전체가 0.03도 식은 것이다. 100 이면 3도다. 그만큼 식는 데 잃는 열(J)은 몸무게를 따른다: 63kg 어른이면 6.6kJ, 겉 1㎡ 에 3.6kJ 쯤이라 40 이 추운 데서 일하는 사람의 한도(40Wh/㎡, ISO 11079)다
export const chills = (kg, c) => 0.03 * kg * c;
