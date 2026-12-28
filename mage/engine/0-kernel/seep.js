// 물이 겉과 틈과 속을 지나는 빠르기. 드는 것도 나는 것도, 비에서 왔든 그릇에서 왔든 이 셈 하나를 지난다
import { twice } from './num.js';
/* 물이 속에서 번지는 빠르기(㎡/s): 살과 뿌리의 속 1e-10 ~ 1e-9 의 가운데. 상자 모양의 가장 느린 물결. 20도 오르면 두 배, 언 물은 이만큼만. 잠정 */ const SEEP = 5e-10,
  WAVE = 2.47,
  ICE = 0.1,
  /* 틈에 밴 물은 틈을 타고 열 곱절. 잠정 */ PORE = 10;
// sec 초 동안 속의 물 가운데 겉까지 오가는 몫. half 반 두께 셋(m), T 온도
export const seeps = (sec, half, T, pore) => sec * WAVE * SEEP * (pore ? PORE : 1) * twice((T - 20) / 20) * (T < -2 ? ICE : 1) * (1 / (half[0] * half[0]) + 1 / (half[1] * half[1]) + 1 / (half[2] * half[2]));
// 물에 닿은 겉이 sec 초 동안 더 빨아들이는 물(kg). 마른 겉 1㎡ 는 wick·√때 만큼 먹고(Washburn 1921), 깊이 밸수록 먼 길을 가므로 더디다. has 벌써 든 물, skin 겉(㎡), part 그 가운데 닿은 몫
export const soaks = (sec, wick, skin, part, has) => ((a) => Math.sqrt(has * has + a * a * sec) - has)(wick * skin * part);
