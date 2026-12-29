import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { bodyShape } from '../0-kernel/body.js';
const topAt = (b, x, z) => spanAt(b, x, z)?.[1] ?? null;
import { boxOf, moved, facing, spin, spanAt, overlap, volumeOf, bounds, mul } from '../0-kernel/shape.js';
const near = (a, b, e = 1e-9) => a.forEach((v, i) => ok.ok(Math.abs(v - b[i]) < e, `${a} / ${b}`));
test('막대와 판과 덩이가 상자가 되고, 돌리고 옮겨도 크기가 같다', () => {
  const rod = boxOf({ rod: [[0, 0, 0], [0, 2, 0]], r: 0.1 }),
    lie = moved(rod, [5, 1, 0], [0, 0, Math.sqrt(0.5), Math.sqrt(0.5)]);
  near(rod.c, [0, 1, 0]);
  near(lie.c, [4, 1, 0]);
  near(lie.e, [1, 0.1, 0.1], 1e-9);
  ok.ok(Math.abs(volumeOf({ block: [0, 0, 0], h: [0.5, 0.5, 0.5], fill: 0.5 }) - 0.5) < 1e-12);
  near(bounds([rod]).hi, [0.1, 2, 0.1]);
});
test('보는 쪽으로 돈다. 뒤를 볼 때도', () => {
  for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1], [0.6, -0.8]]) near(spin(facing(x, z), [0, 0, 1]), [x, 0, z], 1e-9);
  near(spin(mul(facing(1, 0), facing(1, 0)), [0, 0, 1]), [0, 0, -1], 1e-9);
});
test('윗면의 높이와 겹친 깊이', () => {
  const slab = boxOf({ block: [0, 0.5, 0], h: [1, 0.1, 1] }),
    roof = boxOf({ plate: [0, 2, 0], u: [1, 0, 0], v: [0, 0.6, 0.8], a: 1, b: 1, th: 0.02 });
  ok.ok(Math.abs(topAt(slab, 0.5, 0.5) - 0.6) < 1e-12);
  ok.equal(topAt(slab, 1.5, 0), null);
  ok.ok(topAt(roof, 0, 0.5) > topAt(roof, 0, -0.5) + 0.5);
  ok.equal(topAt(roof, 0, 0.95), null);
  const b = boxOf({ block: [0, 0.72, 0], h: [0.1, 0.1, 0.1] });
  ok.ok(Math.abs(overlap(slab, b) + 0.02) < 1e-9);
  ok.ok(Math.abs(overlap(slab, moved(b, [0, -0.05, 0])) - 0.03) < 1e-9);
});
test('몸의 굵기는 키와 무게에서 나온다: 닮은 꼴이면 키에 비례하고, 같은 키에 무거우면 굵다. 어느 자세든 같은 배다', () => {
  const r = (pose, tall, kg) => bodyShape(pose, tall, kg, 1000)[0];
  for (const [pose, was] of Object.entries({ stand: 0.17, sit: 0.2, kneel: 0.2, crawl: 0.2, lie: 0.14 })) {
    ok.equal(r(pose, 1.7, 63).r, was);
    ok.ok(Math.abs(r(pose, 3.4, 504).r - 2 * was) < 1e-9 && Math.abs(r(pose, 1.7, 126).r / was - Math.SQRT2) < 1e-9);
    /* 막대가 차지하는 부피 가운데 살의 몫은 몸이 커도 같다 */ ok.ok(Math.abs(r(pose, 1.1, 18).fill - r(pose, 1.7, 63).fill) < 1e-9);
  }
  ok.ok(Math.abs(r('lie', 1.1, 18).r - 0.093) < 0.001);
});
