// 검토 75 초점 3의 짝: 세계 없이 식만(눌려 들어가는 바닥 · 부위의 세기 · 다리). node scenes/75/kernel.mjs. 짐작은 돌리기 앞에 적었다
import { press, eases } from '../../engine/0-kernel/drape.js';
import { dent, plunge, legs } from '../../engine/0-kernel/harm.js';
const r = (v, n = 3) => Math.round(v * 10 ** n) / 10 ** n,
  V = [-1, -0.5, 0, 0.5, 1].flatMap((v) => [v, v, v]),
  bed = (soft, high, many = 1) => press(V.map((v, i) => [v, [[2], [1, 3], [0, 2, 4], [0, 1, 2, 3, 4]][many - 1].includes((i / 3) | 0) ? high : 0, soft]), 15),
  share = ({ F }) => ((a) => (a * a) / (15 * F.reduce((s, f) => s + f * f, 0)))(F.reduce((s, f) => s + f, 0));
console.log('# 솟은 높이(m) × 켜(m) → 고르게 나뉜 몫. 짐작: 이어서 준다');
for (const soft of [0, 0.03, 0.1, 0.3]) console.log('  켜', soft, '|', [0, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5].map((h) => h + ':' + r(share(bed(soft, h)))).join('  '));
console.log('  솟은 줄의 수 0 · 1 · 2 · 3 · 5(켜 0.03, 2cm):', [r(share(bed(0.03, 0))), ...[1, 2, 3, 4].map((n) => r(share(bed(0.03, 0.02, n))))].join('  '));
console.log('# 무게. 짐작: press 는 무게를 받는 칸이 없다. 배기는 셈(eases)만 무게로 나눈다. 정말은 무거울수록 깊이 꺼져 더 고르게 닿는다');
for (const kg of [6.3, 63, 630]) console.log('  ', kg + 'kg', '몫', r(share(bed(0.03, 0.02))), '덜 배기는 만큼', r(eases({ kg, r: 0.14, long: 1.42, share: share(bed(0.03, 0.02)), soft: 0.03 })), '눌린 깊이', r(bed(0.03, 0.02).line(0) - 0.0, 4));
console.log('# 다리가 다 삼키는 높이(m) = legs ÷ (무게 × 9.8). 짐작: 무게를 안 읽어 거인은 낮고 아이는 높다');
const b = (kg, tall, strong) => ({ alive: 1, strong, sick: 0, g: { tired: 20, cold: 0, hunger: 40 }, tall, wounds: {} });
for (const [nm, kg, tall, s] of [['어른', 63, 1.7, 1], ['같은 키 · 같은 힘 126kg', 126, 1.7, 1], ['아이 16kg 1m, 힘은 무게대로', 16, 1, 16 / 63], ['아이 16kg 1m, 힘은 넓이대로', 16, 1, (16 / 63) ** (2 / 3)], ['거인 504kg 3.4m, 힘은 무게대로', 504, 3.4, 8], ['거인 504kg 3.4m, 힘은 넓이대로', 504, 3.4, 4], ['거인 504kg, 힘은 어른만큼', 504, 3.4, 1]]) console.log('  ', nm, r(legs(b(kg, tall, s), 1, 0) / (kg * 9.8), 2));
console.log('# 부위의 세기. 무게 열 배 · 십분의 일(닮은꼴), 높이 0.3 · 0.6 · 1 · 3m, 누운 채. 짐작: 무게는 상쇄되어 같다');
for (const kg of [6.3, 63, 630]) console.log('  ', kg + 'kg', [0.05, 0.1, 0.3, 0.6, 1, 3, 10].map((h) => { const E = plunge(kg, h); return h + 'm ' + ['head', 'body', 'leg', 'arm'].map((p) => r(100 * dent(p, E[p], kg), 0)).join('/'); }).join('  '), '(머리/몸통/다리/팔)');
console.log('  받은 양의 합 ÷ mgh(누움)', r(Object.values(plunge(63, 1)).reduce((a, c) => a + c, 0) / (63 * 9.8)), '(섬, 다리 힘 없음)', r(Object.values(plunge(63, 1, { low: 0 })).reduce((a, c) => a + c, 0) / (63 * 9.8)), '(앉음 low 0.47)', r(Object.values(plunge(63, 1, { low: 0.48 })).reduce((a, c) => a + c, 0) / (63 * 9.8)));
console.log('  밑끝이 다리에서 엉덩이로 넘어가는 데(HIP 0.47): low 0.46 · 0.469 · 0.471 · 0.48, 2m, 다리 힘 없음', [0.2, 0.46, 0.469, 0.471, 0.48].map((low) => { const E = plunge(63, 2, { low }); return low + ' ' + ['head', 'body', 'leg'].map((p) => r(100 * dent(p, E[p] ?? 0, 63), 0)).join('/'); }).join('  '));
