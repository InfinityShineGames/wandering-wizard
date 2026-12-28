// 검토 70: 눕기. 거울처럼 뒤집거나 몸의 쪽을 돌리면 같아야 한다. 등마루 · 골 · 좁은 널 · 벌어진 널 · 단단한 것 둘
import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest, pose } from '../../engine/test/kit.js';
const kinds = { 널: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [1, 0.05, 0.15] }] }, 상: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.3, 0.05, 0.6] }] }, 요: { mat: '마른풀', parts: [{ block: [0, 0.05, 0], h: [1, 0.05, 0.4], fill: 0.3 }] } };
const lies = (g, { p = [0, 0, 0], dir = [1, 0], first = [] } = {}) => { const w = scene(first, { people: [man(1, p, { dir })], plans: { 1: [[pose('lie'), rest(900)]] }, ground: ground(g), more: { kinds } }); w.run(8); const u = w.bench.from.under.of(w.k(1)); return `${w.T.pose(w.k(1))} ${(u?.share ?? 0).toFixed(2)}`; };
const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], four = (f, o = {}) => D.map((dir) => lies(f(dir), { ...o, dir })).join(' | ');
const S = { 
  '등마루(양쪽으로 20% 내리막)': (d) => (x, z) => -20 * Math.abs(x * d[0] + z * d[1]),
  '골(양쪽으로 20% 오르막)': (d) => (x, z) => 20 * Math.abs(x * d[0] + z * d[1]),
  '긴 비탈 20%': (d) => (x, z) => 20 * (x * d[0] + z * d[1]),
  '옆 비탈 20%': (d) => (x, z) => 20 * (x * d[1] + z * d[0]),
  '10cm 턱이 머리 쪽 0.5 너머': (d) => (x, z) => (x * d[0] + z * d[1] > 0.5 ? -10 : 0),
  '10cm 턱이 발 쪽 0.5 너머': (d) => (x, z) => (x * d[0] + z * d[1] < -0.5 ? -10 : 0),
  '가운데 5cm 파임': (d) => (x, z) => (Math.abs(x * d[0] + z * d[1]) < 0.3 ? -5 : 0),
};
for (const n in S) if (!process.argv[2] || n.includes(process.argv[2])) console.log(n, ':', four(S[n]));
if (!process.argv[2]) {
  for (const h of [0.02, 0.05, 0.1, 0.15, 0.3]) { const k = { ...kinds }; kinds.널.parts[0].h[2] = h; console.log(`길게 놓은 널 너비 ${(2 * h).toFixed(2)}m, 높이 0.1 위에:`, lies(() => 0, { first: [{ kind: '널', at: { p: [0, 0, 0] } }], p: [0, 0.1, 0] })); }
  console.log('상 하나(길이 0.6m):', lies(() => 0, { first: [{ kind: '상', at: { p: [0, 0, 0] } }], p: [0, 0.1, 0] }));
  console.log('상 셋(머리 · 허리 · 다리):', lies(() => 0, { first: [-0.65, 0, 0.65].map((x) => ({ kind: '상', at: { p: [x, 0, 0] } })), p: [0, 0.1, 0] }));
}
