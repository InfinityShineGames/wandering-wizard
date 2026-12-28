// 4-2 의 판 수를 「재질과 크기」로 다시 센다. 앞 검토의 47,068 은 재질로만 묶은 것
import { load } from '../../engine/0-land/load.js';
import { boxOf, bounds } from '../../engine/0-kernel/shape.js';
const { known: K, truth: B } = load('brook'), G = new Map();
for (const [n, k] of Object.entries(K.kinds)) { let s = 0; if (k.parts) { const b = bounds(k.parts.map(boxOf)); s = Math.max(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]); } const bin = s < 0.1 ? 0 : s < 0.5 ? 1 : s < 1.5 ? 2 : 3; G.set(k.mat + '|' + bin, k.mat); }
const S = [...G.values()].reduce((a, x) => { const q = B.mats[x] ?? {}; return a + 1 + (q.sip ? 1 : 0) + (q.crit ? 2 : 0); }, 1);
const n = S * S * 28; console.log('재질×크기 넷', G.size, '바탕', S, '판', n, '한 번씩이면 시간', (n * 0.45 / 3600).toFixed(1), '걷기 두 번(이른 때 · 늦은 때)까지', (n * 3 * 0.45 / 3600).toFixed(1));
