// 살이 뜨겁거나 차서 죽는 셈. 얼마나 깊이 죽나와 얼마나 아픈가가 한 빠르기에서 나온다. 무엇이 닿았는지, 누구의 살인지, 깨어 있는지는 모른다
import { FLOW } from './blood.js';
import { ln, twice } from './num.js';
const sqrt = Math.sqrt,
  lb = (x) => ln(x) / 0.6931471805599453,
  /* 44도의 살은 여섯 시간에 죽고, 1도 오를 때마다 두 배 빠르다(Moritz · Henriques 1947의 627kJ/mol). 42도까지는 그만큼 아문다 */ WARM = 44,
  HOURS = 21600,
  MENDS = 0.25,
  /* 살이 어는 온도(도) · 1도 찬 살갗 1mm 가 어는 데 드는 동안(초): 물이 얼며 내는 열을 언 살이 나른다(Stefan). 물 7할, 언 살 1.8W/m·도 */ ICE = -0.6,
  FROST = 64,
  /* 바탕까지 죽으면 저 혼자 못 아무는 깊이(m): 살갗의 두께 */ SKIN = 0.002,
  /* 아픔이 시작되는 데는 45도다(Hardy · Wolff · Goodell 1940). 거기서는 세 시간에 죽는다. 1초에 죽는 데서 끝까지 아프다 */ ACHES = 13.4;
// T 도의 살이 1초에 죽는 몫
export const dies = (T) => (T > 0 ? Math.max(0, twice(T - WARM) - MENDS) / HOURS : Math.max(0, ICE - T) / FROST);
// 그 살의 아픔 0 ~ 1. 느낌은 빠르기의 로그를 따른다
export const aches = (T) => ((v) => (v > 0 ? Math.max(0, Math.min(1, 1 + lb(v) / ACHES)) : 0))(dies(T));
// sec 초에 죽는 온도. 더운 쪽과 찬 쪽
const kills = (sec, cold) => (cold ? ICE - FROST / sec : WARM + lb(HOURS / sec + MENDS));
// sec 초 받은 살 겉의 온도. x { T 닿은 것의 온도, e 그것이 열을 건네는 힘(√ 빠르기 × 무게 × 데우는 열, 공기처럼 늘 그 온도면 없다), R 사이가 막는 만큼(㎡·도/W), q 빛으로 드는 열(W/㎡) }
// S { T 살의 바탕 온도, e 살의 힘, lead }. 막는 것 없이 닿으면 처음부터 끝까지 두 힘의 가운데이고(heat 의 meet), 막힌 것과 빛은 피가 나르는 만큼까지 서서히 데운다
const cold = (x, S) => x.T < S.T && !(x.q > 0),
  gate = (x, sec) => 1 / Math.max(1e-9, (x.R ?? 0) + (x.e ? (1.128 * sqrt(sec)) / x.e : 0)),
  soaks = (x, S, sec) => ((f) => Math.min(sec, f * f))(S.e / (1.128 * FLOW[cold(x, S) ? 1 : 2]));
export const face = (x, S, sec) => {
  const s = soaks(x, S, sec),
    r = (1.128 * sqrt(s)) / S.e,
    g = gate(x, s);
  return S.T + (r * ((x.q ?? 0) + g * (x.T - S.T))) / (1 + r * g);
};
// 그렇게 받은 살이 죽은 깊이. 살갗의 두께가 1이다. 깊은 데일수록 덜 뜨겁다(가만한 것에 스미는 열: 1 - erf). -ln(1 - erf x) 는 1.128x + 0.637x² 에 가깝다
// 죽은 살에는 피가 안 돌므로 더 깊이 가지만, 산 살의 피가 그 밑에서 나르는 만큼을 넘지는 못한다
export const deep = (x, S, sec) => {
  const T = face(x, S, sec),
    at = kills(sec, T < S.T),
    q = (at - S.T) / (T - S.T);
  if (!(q < 1)) return 0;
  const L = -ln(Math.max(1e-6, q)),
    F = FLOW[T < S.T ? 1 : 2] * (at - S.T),
    far = x.T + ((x.q ?? 0) - F) / gate(x, sec),
    most = T < S.T ? Math.min(T, far) : Math.max(T, far);
  return Math.min((2 * (S.lead / S.e) * sqrt(sec) * (sqrt(1.2724 + 2.5465 * L) - 1.128)) / 1.2732, F ? (S.lead * (most - at)) / F : Infinity) / SKIN;
};
