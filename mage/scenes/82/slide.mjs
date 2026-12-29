// 박힌 널(다리가 땅속까지)을 기울여 세우고 그 위의 몸이 1분에 얼마나 미끄러지나. 널의 살(덩이 · 판) · 젖음 · 업음 · 서는 데. node scenes/82/slide.mjs
import { yard, one, live } from '../../engine/test/yard.js';
export const slide = (deg, { wet = 0, plate = 0, d = 0, kg = 63, pose, walk } = {}) => {
  const a = (deg * Math.PI) / 180, q = [0, 0, Math.sin(a / 2), Math.cos(a / 2)], o = [0, 1.5 * Math.sin(a) + 0.05, 0], up = (h) => [o[0] - h * Math.sin(a) + d * Math.cos(a), o[1] + h * Math.cos(a) + d * Math.sin(a), 0],
    legs = [-1.2, 1.2].flatMap((s) => [-0.5, 0.5].map((z) => ((l) => ({ rod: [[s, 0.02, z], [s - Math.sin(a) * l, 0.02 - Math.cos(a) * l, z]], r: 0.05 }))(o[1] + s * Math.sin(a) + 1))),
    kinds = { 널: [{ mat: '나무', parts: [plate ? { plate: [0, 0.09, 0], u: [1, 0, 0], v: [0, 0, 1], a: 1.5, b: 0.6, th: 0.02 } : { block: [0, 0.05, 0], h: [1.5, 0.05, 0.6] }, ...legs] }, {}] },
    w = live(yard('land' && 'sky', { kinds, first: [{ kind: '널', at: { p: o, q }, s: { wet } }], people: [one(1, up(0.1), { kg })] }), { plans: { 1: [...(walk ? [[{ act: { do: 'go', path: [up(0.1).map((v, i) => v + walk * [Math.cos(a), Math.sin(a), 0][i])], pace: 0.3 } }]] : []), [...(pose ? [{ act: { do: 'pose', pose } }] : []), { act: { do: 'rest' }, for: 999 }]] } }),
    at = () => w.T.at(w.k(1), w.own.time.read.now()).p, A = at(); w.run(walk ? 5 : 60); const B = at();
  return (B[0] - A[0]).toFixed(2) + '/' + (B[1] - A[1]).toFixed(2);
};
for (const deg of [20, 28, 35, 50]) for (const wet of [0, 1]) console.log(deg + '도', wet ? '젖음' : '마름', '덩이', slide(deg, { wet }), '판', slide(deg, { wet, plate: 1 }), '위끝', slide(deg, { wet, d: 1.45 }), '밑끝', slide(deg, { wet, d: -1.2 }), '누움', slide(deg, { wet, pose: 'lie' }), '| 1m 오름', slide(deg, { wet, d: -0.4, walk: 1 }), '내림', slide(deg, { wet, d: 0.4, walk: -1 }));
process.exit();
