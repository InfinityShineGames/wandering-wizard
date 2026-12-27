// 몸과 물건이 맞을 때의 한 법칙. 마을의 떨어지는 들보도, 문 너머의 큰 칼도 여기를 지난다. 아는 것은 받은 세기(J)뿐이다
import { fixedOf } from './lands/made_of.js';
// 그 부위가 반쯤 상하는 세기(J). 머리는 이마 쪽 머리뼈에 금이 가는 22 ~ 24J(Verschueren 등, PubMed 17970621)에서 왔다. 나머지는 잠정
export const TOUGH = { 머리: 23, 몸: 90, 왼팔: 40, 오른팔: 40, 왼다리: 70, 오른다리: 70 };
// FATAL 그 자리에서 숨지는 만큼, DOWN 일어서지 못하는 앓음. 잠정
export const FATAL = 0.9,
  DOWN = 66;
export const dent = (part, J) => J / (TOUGH[part] + J),
  pile = (w = 0, v = 0) => 1 - (1 - w) * (1 - v);
const top = (W, L) => L.reduce((v, k) => Math.max(v, W[k] ?? 0), 0);
export const vital = (W) => top(W, ['머리', '몸']),
  limbs = (W) => top(W, ['왼팔', '오른팔', '왼다리', '오른다리']);
// 상처가 몸 전체를 얼마나 앓게 하나(0 ~ 96)
export const illOf = (W) => {
  const v = vital(W),
    l = limbs(W);
  return Math.max(v ? Math.min(96, 12 + 92 * v * v + 34 * v) : 0, 40 * l);
};
// 서 있는 물건이 부서지기까지 삼키는 세기(J). 재료와 무게에서 나온다. 잠정
export const bearJ = ({ mat, hold, kg }) => (hold / (mat.dens * 600)) * kg;
export const made = (name, more) => ({ ...fixedOf(name), ...more });
