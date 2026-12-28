// 산 몸이 제 온도를 지키는 셈. 피가 속의 열을 살갗으로 나르고, 열이 남으면 땀이 살갗을 적신다. 나머지(식고 데워지고 마르는 것)는 여느 물건과 같다. 두 마디 모형(Gagge 1971, ASHRAE 55의 SET)
// 편한 몸의 살갗과 속의 온도(도)
export const EASY = [33.7, 36.8];
// 느낌 1은 온몸이 이만큼 식거나 데워진 것이다(도). 100이면 3도. 옷 입고 추운 데서 일하는 사람의 한도(40Wh/㎡, ISO 11079)가 40쯤이다
export const POINT = 0.03;
// 살과 피가 속과 살갗 사이로 나르는 열(W/㎡·도): 여느 때 · 피가 겉에서 물러났을 때 · 다 몰렸을 때
export const FLOW = [12.6, 5.9, 110];
const /* 속이 1도 더우면 OPENS 만큼 늘고, 살갗이 1도 찰 때마다 SHUTS 만큼 준다 */ OPENS = 233,
  SHUTS = 0.1,
  /* 온몸이 1도 더울 때 나는 땀 · 끝(kg/㎡·s) */ SWEAT = 170 / 3.6e6,
  MOST = 500 / 3.6e6;
// 살갗 s 도, 속 c 도일 때 둘 사이를 오가는 열(W/㎡·도)
export const carries = (s, c) => Math.max(FLOW[1], Math.min(FLOW[2], (FLOW[0] + OPENS * Math.max(0, c - EASY[1])) / (1 + SHUTS * Math.max(0, EASY[0] - s))));
// 지닌 열이 편한 몸보다 남는 만큼(모자라면 0보다 작다). 추위와 더위의 느낌도 땀도 이것 하나에서 나온다. C 살갗 쪽 껍질과 속의 1도 데우는 열
export const owes = ([s, c], [Cs, Cc]) => (Cs * (s - EASY[0]) + Cc * (c - EASY[1])) / (Cs + Cc) / POINT;
// 그래서 이 둘은 한 눈금의 두 끝이다. 한 몸이 함께 느끼지 않는다
export const ENDS = ['cold', 'heat'];
// 그때 살갗에 배는 땀(kg/㎡·s)
export const sweats = (owe) => Math.min(MOST, SWEAT * Math.max(0, owe * POINT));
// 그만큼 식거나 데워진 몸의 두 온도
export const warmed = (v) => EASY.map((T) => T + v * POINT);
