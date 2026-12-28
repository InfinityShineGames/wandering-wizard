// 물이 겉과 틈과 속을 지나는 빠르기. 드는 것도 나는 것도, 비에서 왔든 그릇에서 왔든 이 셈 하나를 지난다
import { twice } from './stuff.js';
/* 물이 속에서 번지는 빠르기(㎡/s): 살과 뿌리의 속 1e-10 ~ 1e-9 의 가운데. 상자 모양의 가장 느린 물결. 20도 오르면 두 배, 언 물은 이만큼만. 잠정 */ const SEEP = 5e-10,
  WAVE = 2.47,
  ICE = 0.1,
  /* 틈에 밴 물은 틈을 타고 열 곱절. 잠정 */ PORE = 10,
  /* 겉과 틈은 재질의 dry(한 시간의 몫)의 이 곱절로 열 분에 물을 먹는다. 천이 열 분 남짓에, 장작이 한 시간쯤에 다 젖는다. 잠정 */ SOAK = 5,
  TEN = 600;
// sec 초 동안 속의 물 가운데 겉까지 오가는 몫. half 반 두께 셋(m), T 온도
export const seeps = (sec, half, T, pore) => sec * WAVE * SEEP * (pore ? PORE : 1) * twice((T - 20) / 20) * (T < -2 ? ICE : 1) * (1 / (half[0] * half[0]) + 1 / (half[1] * half[1]) + 1 / (half[2] * half[2]));
// sec 초 동안 겉과 틈이 채우는 몫. pace 재질의 빠르기, wide 잘아져 겉이 넓어진 만큼
export const soaks = (sec, pace, wide = 1) => (pace > 0 ? (SOAK * pace * wide * sec) / TEN : 0);
