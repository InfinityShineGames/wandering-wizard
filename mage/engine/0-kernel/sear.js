// 살이 뜨겁거나 차서 죽는 셈. 살갗에서 속으로 켜마다 지금의 온도와 죽어 간 만큼을 지니고, 열이 켜에서 켜로 건너간다. 얼마나 깊이 죽나와 얼마나 아픈가가 한 빠르기에서 나온다
// 지난 일은 그 온도와 죽어 간 만큼에만 남는다. 1초씩 세므로 한 번에 세든 나눠 세든 같다. 무엇이 닿았는지, 누구의 살인지, 깨어 있는지는 모른다
import { FLOW } from './blood.js';
import { ln, twice } from './num.js';
const sqrt = Math.sqrt,
  /* 44도의 살은 여섯 시간에 죽고, 1도 오를 때마다 두 배 빠르다(Moritz · Henriques 1947의 627kJ/mol). 42도까지는 그만큼 아문다 */ WARM = 44,
  HOURS = 21600,
  MENDS = 0.25,
  /* 살이 어는 온도(도) · 1도 찬 살갗 1mm 가 어는 데 드는 동안(초): 물이 얼며 내는 열을 언 살이 나른다(Stefan). 물 7할, 언 살 1.8W/m·도 */ ICE = -0.6,
  FROST = 64,
  /* 바탕까지 죽으면 저 혼자 못 아무는 깊이(m): 살갗의 두께 */ SKIN = 0.002,
  /* 아픔이 시작되는 데는 45도다(Hardy · Wolff · Goodell 1940). 거기서는 세 시간에 죽는다. 1초에 죽는 데서 끝까지 아프다 */ ACHES = 13.4,
  /* 켜의 두께. 열이 그 켜를 건너는 동안의 제곱근(√초)으로 재므로 무엇의 켜든 같다. 살에서는 0.1mm 에서 5mm 까지 */ SHEETS = [0.4, 0.6, 1, 2, 4, 8, 16],
  /* 겉에서 그 켜의 끝까지 */ REACH = SHEETS.map((_, i) => SHEETS.slice(0, i + 1).reduce((s, v) => s + v, 0));
// T 도의 살이 1초에 죽어 가는 몫. 0보다 작으면 아문다
export const dies = (T) => (T > 0 ? (twice(T - WARM) - MENDS) / HOURS : Math.max(0, ICE - T) / FROST);
// 그 살의 아픔 0 ~ 1. 느낌은 빠르기의 로그를 따른다
export const aches = (T) => ((v) => (v > 0 ? Math.max(0, Math.min(1, 1 + ln(v) / 0.6931471805599453 / ACHES)) : 0))(dies(T));
// 닿은 것 x { T 그 온도, e 그것이 열을 건네는 힘(√ 빠르기 × 무게 × 데우는 열. 공기처럼 늘 그 온도면 없다), h 겉에서 그 온도인 데까지가 막는 만큼, R 사이가 막는 만큼(㎡·도/W), press 살을 누르나 }, 살 S { T 바탕 온도, e, lead }
// 살 겉이 이를 수 있는 가장 먼 온도. 이것이 안 상할 온도면 볼 것이 없다
export const rests = (x, S) => ((r) => S.T + ((x.T - S.T) * r) / (r + (x.R ?? 0)))(x.press ? REACH.at(-1) / S.e : 1 / FLOW[2]);
// 닿기 앞의 살과, 거기 닿는 것의 켜 { L 살의 켜마다 온도, D 켜마다 죽어 간 만큼(1이면 죽었다), A 닿은 것의 켜마다 x.T 에서 벗어난 만큼, F 살 겉의 온도 }
export const fresh = (S) => ({ L: SHEETS.map(() => S.T), D: SHEETS.map(() => 0), A: [], F: S.T });
// 죽은 깊이. 살갗의 두께가 1이다
export const depth = ({ D }, S) => D.reduce((s, d, i) => s + (Math.min(1, d) * SHEETS[i] * S.lead) / S.e, 0) / SKIN;
// n 초 뒤의 그 살. 켜마다 앞뒤의 켜와 열을 주고받고, 산 켜는 피와도 주고받는다. 그 초의 끝의 온도로 풀므로 커지며 흔들리지 않는다
export const soak = ({ L, D, A }, x, S, n) => {
  const m = SHEETS.length,
    k = x.e ? Math.max(1, REACH.filter((v) => v <= x.h * x.e).length) : 0,
    near = Array.from({ length: k }, (_, i) => x.T + (A?.[i] ?? 0)),
    /* 닿은 것의 속에서 겉으로, 살 겉에서 속으로 */ T = [...near].reverse().concat(L),
    size = (i) => SHEETS[i < k ? k - 1 - i : i - k],
    e = (i) => (i < k ? x.e : S.e),
    half = (i) => size(i) / 2 / e(i),
    /* 켜 i 와 그 앞 켜 사이로 1도에 건너는 열 */ G = T.map((_, i) => (i === 0 ? 1 / Math.max(1e-9, half(0) + (k ? Math.max(0, x.h - REACH[k - 1] / x.e) : (x.R ?? 0))) : 1 / (half(i - 1) + half(i) + (i === k ? (x.R ?? 0) : 0)))),
    end = 1 / half(k + m - 1),
    /* 살갗의 켜마다 피가 1도에 나르는 열 [찬 쪽, 더운 쪽]. 눌린 살에는 피가 안 돈다 */ veins = SHEETS.map((v, i) => (x.press ? 0 : Math.max(0, Math.min(v, (SKIN * S.e) / S.lead - REACH[i] + v)) * (S.lead / S.e / SKIN))),
    dead = [...D];
  for (let s = 0; s < n; s++) {
    /* 앞에서 뒤로 지우고 뒤에서 앞으로 채운다 */ const c = [],
      d = [];
    for (let i = 0; i < k + m; i++) {
      const C = size(i) * e(i),
        next = i < k + m - 1 ? G[i + 1] : end,
        blood = i < k ? 0 : FLOW[T[i] < S.T ? 1 : 2] * veins[i - k] * Math.max(0, 1 - dead[i - k]),
        b = C + G[i] + next + blood - (i ? G[i] * c[i - 1] : 0);
      c[i] = next / b;
      d[i] = (C * T[i] + blood * S.T + (i ? G[i] * d[i - 1] : G[0] * x.T) + (i === k + m - 1 ? end * S.T : 0)) / b;
    }
    for (let i = k + m - 1; i >= 0; i--) T[i] = d[i] + (i < k + m - 1 ? c[i] * T[i + 1] : 0);
    for (let i = 0; i < m; i++) if (dead[i] < 1) dead[i] = Math.max(0, dead[i] + dies(T[k + i]));
  }
  return { L: T.slice(k), D: dead, A: T.slice(0, k).reverse().map((v) => v - x.T), F: T[k] + ((k ? T[k - 1] : x.T) - T[k]) * half(k) * G[k] };
};
