// 드러난 물이 공기로 나가는 셈. 그 물이 속에 있든 겉에 있든 그릇이나 웅덩이에 고여 있든 이 식 하나를 지난다
import { steamy } from './stuff.js';
// 물낯에서 마르는 만큼(kg/㎡·날·kPa)과 바람 1m/s 가 보태는 몫(Penman 1948) · 물 1kg 이 김이 되는 열(J) · 마르며 식는 만큼을 정하는 수(kPa/도, 습도계 상수)
const PAN = 2.6,
  GUST = 0.54,
  LATENT = 2.45e6,
  GAMMA = 0.066,
  /* 겉으로 드나드는 열(W/㎡·도) */ FACE = 35;
// 맑은 한낮의 볕 가운데 겉이 받는 만큼(W/㎡)
export const GLOW = 420;
// 겉이 맑은 하늘로 내주는 열(W/㎡). FAO 56의 40 ~ 100 가운데. 잠정
export const SHEDS = 60;
// 공기에 든 물의 압력(kPa). 이슬이 맺히는 온도가 말한다
export const vapor = (air, dew) => steamy(Math.min(air, dew));
// 젖은 겉 1㎡ 에서 하루에 나가는 물(kg). 0보다 작으면 공기에서 든다
// air 기온, has 공기에 든 물의 압력(kPa), wind 스치는 바람(m/s), glow 겉이 받는 볕에서 하늘로 내준 열을 뺀 것(W/㎡), free 물이 얼마나 자유로운가 0 ~ 1, hot 겉이 저 스스로 뜨거우면 그 온도
export const dries = ({ air, has, wind, glow = 0, free = 1, hot }) => {
  const blow = PAN * (1 + GUST * wind);
  /* 뜨거운 것은 드는 열이 김으로 바꿀 만큼까지만 */ if (hot !== undefined && hot > air) return Math.min(blow * (free * steamy(hot) - has), blow * Math.max(0, steamy(air) - has) + (FACE * (hot - air) * 86400) / LATENT);
  /* 볕이 준 열과 마른 바람이 함께 말린다. 마르며 식으므로 바람 쪽은 그만큼 덜하다(Penman) */ const bend = (steamy(air + 1) - steamy(air - 1)) / 2;
  return (bend * ((glow * 86400) / LATENT) * free + GAMMA * blow * (free * steamy(air) - has)) / (bend + GAMMA);
};
