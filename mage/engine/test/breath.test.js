// @kind 까닭을 뒤집은 짝: 숨은 막힌 때부터 모자라고 트인 때부터 풀린다. 시계의 초도, 키도, 무엇을 하던 몸인지도 묻지 않는다
import test from 'node:test';
import assert from 'node:assert/strict';
import { world, man, rest, pose } from './kit.js';
import { ground } from './kit4.js';
// 깊이 cm 의 물 바닥에 사람 하나. acts 를 차례로 한다
const pool = (cm, acts, { start = 36000, tall = 1.7, body = {}, at = {} } = {}) => {
  const w = world([man(1, [0, -cm / 100, 0], { tall, kg: 63, body: { hunger: 10, thirst: 10, tired: 10, sleepy: 10, ...body }, at })], [], { 1: [acts] }, { ground: ground(() => -cm, () => cm), more: { top: { start } } });
  return { w, b: () => w.own.bodies.read.of(w.k(1)), br: () => w.bench.sense.near(w.k(1)).self.g.breath };
};
/* 지친 몸은 못 뜬다 */ const SUNK = { tired: 99 };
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
