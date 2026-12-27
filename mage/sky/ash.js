// 재의 대공이 있는 곳의 자료. 하늘섬과 똑같이 놓인 섬이 다 타고 난 뒤다. 자리는 하늘섬의 것을 그대로 쓴다
// 왜 이렇게 생겼나는 WHY 에 적는다. 여기 없는 것은 그리지도, 피하지도 않는다
import { HOMES } from './land.js';
import { made } from './harm.js';
import { ALTAR, TEMPLE, HW, HD, local } from './solid.js';
const hs = (x, z) => {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return s - Math.floor(s);
  },
  sm = (a, b, x) => {
    x = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
const nz = (x, z) => {
  const i = Math.floor(x),
    j = Math.floor(z);
  let f = x - i,
    g = z - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  return (hs(i, j) * (1 - f) + hs(i + 1, j) * f) * (1 - g) + (hs(i, j + 1) * (1 - f) + hs(i + 1, j + 1) * f) * g;
};
const nn = (x, z) => nz(x, z) * 0.6 + nz(x * 2.1 + 5, z * 2.1 + 3) * 0.28 + nz(x * 4.3, z * 4.3 + 9) * 0.12;
export { hs, nn };
export const MID = [0, -11.2],
  HEAT = [0, -20.4]; // 섬의 가운데, 가장 뜨거웠던 곳
export const CROWN = { x: 0, z: -20.6, r: 2.9 },
  REST = [0, -16.2],
  GATE = [0, -7.15]; // 유리 왕관, 대공이 쉬는 자리, 문이 서는 자리
// 불에 남은 가장자리. 바깥은 떨어져 나갔다
export const rimAt = (a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return 15.4 + 3.6 * (nn(c * 2.3 + 9, s * 2.3 + 4) - 0.45) + 1.6 * (nn(c * 7 + 30, s * 7 + 30) - 0.5);
};
export const edge = (x, z) => Math.hypot(x - MID[0], z - MID[1]) - rimAt(Math.atan2(z - MID[1], x - MID[0]));
// 무릎 꿇은 재 사람 스물. 하늘섬 사람 수와 같다. [x, z, 모양, 바라보는 각]
export const KNEEL = (() => {
  const L = [],
    T = [0, 0, 2, 1, 0, 3, 0, 4, 2, 0, 0, 1, 0, 3, 2, 0, 4, 0, 1, 0];
  let k = 0;
  for (const [r, n, g, e] of [
    [2.05, 5, 0, 1.9],
    [3.2, 7, 0.62, 2.2],
    [4.45, 8, 0.8, 2.2],
  ])
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * 2 - 1,
        a = g ? Math.sign(u) * (g + (((e - g) * (Math.abs(u) - 1 / n)) / (1 - 2 / n)) * (n % 2 ? 1 : 1)) : u * e,
        b = (g && n % 2 && i === (n - 1) / 2 ? 1.5 : a) + (hs(k, 3) - 0.5) * 0.12,
        q = r + (hs(k, 7) - 0.5) * 0.4 + (g && n % 2 && i === (n - 1) / 2 ? 2.5 : 0),
        x = ALTAR[0] + Math.sin(b) * q * 1.1,
        z = ALTAR[1] + Math.cos(b) * q;
      L.push([x, z, T[k], Math.atan2(ALTAR[0] - x, ALTAR[1] - z) + (hs(k, 11) - 0.5) * 0.3]);
      k++;
    }
  return L;
})();
// 신전의 기둥 자리 열. h 남은 높이(0 녹아 없어짐)
export const COLS = [1, -1]
  .flatMap((s) =>
    [0, 1, 2, 3, 4].map((i) => ({
      x: s * (TEMPLE.w - 0.3),
      z: TEMPLE.z - TEMPLE.d + 0.5 + i * ((TEMPLE.d * 2 - 1) / 4),
      m: { 10: 1, 11: -1, 12: -1, 13: 0, 14: 2, '-10': 2, '-11': -1, '-12': -1, '-13': 1, '-14': 0 }[s * 10 + (s > 0 ? i : -i)] ?? -1,
    })),
  )
  .filter((c) => c.m >= 0);
