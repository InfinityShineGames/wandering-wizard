// 재는 것은 몸의 정밀한 값(from.feels)이다. 마음에 건너가는 것은 여덟 칸의 어림이라 법칙을 재는 데 쓰지 않는다
// @kind 까닭을 뒤집은 짝: 숨은 막힌 때부터 모자라고 트인 때부터 풀린다. 시계의 초도, 키도, 무엇을 하던 몸인지도 묻지 않는다
import test from 'node:test';
import assert from 'node:assert/strict';
import { world, man, rest, pose } from './kit.js';
import { ground } from './kit4.js';
// 깊이 cm 의 물 바닥에 사람 하나. acts 를 차례로 한다
const pool = (cm, acts, { start = 36000, tall = 1.7, body = {}, at = {} } = {}) => {
  const w = world([man(1, [0, -cm / 100, 0], { tall, kg: 63, body: { hunger: 10, thirst: 10, tired: 10, sleepy: 10, ...body }, at })], [], { 1: [acts] }, { ground: ground(() => -cm, () => cm), more: { top: { start } } });
  return { w, b: () => w.own.bodies.read.of(w.k(1)), br: () => w.bench.from.feels.of(w.k(1)).breath };
};
/* 지친 몸은 못 뜬다 */ const SUNK = { tired: 100 };
test('막힌 만큼은 분의 어디에서 막혔는지와 상관없다', () => {
  const L = [0, 20, 50].map((s) => {
    const o = pool(60, [pose('lie'), rest(1e6)], { start: 36000 + s, body: SUNK });
    o.w.run(3);
    const a = o.br();
    o.w.run(45);
    return [Math.round(a), Math.round(o.br() - a)];
  });
  assert.deepEqual(L[1], L[0]);
  assert.deepEqual(L[2], L[0]);
  assert.ok(L[0][1] > 15 && L[0][1] < 22, '45초에 모자란 만큼 ' + L[0][1]);
});
test('얕은 물에 누우면 숨이 안 막힌다', () => {
  const o = pool(5, [pose('lie'), rest(1e6)], { body: SUNK });
  o.w.run(400);
  assert.equal(o.br(), 0);
  assert.ok(o.b().alive);
});
test('트이면 조금씩 풀리고, 덜 풀린 채 다시 막히면 거기서부터 찬다', () => {
  const run = (out) => {
    const o = pool(60, [pose('lie'), rest(120), pose('stand'), rest(out), pose('lie'), rest(1e6)], { body: SUNK });
    o.w.run(118);
    const deep = o.br();
    o.w.run(8 + out);
    return { deep, back: o.br() };
  };
  const a = run(1),
    b = run(60);
  assert.ok(a.deep > 40, '막힌 채 ' + a.deep);
  assert.ok(a.back > 5 && a.back < a.deep, '잠깐 쉰 뒤 ' + a.back);
  assert.ok(b.back < 3, '한 분 쉰 뒤 ' + b.back);
});
test('떠 있는 몸은 키가 얼마든 숨을 쉰다', () => {
  for (const tall of [1.1, 1.5, 1.7, 1.95]) {
    const o = pool(250, [rest(1e6)], { tall, body: { tired: 5 } });
    o.w.run(120);
    for (let i = 0; i < 6; i++) {
      o.w.run(13);
      assert.equal(o.br(), 0, '키 ' + tall);
    }
  }
});
test('다 모자라면 숨진다. 줄곧 막힌 몸은 네 분 남짓이다', () => {
  const o = pool(60, [pose('lie'), rest(1e6)], { body: SUNK });
  let t = 0;
  while (o.b().alive && t < 600) o.w.run(5), (t += 5);
  assert.ok(t >= 240 && t <= 305, '숨진 때 ' + t);
});
// 완만히 깊어지는 물. x 가 클수록 깊고 d cm 에서 멎는다
const slope = (d) => ground((x) => (x > 0 ? -Math.min(d, 40 * x) : 0), (x) => (x > 0 ? Math.min(d, 40 * x) : 0)),
  under = (w, key) => w.bench.from.float.under(w.k(key), w.own.time.read.now()),
  /* 잠긴 초부터 more 초 뒤에 모자란 만큼 */ since = (w, key, more) => {
    let t0 = -1;
    for (let i = 1; i < 200; i++) {
      w.run(1);
      if (t0 < 0 && under(w, key)) t0 = i;
      if (t0 >= 0 && i === t0 + more) return Math.round(w.bench.from.feels.of(w.k(key)).breath * 10) / 10;
    }
    return null;
  },
  B = { hunger: 10, thirst: 10, tired: 10, sleepy: 10 },
  grip = (p, face) => ({ act: { do: 'join', how: 'grip', what: { p, face } } }),
  go = (p) => ({ act: { do: 'go', path: [p], pace: 1 } });
