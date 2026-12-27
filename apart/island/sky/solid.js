// 자리를 차지하는 것들. 길찾기와 설 자리와 화면이 모두 이 목록을 쓴다. 여기 없는 것은 그리지도, 피하지도 않는다
import { HOMES, SPOTS, LAMPS, PEOPLE } from './land.js';
export const HW = 2.7, HD = 2.35, BODY = 0.3; // 집의 반 너비 · 반 깊이, 사람 몸의 반지름
export const TEMPLE = { x: 0, z: -19, w: 3.6, d: 4.9 }, MILL = { x: -23.6, z: -9.3, r: 2.6 };
export const local = (h, u, v) => [h.x + h.f[1] * u + h.f[0] * v, h.z - h.f[0] * u + h.f[1] * v];
// 돌린 네모: c s 는 돌린 각의 코사인 · 사인
const box = (x, z, w, d, c = 1, s = 0, more) => ({ x, z, w, d, c, s, ...more }), disc = (x, z, r, more) => ({ x, z, r, ...more }), sq = (v) => v * v;
export const hit = (o, x, z, g) => { const a = x - o.x, b = z - o.z; if (o.r !== undefined) return a * a + b * b < sq(o.r + g); const u = Math.abs(a * o.c - b * o.s) - o.w, v = Math.abs(a * o.s + b * o.c) - o.d, p = Math.max(0, u), q = Math.max(0, v); return u < g && v < g && p * p + q * q < g * g + 1e-12; };
// 집 안(집 기준 좌표: u 오른쪽, v 문 쪽)
export const BED = [[-1.95, -1.36], [-0.72, -1.36], [0.51, -1.36], [1.74, -1.36]], TABLE = [-0.5, 0.62], STOOL = [[-1.26, 0.62], [0.26, 0.62], [-0.5, 1.38]], STAND = [[1.05, 0.95], [-1.35, 1.6], [0.95, 0.1], [0.35, 1.45], [1.75, 1.35], [-1.3, -0.18], [1.6, 0.3]], COOK = [1.6, 0.3];
// 집 안에서 물건이 놓이는 곳: 선반 [u, v, 높이], 장작더미, 가루 자루와 밀 자루, 솥, 물통
export const SHELF = [-2.32, 0.35, 0.86], WOOD = [2.3, 1.2], SACKS = [[-2.32, -0.42], [2.3, 1.88]], POT = [2.2, 0.3], BARREL = [-2.12, 1.72];
const bedsOf = (k) => PEOPLE.filter((p) => p && 'h' + p.home === k).length, turn = (h, u, v, w, d, more) => { const [x, z] = local(h, u, v); return box(x, z, w, d, h.f[1], h.f[0], more); };
export const INNER = {}; for (const k in HOMES) { const h = HOMES[k], dot = (u, v, r, more) => disc(...local(h, u, v), r, more); INNER[k] = [...BED.slice(0, bedsOf(k)).map(([u, v]) => turn(h, u, v, 0.39, 0.72, { name: '침대' })), dot(...TABLE, 0.42, { name: '탁자' }), ...STOOL.map(([u, v]) => dot(u, v, 0.16, { name: '걸상', sit: 1 })), turn(h, 2.22, 0.3, 0.25, 0.35, { name: '화로' }), turn(h, -2.32, 0.35, 0.18, 0.5, { name: '선반' }), dot(...BARREL, 0.24, { name: '물통' }), turn(h, ...WOOD, 0.2, 0.28, { name: '장작더미' }), ...SACKS.map(([u, v]) => dot(u, v, 0.18, { name: '자루' }))]; }
export const PEW = []; for (const z of [-18, -16.85, -15.7]) for (const s of [1, -1]) PEW.push([s * 1.7, z]);
INNER['s:제단'] = [...PEW.map(([x, z]) => box(x, z, 0.75, 0.15, 1, 0, { name: '긴 의자', sit: 1 })), box(0, -21.8, 1.05, 0.48, 1, 0, { name: '제단' }), disc(1.5, -21.8, 0.16, { name: '촛대' }), disc(-1.5, -21.8, 0.16, { name: '촛대' })];
export const SACK = [0, 1, 2, 3].map((i) => [MILL.x - 1.75 + (i % 2) * 0.35, MILL.z - 1.2 + (i % 2) * 0.2, 0.35 + (i >> 1) * 0.3]); INNER['s:방앗간'] = [disc(MILL.x + 0.2, MILL.z, 0.84, { name: '맷돌' }), disc(MILL.x - 1.58, MILL.z - 1.1, 0.4, { name: '자루' })];
// 바깥. TREES 셋째 값: 0 초록 1 노랑 2 과일나무(가지가 낮아 더 넓게 비킨다)
export const TREES = [[-22.5, 12, 0], [-23, 16, 0], [-18.6, 17.6, 1], [-17, 13, 0], [-21, 18.4, 0], [-25.6, 13.6, 0], [-15.8, 19.8, 0], [-3.9, 25.6, 2], [-1.1, 26.4, 2], [1.9, 25.6, 2], [-3.3, 21.7, 2], [1.7, 22.2, 2], [-26.6, -3.2, 0], [-19.6, -16.6, 0], [-15.4, -21.4, 1], [-8.6, -26, 0], [9.6, -26, 0], [21.4, -20.6, 0], [27.6, -3, 1], [26.6, 11.6, 0], [21.5, 16.8, 0], [15.4, 25.6, 1], [6.8, 28, 0], [-9.6, 26.6, 0], [-13.8, 13.4, 1], [17.2, 11, 0], [18.4, -9, 0], [-20.4, 5.6, 0], [-6.4, -8.6, 0], [6.6, -8.4, 1]], ROCKS = [[-24.6, -14.6], [12.6, -23.6], [28, 6.4], [-27.4, 9.6], [22.4, 20], [-18, 23]], STUMPS = [[-19, 15.4], [-20.6, 14.2], [-18, 14.8]];
export const BUSH = [[-20.7, 16.5], [-19.3, 12.5], [-22.5, 14.2]]; // 숲의 산딸기 덤불
export const BENCH = [[1.0, 7.0, 0.7648, 0.6442], [4.4, 6.7, 0.6967, -0.7174], [4.3, 3.9, -0.6663, -0.7457]], RAIL = [-29.1, 3.5, 5.15], RAILSEAT = [1.2, 3.5, 5.8].map((z) => [-28.1, z]), GRAVES = [0, 1, 2, 3, 4, 5, 6].map((i) => [SPOTS['s:무덤'].x + (i % 4) * 1.25 - 2.1, SPOTS['s:무덤'].z - 1.6 + (i >> 2) * 2.3]), NETS = [0, 1, 2, 3].map((i) => [26.1 + (i % 2) * 0.9, -14.1 + i * 1.6]), GREENS = [19.75, 20.2, 21.6, 22.05, 23.45, 23.85].map((z) => [10.67, z]), OVEN = [-6.6, 0.6], WELL = 1.6;
export const HEAP = [14.8, 21.2];
export const LOGS = [[-21.9, 13.2], [-23.5, 14.7], [-19.4, 17.2], [-17.6, 13.7], [-21.6, 17.6], [-24.6, 13.0]]; // 숲에 쓰러져 있는 통나무
// 일하는 자리 [x, 높이, z]: 여기에 놓인 것이 여기서 바뀐다
export const WORK = { 's:화덕': [0, -0.27, 0.27].map((a) => [OVEN[0] + 0.24 + a * 0.94, 0.4, OVEN[1] + 0.66 - a * 0.343]), 's:방앗간': [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]].map(([a, b]) => [MILL.x + 0.2 + a, 0.94, MILL.z + b]), 's:숲': STUMPS.map(([x, z]) => [x, 0.33, z]), 's:그물': NETS.map(([x, z]) => [x - 0.2, 0.5, z]), 's:채마밭': GREENS.flatMap(([, z]) => [9.4, 11.7].map((x) => [x, 0.1, z])) };
export const OUTER = [
  ...Object.values(HOMES).map((h) => box(h.x, h.z, HW + 0.08, HD + 0.08, h.f[1], h.f[0], { name: '집' })), box(TEMPLE.x, TEMPLE.z, TEMPLE.w + 0.3, TEMPLE.d + 0.3, 1, 0, { name: '신전' }), disc(MILL.x, MILL.z, MILL.r + 0.2, { name: '방앗간' }),
  disc(0, 0, WELL, { name: '저수조' }), disc(...OVEN, 1.02, { name: '화덕' }), box(-7.84, 1.58, 0.62, 0.32, 0.9394, 0.3429, { name: '반죽 탁자' }), box(SPOTS['s:종'].x, SPOTS['s:종'].z, 0.76, 0.76, 1, 0, { name: '종탑' }),
  ...LAMPS.map(([x, z]) => disc(x, z, 0.21, { name: '등' })), ...TREES.map(([x, z, k]) => disc(x, z, k === 2 ? 0.72 : 0.4, { name: '나무' })), ...ROCKS.map(([x, z]) => disc(x, z, 0.75, { name: '바위' })), ...STUMPS.map(([x, z]) => disc(x, z, 0.32, { name: '그루터기' })), ...BUSH.map(([x, z]) => disc(x, z, 0.42, { name: '덤불' })),
  disc(...HEAP, 0.55, { name: '거름더미' }), ...BENCH.map(([x, z, c, s]) => box(x, z, 0.75, 0.21, c, s, { name: '긴 의자', sit: 1 })), ...RAILSEAT.map(([x, z]) => box(x, z, 0.21, 0.85, 1, 0, { name: '긴 의자', sit: 1 })), box(RAIL[0], RAIL[1], 0.08, RAIL[2], 1, 0, { name: '난간' }),
  ...GRAVES.map(([x, z]) => box(x, z + 0.45, 0.25, 0.58, 1, 0, { name: '무덤' })), ...NETS.map(([x, z]) => box(x, z, 0.14, 0.82, 1, 0, { name: '그물' })), box(25.2, -11.5, 0.1, 2.7, 1, 0, { name: '물받이' }), box(21.65, -5.1, 4.4, 0.06, 1, 0, { name: '울타리' }), box(21.65, 8.2, 4.4, 0.06, 1, 0, { name: '울타리' }), ...[19.97, 21.82, 23.65].map((z) => box(10.67, z, 2.3, 0.42, 1, 0, { name: '채소 이랑' })),
];
export const clear = (x, z, g = BODY - 0.04, ref = null) => !(ref ? INNER[ref] : OUTER).some((o) => hit(o, x, z, g));
