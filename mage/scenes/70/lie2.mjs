// 검토 70: 널과 상 위에 눕기
import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest, pose } from '../../engine/test/kit.js';
const lies = (P, first, y) => { const w = scene(first, { people: [man(1, [0, y, 0], { dir: [1, 0] })], plans: { 1: [[pose('lie'), rest(900)]] }, ground: ground(), more: { kinds: { 널: { mat: '나무', parts: P } } } }); w.run(8); return `${w.T.pose(w.k(1))} ${(w.bench.from.under.of(w.k(1))?.share ?? 0).toFixed(2)} 발밑 ${w.at(1)[1].toFixed(2)}`; };
for (const h of [0.02, 0.05, 0.1, 0.15, 0.3]) console.log(`길이 2m 널 하나를 한 덩이로, 너비 ${(2 * h).toFixed(2)}m:`, lies([{ block: [0, 0.05, 0], h: [1, 0.05, h] }], [{ kind: '널', at: { p: [0, 0, 0] } }], 0.1));
for (const [n, k] of [['한 덩이', [{ block: [0, 0.05, 0], h: [1, 0.05, 0.3] }]], ['두 조각(같은 모양)', [{ block: [-0.5, 0.05, 0], h: [0.5, 0.05, 0.3] }, { block: [0.5, 0.05, 0], h: [0.5, 0.05, 0.3] }]]]) console.log('너비 0.6m 널', n, ':', lies(k, [{ kind: '널', at: { p: [0, 0, 0] } }], 0.1));
for (const gap of [0.1, 0.2, 0.3, 0.4]) console.log(`나란한 널 둘, 틈 ${gap}m(몸은 그 틈 위):`, lies([{ block: [0, 0.05, 0], h: [1, 0.05, 0.1] }], [-1, 1].map((s) => ({ kind: '널', at: { p: [0, 0, s * (gap / 2 + 0.1)] } })), 0.1));
