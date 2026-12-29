// 떨어짐 계산만으로: 땅 위의 13kg 널에 돌을 (여럿) 얹고 널을 1초 민다. 붙드는 힘은 0.6 × 무게의 합. node pile-kernel.mjs '[[[100,100],1300,0]]'
import { flow, solid } from '../../engine/0-kernel/tumble.js';
const box = (h, kg, p, v) => solid({ boxes: [{ c: [0, 0, 0], h, u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], m: kg }], kg, p, q: [0, 0, 0, 1], v });
for (const [top, F, v0, at = 0] of process.argv[2] ? JSON.parse(process.argv[2]) : [[0, 70, 0], [0, 90, 0], [50, 340, 0], [50, 400, 0], [100, 620, 0], [100, 720, 0], [400, 2200, 0], [400, 2700, 0], [[100, 100], 1150, 0], [[100, 100], 1400, 0], [400, 0, 0.57], [0, 0, 0.57]]) {
  const T = [top].flat().filter(Boolean),
    B = [box([0.6, 0.03, 0.2], 13.4, [0, 0.03, 0], [v0, 0, 0]), ...T.map((kg, i) => box([0.25, 0.2, 0.2], kg, [0, 0.26 + 0.4 * i, 0]))],
    all = 13.4 + T.reduce((a, b) => a + b, 0);
  const x = [];
  for (let t = 0; t < 2; t++) {
    if (F) B[at].push = [{ r: [at ? -0.25 : -0.6, 0, 0], F: [F, 0, 0], v: 5 }];
    flow({ B, y: () => 0, sec: 0.5 });
    x.push(B.map((b) => b.p[0].toFixed(3)).join('/'));
  }
  const hold = Math.round(0.6 * 9.81 * all);
  console.log(`돌 ${T.join('+') || 0}kg, ${at ? at + '째 돌' : '널'}을 ${F}N으로, 처음 빠르기 ${v0}: 붙드는 힘 ${hold}N, 손셈 1초에 ${F > hold ? (((F - hold) / all) * 0.5).toFixed(3) : v0 ? ((v0 * v0) / 2 / 5.886).toFixed(3) : 0}m → x(0.5초, 1초) ${x.join(' , ')}`);
}
