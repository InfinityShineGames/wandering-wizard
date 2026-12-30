// 팔. 선 자리와 자세와 키에서 손이 그 점에 닿나. 법칙이 손을 뻗을 때와 마음이 설 자리를 고를 때 함께 쓴다
import { slab, apart } from './shape.js';
// 자세마다 어깨와 눈의 높이. 키에 대한 몫. 잠정
const SHOULDER = { stand: 0.8, sit: 0.45, kneel: 0.6, crawl: 0.3, lie: 0.12 },
  EYE = { stand: 0.93, sit: 0.46, kneel: 0.62, crawl: 0.27, lie: 0.14 };
export const shoulderOf = (p, pose, tall) => [p[0], p[1] + (SHOULDER[pose] ?? 0.8) * tall, p[2]];
export const eyeOf = (p, pose, tall) => [p[0], p[1] + (EYE[pose] ?? 0.93) * tall, p[2]];
// 허리를 굽히면 눈이 앞으로, 아래로 가는 만큼(m). 엉덩이에서 눈까지(키의 0.4배)를 45도 굽힌다. 엎드리거나 누운 몸은 굽힐 데가 없다
export const bowOf = (pose, tall) => (pose === 'crawl' || pose === 'lie' ? null : [0.28 * tall, 0.12 * tall]);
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
// 손이 가는 빠르기(m/s). 빈손과 가장 무거운 것을 든 손. 무거울수록 곧게 느려진다: 한 번에 겨우 드는 무게도 0.3m/s로는 올라간다(González-Badillo · Sánchez-Medina 2010의 무게와 빠르기)
const FREE = 1.2,
  FULL = 0.3;
// d m를 옮기는 초. load 는 무게 ÷ 그 사람이 드는 힘
export const haul = (d, load = 0) => d / (FREE - (FREE - FULL) * Math.max(0, Math.min(1, load)));
// 넓이 A(m²)를 손으로 펴 두르는 초: 손 너비만큼씩 훑는다
export const smooths = (A) => haul(A / HAND);
// 입의 너비가 w(m)인 그릇에서 쏟아지거나 거기로 드는 빠르기(L/s). 기운 입의 반을 넘는 물, 너비의 넷째쯤 깊이(둑을 넘는 물의 식 2/3·0.6·b·√(2g)·h^1.5)
export const pours = (w) => 0.111 * w * w * Math.sqrt(w) * 1000;
// 손끝으로 하나씩 집을 수 있는 가장 잔 조각(m). 이보다 잔 것은 움키거나 떠야 한다. 잠정
export const PINCH = 0.01;
