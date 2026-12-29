// 검토 76. 저장해 이으면 갈라지나: 이번에 든 것이 도는 장면을 정각이 아닌 초에도 저장한다. node scenes/76/resume.mjs <오르막 | 데기 | 통 | 여섯>
import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest, tub } from '../../engine/test/kit.js';
import { same } from '../74/same.mjs';
const go = (pace, ...path) => ({ act: { do: 'go', path, pace } }), box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x });
const which = process.argv.slice(2);
const S = {
  오르막: () => { const y = (x) => 38 * (x + 7) + 6 * Math.sin(3 * x), make = (saved) => scene([], { saved, sky: { rain: 8, wind: 2 }, ground: ground(y), people: [man(1, [-6, y(-6) / 100, 0.25], { dir: [1, 0] })], plans: { 1: [[go(1, [4, y(4) / 100, 0.25]), rest(5), go(0.6, [-6, y(-6) / 100, 0.25])]] } }); return same('비 오는 오르막을 뛴다', make, { at: [3, 7, 11, 60, 61], len: 60, step: 1 }); },
  데기: () => { const kinds = { 판돌: box('돌', [0.5, 0.05, 1]), 토막: box('나무', [0.1, 0.1, 0.12]) }; const make = (saved) => { const w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }, { kind: '토막', at: { p: [0.75, 0, 0] } }], { saved, sky: '맑음', light: [['토막', 0]], people: [man(1, [0, 0.1, 0], { at: { p: [0, 0.1, 0], dir: [0, 1], pose: 'lie' } })], plans: { 1: [[rest(1e6)]] }, more: { kinds } }); if (!saved) { const o = w.find('판돌'); w.own.things.do.turn(o.k, { heat: 65 - (o.s.heat ?? 0) }); } return w; }; return same('뜨거운 판에 누워 불을 쬔다', make, { at: [5, 59, 60, 61, 130], len: 130, step: 1 }); },
  통: () => { const kinds = { 큰통: { mat: '나무', holds: 600, opens: 1, parts: tub([0.6, 0.35, 0.6], 0.03) }, 큰돌: { mat: '돌', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }] }, 짚: { mat: '마른풀', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2], fill: 0.4 }] } }; const make = (saved) => scene([{ kind: '큰통', at: { p: [0, 0, 0] } }, { kind: '물', n: 600, at: { in: 0 } }, { kind: '짚', at: { p: [1.1, 0, 0] } }, { kind: '큰돌', at: { p: [0, 14, 0] } }], { saved, sky: '맑음', more: { kinds } }); return same('통에 돌이 떨어진다', make, { at: [1, 2, 3, 4, 58, 60], len: 125, step: 1 }); },
};
for (const n of which) S[n]();
