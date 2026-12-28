// 네 장면이 함께 쓰는 것. 엔진은 읽기만 한다
import { world, man, rest, tub } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
import { load } from '../../engine/0-land/load.js';
export { world, man, rest, tub };
export const L = load('river');
export const N = 32;
export const block = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x });
export const base = {
  판돌: block('돌', [0.9, 0.15, 0.9]), 짚단: { mat: '마른풀', parts: [{ block: [0, 0.2, 0], h: [0.6, 0.2, 0.6] }], fill: 0.4 }, 얇은짚: { mat: '마른풀', parts: [{ block: [0, 0.01, 0], h: [0.6, 0.01, 0.6] }], fill: 0.4 },
  큰돌: { mat: '돌', parts: [{ block: [0, 0.35, 0], h: [0.35, 0.35, 0.35] }], fill: 0.9 }, 돌멩이: block('돌', [0.03, 0.03, 0.03]),
};
export const bring = (kinds, x = {}, m = {}) => ({ ...more, kinds: { ...more.kinds, ...base, ...Object.fromEntries(kinds.map((k) => [k, L.known.kinds[k]])), ...x }, mats: { ...more.mats, ...L.truth.mats, ...m }, truth: { ...more.truth, ...Object.fromEntries(kinds.filter((k) => L.truth.kinds[k]).map((k) => [k, L.truth.kinds[k]])) } });
export const pond = (d, half = 3) => {
  const inn = (i) => Math.abs(((i % N) + 0.5) * 0.5 - 8) < half && Math.abs((Math.floor(i / N) + 0.5) * 0.5 - 8) < half,
    fill = (v) => Array.from({ length: N * N }, (_, i) => (inn(i) ? v : 0));
  return { rain: '물', y: fill(-100 * d - 10), water: fill(100 * d) };
};
export const all = (w, kind) => w.T.all().filter((o) => o.kind === kind);
export const broke = (w, kind) => all(w, kind).some((o) => o.marks?.broken);
export const at = (w, o) => w.T.at(o.k, w.own.time.read.now()).p;
export const Q = { flat: [0, 0, 0, 1], side: [0, 0, Math.SQRT1_2, Math.SQRT1_2], edge: [0, 0, Math.sin(Math.PI / 8), Math.cos(Math.PI / 8)], upside: [0, 0, 1, 0] };
export const loose = (w, o, p, q = Q.flat, v = [0, 0, 0]) => {
  const t = w.own.time.read.now();
  w.bench.sub.submit([['things.move', o.k, o.n, o.at, { way: [p], from: t, v: 0, end: t + 1, q, falls: 1, go: { v, w: [0, 0, 0] } }]]);
};
// 물건 하나를 높이 h 에서 놓는다
export const drop = (kind, h, { on, q, fill = 0, what = '물', d = 0, p = [0, 0], ground, first = [], people, x = {}, m = {}, kinds = [], sec = 5, top = 0 } = {}) => {
  const P = people ?? [man(1, [-6, 0, -6])],
    F = [...(on ? [{ kind: on, at: { p: [0, 0, 0] } }] : []), { kind, at: { p: [6, 0, 6] } }, ...(fill ? [{ kind: what, n: fill, at: { in: on ? 1 : 0 } }] : []), ...first],
    w = world(P, F, Object.fromEntries(P.map((o) => [o.key, [[rest(9999)]]])), { more: bring([kind, '물', ...kinds].filter((k) => L.known.kinds[k]), x, m), ground: ground ?? (d ? pond(d) : { rain: '물' }) });
  loose(w, all(w, kind)[0], [p[0], h + top, p[1]], q);
  w.run(sec);
  return w;
};
export const water = (w) => { let s = 0; for (const o of all(w, '물')) s += o.n; const g = w.own.ground.read; for (let c = 0; c < N * N; c++) { const p = g.pool(c); if (p) s += p.kg; } return s; };
export const dug = (w) => { let up = 0, down = 0; for (let c = 0; c < N * N; c++) { const v = w.own.ground.read.dug(c); if (v > 0) up += v; else down += v; } return [up, down]; };
