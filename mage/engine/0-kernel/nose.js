// 코. 냄새는 겉에서 나와 공기에 실려 퍼지는 물질이다. 맡는 법칙과 「가까이서 맡았는데 안 났다」를 아는 마음이 이 식을 함께 쓴다
import { exp } from './num.js';
/* 세기 1인 것의 냄새가 잔잔한 데서 닿는 데(m) · 세기를 적는 자: 표의 냄새(0 ~ 1)는 겉이 이만한 것(㎡, 주먹만 한 열매 하나) 하나가 내는 만큼이다. 잠정 */ const SMELL = 5,
  PIECE = 0.06,
  /* 저절로 섞이는 공기 · 바람이 섞는 공기(㎡/s, 바람 1m/s 마다). 사람 키 높이의 섞임(0.4 × 마찰 빠르기 × 높이) */ CALM = 0.01,
  STIRS = 0.04;
/* 코앞. 이 안은 다 같고, 바람이 불어도 맡는다(m). 잠정 */ export const SNIFF = 0.3;
/* 냄새의 세기는 가까스로 갈린다: 네 곱쯤 달라야 다른 줄 안다(gist 의 넷째 결). 잠정 */ export const COARSE = 4;
/* 같은 냄새를 줄곧 맡으면 코가 무뎌진다. 느끼는 세기가 이만한 분마다 셋에 하나로 준다. 몇 분이면 거의 안 난다는 것(후각의 순응)을 기억으로 적음. 잠정 */ const DULLS = 5;
// 냄새 나는 데에 min 분 있으면 처음 세기 그대로 몇 분을 맡은 셈인가
export const whiff = (min) => DULLS * (1 - exp(-min / DULLS));
// 겉넓이 S(㎡)에서 나는 세기. 스치는 공기가 겉에서 실어 가므로 넓이만큼이다. 하나로 적든 여럿으로 적든 같다
export const pours = (v, S) => (v * S) / PIECE;
export const wafts = (strong) => SMELL * strong;
// 세기 strong 인 것이 1초에 내는 냄새: 1㎥ 를 겨우 맡을 만큼(1)으로 채우는 부피(㎥). scent 의 잔잔한 데의 식과 같은 물질이다(한 점에서 번지는 것은 4πDr 로 나눈 것)
export const emits = (strong) => 4 * 3.1416 * CALM * wafts(strong);
// W 로 타는 불에서 나는 연기의 세기. 마른 나무 1kg(15MJ)에 7g 이 나고, 1㎥ 에 0.1mg 이면 겨우 맡는다. 앞의 것은 화덕을 잰 값 5 ~ 10g/kg, 뒤의 것은 잠정
export const smokes = (W) => (W * 7e-3) / 15e6 / 1e-7 / emits(1);
// 난 데에서 r m(막힌 데는 둘러 간 길) 떨어진 데의 진하기. 1이면 겨우 맡는다. x 그 가운데 바람이 불어 가는 쪽으로 간 만큼(m, 거꾸로면 0보다 작다), u 바람(m/s)
// 한결같은 바람 속의 한 점에서 퍼지는 것을 푼 식이다. 바람이 없으면 거리에 반비례하고, 바람이 불면 불어 가는 쪽으로만 간다
export const scent = (strong, r, x = 0, u = 0) => (wafts(strong) / Math.max(SNIFF, r)) * (r < SNIFF ? 1 : exp((-Math.max(0, r - x) * u) / (2 * (CALM + STIRS * u))));
