import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { boxOf, overlap } from '../0-kernel/shape.js';
import { whole, flow, room, sum } from '../0-kernel/share.js';
const all = (L) => (L.length < 2 ? [L] : L.flatMap((x, i) => all([...L.slice(0, i), ...L.slice(i + 1)]).map((r) => [x, ...r])));
test('빵 다섯에 둘이 셋씩: 둘씩 갖고 하나는 함께 쥔다. 거리가 다르면 가까운 쪽이 갖는다', () => {
  const a = whole(5, [{ by: 'a', n: 3, d: 0.5 }, { by: 'b', n: 3, d: 0.5 }]);
  ok.deepEqual([...a.got.values(), a.both], [2, 2, [{ by: ['a', 'b'], n: 1 }]]);
  const b = whole(5, [{ by: 'a', n: 3, d: 0.5 }, { by: 'b', n: 3, d: 0.2 }]);
  ok.deepEqual([b.got.get('a'), b.got.get('b'), b.both], [2, 3, []]);
});
test('빵 둘에 손이 셋이면 셋이 둘을 함께 쥔다. 베어 먹던 하나도 하나로 쥔다', () => {
  const W = ['a', 'b', 'c'].map((by) => ({ by, n: 1, d: 0.1 }));
  ok.deepEqual(whole(2, W).both, [{ by: ['a', 'b', 'c'], n: 2 }]);
  ok.equal(whole(0.4, [W[0]]).got.get('a'), 0.4);
  ok.equal(whole(2.4, [{ by: 'a', n: 3, d: 0 }]).got.get('a'), 2.4);
});
test('같은 잠자리에 같은 초면 저마다 온 쪽으로 물러나 나란히 눕는다', () => {
  const box = (x) => [boxOf({ block: [x, 0.14, 0], h: [0.14, 0.14, 0.8] })],
    L = [{ by: 'a', p: [0, 0.4, 0], from: [-1, 0, 0], boxes: box(0) }, { by: 'b', p: [0, 0.4, 0], from: [1, 0, 0], boxes: box(0) }],
    g = room(L, overlap);
  ok.ok(g.get('b')[0] - g.get('a')[0] > 0.25 && g.get('b')[0] - g.get('a')[0] < 0.4);
  ok.equal(g.get('a')[0], -g.get('b')[0]);
  ok.deepEqual(room([L[0]], overlap).get('a'), [0, 0.4, 0]);
});
test('물 5L에서 셋이 넷 · 넷 · 하나를 뜨면 둘 · 둘 · 하나다. 넉넉하면 바란 만큼이다', () => {
  const W = [{ by: 'a', n: 4, rate: 1 }, { by: 'b', n: 4, rate: 1 }, { by: 'c', n: 1, rate: 1 }];
  ok.deepEqual([...flow(5, W).values()].map((x) => +x.toFixed(9)), [2, 2, 1]);
  ok.deepEqual([...flow(50, W).values()].map((x) => +x.toFixed(9)), [4, 4, 1]);
});
test('부른 차례를 바꿔도 같다. 나눈 것의 합은 있던 것을 넘지 않는다', () => {
  const W = [{ by: 'a', n: 3, d: 0.31 }, { by: 'b', n: 1, d: 0.3 }, { by: 'c', n: 2, d: 0.6 }, { by: 'd', n: 2, d: 0.305 }];
  for (let have = 0; have < 10; have++) {
    const key = (r) => JSON.stringify([[...r.got].sort(), r.both.map((x) => [[...x.by].sort(), x.n])]),
      R = all(W).map((L) => whole(have, L));
    ok.equal(new Set(R.map(key)).size, 1);
    ok.ok([...R[0].got.values()].reduce((a, b) => a + b, 0) + R[0].both.reduce((a, b) => a + b.n, 0) <= have + 1e-9);
  }
  const F = [[0.1, 0, 0.7], [0.2, 0, -0.3], [1e9, 0, 0.1], [-1e9, 0, 0.2]];
  ok.equal(new Set(all(F).map((L) => JSON.stringify(sum(L)))).size, 1);
});
