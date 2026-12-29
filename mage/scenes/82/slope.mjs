// 턱과 비탈: 진짜 비탈(기운 널)과 층계(한 물건, 디딤 폭 t · 높이 r)에 서면 미끄러지나, 걸으면 얼마나 가나. node scenes/82/slope.mjs
import { yard, one, live } from '../../engine/test/yard.js';
const at = (w) => w.T.at(w.k(1), w.own.time.read.now()).p;
const go = (parts, p, d, { wet = 0, sec = 6, mat = '나무', x = {} } = {}) => {
  const w = live(yard('sky', { kinds: { 틀: [{ mat, parts }, {}] }, first: [{ kind: '틀', at: { p: [0, 0, 0] }, s: wet ? { wet } : {} }], people: [one(1, p, x)] }), { plans: { 1: d ? [[{ act: { do: 'go', path: [[p[0] + d[0], p[1] + (d[2] ?? 0), p[2] + d[1]]], pace: 0.3 } }, { act: { do: 'rest' }, for: 999 }]] : [[{ act: { do: 'rest' }, for: 999 }]] } });
  const a = at(w); w.run(sec); const b = at(w); return (b[2] - a[2]).toFixed(2) + '/' + (b[1] - a[1]).toFixed(2) + (w.did(1).some((q) => q.no) ? '안' : '');
};
// 기운 널: 가운데 높이 y0
const ramp = (s, y0) => [{ plate: [0, y0, 0], u: [0, s / Math.hypot(1, s), 1 / Math.hypot(1, s)], v: [1, 0, 0], a: 1.5, b: 1, th: 0.01 }];
for (const deg of [20, 28, 35, 50]) for (const wet of [0, 1]) { const s = Math.tan(deg * Math.PI / 180), y0 = 1.5 * Math.sin(deg * Math.PI / 180) + 0.05, L = 1.5 * Math.cos(deg * Math.PI / 180);
  const R = [0, 0.5, L - 0.05, L - 0.0005, -L + 0.05, -L + 0.3].map((z) => { try { return go(ramp(s, y0), [0, y0 + z * s + 0.01, z], null, { wet }); } catch (e) { return e.message.slice(0, 60); } });
  console.log('비탈', deg, wet ? '젖음' : '마름', '| 서 있기: 가운데 · 위 · 꼭대기 끝 5cm · 끝 0.5mm · 밑 끝 5cm · 밑 30cm', R.join('  '), '| 오름', go(ramp(s, y0), [0, y0 - 0.3 * s + 0.01, -0.3], [0, 0.8, 0.8 * s], { wet }), '내림', go(ramp(s, y0), [0, y0 + 0.3 * s + 0.01, 0.3], [0, -0.8, -0.8 * s], { wet })); }
// 층계
const stairs = (r, t) => Array.from({ length: Math.round(2.4 / t) }, (_, i) => { const h = (0.05 + r * i) / 2; return { block: [0, h, -1.2 + t * (i + 0.5)], h: [1, h, t / 2] }; });
for (const [r, t] of [[0.01, 0.3], [0.03, 0.3], [0.1, 0.3], [0.03, 0.06], [0.1, 0.1], [0.06, 0.05], [0.02, 0.02]]) {
  const i = Math.floor(1.2 / t), top = (i) => 0.05 + r * i, z = (i, f) => -1.2 + t * (i + f);
  console.log('층계 높이', r, '폭', t, '(' + Math.round(Math.atan(r / t) * 57.3) + '도) | 서 있기 앞 · 가운데 · 뒤', [0.05, 0.5, 0.95].map((f) => go(stairs(r, t), [0, top(i), z(i, f)], null)).join('  '), '젖어', go(stairs(r, t), [0, top(i), z(i, 0.5)], null, { wet: 1 }), '| 오름', [0.05, 0.5, 0.95].map((f) => go(stairs(r, t), [0, top(i), z(i, f)], [0, 0.8, (0.8 * r) / t])).join('  '), '| 내림', [0.05, 0.5, 0.95].map((f) => go(stairs(r, t), [0, top(i), z(i, f)], [0, -0.8, (-0.8 * r) / t])).join('  '));
}
// 좁은 널(폭 5 · 10 · 20cm, 높이 0.4)을 따라 · 옆으로
for (const b of [0.025, 0.05, 0.1]) { const P = [{ block: [0, 0.2, 0], h: [b, 0.2, 1.4] }]; console.log('좁은 널', b * 2, '따라', go(P, [0, 0.4, -0.5], [0, 1]), '끝에 서서', go(P, [b - 0.001, 0.4, 0], [0, 1]), '서 있기', go(P, [0, 0.4, 0], null)); }
process.exit();