export const DRUMS = [
    [5.4, -17.2, 0.5],
    [4.9, -13.2, 1.9],
    [-5.3, -15.9, -0.7],
    [-4.7, -12.6, 2.4],
    [-5.9, -18.8, 1.3],
  ],
  BELL = [6.0, -10.7, 0.6];
export const BEAMS = [
    [-9.0, -13.0, 0.4, 0.55],
    [-10.6, -14.6, 1.7, 0.2],
    [9.6, -12.2, -0.3, 0.6],
    [10.9, -13.9, 0.9, 0.15],
    [-3.9, -22.4, 1.1, 0],
    [7.2, -14.6, 2.2, 0],
    [-6.2, -9.0, 0.2, 0],
  ],
  POTS = [
    [-8.0, -15.0],
    [9.4, -14.9],
    [11.4, -11.6],
    [-6.8, -4.6],
    [3.2, 0.9],
  ],
  TREES = [
    [-11.2, -6.0, 0.7],
    [11.6, -6.4, 2.1],
    [-8.6, -21.0, 1.2],
  ];
// 대공이 오가는 길. 망토 끝이 재를 쓸어 바닥이 드러난다
const WAY = [
    [0, -17.6],
    [-0.5, -15.4],
    [0.5, -12.6],
    [-0.2, -10.4],
    [0.1, -9.2],
  ],
  seg = (x, z, a, b) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
  };
export const swept = (x, z) => {
  let d = Math.min(...WAY.slice(1).map((b, i) => seg(x, z, WAY[i], b) - 1.55 - 0.35 * Math.sin(z * 0.9)));
  d = Math.min(d, Math.hypot(x, z + 17.0) - 2.7, Math.hypot((x - 0.2) * 0.9, z + 9.9) - 2.0);
  return d + (nn(x * 1.3, z * 1.3) - 0.45) * 0.9;
};
// 집터 둘: 벽이 얼마나 남았나
export const RUIN = ['h1', 'h8'].map((k) => ({ k, ...HOMES[k] }));
export const wallTop = (k, u, v) => {
  const s = k === 'h1' ? 3 : 11;
  return 0.35 + 1.75 * Math.max(0, nn(u * 0.55 + s, v * 0.55 + s * 2) - 0.3) * (v < 0 ? 1.25 : 0.75);
};
// ---- 자리를 차지하는 것(원 또는 돌린 네모). 사람이 돌아간다
const disc = (x, z, r, name, m) => ({ x, z, r, name, made: m }),
  box = (x, z, w, d, f, name, m) => ({ x, z, w, d, c: f[1], s: f[0], name, made: m }),
  STUB = [0.5, 1.5, 2.8],
  col = (h) => made('제단', { kg: Math.round(2500 * 3.1416 * 0.09 * h), high: h, deep: 0 }),
  burnt = made('등', { kg: 60, high: 2.4, deep: 0.4 });
