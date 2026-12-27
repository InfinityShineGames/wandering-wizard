// 팔. 선 자리와 자세와 키에서 손이 그 점에 닿나. 법칙이 손을 뻗을 때와 마음이 설 자리를 고를 때 함께 쓴다
import { slab, apart } from './shape.js';
// 자세마다 어깨와 눈의 높이. 키에 대한 몫. 잠정
const SHOULDER = { stand: 0.8, sit: 0.45, kneel: 0.6, crawl: 0.3, lie: 0.12 },
  EYE = { stand: 0.93, sit: 0.46, kneel: 0.62, crawl: 0.27, lie: 0.14 };
export const shoulderOf = (p, pose, tall) => [p[0], p[1] + (SHOULDER[pose] ?? 0.8) * tall, p[2]];
export const eyeOf = (p, pose, tall) => [p[0], p[1] + (EYE[pose] ?? 0.93) * tall, p[2]];
// 어깨에서 손끝까지(m). 팔은 키의 0.44배이고, 몸을 굽힌 만큼 더 닿는다
export const armOf = (tall) => 0.6 * tall;
// 물에 뜬 이가 숨을 참고 거꾸로 서서 손을 뻗는 깊이(m). 발이 물낯에 있을 때의 키와 머리 위로 뻗은 팔: 키의 1.25배. 누운 몸의 두께 0.28m 위까지 닿으면 잡는다
export const dives = (tall, top, y) => top - (y + 0.28) <= 1.25 * tall;
// 손 하나가 더듬는 너비(m)
export const HAND = 0.16;
// 막는 것을 묻지 않고 거리만. 허리를 굽히면 발밑까지 닿는다
export const spans = (p, pose, tall, q) => {
  const s = shoulderOf(p, pose, tall),
    x = q[0] - s[0],
    z = q[2] - s[2],
    a = armOf(tall);
  return x * x + z * z <= a * a && q[1] <= s[1] + a && q[1] >= p[1] - 0.6;
};
// 가로막는 첫 상자가 그 점 바로 밑의 받침이면 막는 것이 아니다
export const under = (b, q) => Math.abs(b.c[1] + b.e[1] - q[1]) < 0.08;
// 속이 빈 그릇의 속이 가운데에서 얼마나 넓은가(m). 허리 높이에서 가운데에 가장 가까운 벽까지. 가운데가 차 있으면 0
export const hollow = (boxes, p) => {
  const lo = Math.min(...boxes.map((b) => b.c[1] - b.e[1])),
    hi = Math.max(...boxes.map((b) => b.c[1] + b.e[1])),
    mid = (lo + hi) / 2;
  let r = Infinity;
  for (const b of boxes) {
    const L = slab(b, mid - 0.01, mid + 0.01);
    if (L.length > 2) r = Math.min(r, apart(L, p[0], p[2]));
  }
  return r === Infinity ? 0 : Math.max(0, r);
};
// 넓이가 r 인 속에서 (x, z)에 가장 가까운 점. 그릇의 속은 가운데가 아니라 가장자리에서 닿는다
export const rim = (p, r, x, z) => {
  const dx = x - p[0],
    dz = z - p[2],
    n = Math.sqrt(dx * dx + dz * dz),
    k = n < 1e-9 ? 0 : Math.min(1, r / n);
  return [p[0] + dx * k, p[1], p[2] + dz * k];
};
