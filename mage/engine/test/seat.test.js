// 얹힌 몸과 그 밑의 것. 달린 것은 몸을 받치지 못하고, 깔고 지고 담던 것이 없어지면 몸은 거기서 떨어져 나온다
import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, pose, rest, mats } from './kit.js';
const lying = (y = 0) => [pose('lie', [0, y, 0], [0, 1]), rest(5000)],
  up = [0, 0, 0, 1];
test('줄기에 달린 송이 위에 누우면 땅에 눕는다. 같은 송이가 떨어져 땅에 놓여 있으면 그 위에 얹힌다. 줄기에 걸어 둔 것도 달린 것과 같다', () => {
  const on = (put) => {
    const w = world([man(1, [0, 0, 0.5])], [{ kind: '송이', at: { p: [3, 0, 0] } }, { kind: '받침', at: { p: [5, 0, 0] } }], { 1: [lying()] }, { more: { kinds: { 송이: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [0.3, 0.05, 0.9] }] } }, mats } }),
      k = w.T.all().find((o) => o.kind === '송이').k;
    w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, put(w.T.all().find((o) => o.kind === '받침').k)]], 0);
    w.run(20);
    const at = w.T.of(w.k(1)).at;
    ok.equal(w.T.pose(w.k(1)), 'lie');
    return [at.on === k, w.at(1)[1]];
  };
  const [stem, y] = on(() => ({ twig: 77, p: [0, 0, 0], q: up })),
    [hung] = on((b) => ({ hung: b, p: [0, 0, 0], q: up })),
    [ground, high] = on(() => ({ p: [0, 0, 0], q: up }));
  ok.deepEqual([stem, hung, ground], [false, false, true], `${y} ${high}`);
  ok.ok(y < 0.02 && high > 0.08, `${y} ${high}`);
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
