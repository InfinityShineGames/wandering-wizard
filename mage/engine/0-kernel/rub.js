// 두 겉의 문질림. 거친 만큼은 저마다의 것이고, 그 사이에 낀 물이 겉을 띄운다. 물은 두 겉의 틈으로 빠지므로, 성긴 마른 짚을 깔면 짚이 가져간다. 무엇의 겉인지는 모른다
// 겉 하나 { r 거친 만큼, room 물이 들 틈(kg/㎥), water 벌써 든 물(kg/㎥) }. 수 하나로 적으면 물이 안 드는 겉이다
import { exp, ln } from './num.js';
const sqrt = Math.sqrt;
// 거친 만큼을 안 적은 겉. 옛 자료가 거의 다 이 값이었다. 참나무끼리 0.54 ~ 0.62, 벽돌끼리 0.6 ~ 0.7(engineeringtoolbox)
export const PLAIN = 0.6;
const /* 물이 다 찬 틈에 남는 문질림의 몫. 나무끼리 마르면 0.25 ~ 0.5이고 젖으면 0.2다(engineeringtoolbox). 딴 재질도 같다고 친 것은 잠정 */ SLICK = 0.5,
  of = (a) => (typeof a === 'number' ? { r: a, room: 0, water: 0 } : a);
// 두 겉이 서로 미끄러지기까지 버티는 힘 ÷ 누르는 힘
export const grips = (a, b) => {
  const x = of(a),
    y = of(b),
    all = x.room + y.room;
  return sqrt(x.r * y.r) * (all > 0 ? 1 - (1 - SLICK) * Math.min(1, (x.water + y.water) / all) : 1);
};
// 이만큼은 감겨야 걸려 있다(번). 반 바퀴가 안 되면 둘을 다 두르지 못한다
export const HOOKS = 0.5;
// 감은 끈이 둘을 붙들어 버티는 힘(N)과, 그것을 넘을 때 끊기나(아니면 미끄러져 풀린다). 당기는 힘은 끝을 무는 힘 T 에서 감은 각만큼 곱으로 는다: T × e^(문질림 × 각)(오일러 · 아이텔바인). 양 끝에서 안으로 가며 늘고, 어디서도 가닥이 끊기는 힘 N 은 못 넘는다
// 한 번 감으면 가닥 둘이 둘 사이를 건넌다. turns 감은 수, u 끈과 감긴 것의 문질림
export const winds = ({ turns, T, u, N }) => {
  const k = 6.283185 * u,
    half = turns / 2,
    /* 여기까지는 문질림이 정하고, 그 안쪽은 가닥이 정한다(번) */ grown = T >= N ? 0 : T > 0 ? Math.min(half, ln(N / T) / k) : half;
  return { F: 4 * ((T * (exp(k * grown) - 1)) / k + N * (half - grown)), snaps: grown < half };
};
