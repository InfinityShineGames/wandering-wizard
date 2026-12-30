// 얹힌 것과 그 밑의 것. 매달린 것은 매단 데가 버티는 만큼 받치고, 깔고 지고 담던 것이 없어지면 몸은 거기서 떨어져 나온다
import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, pose, rest } from './kit.js';
import { yard, live, one } from './yard.js';
const lying = (y = 0) => [pose('lie', [0, y, 0], [0, 1]), rest(5000)];
// 매달린 것 위에 kg 짜리를 얹는다. 매달린 채 버텼나
const UP = [0, 0, 0, 1],
  LEAN = [-0.707107, 0, 0, 0.707107];
const tree = (r) => [{ mat: '생나무', parts: [{ rod: [[0, -0.945, 0], [0, 2, 0]], r: 0.112 }, { rod: [[0, 1.5, 0], [1.2, 1.5, 0]], r }] }, {}],
  SEATS = { 들꽃: [{ twig: 0, p: [0, 0.12, 0] }, '꽃 포기'], 억새: [{ twig: 0, p: [0, 0, 0], q: LEAN }, '억새 포기'], 마: [{ twig: 0, p: [0, -0.18, 0] }, '마 덩굴'], 산열매: [{ twig: 0, p: [0.62, 1.7, 0] }, '열매나무'], 앉을널: [{ hung: 0, p: [0.8, 0.4, 0] }] };