test('입이 어디로 가나를 따라 막힌다: 안긴 아이도, 기어서 물속을 지나는 몸도 잠긴 그때부터다', () => {
  /* 누운 이의 배 위에 안긴 아이의 입은 0.8m쯤에 있다. 물은 그보다 깊고, 아버지는 힘이 다해 못 뜬다 */ const child = (s) => since(world([man(1, [0, 0, 0], { body: { ...B, tired: 100 }, strong: 20 }), man(2, [0, 0, 0.5], { tall: 0.6, kg: 6, age: 1, body: { ...B, tired: 100 } })], [], { 1: [[grip([0, 0, 0.5], 2), go([3, -0.84, 0]), pose('lie'), rest(1e6)]], 2: [[rest(1e6)]] }, { ground: slope(84), more: { top: { start: 36000 + s } } }), 2, 25),
    crawl = (s) => since(world([man(1, [-1, 0, 0], { kg: 63, body: { ...B, tired: 100 } })], [], { 1: [[pose('crawl'), go([6.5, -0.6, 0]), rest(1e6)]] }, { ground: slope(60), more: { top: { start: 36000 + s } } }), 1, 14);
  for (const [run, least] of [[child, 10], [crawl, 5]]) {
    const L = [0, 15, 30, 45].map(run);
    assert.ok(Math.min(...L) > least && Math.max(...L) - Math.min(...L) < 1, JSON.stringify(L));
  }
});
test('지나가는 동안만 막힌다: 물속을 기어 건너면 나온 뒤에 풀린다', () => {
  const pit = ground((x) => (x > 0 && x < 3 ? -60 : 0), (x) => (x > 0 && x < 3 ? 60 : 0)),
    w = world([man(1, [-1, 0, 0], { body: { ...B, tired: 100 } })], [], { 1: [[pose('crawl'), go([5, 0, 0]), rest(1e6)]] }, { ground: pit });
  let top = 0;
  for (let i = 0; i < 59; i++) w.run(1), (top = Math.max(top, w.bench.from.feels.of(w.k(1)).breath));
  assert.ok(top > 1 && top < 20, '가장 모자랐던 때 ' + top);
  w.run(30);
  assert.equal(w.bench.from.feels.of(w.k(1)).breath, 0);
});
test('막혀서 상한 것은 앓던 몸이든 아니든, 두 번이면 두 번만큼 쌓인다', () => {
  const run = (n, sick) => {
    const o = pool(60, [...Array.from({ length: n }, () => [pose('lie'), rest(120), pose('stand'), rest(120)]).flat(), rest(1e6)], { body: { ...SUNK, sick } });
    const a = o.b().sick;
    o.w.run(n * 246);
    return o.b().sick - a;
  };
  const one = run(1, 0);
  assert.ok(one > 10, String(one));
  for (const [n, sick] of [[1, 40], [2, 0], [3, 0]]) assert.ok(Math.abs(run(n, sick) - n * one) < 0.15 * n * one, `${n}번 ${sick}: ${run(n, sick)} 한 번 ${one}`);
});
test('가벼운 몸은 제 무게에 견주어 많이 태워 빨리 모자란다', () => {
  const run = (kg, tall) => {
    const w = world([man(1, [0, -0.6, 0], { tall, kg, strong: 0.01, body: { ...B, tired: 100 } })], [], { 1: [[pose('lie'), rest(1e6)]] }, { ground: ground(() => -60, () => 60) });
    w.run(63);
    return Math.round(w.bench.from.feels.of(w.k(1)).breath);
  };
  const L = [[6, 0.65], [18, 1.05], [63, 1.7], [126, 1.9]].map(([kg, tall]) => run(kg, tall));
  /* 한 분 동안 모자란 만큼. 열 배 무거우면 1.8배쯤 오래 버틴다(4분의 1제곱) */ assert.ok(L.every((v, i) => !i || v < L[i - 1]) && L[0] / L[2] > 1.5 && L[0] / L[2] < 2.1, JSON.stringify(L));
});
test('숨이 모자라 오는 것은 아픔이나 뜨거움처럼 느낌으로 닿아 다시 고르게 한다. 트인 데서는 닿지 않는다', () => {
  const run = (cm) => {
    const w = world([man(1, [0, -cm / 100, 0], { body: { hunger: 10, thirst: 10, sleepy: 10, tired: 100 } })], [], { 1: [[pose('lie'), rest(1e6)], [pose('stand'), rest(1e6)]] }, { ground: ground(() => -cm, () => cm), more: { top: { start: 36000 } }, think: (m, v) => v.felt.some((f) => f.what === 'breath') });
    w.run(600);
    return [w.own.bodies.read.of(w.k(1)).alive, w.T.pose(w.k(1))];
  };
  assert.deepEqual(run(55), [1, 'stand']);
  assert.deepEqual(run(5)[1], 'lie');
});
