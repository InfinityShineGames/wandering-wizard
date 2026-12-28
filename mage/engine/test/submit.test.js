import test from 'node:test';
import ok from 'node:assert/strict';
import { tub } from './kit.js';
import { make as things } from '../1-world/1-own/things.js';
import { make as time } from '../1-world/1-own/time.js';
import { make as joins } from '../1-world/1-own/joins.js';
import { make as bodies } from '../1-world/1-own/bodies.js';
import { make as ledger } from '../1-world/1-own/ledger.js';
import { make as submit } from '../1-world/3-submit/submit.js';
const D = {
  known: { kinds: { 몸: { mat: '물', parts: [{ rod: [[0, 0, 0], [0, 1.7, 0]], r: 0.17, fill: 0.4 }] }, 끈: { mat: '삼', parts: [{ rod: [[0, 0, 0], [1, 0, 0]], r: 0.01 }] }, 통: { mat: '나무', parts: tub([0.1025, 0.15, 0.1025], 0.01) }, 물: { mat: '물', flows: 1, parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] } } },
  truth: { mats: { 삼: { dens: 800 }, 나무: { dens: 560 }, 물: { dens: 1000 } } },
};
const set = (strict = true) => {
  const own = { things: things(D), time: time({ seed: 3, t: 100 }), joins: joins(), bodies: bodies(), ledger: ledger() },
    S = submit(own, { strict });
  for (const k of [7, 8, 9]) own.things.do.gain({ kind: '몸', n: 1 }, { p: [k * 10, 0, 0] }, k);
  S.submit([['things.gain', { kind: '끈', n: 5 }, { p: [0, 0, 0] }, '처음'], ['things.gain', { kind: '통', n: 1 }, { p: [2, 0, 0] }, '처음'], ['bodies.add', { k: 7, key: 'a' }]]);
  return { own, S, k: (kind) => own.things.read.all().find((o) => o.kind === kind).k };
};
test('하나라도 안 되면 아무것도 바뀌지 않는다', () => {
  const { own, S, k } = set(false),
    was = JSON.stringify(own.things.save()),
    r = k('끈'),
    at = { p: [0, 0, 0] };
  ok.equal(S.submit([['bodies.need', 7, { hunger: 10 }], ['things.move', r, 9, at, { hand: [7], i: 0 }]]), false);
  ok.equal(JSON.stringify(own.things.save()), was);
  ok.equal(own.bodies.read.of(7).g.hunger, 0);
});
test('다섯 감에서 셋씩 두 번은 여섯으로 물어 안 된다. 둘과 셋은 된다', () => {
  const at = { p: [0, 0, 0] },
    a = set(false);
  ok.equal(a.S.submit([['things.lose', a.k('끈'), 3, at, '씀'], ['things.lose', a.k('끈'), 3, at, '씀']]), false);
  ok.equal(a.own.things.read.of(a.k('끈')).n, 5);
  ok.equal(a.S.submit([['things.lose', a.k('끈'), 2, at, '씀'], ['things.move', a.k('끈'), 2, at, { hand: [7], i: 0 }]]), true);
  ok.equal(a.own.things.read.held(7)[0].n, 2);
});
test('까닭 없이 생기면 멈추고, 까닭이 있으면 까닭마다 무게가 쌓인다', () => {
  const { S, k, own } = set();
  ok.throws(() => S.submit([['things.gain', { kind: '물', n: 3 }, { in: k('통') }]]));
  const b = set();
  b.S.submit([['things.gain', { kind: '물', n: 3 }, { in: b.k('통') }, '비']]);
  ok.ok(Math.abs(b.S.outside().비 - 3) < 1e-9);
  void own;
});
test('번호는 만든 쪽마다 따로라, 한 사람이 한 번 더 나눠도 남의 번호가 그대로다', () => {
  const run = (extra) => {
    const { own, S, k } = set(),
      r = k('끈'),
      at = { p: [0, 0, 0] };
    if (extra) S.submit([['things.move', r, 1, at, { hand: [7], i: 0 }]], 'a');
    S.submit([['things.move', r, 1, at, { p: [5, 0, 5] }]], 'b');
    return own.things.read.near([5, 0, 5], 0.1)[0].k;
  };
  ok.equal(run(0), run(1));
});
test('땅의 물 5L에서 3L씩 두 번은 못 뜬다. 젖는 줄을 곁에 붙여도 까닭 없는 물은 걸린다. 같은 이음은 두 번 못 푼다', () => {
  const { own, S, k } = set(false);
  let W = 5;
  own.ground = { read: { total: () => W }, can: { pour: (c, L) => W + L >= -1e-9 }, do: { pour: (c, L) => (W += L) } };
  const up = [['ground.pour', 3, -3], ['things.gain', { kind: '물', n: 3 }, { in: k('통') }]];
  ok.equal(S.submit([...up, ...up]), false);
  ok.equal(W, 5);
  ok.equal(S.submit(up), true);
  const T = set();
  ok.throws(() => T.S.submit([['things.gain', { kind: '물', n: 3 }, { in: T.k('통') }], ['things.turn', T.k('끈'), { heat: 5 }]]));
  S.submit([['joins.tie', { a: k('끈'), pa: [0, 0, 0], b: k('통'), pb: [0, 0, 0], by: { fit: 1 }, firm: 1 }]]);
  const j = own.joins.read.all()[0].i;
  ok.equal(S.submit([['joins.untie', j], ['joins.untie', j]]), false);
  /* 이어진 채로 없어질 수 없다 */ ok.equal(S.submit([['things.lose', k('통'), 1, { p: [2, 0, 0] }, '탐']]), false);
  ok.equal(S.submit([['joins.untie', j], ['things.lose', k('통'), 1, { p: [2, 0, 0] }, '탐']]), true);
  /* 담긴 물은 있던 데에 남는다 */ ok.equal(own.things.read.all().find((o) => o.kind === '물').at.p[0], 2);
});
test('제 속에 넣거나, 없는 사람의 손에 놓거나, 넘치게 담을 수 없다', () => {
  const { own, S, k } = set(false);
  own.things.do.gain({ kind: '통', n: 1 }, { in: k('통') }, 55);
  ok.equal(S.submit([['things.move', k('통'), 1, { p: [2, 0, 0] }, { in: 55 }]]), false);
  ok.equal(S.submit([['things.move', k('끈'), 1, { p: [0, 0, 0] }, { hand: [999], i: 0 }]]), false);
  own.things.do.gain({ kind: '물', n: 99 }, { p: [9, 0, 9] }, 56);
  ok.equal(S.submit([['things.move', 56, 99, { p: [9, 0, 9] }, { in: k('통') }]]), false);
});
test('뜨거운 물을 부으면 섞인 물이 데워진다. 옮긴 것은 몇째 줄인지로 가리킨다', () => {
  const { own, S, k } = set();
  own.things.do.gain({ kind: '물', n: 5 }, { in: k('통') }, 60);
  own.things.do.gain({ kind: '물', n: 2 }, { hand: [7], i: 0 }, 61);
  const was = own.things.read.of(60).s.heat;
  S.submit([['things.move', 61, 2, { hand: [7], i: 0 }, { in: k('통') }], ['things.turn', { of: 0 }, { heat: 14 }]]);
  ok.deepEqual(own.things.read.in(k('통')).map((o) => [o.n, o.s.heat]), [[7, was + 14]]);
});
test('한 제출에서 많은 쪽을 옮기고 나머지를 써도, 나머지는 떠난 자리의 것이다', () => {
  const { own, S, k } = set(),
    r = k('끈'),
    at = { p: [0, 0, 0] };
  S.submit([['things.move', r, 3, at, { hand: [7], i: 0 }], ['things.lose', r, 1, at, '씀']], 'a');
  ok.equal(own.things.read.held(7)[0].n, 3);
  ok.equal(own.things.read.near([0, 0, 0], 0.1)[0].n, 1);
});
const two = (Q) => {
  const { own, S, k } = set(),
    r = k('통'),
    at = { p: [2, 0, 0] };
  S.submit([['bodies.add', { k: 8, key: 'b' }], ['bodies.add', { k: 9, key: 'c' }]]);
  S.submit([['things.grip', r, 1, [7, 8]]], 'a');
  S.gather();
  for (const f of Q) S.submit(f(r, at), f(r, at)[0][2]?.[0] ?? f(r, at)[0][2]);
  S.settle();
  return own.things.read.of(r).at;
};
test('둘이 쥔 것을 함께 놓으면 놓은 데에 있고, 하나만 놓으면 남은 손에 있고, 놓고 쥐면 쥔 손에 있다', () => {
  const let7 = (r) => [['things.let', r, 7, { p: [1, 0, 1] }]],
    let8 = (r) => [['things.let', r, 8, { p: [1, 0, 1] }]],
    grip9 = (r) => [['things.grip', r, 1, [9]]];
  ok.deepEqual(two([let7, let8]), two([let8, let7]));
  ok.deepEqual(two([let7, let8]).p, [1, 0, 1]);
  ok.deepEqual(two([let7]).hand, [8]);
  ok.deepEqual(two([let7, grip9]).hand, [8, 9]);
  ok.deepEqual(two([grip9, let8, let7]).hand, [9]);
});
test('먹는 초에 남이 쥐면 베어 문 만큼은 몸속에 있고 나머지는 두 손에 있다. 낸 차례는 상관없다', () => {
  const run = (rev) => {
    const { own, S, k } = set(),
      r = k('끈');
    S.submit([['things.grip', r, 5, [7]]], 7);
    S.gather();
    const L = [[[['things.move', r, 2, own.things.read.of(r).at, { gut: 7 }]], 7], [[['things.grip', r, 3, [8]]], 8]];
    for (const [ops, by] of rev ? L.reverse() : L) S.submit(ops, by);
    S.settle();
    return JSON.stringify(own.things.read.all().filter((o) => o.kind === '끈').map((o) => [o.n, o.at.hand ?? 'gut']).sort());
  };
  ok.equal(run(0), run(1));
  ok.equal(run(0), JSON.stringify([[2, 'gut'], [3, [7, 8]]].sort()));
});
