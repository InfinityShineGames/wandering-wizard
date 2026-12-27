// 모양을 재는 자. 어느 땅에서나 같다
export const HW = 2.7,
  HD = 2.35,
  BODY = 0.3; // 집의 반 너비 · 반 깊이, 사람 몸의 반지름
export const local = (h, u, v) => [h.x + h.f[1] * u + h.f[0] * v, h.z - h.f[0] * u + h.f[1] * v];
// 돌린 네모: c s 는 돌린 각의 코사인 · 사인
export const box = (x, z, w, d, c = 1, s = 0, more) => ({ x, z, w, d, c, s, ...more }),
  disc = (x, z, r, more) => ({ x, z, r, ...more }),
  sq = (v) => v * v;
export const hit = (o, x, z, g) => {
  const a = x - o.x,
    b = z - o.z;
  if (o.r !== undefined) return a * a + b * b < sq(o.r + g);
  const u = Math.abs(a * o.c - b * o.s) - o.w,
    v = Math.abs(a * o.s + b * o.c) - o.d,
    p = Math.max(0, u),
    q = Math.max(0, v);
  return u < g && v < g && p * p + q * q < g * g + 1e-12;
};
export const R12 = [
  [1, 0],
  [0.866, 0.5],
  [0.5, 0.866],
  [0, 1],
  [-0.5, 0.866],
  [-0.866, 0.5],
  [-1, 0],
  [-0.866, -0.5],
  [-0.5, -0.866],
  [0, -1],
  [0.5, -0.866],
  [0.866, -0.5],
];
// 집 안(집 기준 좌표: u 오른쪽, v 문 쪽)
export const BED = [
    [-1.95, -1.36],
    [-0.72, -1.36],
    [0.51, -1.36],
    [1.74, -1.36],
  ],
  TABLE = [-0.5, 0.62],
  STOOL = [
    [-1.26, 0.62],
    [0.26, 0.62],
    [-0.5, 1.38],
  ];
// 집 안에서 물건이 놓이는 곳: 선반 [u, v, 높이], 장작더미, 가루 자루와 밀 자루, 솥, 물통
export const SHELF = [-2.32, 0.35, 0.86],
  WOOD = [2.3, 1.2],
  SACKS = [
    [-2.32, -0.42],
    [2.3, 1.88],
  ],
  POT = [2.2, 0.3],
  BARREL = [-2.12, 1.72];
// 옷 궤짝, 대야, 빨랫감 바구니, 밀짚 단, 요강, 빈 양동이. 문 양옆 벽과 화로 옆 구석에 붙여 길을 막지 않는다
export const CHEST = [-1.2, 2.08],
  BASIN = [1.12, 2.08],
  HAMPER = [1.62, 2.06],
  STRAW = [2.34, -0.34],
  POTTY = [1.96, -0.36],
  PAIL = [-1.76, 2.06];
// 먹을거리를 담아 두는 칸: 선반 맨 아래. 앞에 널을 대어 굴러 나오지 않게 했다. 방 안의 길을 좁히지 않는다
export const CRATE = [-2.32, 0.35],
  FLOOR = 0.02;
