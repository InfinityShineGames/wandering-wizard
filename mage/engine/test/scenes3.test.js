// 검토 21에서 깨진 장면. 대역 마음으로 법칙만 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, land, go, grip, lay, gulp, pose, drop, rest } from './kit.js';
import { make as mindOf } from '../2-mind/mind.js';
const bread = (p, x = {}) => ({ kind: '빵', at: { p }, ...x }),
  near = (a, b, d = 0.02) => a.every((v, i) => Math.abs(v - b[i]) < d),
  kid = (key, p, x) => man(key, p, { tall: 1.1, kg: 18, strong: 3, age: 6, ...x });
test('벽에 바짝 붙어 있다가 일어나도 벽을 지나지 못한다. 벽이 없으면 간다', () => {
  for (const wall of [1, 0]) {
    const w = world([man(1, [0.1, 0, -0.6])], wall ? [{ kind: '벽', at: { p: [0, 0, 0] } }] : [], { 1: [[pose('sit', [0.1, 0, -0.15]), rest(3), pose('stand'), go([0.1, 0, 3])]] });
    w.run(25);
    ok.equal(w.at(1)[2] > 1, !wall);
  }
});
test('붙어 놓인 장 옆에 갇히지 않는다. 장을 뚫지는 못하고 옆과 뒤로는 나온다', () => {
  const kinds = { 장: { mat: '나무', parts: [{ block: [0, 0.9, 0], h: [0.3, 0.9, 0.2], fill: 0.03 }] } };
  for (const [to, ends] of [
    [[0, 0, 3], 0],
    [[0, 0, -3], 1],
    [[3, 0, 0], 1],
  ]) {
    const w = world([man(1, [0, 0, 0])], [{ kind: '장', at: { p: [0, 0, 0.32] } }], { 1: [[go(to)]] }, { more: { kinds } });
    w.run(10);
    ok.equal(near(w.at(1), to), !!ends, JSON.stringify([to, w.at(1)]));
  }
});
test('땅의 끝에 서도 다시 걸어 나온다', () => {
  const w = world([man(1, [6, 0, 0.1])], [], { 1: [[go([8, 0, 0.1])], [go([0, 0, 0.1])]] });
  w.run(30);
  ok.ok(near(w.at(1), [0, 0, 0.1]));
});
test('내려놓거나 손을 펴는 초에 남이 쥐면 쥔 사람의 것이다. 한 초 뒤면 놓인 데에 있다', () => {
  for (const put of [lay(0, { p: [0.3, 0, 0] }), drop()])
    for (const n of [1, 2, 3]) {
      const w = world([man(1, [0, 0, -0.5]), man(2, [0, 0, 0.5], { dir: [0, -1] })], [bread([0, 0, 0])], { 1: [[grip([0, 0, 0], '빵'), rest(2), put]], 2: [[rest(n), grip([0, 0.935, -0.2], '빵')]] });
      w.run(8);
      const [k, at] = w.show('빵')[0];
      ok.equal(k, 1);
      ok.ok(n > 2 ? at.p || at.hand : JSON.stringify(at.hand) === '[2]', JSON.stringify([n, at]));
    }
});
test('남이 마지막 한 입을 삼키는 초에 손을 펴도, 내려놓아도, 쥐어도 멈추지 않는다', () => {
  for (const f of [27, 28, 29, 30, 31]) {
    const w = world([man(1, [0, 0, -0.4]), man(2, [0, 0, 0.5], { dir: [0, -1] })], [bread([0, 0, 0], { n: 0.25 })], { 1: [[grip([0, 0, 0], '빵'), gulp({ hand: 0 })]], 2: [[rest(f), grip([0, 0.935, -0.1], '빵')]] });
    w.run(60);
    ok.ok(Math.abs(w.show('빵').reduce((s, x) => s + x[0], 0) - 0.25) < 0.01);
  }
});
test('함께 쥔 둘의 곁을 셋째가 스쳐 지나간다', () => {
  const w = world([man(1, [-0.5, 0, 0]), man(2, [0.5, 0, 0]), man(3, [-0.55, 0, -3])], [bread([0, 0, 0])], { 1: [[grip([0, 0, 0], '빵')]], 2: [[grip([0, 0, 0], '빵')]], 3: [[rest(3), go([-0.55, 0, 3])]] });
  w.run(20);
  ok.ok(w.at(3)[2] > 2.9);
  ok.deepEqual(w.show('빵')[0][1], { hand: [1, 2] });
});
test('밟고 선 빵은 딛고 선 것이 아니다. 집을 수 있고, 남이 집어도 사람은 그대로 서 있다', () => {
  const w = world([kid(1, [0, 0, -2]), man(2, [0, 0, 0.7], { dir: [0, -1] })], [bread([0, 0, 0])], { 1: [[go([0.02, 0, 0.02])]], 2: [[rest(5), grip([0, 0, 0], '빵'), go([0, 0, 7])]] });
  w.run(20);
  ok.ok(near(w.at(1), [0.02, 0, 0.02]));
  ok.deepEqual(w.show('빵')[0][1], { hand: [2] });
  /* 앉은 걸상은 제가 못 든다 */ const s = world([kid(1, [0, 0, 0.5], { strong: 30 })], [{ kind: '받침', at: { p: [0, 0, 0] } }], { 1: [[pose('sit', [0, 0.4, 0]), grip([0, 0.4, 0], '받침'), rest(5)]] });
  s.run(8);
  ok.deepEqual(s.show('받침')[0][1], { p: [0, 0, 0] });
});
test('들린 아이는 걷지 못한다. 내려놓으면 걷는다', () => {
  const w = world([man(1, [0, 0, 0]), kid(2, [0, 0, 0.5])], [], { 1: [[grip([0, 0, 0.5], '사람'), rest(10), lay(0, { p: [0, 0, 0.6] })]], 2: [[rest(3), go([0, 0, 6])], [rest(20), pose('stand'), go([0, 0, 6])]] });
  w.run(10);
  ok.ok(w.at(2)[2] < 1 && w.at(2)[1] > 0.5);
  w.run(40);
  ok.ok(near(w.at(2), [0, 0, 6]));
});
test('걷다 숨지면 그 자리에 쓰러지고 손에 든 것이 떨어진다. 잠든 사람의 손도 풀린다', () => {
  const w = world([man(1, [-6, 0, 0.1])], [bread([-6, 0, 0.5])], { 1: [[grip([-6, 0, 0.5], '빵'), go([6, 0, 0.1])]] });
  w.run(4);
  const x = w.at(1)[0];
  w.bench.sub.submit([['bodies.die', w.k(1), 36004, 'x']]);
  w.run(9);
  ok.ok(Math.abs(w.at(1)[0] - x) < 0.01);
  ok.equal(w.T.pose(w.k(1)), 'lie');
  /* 손 바로 밑에 누운 제 몸이 있으면 그 위에 얹힌다 */ ok.ok(w.show('빵')[0][1].p[1] < 0.3);
  const s = world([man(1, [0, 0, 0], { body: { hunger: 0, thirst: 0, tired: 50, sleepy: 90, gut: 0 } })], [bread([0, 0, 0.4])], { 1: [[grip([0, 0, 0.4], '빵'), pose('lie')]] });
  s.run(200);
  ok.ok(s.own.bodies.read.of(s.k(1)).asleep && s.show('빵')[0][1].p);
});
test('온전한 것은 톱 없이 갈리지 않는다. 나무와 남의 몸은 못 삼키고, 물은 배에 들어가는 만큼만 마신다', () => {
  const half = world([man(1, [0, 0, 0])], [{ kind: '받침', at: { p: [0, 0, 0.5] } }], { 1: [[grip([0, 0, 0.5], '받침'), lay(0, { p: [0.5, 0, 0] }, 0.5)]] });
  half.run(5);
  ok.deepEqual(half.show('받침').map((x) => x[0]), [1]);
  const wood = world([man(1, [0, 0, 0]), kid(2, [0, 0, 0.5])], [{ kind: '함', at: { p: [0.5, 0, 0] } }], { 1: [[grip([0.5, 0, 0], '함'), gulp({ hand: 0 }), drop(), gulp({ p: [0, 0, 0.5], like: '사람' })]] });
  wood.run(600);
  ok.deepEqual([...wood.show('함'), ...wood.show('사람')].map((x) => x[0]), [1, 1, 1]);
  const water = world([man(1, [0, 0, 0])], [{ kind: '통', at: { p: [0, 0, 0.5] } }, { kind: '물', n: 9.9, at: { in: 0 } }], { 1: [[gulp({ p: [0, 0, 0.5], like: '물' }, 9)]] });
  water.run(200);
  const drunk = 9.9 - water.show('물').find((x) => x[1].in)[0];
  ok.ok(drunk > 1.5 && drunk < 2.5, String(drunk));
});
test('제 손에 없는 것은 놓지 못하고, 남의 손의 빵은 입이 닿아야 먹는다. 벽 앞에서 놓은 것은 벽 이쪽에 떨어진다', () => {
  const cup = world([man(1, [0, 0, 0])], [{ kind: '잔', at: { p: [0, 0, 0.4] } }, { kind: '콩', n: 9, at: { in: 0 } }], { 1: [[{ act: { do: 'part', how: 'drop', what: { p: [0, 0, 0.4], like: '콩' } } }]] });
  cup.run(3);
  ok.deepEqual(cup.show('콩'), [[9, { in: '잔' }]]);
  const far = world([man(1, [0, 0, -0.5]), man(2, [0, 0, 0.6], { dir: [0, -1] })], [bread([0, 0, 0])], { 1: [[grip([0, 0, 0], '빵')]], 2: [[rest(2), gulp({ p: [0, 0.935, -0.2], like: '빵' })]] });
  far.run(100);
  ok.deepEqual(far.show('빵'), [[1, { hand: [1] }]]);
  ok.ok(far.did(2).some((d) => d.do === 'gulp' && d.no));
  const kinds = { 얇은벽: { mat: '나무', parts: [{ block: [0, 1.2, 0], h: [2, 1.2, 0.03] }] } },
    w = world([man(1, [0.1, 0, -0.22])], [{ kind: '얇은벽', at: { p: [0, 0, 0] } }, bread([0.1, 0, -0.6])], { 1: [[grip([0.1, 0, -0.6], '빵'), drop()]] }, { more: { kinds } });
  w.run(5);
  ok.ok(w.show('빵')[0][1].p[2] < 0);
});
test('손 바로 앞에 장이 있어도 놓은 것은 장의 모서리에 매달리지 않고 바닥까지 떨어진다. 손 밑에 상이 있으면 상 위에 놓인다', () => {
  const kinds = { 장: { mat: '나무', parts: [{ block: [0, 0.475, 0], h: [0.3, 0.475, 0.1] }] }, 높은상: { mat: '나무', parts: [{ block: [0, 0.4, 0], h: [0.3, 0.4, 0.3] }] } },
    fall = (kind, z) => {
      const w = world([man(1, [0, 0, 0])], [{ kind, at: { p: [0, 0, z] } }, { kind: '통', at: { p: [0.5, 0, 0] } }], { 1: [[grip([0.5, 0, 0], '통'), rest(1), drop()]] }, { more: { kinds } });
      w.run(8);
      const o = w.T.all().find((q) => q.kind === '통');
      ok.ok(o.at.p && w.T.still(o.k), JSON.stringify(o.at));
      return w.T.at(o.k, 0).p[1];
    };
  ok.ok(fall('장', 0.48) < 0.05);
  ok.ok(Math.abs(fall('높은상', 0.5) - 0.8) < 0.05);
});
test('서로를 같은 초에 안으면 아무도 안지 못한다. 하나만 안으면 안긴다', () => {
  for (const both of [1, 0]) {
    const w = world([kid(1, [0, 0, 0], { strong: 30 }), kid(2, [0, 0, 0.5], { dir: [0, -1], strong: 30 })], [], { 1: [[grip([0, 0, 0.5], '사람')]], 2: both ? [[grip([0, 0, 0], '사람')]] : [] });
    w.run(3);
    ok.equal(w.show('사람').filter((x) => x[1].hand).length, both ? 0 : 1);
  }
});
test('한 모금이라도 마셨으면 못 마신 것이 아니다. 길 가운데서 막히면 앞을 막혔다고 적는다', () => {
  const M = mindOf(land().known),
    m = M.born({ me: 1, tall: 1.7, nature: { 부지런: 0.5, 겁: 0.5, 성미: 0.5 }, curious: 0.5, bed: null, start: 36000, eats: {}, places: [], old: 1, on: [] }),
    v = (did) => ({ t: 36010, light: 1, movers: [], heard: [], happened: [], felt: [], did, self: { p: [2, 0, 2.798], q: [0, 0, 0, 1], pose: 'stand', asleep: 0, g: { hunger: 10, thirst: 10, tired: 10, sleepy: 10, cold: 0, full: 0, dirt: 0 }, load: 0, belly: 0, hands: [], worn: [], back: [], act: null } }),
    sip = { act: { do: 'gulp', what: { p: [1, 0, 1], like: '물' }, n: 1 }, do: 'gulp', sec: 1, at: [2, 0, 2.8], got: [], left: [] };
  M.receive(m, v([{ ...sip, n: 0.06, cut: 1 }]));
  ok.equal(m.fails.length, 0);
  M.receive(m, v([{ ...sip, no: 1 }]));
  ok.equal(m.fails.length, 1);
  M.receive(m, v([{ act: { do: 'go', path: [[2, 0, 0], [2, 0, 5]] }, do: 'go', sec: 3, at: [2, 0, 2.798], got: [], left: [] }]));
  ok.ok(m.fails.at(-1).p[2] > 2.8);
});
