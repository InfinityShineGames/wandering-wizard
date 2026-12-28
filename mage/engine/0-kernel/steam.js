// 김. 물이 김이 되려는 누름과 그때 드는 열. 젖은 옷도 끓는 솥도 하늘도 봉한 독도 이것 하나를 읽는다
import { exp } from './num.js';
const TC = 647.096,
  PC = 22064,
  /* 김 1kg·도의 J: 온도가 오를 때 누름이 얼마나 가파르게 느는지에 쓴다(Clausius · Clapeyron) */ GAS = 461.5,
  /* 세상의 공기가 누르는 만큼(kPa). 김의 누름이 이것을 넘으면 속에서도 김이 된다 */ AIR = 101.325;
const cl = (T) => Math.max(-60, Math.min(370, T));
// 물이 가득 찬 공기의 김의 누름(kPa). T 물의 온도(도). Wagner · Pruss 의 식(IAPWS). 증기표(NISTIR 5078)와 0 ~ 250도에서 0.01% 안으로 같다
export const steamy = (T) => {
  const K = cl(T) + 273.15,
    q = 1 - K / TC,
    r = Math.sqrt(q);
  return PC * exp((TC / K) * q * (-7.85951783 + 1.84408259 * r + q * q * (-11.7866497 + 22.6807411 * r - 15.9618719 * q + 1.80122502 * q * q * q * q * r)));
};
// 물 1kg 이 김이 되는 열(J). T 그 물의 온도(닿은 것의 온도가 아니다). 증기표에 맞춘 식: 0도 2.50, 20도 2.45, 100도 2.25, 200도 1.94MJ. 물을 그 온도까지 데우는 열은 따로다
export const latent = (T) => ((t) => 2.501e6 - 2360 * t - 0.011 * t * t * t)(cl(T));
// 1도 오르면 누름이 느는 만큼(kPa/도). p 그 온도의 누름
export const steep = (T, p = steamy(T)) => (p * latent(T)) / (GAS * (cl(T) + 273.15) * (cl(T) + 273.15));
// 누름이 p(kPa)인 온도. 공기에 든 김이면 이슬이 맺히는 온도이고, 둘레의 누름이면 물이 끓는 온도다
export const dewy = (p) => {
  if (!(p > 0)) return -60;
  let T = 100 * (Math.sqrt(Math.sqrt(Math.sqrt(p / 0.28868))) - 1.098);
  for (let i = 0; i < 4; i++) {
    const v = steamy(T);
    T = cl(T - (v - p) / steep(T, v));
  }
  return T;
};
export { AIR };
// 물 1kg 을 T 도에서 끓는 데까지 데워 김으로 만드는 데 드는 열(J)
export const boil = (T) => 4190 * Math.max(0, 100 - T) + latent(100);
