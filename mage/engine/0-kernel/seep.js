// 물이 겉과 틈과 속을 지나는 빠르기. 드는 것도 나는 것도, 비에서 왔든 그릇에서 왔든 이 셈 하나를 지난다
import { twice } from './num.js';
/* 물이 속에서 번지는 빠르기(㎡/s): 살과 뿌리의 속 1e-10 ~ 1e-9 의 가운데. 상자 모양의 가장 느린 물결. 20도 오르면 두 배, 언 물은 이만큼만. 잠정 */ const SEEP = 5e-10,
  WAVE = 2.47,
  ICE = 0.1,
  /* 틈에 밴 물은 틈을 타고 열 곱절. 잠정 */ PORE = 10;
// sec 초 동안 속의 물 가운데 겉까지 오가는 몫. half 반 두께 셋(m), T 온도
export const seeps = (sec, half, T, pore) => sec * WAVE * SEEP * (pore ? PORE : 1) * twice((T - 20) / 20) * (T < -2 ? ICE : 1) * (1 / (half[0] * half[0]) + 1 / (half[1] * half[1]) + 1 / (half[2] * half[2]));
// 재질의 속이 바깥으로 이어진 틈인 몫 0 ~ 1. 올과 줄기와 알갱이로 된 것(mesh · grain · pile)만 이어져 있다. 뭉친 것은 뭉친 만큼, 다져진 것은 물을 먹는 만큼이 틈이다. 나무와 질그릇의 구멍은 저마다 막혀 있다
/* 굵기가 안 적힌 뭉치의 조각 굵기(m). 잠정 */ const PIECE = 0.01,
  bit = (m) => m.mesh ?? m.grain ?? (m.pile ? PIECE : 0);
export const pores = (m) => (bit(m) ? Math.max(0, Math.min(0.99, m.pile ? 1 - m.dens / m.pile.solid : (m.sip ?? 0))) : 0);
// 제 무게로 그 틈을 빠져 내리는 물의 빠르기(m/s). Kozeny · Carman: 굵기²·틈³ ÷ 180(1 - 틈)², 물의 무게와 끈끈함(ρg/μ = 9.8e6). 천 7mm/s, 짚은 붓는 대로, 다진 흙은 한 시간에 5cm, 틈이 막힌 것은 0
export const drains = (m) => ((d, e) => (d * d * e * e * e * 9.8e6) / (180 * (1 - e) * (1 - e)))(bit(m), pores(m));
// 물에 닿은 겉이 sec 초 동안 더 빨아들이는 물(kg). 마른 겉 1㎡ 는 wick·√때 만큼 먹고(Washburn 1921), 깊이 밸수록 먼 길을 가므로 더디다. has 벌써 든 물, skin 겉(㎡), part 그 가운데 닿은 몫
export const soaks = (sec, wick, skin, part, has) => ((a) => Math.sqrt(has * has + a * a * sec) - has)(wick * skin * part);
