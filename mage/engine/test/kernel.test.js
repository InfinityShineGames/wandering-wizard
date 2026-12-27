import test from 'node:test';
import ok from 'node:assert/strict';
import { hash, chance, number } from '../0-kernel/rand.js';
import { route, straight, mapWith, cellOf, midOf, lengthOf } from '../0-kernel/path.js';

test('우연은 누가 · 언제 · 무엇 때문에에서만 나오고 고르다', () => {
  ok.equal(chance(7, 100, 3, '떨림', 0), chance(7, 100, 3, '떨림', 0));
  ok.notEqual(chance(7, 100, 3, '떨림', 0), chance(7, 100, 3, '떨림', 1));
  ok.notEqual(chance(7, 100, 3, '떨림', 0), chance(7, 100, 3, '미끄러짐', 0));
  const n = Array(10).fill(0);
  for (let i = 0; i < 20000; i++) n[Math.floor(chance(1, i, 5, '고름') * 10)]++;
  for (const k of n) ok.ok(k > 1800 && k < 2200, n.join(' '));
});
test('번호는 겹치지 않고, 큰 번호가 나중 것이라는 뜻이 없다', () => {
  const S = new Set();
  let up = 0,
    was = 0;
  for (let t = 0; t < 40000; t++) {
    const k = number(t, 77, 0);
    ok.ok(Number.isSafeInteger(k));
    S.add(k);
    if (k > was) up++;
    was = k;
  }
  ok.equal(S.size, 40000);
  ok.ok(up > 19000 && up < 21000);
  ok.notEqual(hash(4294967296 + 5), hash(5));
});
const field = () => {
  const N = 100,
    m = { N, C: 0.2, wall: new Uint8Array(N * N), way: new Uint8Array(N * N).fill(10), h: new Float64Array(N * N), more: new Map() };
  for (let z = -6; z <= 6; z += 0.1) m.wall[cellOf(m, 0.1, z)] = 1;
  return m;
};
test('벽을 돌아가고, 트였다고 믿으면 곧장 간다. 지도는 그대로다', () => {
  const m = field(),
    a = [-4, 0, 0],
    b = [4, 0, 0],
    P = route(m, a, b);
  ok.ok(lengthOf(a, P) > 13, lengthOf(a, P) + '');
  let p = a;
  for (const q of P) {
    ok.notEqual(straight(m, p, q), null);
    p = q;
  }
  ok.deepEqual(P.at(-1), b);
  const over = new Map();
  for (let z = -1; z <= 1; z += 0.1) over.set(cellOf(m, 0.1, z), [0]);
  ok.deepEqual(route(mapWith(m, over), a, b), [b]);
  ok.ok(lengthOf(a, route(m, a, b)) > 13);
});
test('없던 벽을 믿으면 돌아가고, 갇혔으면 길이 없다', () => {
  const m = field(),
    over = new Map();
  for (let z = -2; z <= 2; z += 0.1) over.set(cellOf(m, -2.1, z), []);
  ok.ok(lengthOf([-4, 0, 0], route(mapWith(m, over), [-4, 0, 0], [-1, 0, 0])) > 4.5);
  const box = new Map();
  for (let v = -1; v <= 1.01; v += 0.1) for (const [x, z] of [[-5 + v, -1], [-5 + v, 1], [-6, v], [-4, v]]) box.set(cellOf(m, x, z), []);
  ok.equal(route(mapWith(m, box), [-5, 0, 0], [4, 0, 0]), null);
  ok.deepEqual(midOf(m, cellOf(m, 1.1, 1.1)).map((v) => Math.round(v * 10) / 10), [1.1, 1.1]);
});
