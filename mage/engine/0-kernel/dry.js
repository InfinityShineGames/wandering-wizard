// 드러난 물이 공기로 나가는 셈. 그 물이 속에 있든 겉에 있든 그릇이나 웅덩이에 고여 있든 이 식 하나를 지난다. 김은 열과 같은 켜를 지나 나가므로 스치는 공기도 하나를 읽는다(루이스의 비)
import { lifts } from './heat.js';
import { latent, steamy, steep } from './steam.js';
// 김의 누름 1kPa 이 옮기는 열은 온도 1도가 옮기는 열의 이 곱절이다(도/kPa, ASHRAE) · 여느 온도의 겉이 둘레와 빛으로 주고받는 열(W/㎡·도)
const LEWIS = 16.5,
  SHINE = 5.5;
// 공기에 든 물의 누름(kPa). 이슬이 맺히는 온도가 말한다
export const vapor = (air, dew) => steamy(Math.min(air, dew));
// 드러난 물 한 데가 나가는 빠르기. 온도 T 를 넣으면 [얻는 열(W, 나가면 0보다 작다), 1도 오르면 달라지는 W, 나가는 kg/s]. 열의 셈(0-kernel/heat.js settle)이 이것을 받아 온도와 함께 푼다
// A 넓이(㎡), hc 스치는 공기가 데려가는 열(W/㎡·도), has 공기에 든 물의 누름(kPa), air 공기의 온도. 없으면 바람이 없어도 더운 겉이 끌어올리는 공기를 안 센다
// free 물이 얼마나 자유로운가 0 ~ 1, rate 속에서 겉까지 나오는 끝(kg/s), most 그동안 나갈 수 있는 끝(kg/s)
// fills 1초에 1kg씩 나가면 그동안 둘레의 공기에 차오르는 누름(kPa). 막힌 데의 공기는 찰수록 덜 받고, 내놓을수록 덜 내놓는다. 끝난 때의 공기로 풀어 오래 두어도 넘치지 않는다
// bind 붙드는 힘(kg)과 kg 벌써 든 물: 붙드는 것은 공기의 물기와 비길 만큼까지만 빨아들인다. 뜨거울수록 그 끝이 낮다. sec 그동안(초)
export const leaves = ({ A, hc, has, air, free = 1, rate = Infinity, most = Infinity, bind, kg = 0, sec = 1, fills = 0 }) => (T) => {
  const p = steamy(T),
    L = latent(T),
    bare = (A * LEWIS * (air === undefined ? hc : Math.max(hc, lifts(T - air)))) / L,
    g = bare / (1 + bare * fills),
    d = g * (free * p - has),
    b = g * free * steep(T, p);
  if (d <= 0) {
    const a = has / p,
      room = bind === undefined || a >= 1 ? Infinity : Math.max(0, (bind * a) / (1 - a) - kg) / sec;
    return -d > room ? [room * L, 0, -room] : [-d * L, -b * L, d];
  }
  const f = rate === Infinity ? 1 : rate / (rate + d);
  return d * f >= most ? [-most * L, 0, most] : [-d * f * L, -b * f * f * L, d * f];
};
// 제 열이 없는 젖은 겉 1㎡ 에서 1초에 나가는 물(kg). 0보다 작으면 공기에서 든다. 마르며 식는 만큼까지 함께 푼 것이다(Penman). glow 겉이 받는 볕에서 하늘로 내준 열을 뺀 것(W/㎡)
export const dries = ({ air, has, hc, glow = 0, free = 1 }) => {
  const p = steamy(air),
    s = free * steep(air, p),
    h = hc + SHINE,
    b = LEWIS * hc;
  return (b * (h * (free * p - has) + s * glow)) / (h + b * s) / latent(air);
};