export const SOLID = [
  box(ALTAR[0], ALTAR[1], 0.92, 0.52, [0, 1], '제단', made('가운데 제단')),
  ...COLS.map((c) => disc(c.x, c.z, 0.36, '기둥', col(STUB[c.m]))),
  ...DRUMS.map(([x, z]) => disc(x, z, 0.46, '기둥 토막', col(1))),
  disc(BELL[0], BELL[1], 0.9, '녹은 종', made('모루', { kg: 600, high: 0.8 })),
  disc(CROWN.x, CROWN.z, CROWN.r, '유리 왕관', made('바위', { kg: 9000, high: 3.4 })),
  disc(0, 0, 2.05, '저수조', made('저수조')),
  ...TREES.map(([x, z]) => disc(x, z, 0.3, '탄 나무', burnt)),
  ...RUIN.flatMap((h) =>
    [
      [0, -HD + 0.14, HW, 0.16],
      [-HW + 0.14, 0, 0.16, HD],
      [HW - 0.14, 0, 0.16, HD],
      [-1.6, HD - 0.14, 1.1, 0.16],
      [1.6, HD - 0.14, 1.1, 0.16],
    ].map(([u, v, w, d]) => {
      const [x, z] = local(h, u, v);
      return box(x, z, w, d, h.f, '벽', made('바위', { kg: Math.round(2500 * 4 * w * d * 0.9), high: 0.9 }));
    }),
  ),
];
export const hit = (o, x, z, g) => {
  const a = x - o.x,
    b = z - o.z;
  if (o.r !== undefined) return a * a + b * b < (o.r + g) ** 2;
  const u = Math.abs(a * o.c - b * o.s) - o.w,
    v = Math.abs(a * o.s + b * o.c) - o.d,
    p = Math.max(0, u),
    q = Math.max(0, v);
  return u < g && v < g && p * p + q * q < g * g;
};
// 재는 서쪽에서 부는 바람에 실려 와 물건의 동쪽에 쌓인다
const LEE = [
  ...SOLID.map((o) => [o.x, o.z, o.r ?? Math.max(o.w, o.d) * 0.8, o.name === '벽' ? 0.34 : 0.26]),
  ...KNEEL.map(([x, z]) => [x, z, 0.3, 0.1]),
];
export const landH = (x, z) => {
  let y = 0.16 * (nn(x * 0.35 + 3, z * 0.35) - 0.45);
  for (const [a, b, r, k] of LEE) {
    const u = x - a - r * 0.75,
      v = z - b,
      R = r * 1.15 + 0.35,
      d = (u * u) / (R * R * (u > 0 ? 2.6 : 0.5)) + (v * v) / (R * R * 0.75);
    if (d < 5) y += k * Math.exp(-d * 1.5);
  }
  const w = swept(x, z),
    at = Math.min(Math.hypot((x - ALTAR[0]) * 0.8, z - ALTAR[1]) - 1.5, w + 0.2, Math.hypot(x - GATE[0], z - GATE[1]) - 1.5);
  y = y * sm(-0.1, 1.3, at) + 0.07 * sm(0, 0.7, w);
  const e = edge(x, z);
  return Math.max(0, y) * sm(0.2, -1.4, e) - 0.55 * sm(-0.8, 0.35, e);
};
// 까닭과 근거. [이름, 까닭, 근거]
export const WHY = [
  ['검은 유리 바닥', '신전 앞이 가장 뜨거웠습니다. 돌이 녹았다가 굳으면 검은 유리가 됩니다.', '직접 기록'],
  ['유리 왕관', '녹은 돌에서 대공이 일어설 때 튀어 오른 채 굳었습니다. 그의 갑주도 같은 유리입니다.', '상상'],
  ['쓸린 길', '대공은 떠다녀서 발자국이 없습니다. 망토 끝이 재를 쓸어 바닥이 드러났습니다.', '상상'],
  ['무릎 꿇은 재 사람', '고운 재가 굳어 자세만 남고 속은 비었습니다. 제단을 보고 기도하던 스무 사람입니다.', '닮은 기록'],
  ['희고 붉은 벽', '돌은 덜 뜨거우면 석회처럼 희게, 더 멀면 붉게 구워집니다. 색을 보면 불이 어디서 왔는지 압니다.', '직접 기록'],
  ['숯 들보', '나무는 숯만 남았습니다. 깨진 항아리는 흙이라 남았습니다.', '직접 기록'],
  ['녹은 종', '종은 청동이라 돌보다 먼저 녹아 고였습니다.', '닮은 기록'],
  ['동쪽에 쌓인 재', '바람이 서쪽에서만 불어 물건마다 동쪽에 재가 쌓입니다.', '추론'],
  ['없는 것', '풀도 벌레도 불꽃도 없습니다. 물도, 탈 것도 남지 않았습니다. 왕좌도 없습니다. 대공은 앉지 않습니다.', '추론'],
];
void HEAT;
