// 몸이 쓴 힘. 한 일과 걸은 길과 진 무게에서 몸이 태운 것(J)이 나오고, 거기서 허기와 지침과 몸의 열이 나온다. 무슨 일을 했는지는 모른다
export const KCAL = 4184;
const 
  /* 근육은 태운 것의 넷째만 일로 바꾼다(손일과 자전거에서 재면 0.2 ~ 0.25) */ GOOD = 0.25,
  /* 짐 지고 걷기의 식(Pandolf · Givoni · Goldman 1977): 1.5W + 2(W+L)(L/W)² + (W+L)(1.5V² + 0.35·V·기울기%). 빠르기의 몫은 여느 걸음 1.35m/s에서 1kg · 1km에 0.48kcal다 */ STAND = 1.5,
  HOLD = 2,
  STEP = 1.5,
  CLIMB = 35,
  /* 뛰면 빠르기와 상관없이 1kg · 1km에 1kcal다(Margaria 1963). 둘 가운데 덜 드는 걸음을 고른다 */ RUN = 4.19,
  /* 물을 헤치는 몸의 너비(m) × 저항 계수 × 물의 무게 ÷ 2. 잠정 */ WADE = 0.35 * 500,
  /* 가만히 누운 몸이 태우는 것: 1kg · 1시간에 1kcal(1 MET). 먹은 것을 삭이는 데 1할이 더 든다. 자면 0.95, 깨어 앉으면 1.2 (Compendium of Physical Activities 2011) */ MET = 1.1,
  SLEEP = 0.95,
  AWAKE = 1.2,
  /* 끝까지 떨면 가만히 있을 때의 세 곱절을 태운다(더 태우는 것이 이 곱절) */ SHAKE = 2,
  /* 여느 어른(힘 1)이 하루에 더 태울 수 있는 끝: 한 분에 4.2kcal로 여덟 시간(Lehmann 1953, Müller 1953의 이어 일하는 한도) */ DAY = 4.2 * 480;
// 걸은 동안 더 태운 것 { J, out 그 가운데 바깥에 한 일: 들어 올린 높이와 헤친 물 }. kg 몸, load 짐, v 빠르기(m/s), d 간 거리, up 오른 높이, deep 헤친 물의 깊이(m)
export const strides = ({ kg, load, v, d, up, deep }) => ({ J: (kg + load) * (Math.min(STEP * v, RUN) * d + CLIMB * up) + (WADE * deep * v * v * d) / GOOD, out: (kg + load) * 9.8 * up + WADE * deep * v * v * d });
// 서서 버티는 데 앉은 것보다 더 드는 것(W). 짐이 몸에 견주어 무거울수록 빠르게 는다
export const bears = (kg, load) => Math.max(0, STAND - (AWAKE * KCAL) / 3600) * kg + HOLD * (kg + load) * (load / kg) * (load / kg);
// 태운 1kcal마다 드는 물(L): 자면 숨과 살로 스며 나가는 만큼, 깨어 있으면 오줌과 땀까지. 하루에 1kcal마다 1.7mL (여느 어른 1 ~ 1.5, 더운 데서 더)
export const drains = (asleep) => (asleep ? 0.00101 : 0.00196);
// 떠는 몸이 더 태우는 것(W). still 가만히 있을 때 태우는 것(W), cold 추위 0 ~ 100
export const shakes = (still, cold) => (SHAKE * still * cold) / 100;
// 태운 것 가운데 숨과 살로 스며 나가는 물이 가져가는 몫(ASHRAE 55)
export const LUNG = 0.25;
// 가만히 있는 몸이 한 시간에 태우는 kcal. 몸무게의 4분의 3제곱을 따른다(Kleiber). 60kg에서 1kg에 1kcal
export const idles = (kg, asleep, age) => {
  const r = kg / 60;
  return 60 * Math.sqrt(r * Math.sqrt(r)) * MET * (asleep ? SLEEP : AWAKE) * Math.max(0.8, 1 - 0.005 * Math.max(0, age - 50));
};
// 태운 것 { J, out } 이 몸에 남기는 것 { burn 태운 것(J), out 그 가운데 바깥에 한 일(J), tired 지침 }. 허기 · 숨 · 더위는 저마다 따로 세지 않고 모인 burn 하나에서 나온다(2-law/live.js). b { strong, age }: 쉰부터 해마다 1%씩 덜 버틴다
export const costs = ({ J, out = 0 }, b) => ({ burn: J, out, tired: (100 * J) / KCAL / (DAY * Math.max(0.1, b.strong) * Math.max(0.5, 1 - 0.01 * Math.max(0, b.age - 50))) });
// 같은 것을 W 로
export const rests = (kg, asleep, age) => (idles(kg, asleep, age) * KCAL) / 3600;
// 손에 든 채 버티는 데 드는 것(W/kg): 한 분에 1kg마다 0.06kcal (Garg · Chaffin · Herrin 1978)
export const HELD = (0.06 * KCAL) / 60;
// 버티는 근육은 힘을 잃는다. 1초에 힘껏의 몫 × FADE 만큼 지치고 지친 것의 MEND 만큼이 돌아온다(Frey-Law · Looft · Heitsman 2012의 팔꿈치). 놓고 쉬면 피가 돌아 열두 배로 돌아온다(Rakshit 2021이 무릎에서 잰 값. 팔은 잠정)
const FADE = 0.00912,
  MEND = 0.00094,
  FLOW = 12;
// f(힘껏의 몫)로 s초를 버틴 뒤 잃은 힘. weak 앞에 잃은 만큼 0~1. 언제까지 버티나는 적지 않는다: 남은 힘이 짐보다 작아지는 때다. 1할이 안 되는 짐은 줄곧 든다
export const fades = (weak, f, s) => {
  const free = MEND / (FADE + MEND),
    back = MEND * (1 + (FLOW - 1) * Math.max(0, 1 - f / free));
  return Math.min(1, (weak + FADE * Math.min(1, f) * s) / (1 + back * s));
};
// 손과 팔이 바깥에 한 일 J 에서
export const toils = (J, b) => costs({ J: J / GOOD, out: J }, b);
