// 떨어짐 계산만으로: 땅 위의 13kg 널에 돌을 얹고 널을 381N으로 1초 민다. 붙드는 힘은 0.6 × 무게의 합. node pile-kernel.mjs
import { flow, solid } from '../../engine/0-kernel/tumble.js';
const box = (h, kg, p, v) => solid({ boxes: [{ c: [0, 0, 0], h, u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], m: kg }], kg, p, q: [0, 0, 0, 1], v });
for (const [top, F, v0] of (process.argv[2] ? JSON.parse(process.argv[2]) : [[0, 381, 0], [0, 60, 0], [100, 381, 0], [100, 1500, 0], [400, 381, 0], [400, 6000, 0], [400, 0, 0.57], [0, 0, 0.57]])) {
  const B = [box([0.6, 0.03, 0.2], 13.4, [0, 0.03, 0], [v0, 0, 0]), ...(top ? [box([0.25, 0.2, 0.2], top, [0, 0.26, 0])] : [])];
  let x = [];
  for (let t = 0; t < 2; t++) {
    if (F) B[0].push = [{ r: [-0.6, 0, 0], F: [F, 0, 0], v: 5 }];
    flow({ B, y: () => 0, sec: 0.5 });
    x.push(B[0].p[0].toFixed(3) + (top ? '/' + B[1].p[0].toFixed(3) : ''));
  }
  console.log(`돌 ${top}kg 미는 힘 ${F}N 처음 빠르기 ${v0}: 붙드는 힘 ${Math.round(0.6 * 9.81 * (13.4 + top))}N → 널/돌의 x(0.5초, 1초) ${x.join(' , ')}`);
}
