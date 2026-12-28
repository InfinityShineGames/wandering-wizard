// 검토 49가 남기는 짝. d77f76f 에서 모두 떨어진다. 되면 break.test.js 와 aside.test.js 로 옮긴다. node --test scenes/49/pairs.mjs
import test from 'node:test';
import ok from 'node:assert/strict';
import { load } from '../../engine/0-land/load.js';
import { drop, broke, all, Q, man, rest, world, tub, bring, loose } from './lib.mjs';
const mat = (th, x = {}) => ({ 깔개: { mat: '마른풀', parts: [{ block: [0, th, 0], h: [0.9, th, 0.9] }], fill: 1, ...x } });
// 사람이 h 에서 돌바닥에 깐 짚(두께 2th) 위로 떨어진다
const fell = (th, h) => {
  const w = world([man(1, [0, 0, 0])], [{ kind: '판돌', at: { p: [0, 0, 0] } }, { kind: '깔개', at: { p: [0, 0.3, 0] } }], { 1: [[rest(99)]] }, { more: bring([], mat(th)), ground: { rain: '물' } }),
    o = w.T.of(w.k(1)),
    t = w.own.time.read.now(),
    top = 0.3 + 2 * th;
  w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [[0, top + h, 0], [0, top, 0]], from: t, v: 5, end: t + 1, q: Q.flat, falls: 1 }]]);
  w.run(3);
  return Object.values(w.own.bodies.read.of(w.k(1)).wounds).reduce((s, v) => s + v, 0);
};
test('돌바닥에 짚을 1cm 깔았다고 20m에서 떨어진 사람이 멀쩡하지는 않다', () => {
  const [thin, thick] = [fell(0.005, 20), fell(0.5, 20)];
  ok.ok(thin > 50 && thin > thick, `1cm ${thin}, 1m ${thick}`);
});
test('돌바닥에 짚을 2cm 깔았다고 20m에서 떨어진 솥이 멀쩡하지는 않다', () => {
  const at = (th) => broke(drop('솥', 20, { on: '판돌', top: 0.3 + 2 * th, first: [{ kind: '깔개', at: { p: [0, 0.3, 0] } }], x: mat(th) }), '솥');
  ok.ok(at(0.01), '2cm');
});
const spill = (kind, parts, h) => {
  const w = world([man(1, [-6, 0, -6])], [{ kind, at: { p: [0, 0, 0] } }, { kind: '솥', at: { p: [6, 0, 6] } }, { kind: '물', n: 5, at: { in: 1 } }], { 1: [[rest(99)]] }, { more: bring(['솥', '물'], { [kind]: { mat: '나무', parts } }), ground: { rain: '물' } });
  loose(w, all(w, '솥')[0], [0, h, 0]);
  w.run(2);
  const g = w.own.ground.read;
  let low = 0;
  for (let c = 0; c < 1024; c++) low += g.pool(c)?.kg ?? 0;
  return { broke: broke(w, '솥'), low };
};
test('나무통 속에서 깨진 항아리의 물은 통 밑의 땅이 아니라 통에 고인다', () => {
  const r = spill('큰통', tub([0.45, 0.3, 0.45], 0.02), 2);
  ok.ok(r.broke && r.low < 1, JSON.stringify(r));
});
test('다락 마루에서 깨진 항아리의 물은 마루를 뚫고 바로 땅에 고이지 않는다', () => {
  const r = spill('다락', [{ block: [0, 2, 0], h: [1.5, 0.05, 1.5] }, ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => ({ block: [a * 1.4, 0.975, b * 1.4], h: [0.05, 0.975, 0.05] }))], 4.5);
  ok.ok(r.broke && r.low < 1, JSON.stringify(r));
});
test('높은 데서 떨어진 항아리는 낮은 데서 떨어진 것보다 잘게 부서진다', () => {
  const n = (h) => all(drop('솥', h, { on: '판돌', top: 0.3 }), '솥').length;
  const [a, b] = [n(1), n(20)];
  ok.ok(b > a, `1m ${a}조각, 20m ${b}조각`);
});
test('쇠로 만든 궤는 1m에서 돌에 떨어져도 우그러질 뿐 깨지지 않는다', () => {
  ok.ok(!broke(drop('궤', 1, { on: '판돌', top: 0.3, x: { 궤: { mat: '쇠', parts: tub([0.2, 0.15, 0.2], 0.01, 1) } } }), '궤'));
});
test('하늘 마을의 쇠솥과 방패와 종은 1m에서 돌에 떨어져도 깨지지 않는다', () => {
  const S = load('sky').known.kinds,
    L = ['쇠솥', '방패', '종'].filter((k) => broke(drop(k, 1, { on: '판돌', top: 0.3, sec: 3, x: { [k]: S[k] } }), k));
  ok.equal(L.join(' '), '');
});
test('0.5m에서 깨지는 항아리는 같은 모서리로 0.7m에서 떨어져도 깨진다', () => {
  const H = [0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((h) => (broke(drop('솥', h, { q: Q.edge, sec: 4 }), '솥') ? 1 : 0));
  ok.ok(H.every((v, i) => !i || v >= H[i - 1]), H.join(' '));
});
