import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { eyes, falls, FLAME } from '../0-kernel/light.js';
import { index, between, catches } from '../0-kernel/sight.js';
import { boxOf as shape } from '../0-kernel/shape.js';
const boxOf = (block, h, q) => shape({ block, h, q });
import { chance } from '../0-kernel/rand.js';
const wall = boxOf([0, 1.2, 0], [0.05, 1.2, 3]),
  G = index([wall]);
test('벽은 뒤의 것을 가리고, 벽 끝과 벽 위로는 보인다', () => {
  ok.equal(between(G, [-2, 1.5, 0], [2, 0.5, 0]), wall);
  ok.equal(between(G, [-2, 1.5, 0], [2, 0.5, 9]), null);
  ok.equal(between(G, [-2, 4, 0], [2, 3, 0]), null);
  ok.equal(between(G, [-2, 1.5, 0], [-1, 0.5, 0]), null);
  ok.equal(between(G, [-2, 1.5, 0], [-0.05, 1.2, 0], (b) => b === wall), null);
});
test('칸으로 나눠 찾은 답이 하나하나 다 물은 답과 같다', () => {
  const L = [],
    r = (i, k) => chance(3, i, 0, '아무', k);
  for (let i = 0; i < 160; i++) {
    const a = r(i, 6) * 3;
    L.push(boxOf([r(i, 0) * 40 - 20, r(i, 1) * 3, r(i, 2) * 40 - 20], [0.05 + r(i, 3), 0.05 + r(i, 4), 0.05 + r(i, 5) * 3], [0, Math.sin(a), 0, Math.cos(a)]));
  }
  const I = index(L);
  let n = 0;
  for (let i = 0; i < 3000; i++) {
    const a = [r(i, 10) * 40 - 20, 1.5, r(i, 11) * 40 - 20],
      b = [r(i, 12) * 40 - 20, r(i, 13) * 2, r(i, 14) * 40 - 20],
      x = between(I, a, b),
      all = L.some((o) => between(index([o]), a, b));
    ok.equal(!!x, all, i + '');
    if (x) n++;
  }
  ok.ok(n > 500 && n < 2900, n + '');
});
test('큰 것은 멀리서도, 작은 것은 가까이서만 보인다. 어두우면 불빛 둘레만 보인다', () => {
  /* 모닥불(6kW)의 빛은 거리의 제곱으로 준다 */ const noon = eyes(1e5),
    fire = (d) => eyes(0.002 + FLAME * 6000 * falls(0.3, d));
  ok.ok(catches(40, 3, noon) && catches(5, 0.15, noon) && !catches(25, 0.1, noon));
  const at = (x, size, eye = 1) => catches(Math.abs(x - eye), size, fire(x));
  ok.ok(at(1.5, 0.15) && !at(12, 0.15) && at(6, 0.4) && !at(40, 0.4));
  ok.ok(!catches(1, 0.5, eyes(0)) && !catches(5, 0.3, eyes(0.002)));
});
