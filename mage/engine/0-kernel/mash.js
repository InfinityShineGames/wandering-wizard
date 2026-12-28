// 알갱이와 덩이의 셈. 마른 것은 받은 일만큼 잘아지고, 젖은 잔 알갱이는 치대면 서로 붙는다. 붙은 힘이 제 무게를 버티면 한 덩이로 선다. 무엇의 알갱이인지는 모른다
import { cbrt } from './shape.js';
import { opens } from './stuff.js';
const sqrt = Math.sqrt,
  cl = (x) => Math.max(0, Math.min(1, x));
// 손과 돌로는 이보다 잘게 못 부순다(m). 돌로 간 가루의 크기. 잠정
export const LEAST = 1.5e-4,
  /* 1kg을 고루 치대는 일(J). 옛 자료의 값 */ KNEAD = 1e4,
  /* 1kg의 물을 섞어 넣는 일(J). 잠정 */ STIR = 1e3;
// J/kg 만큼 일을 받은 알갱이의 크기(m). 일 = bond × (1/√뒤 - 1/√앞)(Bond 1952). was 처음의 크기
export const fineness = (was, work, bond) => {
  const q = 1 / sqrt(was) + work / bond;
  return Math.max(Math.min(was, LEAST), 1 / (q * q));
};
// 가장 잘게 되기까지 남은 일(J/kg)
export const coarse = (was, work, bond) => Math.max(0, bond * (1 / sqrt(LEAST) - 1 / sqrt(was)) - work);
// 물기가 이만하면(무게의 몫) 부서지지 않고 으깨진다. 1 바삭하다. 여문 낟알의 물이 1할 남짓이고 3할이면 무르다
export const brittle = (w) => cl((0.3 - w) / 0.15);
// 알갱이 사이의 틈이 제 무게를 이기고 붙드는 물(kg/kg). 잘수록 많다. 물이 오르는 높이가 틈에 거꾸로 비례하는 것에서. 0.6 은 틈이 다 찼을 때. 잠정
export const holds = (d) => 0.6 / (1 + d / 3e-4);
// 이만큼 붙드는 알갱이의 크기(m). holds 를 거꾸로 푼 것 · 그 크기가 되기까지 1kg이 받은 일(J). 섞인 것의 알갱이를 도로 적을 때 쓴다
export const pores = (h) => 3e-4 * (0.6 / h - 1);
export const spentOn = (was, d, bond) => Math.max(0, bond * (1 / sqrt(d) - 1 / sqrt(was)));
// 얼마나 잘 이겨지나 0 ~ 1. s 는 든 물 ÷ 그 속이 다 불리는 데 드는 물이다. 모자라면 부스러지고 넘치면 묽다
export const pasty = (s) => cl((s - 0.25) / 0.25) * cl((1.5 - s) / 0.4);
// 덩이가 버티는 힘(Pa). glue 붙는 성분이 든 만큼, knit 치대진 만큼, set 굳은 만큼, d 알갱이. 젖은 반죽은 이천쯤, 익거나 마르면 단단해진다. 잠정
export const stands = ({ glue, knit, set = 0, s, d }) => {
  const dry = cl(1 - s / 0.5);
  return ((1e4 * glue * opens(d) * knit) / (1 + d / 3e-4)) * (pasty(s) + 20 * set + 300 * dry * dry * dry);
};
// 낱낱을 쏟아 쌓으면 자리의 이만큼만 찬다. 나머지는 틈이다(둥근 알갱이를 부어 잰 값 0.56 ~ 0.64, Scott 1960)
export const PACK = 0.6;
// 알갱이가 자리의 share 를 채운 채 떠 있는 것의 끈끈함(Pa·s). 빽빽할수록 끈끈하고, 저희끼리 닿으면 흐르지 않는다(undefined). v 사이를 채운 것의 끈끈함(Maron · Pierce)
export const slurry = (v, share) => (v !== undefined && share < PACK ? v / ((1 - share / PACK) * (1 - share / PACK)) : undefined);
// 부피 V(m³)인 무른 덩이의 모양. 미끄러짐을 버티는 힘 tau(Pa)의 두 배가 제 무게 dens(kg/㎥)를 받칠 수 있는 높이까지만 서고, 모자라면 그만큼 퍼진다(무른 콘크리트의 슬럼프와 같은 셈). up 1 제 키대로 선다
export const slump = (V, dens, tau) => {
  const c = cbrt(V),
    up = (2 * tau) / (dens * 9.8 * c),
    h = c * Math.min(1, up);
  return { up, h, w: sqrt(V / Math.max(1e-6, h)) };
};
