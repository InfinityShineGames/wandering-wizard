import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { make as things } from '../1-world/1-own/things.js';
import { make as joins } from '../1-world/1-own/joins.js';
import { make as bodies } from '../1-world/1-own/bodies.js';
import { make as ground } from '../1-world/1-own/ground.js';
import { make as solid } from '../1-world/2-from/solid.js';
import { make as rests } from '../1-world/2-from/rests.js';
import { make as covers } from '../1-world/2-from/covers.js';
import { make as between } from '../1-world/2-from/between.js';
import { route, cellOf } from '../0-kernel/path.js';
import { chance } from '../0-kernel/rand.js';
const P = 80,
  land = { N: 16, C: 1, y: Array(256).fill(0), water: Array(256).fill(0), soil: Array(256).fill('흙'), path: { N: P, C: 0.2, way: Array(P * P).fill(10), wall: Array(P * P).fill(0) } };
const D = {
  known: {
    ground: land,
    kinds: {
      벽: { mat: '나무', parts: [{ block: [0, 1.2, 0], h: [2, 1.2, 0.08] }] },
      상: { mat: '나무', parts: [{ block: [0, 0.35, 0], h: [0.5, 0.35, 0.3] }] },
      그릇: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.08, 0.05, 0.08] }] },
      널: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [2, 0.03, 0.5] }] },
      천: { mat: '천', drapes: 1, parts: [{ block: [0, 1, 0], h: [0.5, 1, 0.01] }] },
      지붕: { mat: '나무', parts: [{ block: [0, 2.2, 0], h: [6, 0.05, 6] }] },
    },
  },
  truth: { mats: { 나무: { dens: 560 }, 천: { dens: 300 }, 살: { dens: 1000 } } },
};
const set = (L) => {
  const T = things(D),
    G = ground(D),
    J = joins(),
    B = bodies(),
    S = solid({ things: T.read, ground: G.read, joins: J.read, bodies: B.read, known: D.known });
  S.watch(() => [G.rev('wall') + G.rev('floor'), J.rev()]);
  L.forEach(([kind, p, q], i) => T.do.gain({ kind, n: 1 }, { p, ...(q ? { q } : {}) }, i + 1));
  return { T, G, J, B, S, R: rests({ things: T.read, floors: S.floors, ground: G.read }) };
};
test('벽은 막고, 상 위는 올라설 수 없고, 드리운 천은 지나간다', () => {
  const { S } = set([['벽', [0, 0, 0]], ['상', [5, 0, 5]], ['천', [-5, 0, -5]]]),
    m = S.walls(),
    c = (x, z) => m.wall[cellOf(m, x, z)];
  ok.deepEqual([c(0, 0), c(0, 0.2), c(0, 0.6), c(-5, -5)], [1, 1, 0, 0]);
  /* 상 위의 것에 손을 뻗으려면 상 곁에 선다 */ const [x, , z] = route(m, [5, 0, 1], [5, 0.7, 5], 0.8).at(-1);
  ok.ok(z < 4.6 && z > 4.1 && x > 4 && x < 6);
  ok.equal(route(m, [5, 0, 1], [5, 0.7, 5]), null);
});
test('물에 놓인 널은 다리가 된다. 치우면 못 건넌다', () => {
  const G = { ...D, known: { ...D.known, ground: { ...land, y: Array.from({ length: 256 }, (_, c) => (c % 16 === 8 ? -150 : 0)), water: Array.from({ length: 256 }, (_, c) => (c % 16 === 8 ? 140 : 0)) } } },
    T = things(G),
    g = ground(G),
    S = solid({ things: T.read, ground: g.read, joins: joins().read, bodies: bodies().read, known: G.known });
  T.do.gain({ kind: '널', n: 1 }, { p: [0.5, 0.02, 3] }, 1);
  const m = S.walls();
  ok.ok(route(m, [-4, 0, 3], [5, 0, 3]));
  T.do.move(1, 1, null, { hand: [9], i: 0 }, 0);
  ok.equal(route(S.walls(), [-4, 0, 3], [5, 0, 3]), null);
});
test('마른 골짜기에 걸친 널은 위로 건너고, 밑으로도 지나간다', () => {
  const G = { ...D, known: { ...D.known, ground: { ...land, y: Array.from({ length: 256 }, (_, c) => (c % 16 === 8 || c % 16 === 7 ? -250 : 0)) } } },
    T = things(G),
    g = ground(G),
    S = solid({ things: T.read, ground: g.read, joins: joins().read, bodies: bodies().read, known: G.known });
  T.do.gain({ kind: '널', n: 1 }, { p: [0, 0, 3] }, 1);
  const m = S.walls(),
    P = route(m, [-4, 0, 3], [5, 0, 3]);
  ok.ok(P && P.every((p) => p[1] > -0.4));
  /* 바닥에서는 널 밑을 지난다 */ const Q = route(m, [0, -2.5, 6], [0, -2.5, 0]);
  ok.ok(Q && Q.every((p) => p[1] < -2));
  T.do.move(1, 1, null, { hand: [9], i: 0 }, 0);
  ok.equal(route(S.walls(), [-4, 0, 3], [5, 0, 3]), null);
});
test('바뀐 것만 다시 센 답이 처음부터 다시 센 답과 같다', () => {
  const { S, T } = set([]),
    K = ['벽', '상', '널', '그릇'];
  for (let i = 1; i <= 60; i++) T.do.gain({ kind: K[i % 4], n: 1 }, { p: [chance(i, 'x') * 14 - 7, 0, chance(i, 'z') * 14 - 7] }, i);
  S.walls();
  for (let i = 1; i <= 60; i += 2) T.do.move(i, 1, null, i % 3 ? { p: [chance(i, 'a') * 14 - 7, 0, chance(i, 'b') * 14 - 7] } : { hand: [99], i: 0 }, 0);
  const a = S.walls(),
    was = [Array.from(a.wall), Array.from(a.h), [...a.more].sort((x, y) => x[0] - y[0])];
  S.all();
  ok.deepEqual([Array.from(S.walls().wall), Array.from(S.walls().h), [...S.walls().more].sort((x, y) => x[0] - y[0])], was);
});
test('상 위의 그릇은 상에 얹혀 있고, 상을 치우면 아무것에도 얹혀 있지 않다', () => {
  const { T, R } = set([['상', [0, 0, 0]], ['그릇', [0.2, 0.7, 0]]]);
  ok.deepEqual([...new Set(R.rests(2).map((r) => r.k))], [1]);
  ok.deepEqual(R.on(1), [2]);
  T.do.move(1, 1, null, { hand: [9], i: 0 }, 0);
  ok.deepEqual(R.rests(2), []);
});
test('지붕 밑은 다 덮였고, 끝은 조금 덮였고, 밖은 트였다', () => {
  const { T, G, B } = set([['지붕', [0, 0, 0]]]),
    c = covers(between({ things: T.read, bodies: B.read, ground: G.read, kinds: D.known.kinds, truth: D.truth, mesh: () => 0.01, now: () => 0, rev: () => T.rev('place'), floor: () => G.rev('floor') }));
  ok.equal(c([0, 1, 0]), 1);
  ok.ok(c([5.8, 1, 0]) < 1 && c([5.8, 1, 0]) > 0.4);
  ok.equal(c([7.9, 1, 7.9]) < 0.5, true);
});