const hangs = (kind, { r = 0.05, kg = 1, people = [], plans = {} } = {}) => {
  const [at, plant] = SEATS[kind],
    host = kind === '산열매' ? '열매나무' : kind === '앉을널' ? '큰나무' : null,
    V = kg / 2500 / 0.09;
  return live(
    yard('brook', {
      people,
      first: [...(host ? [{ kind: host, at: { p: [0, 0, 0] } }] : []), { kind, at }, { kind: '짐', at: { p: [4, 0, 4] } }],
      plants: plant ? [{ kind: plant, p: [0, 0, 0], ...(host ? { of: 0 } : {}) }] : [],
      kinds: { 큰나무: tree(r), 앉을널: [{ mat: '나무', parts: [{ block: [0, 0.02, 0], h: [0.25, 0.02, 0.2] }] }, {}], 짐: [{ mat: '돌', parts: [{ block: [0, V / 2, 0], h: [0.15, V / 2, 0.15] }] }, {}] },
    }),
    { plans },
  );
};
const bears = (kind, kg, r) => {
  const w = hangs(kind, { kg, r }),
    [o] = w.all(kind),
    [b] = w.all('짐'),
    B = w.T.boxes(o.k, 0),
    top = Math.max(0, ...B.map((x) => x.c[1] + x.e[1]));
  w.run(1);
  w.bench.sub.submit([['things.move', b.k, 1, w.T.of(b.k).at, w.bench.from.seat(b.k, [B[0].c[0], top, B[0].c[2]], UP)]], 0);
  w.run(8);
  const at = w.T.of(o.k).at,
    y = w.T.at(b.k, 0).p[1];
  /* 버텼으면 짐은 얹은 데 그대로고, 못 버텼으면 매달린 것과 함께 내려와 있다 */ ok.equal(at.twig !== undefined || at.hung !== undefined, Math.abs(y - top) < 0.01, `${kind} ${kg} ${y} ${top}`);
  return Math.abs(y - top) < 0.01;
};
test('매달린 것은 매단 데가 버티는 만큼 받친다. 꽃대 · 억새 · 꼭지 · 가지에 1 · 16 · 63 · 120kg을 얹는다', () => {
  const on = (kind, r) => [1, 16, 63, 120].map((kg) => bears(kind, kg, r));
  ok.deepEqual(on('들꽃'), [true, false, false, false]);
  ok.deepEqual(on('억새'), [true, true, false, false]);
  ok.deepEqual(on('산열매'), [true, false, false, false]);
  /* 땅속의 뿌리 위는 땅이다 */ ok.deepEqual(on('마'), [true, true, true, true]);
  /* 굵은 가지에 건 널에는 어른이 앉는다. 가지만 가늘면 아이도 못 앉는다 */ ok.deepEqual(on('앉을널', 0.05), [true, true, true, false]);
  ok.deepEqual(on('앉을널', 0.014), [true, false, false, false]);
});
test('굵은 가지에 건 널에 앉은 사람은 거기 앉아 있고, 가는 가지면 함께 떨어진다. 들꽃 위에 누운 사람은 꽃을 꺾고 땅에 눕는다', () => {
  const sits = (r) => {
    const w = hangs('앉을널', { r, people: [one(1, [0.8, 0, 0.8], { dir: [0, 1] })], plans: { 1: [[pose('sit', [0.8, 0.44, 0], [0, 1]), rest(5000)]] } }),
      [o] = w.all('앉을널');
    w.run(20);
    return [w.T.of(w.k(1)).at.on === o.k, w.T.of(o.k).at.hung !== undefined, w.T.at(w.k(1), 0).p[1] > 0.4];
  };
  ok.deepEqual(sits(0.05), [true, true, true]);
  ok.deepEqual(sits(0.014).slice(1), [false, false]);
  const w = hangs('들꽃', { people: [one(1, [0, 0, 0.5])], plans: { 1: [lying(0.1)] } });
  w.run(20);
  ok.equal(w.T.pose(w.k(1)), 'lie');
  ok.ok(w.T.at(w.k(1), 0).p[1] < 0.1 && w.all('들꽃').every((o) => o.at.twig === undefined), JSON.stringify(w.all('들꽃').map((o) => o.at)));
});
test('깔고 누운 것이나 담은 것이 없어지면 그 몸은 있던 데에서 떨어져 땅에 닿는다. 곁의 것이 없어지면 그대로다', () => {
  const run = (hold, lose) => {
    const w = world([man(1, [0, 0, 0.5])], [{ kind: '침대', at: { p: [0, 0, 0] } }, { kind: '침대', at: { p: [3, 0, 0] } }], { 1: [lying(0.4)] }),
      beds = w.T.all().filter((o) => o.kind === '침대').map((o) => o.k),
      me = w.k(1);
    w.run(20);
    ok.equal(w.T.of(me).at.on, beds[0]);
    if (hold !== 'on') w.own.things.do.move(me, 1, w.T.of(me).at, { [hold]: beds[0] });
    const o = w.T.of(beds[lose]);
    w.bench.sub.submit([['things.lose', o.k, o.n, o.at, '탐']], 0);
    w.run(20);
    return [w.at(1)[1], w.T.of(me).at];
  };
  for (const hold of ['on', 'in']) {
    const [y, at] = run(hold, 0);
    ok.ok(at.p && at.on === undefined && y < 0.02, `${hold} ${y} ${JSON.stringify(at)}`);
  }
  ok.ok(run('on', 1)[0] > 0.3);
});
test('안은 이가 숨지면 안긴 몸은 땅에 내려오고, 업힌 몸은 진 이와 함께 내려앉는다. 산 채로면 그대로 매여 있다', () => {
  const run = (at, dies) => {
    const w = world([man(1, [0, 0, 0]), man(2, [1, 0, 0], { age: 4, tall: 1, kg: 16 })], [], { 1: [], 2: [] });
    w.run(2);
    const [a, b] = [w.k(1), w.k(2)];
    w.bench.sub.submit([['things.move', b, 1, w.T.of(b).at, at(a)]], 0);
    w.run(2);
    if (dies) w.bench.sub.submit([['bodies.die', a, w.own.time.read.now(), 'breath']], a);
    w.run(20);
    return [!!w.T.of(b).at.p, w.at(2)[1]];
  };
  /* 등에 진 것은 손이 풀려도 등에 남는다. 진 이가 무너진 만큼 함께 내려오고, 살아 있으면 제가 내려선다 */ for (const [at, off] of [[(a) => ({ back: a }), false], [(a) => ({ hand: [a], i: 0 }), true]]) {
    const [free, y] = run(at, 1);
    ok.ok(free === off && y < 0.3, `${at} ${free} ${y}`);
    ok.equal(run(at, 0)[0], false, String(at));
  }
});
