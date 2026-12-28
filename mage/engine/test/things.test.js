import test from 'node:test';
import ok from 'node:assert/strict';
import { tub } from './kit.js';
import { make } from '../1-world/1-own/things.js';
const D = {
  known: {
    kinds: {
      몸: { mat: '살', parts: [{ rod: [[0, 0, 0], [0, 1.7, 0]], r: 0.2, fill: 0.3 }] },
      상: { mat: '나무', parts: [{ block: [0, 0.35, 0], h: [0.5, 0.35, 0.3] }] },
      빵: { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.1, 0.05, 0.1] }] },
      통: { mat: '나무', parts: tub([0.1025, 0.15, 0.1025], 0.01) },
      물: { mat: '물', flows: 1, parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] },
    },
  },
  truth: { mats: { 살: { dens: 1000 }, 나무: { dens: 560, sip: 0.5, wick: 0.0033 }, 날것: { dens: 600, sip: 1, wick: 0.01 }, 물: { dens: 1000 } } },
};
const set = () => {
  const T = make(D);
  T.do.gain({ kind: '몸', n: 1 }, { p: [0, 0, 0] }, 1);
  T.do.gain({ kind: '빵', n: 5, s: { work: { 치댐: 100 } } }, { p: [1, 0.7, 0] }, 2);
  T.do.gain({ kind: '통', n: 1 }, { p: [3, 0, 0] }, 3);
  T.do.gain({ kind: '물', n: 6 }, { in: 3 }, 4);
  return T;
};
test('나누면 떠난 자리에 남은 쪽이 번호를 잇고, 무게와 받은 일이 그대로다', () => {
  const T = set(),
    kg = T.read.total();
  T.do.move(2, 2, { p: [1, 0.7, 0] }, { hand: [1], i: 0 }, 9);
  ok.equal(T.read.of(2).n, 3);
  ok.equal(T.read.of(9).n, 2);
  ok.deepEqual([T.read.of(2).s.work.치댐, T.read.of(9).s.work.치댐], [60, 40]);
  ok.ok(Math.abs(T.read.total() - kg) < 1e-9);
  ok.deepEqual(T.read.held(1).map((o) => o.k), [9]);
});
test('그릇을 들면 담긴 물이 함께 가고, 흐르는 것은 섞인다', () => {
  const T = set();
  T.do.move(3, 1, { p: [3, 0, 0] }, { hand: [1], i: 0 }, 8);
  ok.equal(T.read.in(3)[0].n, 6);
  ok.ok(Math.abs(T.read.at(4, 0).p[0]) < 0.5);
  ok.ok(T.read.load(1) > T.read.kg(1) + 6);
  T.do.gain({ kind: '물', n: 2, s: { heat: 60 } }, { in: 3 }, 7);
  ok.equal(T.read.in(3).length, 1);
  ok.equal(T.read.in(3)[0].n, 8);
  /* 온도가 안 적힌 물은 둘레만큼(자료가 없으면 17도)이다. 섞이면 무게만큼의 가운데다 */ ok.equal(T.read.in(3)[0].s.heat, (17 * 6 + 60 * 2) / 8);
});
test('떠나는 자리가 다르면 못 옮긴다. 돌려준 것은 고칠 수 없다', () => {
  const T = set();
  ok.equal(T.can.move(2, 1, { p: [1, 0.7, 0] }, { hand: [1] }), true);
  ok.equal(T.can.move(2, 1, { p: [1, 0.8, 0] }, { hand: [1] }), false);
  ok.equal(T.can.move(2, 6, { p: [1, 0.7, 0] }, { hand: [1] }), false);
  ok.throws(() => (T.read.of(2).n = 99));
  ok.throws(() => (T.read.of(2).at.p[0] = 99));
});
test('가는 중인 몸이 어느 초에 어디 있는지, 둘레에 무엇이 있는지', () => {
  const T = set();
  T.do.move(1, 1, { p: [0, 0, 0] }, { way: [[0, 0, 0], [4, 0, 0], [4, 0, 4]], from: 10, v: 1 }, 0);
  ok.deepEqual(T.read.at(1, 12).p, [2, 0, 0]);
  ok.deepEqual(T.read.at(1, 16).p, [4, 0, 2]);
  ok.deepEqual(T.read.at(1, 99).p, [4, 0, 4]);
  ok.ok(T.read.near([2, 0, 0], 0.3, 12).some((o) => o.k === 1));
  ok.ok(!T.read.near([2, 0, 0], 0.3, 16).some((o) => o.k === 1));
});
test('긴 것은 끝이 걸쳐도 둘레에 든다. 적었다 읽으면 똑같다', () => {
  const T = set();
  T.do.gain({ kind: '빵', n: 1, shape: [{ rod: [[-3, 0.1, 0], [3, 0.1, 0]], r: 0.1, mat: '나무' }] }, { p: [10, 0, 0] }, 20);
  ok.ok(T.read.near([7.2, 0, 0], 0.3).some((o) => o.k === 20));
  const U = make(D);
  U.load(JSON.parse(JSON.stringify(T.save())));
  ok.deepEqual(U.save(), T.save());
  ok.deepEqual(U.read.near([1, 0, 0], 2).map((o) => o.k), T.read.near([1, 0, 0], 2).map((o) => o.k));
  ok.equal(U.read.total(), T.read.total());
});
test('작은 것이 움직이면 길과 눈길의 판은 그대로고, 큰 것이 움직이면 오른다', () => {
  const T = set(),
    r = () => [T.rev('block'), T.rev('place')],
    a = r();
  T.do.move(2, 1, { p: [1, 0.7, 0] }, { hand: [1], i: 0 }, 9);
  const b = r();
  ok.equal(b[0], a[0]);
  ok.ok(b[1] > a[1]);
  T.do.gain({ kind: '상', n: 1 }, { p: [5, 0, 5] }, 30);
  ok.ok(T.rev('block') > b[0]);
});
test('널 무더기 위의 그릇은 밑의 널을 셋 빼도 제자리에 있다. 물 든 통끼리는 합쳐지지 않는다', () => {
  const T = set();
  T.do.gain({ kind: '상', n: 5 }, { p: [6, 0, 6] }, 40);
  T.do.gain({ kind: '빵', n: 1 }, T.read.seat(40, [6, 0.7, 6]), 41);
  T.do.move(40, 3, { p: [6, 0, 6] }, { hand: [1], i: 0 }, 42);
  ok.deepEqual(T.read.at(41, 0).p, [6, 0.7, 6]);
  T.do.gain({ kind: '통', n: 1 }, { in: 3 }, 50);
  T.do.gain({ kind: '물', n: 2 }, { in: 50 }, 51);
  T.do.gain({ kind: '통', n: 1 }, { in: 3 }, 52);
  ok.equal(T.read.of(51).at.in, 50);
  ok.equal(T.read.in(3).filter((o) => o.kind === '통').length, 2);
});
test('이 빠진 자국이 다른 것과는 한 무더기가 되지 않고, 칸을 적은 차례가 달라도 같은 것은 합쳐진다', () => {
  const T = set();
  T.do.gain({ kind: '빵', n: 1, marks: { chip: 1 } }, { in: 3 }, 60);
  T.do.gain({ kind: '빵', n: 1 }, { in: 3 }, 61);
  T.do.gain({ kind: '빵', n: 1, s: { wet: 0.2, rot: 0.1 } }, { in: 3 }, 62);
  T.do.gain({ kind: '빵', n: 1, s: { rot: 0.1, wet: 0.2 } }, { in: 3 }, 63);
  ok.deepEqual(T.read.in(3).filter((o) => o.kind === '빵').map((o) => [o.n, !!o.marks]).sort(), [[1, false], [1, true], [2, false]].sort());
});
test('돌려준 모양과 상자를 고쳐도 세계는 그대로다. 눕힌 긴 것도 둘레에 잡힌다', () => {
  const T = set(),
    kg = T.read.total();
  ok.throws(() => (T.read.form(2).kg = 0));
  ok.throws(() => (T.read.boxes(2, 0)[0].h[0] = 9));
  ok.equal(T.read.boxes(2, 0)[0].h[0], 0.1);
  ok.equal(T.read.total(), kg);
  const p = [20, 0, 20];
  T.do.gain({ kind: '몸', n: 1 }, { p, q: [0, 0, 0.7071067811865476, 0.7071067811865476] }, 70);
  ok.ok(T.read.near([18.6, 0, 20], 0.2).some((o) => o.k === 70));
  p[0] = 77;
  ok.equal(T.read.at(70, 0).p[0] === 77, false);
});
test('상 위의 빵은 상에서 잰 점이다. 상을 들고 걸어도 빵의 값은 그대로이고 함께 간다', () => {
  const T = set();
  T.do.gain({ kind: '상', n: 1 }, { p: [5, 0, 0], q: [0, 0.7071067811865476, 0, 0.7071067811865476] }, 30);
  T.do.gain({ kind: '빵', n: 2 }, T.read.seat(30, [5, 0.7, 0.3]), 31);
  const was = T.read.of(31).at,
    near = (p) => T.read.near(p, 0.2).some((o) => o.k === 31);
  ok.ok(Math.abs(T.read.at(31, 0).p[2] - 0.3) < 1e-9);
  ok.ok(near([5, 0.7, 0.3]));
  T.do.move(30, 1, T.read.of(30).at, { hand: [1], i: 0 }, 0);
  ok.ok(!near([5, 0.7, 0.3]));
  ok.equal(T.read.still(31), false);
  T.do.move(1, 1, { p: [0, 0, 0] }, { way: [[0, 0, 0], [9, 0, 0]], from: 0, v: 1 }, 0);
  ok.ok(T.read.at(31, 6).p[0] - T.read.at(31, 2).p[0] - 4 < 1e-9);
  ok.equal(T.read.of(31).at, was);
  /* 다시 내려놓으면 놓은 데에 있다 */ T.do.move(30, 1, T.read.of(30).at, { p: [2, 0, 2] }, 0);
  ok.ok(T.read.near([2, 0.7, 2], 0.6).some((o) => o.k === 31));
  /* 얹힌 것을 둔 채로는 없어지지 않는다. 먼저 내려놓는 것은 제출의 일이다 */ ok.throws(() => T.do.lose(30, 1));
  const U = make(D);
  U.load(JSON.parse(JSON.stringify(T.save())));
  ok.deepEqual(U.save(), T.save());
});
