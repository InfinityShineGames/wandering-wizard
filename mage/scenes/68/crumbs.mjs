// 검토 68: 깨진 조각이 정육면체로. 0 · 하나 · 여럿 · 아주 많이, 부피, 비율. node scenes/68/crumbs.mjs
import { crumbs } from '../../engine/0-kernel/cleave.js';
import { boxOf, volumeOf } from '../../engine/0-kernel/shape.js';
const S = { 덩이: { block: [0, 0, 0], h: [0.1, 0.1, 0.1] }, 얇은판: { plate: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1], a: 0.5, b: 0.5, th: 0.002 }, 막대: { rod: [[0, 0, 0], [0, 1, 0]], r: 0.02 }, 원판: { rod: [[0, 0, 0], [0, 0.02, 0]], r: 0.3 }, 기운판: { plate: [0, 1, 0], u: [0.6, 0.8, 0], v: [0, 0, 1], a: 0.3, b: 0.1, th: 0.02 } };
for (const k in S) console.log(k, [0, 1, 1.4, 2, 3, 5, 10, 50, 1000, 1e6].map((n) => { const t = Date.now(), r = crumbs(S[k], n), h = boxOf(r.part).h.slice().sort((a, b) => a - b); return `${n}→${r.n}(부피 ${((r.n * volumeOf(r.part)) / volumeOf(S[k])).toFixed(4)}, 긴:짧은 ${(h[2] / h[0]).toFixed(1)}${Date.now() - t > 20 ? ', ' + (Date.now() - t) + 'ms' : ''})`; }).join('  '));
