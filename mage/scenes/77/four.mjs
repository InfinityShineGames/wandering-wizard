// 검토 77. 이번 넷이 한 세계에서 함께 돈다: 비탈을 걷는 이, 일어서며 널을 미는 이 둘(그냥 얹힘 · 못), 볕에 데워진 마를 바구니에 하나씩 모음, 통널로 번지는 불. 정각이 아닌 초에 저장해 잇고, 사람 번호와 물건 차례를 바꿔 견준다. node scenes/77/four.mjs <잇기 | 차례>
import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest, pose } from '../../engine/test/kit.js';
import { load } from '../../engine/0-land/load.js';
import { same } from '../74/same.mjs';
const { known: K, truth: B } = load('brook'), box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }), go = (pace, ...path) => ({ act: { do: 'go', path, pace } });
const kinds = { 판자: box('나무', [1, 0.01, 0.15]), 말뚝: { mat: '나무', parts: [{ rod: [[0, -0.8, 0], [0, 1, 0]], r: 0.06 }] }, 통널: box('나무', [0.3, 0.25, 0.9], {}), 마: K.kinds.마 };
kinds.통널.parts[0] = undefined; kinds.통널 = { mat: '나무', parts: [{ block: [0, 0.25, 0], h: [0.3, 0.25, 0.9] }], fill: 0.2 };
const y = (x, z) => (z > 3 ? 42 * (x + 7) + 5 * Math.sin(3 * x) : 0), top = 0.281;
const things = [
  { kind: '판자', at: { p: [-5, top, -5] }, id: 'ㄱ' }, { kind: '판자', at: { p: [-1, top, -5] }, id: 'ㄴ' }, { kind: '말뚝', at: { p: [-1.9, 0, -5] } }, { kind: '말뚝', at: { p: [-0.1, 0, -5] } },
  { kind: '짚단', at: { p: [5, 0, -4] } }, { kind: '통널', at: { p: [5.62, 0, -4] } }, { kind: '바구니', at: { p: [2, 0, 0] } },
  ...Array.from({ length: 6 }, (_, i) => ({ kind: '마', at: { p: [-4 + i * 0.6, 0, 0.5] } })),
];
const make = (saved, { ids = [1, 2, 3], flip } = {}) => {
  const [a, b, c] = ids, F = flip ? [...things].reverse() : things, first = F.map(({ id, ...o }) => o), P = [[a, [-6, y(-6, 5) / 100, 5.25], { dir: [1, 0] }, 'ㅏ'], [b, [-5, 0, -5], { dir: [0, 1], at: { pose: 'lie' } }, 'ㅓ'], [c, [-1, 0, -5], { dir: [0, 1], at: { pose: 'lie' } }, 'ㅗ']].map(([k, p, x, face]) => man(k, p, { ...x, face }));
  const w = scene(first, { saved, sky: { sun: 1, wind: 2 }, ground: ground(y), people: flip ? P.reverse() : P, light: saved ? [] : [['짚단', 0]], more: { kinds, truth: { 마: B.kinds.마 }, top: { start: 11 * 3600 } },
    plans: { [a]: [[go(1, [4, y(4, 5) / 100, 5.25]), rest(4), go(0.4, [-6, y(-6, 5) / 100, 5.25]), rest(1e6)]], [b]: [[rest(6), pose('stand'), rest(9), pose('lie'), rest(20), pose('stand'), rest(1e6)]], [c]: [[rest(7), pose('stand'), rest(3), pose('stand'), rest(1e6)]] } });
  if (!saved) { const at = (k, x) => w.T.all().filter((o) => o.kind === k).find((o) => Math.abs(w.T.at(o.k, 0).p[0] - x) < 0.01).k; for (const s of [0, 1]) w.bench.sub.submit([['joins.tie', { a: at('판자', -1), pa: [s ? 0.9 : -0.9, 0.01, 0], b: at('말뚝', s ? -0.1 : -1.9), pb: [0, top + 0.01, 0], by: { fit: 1 }, firm: 1 }]], 0); }
  return w;
};
/* 마를 하나씩 바구니에: 자리로 고른다 */ const poke = (w, t) => { if (t % 17 !== 5) return; const T = w.T, b = w.find('바구니').k, L = T.all().filter((o) => o.kind === '마' && o.at.p).sort((p, q) => p.at.p[0] - q.at.p[0]); if (L[0]) w.bench.sub.submit([['things.move', L[0].k, 1, L[0].at, { in: b }]], 0); };
const say = (w, ids) => { const T = w.T, t = w.own.time.read.now(), n = (v) => +(+v).toFixed(7); return { 사람: ids.map((i) => { const b = w.own.bodies.read.of(w.k(i)), o = T.of(w.k(i)); return [T.pose(w.k(i)), ...T.at(w.k(i), t).p.map(n), ...Object.values(b.g).map(n), n(o.s.heat), Object.values(b.wounds).map(n).join()].join(' '); }), 물건: T.all().filter((o) => !w.own.bodies.read.of(o.k)).map((o) => { const f = w.own.fire.read.of(o.k); return `${o.kind} ${o.n} @${(T.at(o.k, t)?.p ?? []).map(n)} ${n(o.s.heat)} ${n(o.s.wet ?? 0)} ${n(o.s.burnt ?? 0)}${f ? ' 불 ' + [f.on, f.hot, f.W].map((v) => n(v ?? 1)) : ''}`; }).sort() }; };
if (process.argv[2] !== '차례') { const w0 = make(); for (let t = 0; t < 200; t++) poke(w0, t), w0.run(1); console.log('200초 뒤', JSON.stringify(say(w0, [1, 2, 3]), null, 1).slice(0, 2600), '어긋난 무게', w0.even()); same('넷이 함께', make, { at: [3, 7, 8, 9, 21, 34, 61, 119, 133], len: 70, step: 1, poke }); }
else { const run = (o) => { const w = make(undefined, o); for (let t = 0; t < 200; t++) poke(w, t), w.run(1); return JSON.stringify(say(w, o.ids ?? [1, 2, 3])); }; const A = run({}); for (const [n, o] of [['번호만', { ids: [8, 5, 2] }], ['차례까지', { ids: [8, 5, 2], flip: 1 }]]) { const Z = run(o); console.log(n, A === Z ? '같다' : '다르다'); if (A !== Z) { const p = JSON.parse(A), q = JSON.parse(Z); for (const k in p) p[k].forEach((v, i) => v !== q[k][i] && console.log('  ', v, '\n   ', q[k][i])); } } }
