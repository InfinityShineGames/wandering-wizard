// 조각들이 이룬 벽. 얇은 조각이 옆 조각과 조금씩 꺾여 이어지면 둥근 껍데기이고, 크게 꺾여 만나면 모서리다. 무엇에 쓰는 물건인지는 모른다
import { touch } from './touch.js';
const sqrt = Math.sqrt,
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  /* 이보다 두꺼우면 벽이 아니라 덩이다(가장 얇은 쪽 ÷ 가운데 쪽) */ THICK = 0.45,
  /* 이보다 덜 꺾이면 한 판이고, 이보다 더 꺾이면 모서리다(두 면의 쪽이 이룬 각의 코사인: 5도, 60도) */ FLAT = 0.996,
  SHARP = 0.5;
// 상자의 얇은 쪽 { n 쪽, th 반 두께, mid 가운데 쪽의 반 }. 덩이면 null
const plate = (b) => {
  const [a, c] = [0, 1, 2].sort((i, j) => b.h[i] - b.h[j]);
  return b.h[a] > THICK * b.h[c] ? null : { n: [b.u, b.v, b.w][a], th: b.h[a], mid: b.h[c] };
};
// 상자마다 { n 얇은 쪽, th 두께, mid 휘는 데의 반 너비, curve 둥근 반지름(m, 판판하면 0), corners 모서리를 이룬 조각들의 몇째 }. 덩이는 null
export const wallsOf = (boxes) => {
  const P = boxes.map(plate);
  return P.map((p, i) => {
    if (!p) return null;
    let curve = 0;
    const corners = [];
    boxes.forEach((b, j) => {
      if (i === j || !P[j]) return;
      const t = touch(boxes[i], b);
      if (!t || t.d < -2 * (p.th + P[j].th)) return;
      const c = Math.abs(dot(p.n, P[j].n));
      if (c < SHARP) return void corners.push(j);
      if (c > FLAT) return;
      const d = [0, 1, 2].map((a) => b.c[a] - boxes[i].c[a]);
      /* 둥근 것을 판판한 조각으로 나눈 것이다: 이웃한 두 조각의 가운데 사이 = 2R·sin(꺾인 각의 반) */ const R = sqrt(dot(d, d) / (2 * (1 - c)));
      curve = curve ? Math.min(curve, R) : R;
    });
    return { n: p.n, th: 2 * p.th, mid: p.mid, curve, corners };
  });
};
// 점 p 에서 상자까지(m)
export const reachOf = (b, p) => {
  const d = [p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]],
    a = [b.u, b.v, b.w].map((x, i) => Math.max(0, Math.abs(dot(d, x)) - b.h[i]));
  return sqrt(dot(a, a));
};
