// 빛. 해와 하늘과 뜨거운 겉이 내는 만큼, 안개가 거르는 만큼, 그 빛에서 눈이 가르는 만큼. 이 식들은 온도와 거리와 해의 높이만 안다
import { RISE, SET } from './day.js';
import { exp, HALFTURN, ln, pow, sin, twice } from './num.js';
const /* 공기 밖의 볕(W/㎡). 공기를 곧게 지나면 0.7이 남고, 비스듬하면 지나는 만큼 더 준다(Meinel 1976) */ SPACE = 1353,
  CLEAR = 0.7,
  /* 맑은 하늘이 흩어 보내는 몫(곧은 볕의) · 다 덮은 구름이 앗는 몫(Kasten · Czeplak 1980) */ BLUE = 0.1,
  SHUTS = 0.75;
/* 볕 1W 의 밝기(lm). 해와 하늘이 거의 같다 */ export const LUMENS = 110;
/* 달 없는 맑은 밤하늘(lx) · 해가 막 진 하늘(lx). 해가 3도 더 내려갈 때마다 열에 하나로 준다 */ const STARS = 0.002,
  DUSK = 400;
// 해가 있는 쪽과 그 높이. 우선은 쪽만 둔다: 동쪽(x 의 큰 쪽)에서 떠서 머리 위를 지나 서쪽으로 진다. h 시(0 ~ 24). { to 해로 가는 쪽, up 높이의 사인(지면 0보다 작다), deg 땅 밑으로 내려간 도 }
export const sunAt = (h) => {
  const a = (HALFTURN * (h - RISE)) / (SET - RISE),
    up = a > 0 && a < HALFTURN ? sin(a) : 0;
  return { to: [sin(a + HALFTURN / 2), sin(a), 0], up, deg: up > 0 ? 0 : (180 / (SET - RISE)) * Math.min(Math.abs(h - RISE), Math.abs(h - SET), Math.abs(h - 24 - RISE), Math.abs(h + 24 - SET)) };
};
// 땅에 온 볕(W/㎡). up 해의 높이, veil 구름과 안개가 덮은 몫 0 ~ 1. { sun 해를 마주 본 겉에 곧게 오는 것, sky 트인 데 누운 겉에 하늘에서 고루 오는 것 }
export const daylight = (up, veil) => {
  if (!(up > 0)) return { sun: 0, sky: 0 };
  const beam = SPACE * pow(CLEAR, pow(1 / (up + 0.025), 0.678));
  return { sun: beam * (1 - veil), sky: Math.max(0, beam * up * ((1 + BLUE) * (1 - SHUTS * pow(veil, 3.4)) - (1 - veil))) };
};
// 해 없이 하늘이 내는 밝기(lx): 어스름과 별
export const dusk = (deg, veil) => ((DUSK * twice(-(deg / 3) * 3.3219) + STARS) * (1 - SHUTS * pow(veil, 3.4)));
/* 아무리 캄캄해도 이보다 식은 겉의 빛은 못 본다(도). 어둠에 익은 눈이 잿빛으로 알아보기 시작하는 온도다(Lummer 1897) */ export const DIM = 400;
// 뜨거운 겉 1㎡ 가 내는 보이는 빛(lm). 눈이 가장 잘 보는 빛깔(0.6μm)의 플랑크 식이다. 525도에서 캄캄한 데서 보이기 시작한다(드레이퍼)
export const glows = (T) => (T > DIM ? 1.64e11 * exp(-23980 / (T + 273)) : 0);
/* 불꽃이 내는 보이는 빛(lm, 타는 열 1W 마다). 초 하나가 80W에 12.6lm 이다 */ export const FLAME = 0.157;
// 넓이 A(㎡)의 겉이 낸 것 1 가운데 d(m) 떨어진 겉 1㎡ 에 오는 몫. 가까우면 낸 겉에서 고르다
export const falls = (A, d) => 1 / (A + 12.566 * d * d);
// 안개 속을 d(m) 지나고 남는 몫(비어 · 람베르트). 짙은 안개(1)에서는 60m 앞의 것이 안 보인다: 다름이 50에 하나로 준다(코슈미더)
export const hazy = (fog, d) => (fog > 0 ? exp((-3.912 * fog * d) / 60) : 1);
// 이 밝기(lx)에서 눈이 한낮의 얼마만큼 가르나 0 ~ 1. 0.7lx(보름달의 세 배)에서 반이다. 눈의 밝기와 가르는 만큼을 잰 곡선(Shlaer 1937)에 맞춘 것
const HALF = 0.74,
  BEND = 0.42;
export const eyes = (lux) => (lux > 0 ? 1 / (1 + pow(HALF / lux, BEND)) : 0);
// 거꾸로: 눈이 그만큼 가르는 밝기(lx)
export const luxOf = (b) => (b >= 1 ? Infinity : b > 0 ? HALF * exp(ln(b / (1 - b)) / BEND) : 0);
