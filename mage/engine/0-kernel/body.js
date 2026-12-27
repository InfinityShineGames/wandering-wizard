// 몸의 모양. 자세마다 몸이 차지하는 막대. 키(m)와 무게(kg)만 안다. 자세가 달라져도 무게는 같다
import { volumeOf } from './shape.js';
// 키 1에 대한 몫. 잠정
const FORM = {
  stand: (h) => ({ rod: [[0, 0.02, 0], [0, h, 0]], r: 0.17 }),
  sit: (h) => ({ rod: [[0, 0, 0], [0, 0.52 * h, 0]], r: 0.2 }),
  kneel: (h) => ({ rod: [[0, 0, 0], [0, 0.7 * h, 0]], r: 0.2 }),
  crawl: (h) => ({ rod: [[0, 0.3, -0.35 * h], [0, 0.3, 0.35 * h]], r: 0.18 }),
  lie: (h) => ({ rod: [[0, 0.14, -0.5 * h], [0, 0.14, 0.5 * h]], r: 0.14 }),
};
export const POSES = Object.keys(FORM);
export const bodyShape = (pose, tall, kg, rho) => {
  const o = FORM[pose](tall);
  return [{ pose, ...o, fill: kg / (volumeOf(o) * rho) }];
};
