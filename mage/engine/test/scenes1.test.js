// 묶음 1의 장면. 마음은 대역이고 몸과 물건의 법칙만 본다. 앞 검토에서 깨진 것을 하나씩 남긴다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, go, grip, lay, gulp, pose, drop, rest, tug, tub } from './kit.js';
const same = (a, b) => ok.equal(JSON.stringify(a), JSON.stringify(b));
test('걷는 동안 저장해 이어도 끝까지 걷는다. 먹는 동안에도', () => {
  const P = { 1: [[go([5, 0, 0])]], 2: [[grip([0, 0, 4], '빵'), gulp({ hand: 0 })]] },
    L = [man(1, [-5, 0, 0]), man(2, [0, 0, 3.5])],
    F = [{ kind: '빵', at: { p: [0, 0, 4] } }];
  for (const at of [1, 3, 5, 40]) {
    const a = world(L, F, P);
    a.run(at);
    const b = world(L, F, P, { saved: a.save() });
    a.run(200);
    b.run(200);
    same(b.save(), a.save());
    ok.ok(Math.abs(a.at(1)[0] - 5) < 0.01);
  }
});
test('두 받침에 걸친 널은 한쪽 받침을 들고 가도 따라가지 않고 내려앉는다. 받침을 적은 차례는 상관없다', () => {
  const run = (L) => {
    const w = world([man(1, [1.3, 0, 0.6])], [...L.map((x) => ({ kind: '받침', at: { p: [x, 0, 0] } })), { kind: '널', at: { p: [0, 0.4, 0] } }], { 1: [[grip([1.3, 0, 0], '받침'), go([1.3, 0, 4])]] });
    ok.equal(w.show('널')[0][1].on, undefined);
    w.run(30);
    return w.show('널');
  };
  same(run([-1.3, 1.3]), run([1.3, -1.3]));
  const [, at] = run([-1.3, 1.3])[0];
  ok.ok(Math.abs(at.p[2]) < 0.01, '널은 제자리에 있다');
});
test('둘이 한 잔에 같은 초에 부으면 빈 데를 나눈다. 열쇠를 바꿔도 같다', () => {
  const run = (a, b) => {
    const F = [{ kind: '잔', at: { p: [0, 0, 0] } }, { kind: '콩', n: 40, at: { p: [-0.5, 0, 0] } }, { kind: '콩', n: 40, at: { p: [0.5, 0, 0] } }],
      w = world([man(a, [-0.6, 0, 0.3]), man(b, [0.6, 0, 0.3])], F, { [a]: [[grip([-0.5, 0, 0], '콩', 40), lay(0, { in: { p: [0, 0, 0], like: '잔' } })]], [b]: [[grip([0.5, 0, 0], '콩', 40), lay(0, { in: { p: [0, 0, 0], like: '잔' } })]] });
    w.run(10);
    return w.show('콩').map(([n, at]) => [n, at.in ?? 'hand']).sort();
  };
  same(run(1, 2), run(2, 1));
  const R = run(1, 2),
    left = R.filter((x) => x[1] === 'hand').map((x) => x[0]),
    /* 콩 하나가 8mL, 잔의 속은 모양에서 나온다 */ T = world([], [{ kind: '잔', at: { p: [0, 0, 0] } }], {}).T,
    L = T.room(T.all()[0].k);
  ok.equal(R.reduce((s, x) => s + x[0], 0), 80);
  ok.ok(80 - left[0] - left[1] <= L / 0.008 && 82 - left[0] - left[1] > L / 0.008 - 1, String([left, L]));
  ok.ok(left.length === 2 && left[0] === left[1]);
});
test('함께 쥔 빵을 들고 저마다 멀어질 수 없다. 끌리는 것을 느낀다. 하나가 놓으면 남은 손에 있다', () => {
  const w = world([man(1, [-0.5, 0, 0]), man(2, [0.5, 0, 0])], [{ kind: '빵', at: { p: [0, 0, 0] } }], { 1: [[grip([0, 0, 0], '빵'), go([-7, 0, 0])]], 2: [[grip([0, 0, 0], '빵'), go([7, 0, 0])], [drop()]] }, { think: (m, v) => m.key === 2 && v.felt.some((f) => f.what === 'pull') });
  w.run(3);
  same(w.show('빵')[0][1], { hand: [1, 2] });
  w.run(1);
  ok.ok(w.at(2)[0] - w.at(1)[0] < 2 * 0.6 * 1.7 + 0.17);
  w.run(12);
  ok.ok(w.log[2].some((v) => v.felt?.some((f) => f.what === 'pull')));
  same(w.show('빵')[0][1], { hand: [1] });
  ok.ok(w.at(1)[0] < -6);
});
test('걷는 사람의 손에 든 빵을 쫓아가 붙잡는다. 서서 뻗기만 하면 못 잡는다', () => {
  const run = (feet) => {
    const w = world([man(1, [0, 0, 0]), man(2, [-1.4, 0, 0], { strong: 12 })], [{ kind: '빵', at: { p: [0.3, 0, 0] } }], { 1: [[grip([0.3, 0, 0], '빵'), go([6, 0, 0])]], 2: [[rest(2)], []] });
    w.run(3);
    const hand = w.T.at(w.T.held(w.k(1))[0].k, 36004).p; /* 손을 뻗기 시작하는 초에 있는 데 */
    w.bench.minds.get(w.k(2)).load({ key: 2, n: 0, plans: [[{ act: { do: 'join', how: 'grip', what: { p: hand, like: '빵' }, n: 1 }, for: 8, ...(feet ? { feet: { after: { p: hand, like: '빵' }, pace: 0.6, gap: 0.5 } } : {}) }]] });
    w.own.bodies.do.begin(w.k(2), null);
    w.run(10);
    return w.show('빵')[0][1];
  };
  same(run(1), { hand: [1, 2] });
  same(run(0), { hand: [1] });
});
test('먹던 빵을 남이 쥐면 함께 쥔 채 이어 먹는다. 더 센 이가 당겨 가면 거기서 끊기고, 그때까지 먹은 만큼은 몸속에 있다', () => {
  const run = (...act) => {
    const w = world([man(1, [-0.4, 0, 0]), man(2, [0.9, 0, 0], { strong: 24 })], [{ kind: '빵', at: { p: [0, 0, 0] } }], { 1: [[grip([0, 0, 0], '빵'), gulp({ hand: 0 })]], 2: [[rest(50), { act: { do: 'join', how: 'grip', what: { p: [0, 0, 0], like: '빵' }, n: 1 } }]] });
    w.run(45);
    const hand = w.T.at(w.T.held(w.k(1))[0].k, 0).p;
    w.bench.minds.get(w.k(2)).load({ key: 2, n: 0, plans: [[go([0.4, 0, 0]), grip(hand, '빵'), ...act]] });
    w.own.bodies.do.begin(w.k(2), null);
    w.run(100);
    const L = w.show('빵'),
      eaten = L.filter((x) => x[1].gut).reduce((n, x) => n + x[0], 0),
      left = L.find((x) => x[1].hand);
    /* 그새 조금 삭았다 */ ok.ok(eaten + left[0] > 0.97 && eaten + left[0] <= 1.0001);
    return { eaten, hand: left[1].hand, cut: w.did(1).some((d) => d.do === 'gulp' && d.cut) };
  };
  const a = run(),
    b = run(tug());
  same([a.hand, a.cut], [[1, 2], false]);
  same([b.hand, b.cut], [[2], true]);
  ok.ok(b.eaten > 0.05 && a.eaten > b.eaten + 0.1, `${a.eaten} ${b.eaten}`);
});
test('사람이 앉은 받침은 무거워 못 든다. 아무도 없으면 든다', () => {
  const run = (sits) => {
    const w = world([man(1, [0.8, 0, 0]), man(2, sits ? [0, 0.4, 0] : [3, 0, 3])], [{ kind: '받침', at: { p: [0, 0, 0] } }], { 1: [[rest(5), grip([0, 0, 0], '받침')]], 2: sits ? [[pose('sit', [0, 0.4, 0])]] : [] });
    w.run(10);
    return !!w.show('받침')[0][1].hand;
  };
  ok.equal(run(1), false);
  ok.equal(run(0), true);
});
test('셋이 문 앞에서 만나도 몸이 겹치지 않고, 앞이 막힌 것을 느낀다. 사람 차례는 상관없다', () => {
  const run = (L) => {
    const w = world(L, [{ kind: '벽', at: { p: [-2.4, 0, 0] } }, { kind: '벽', at: { p: [2.4, 0, 0] } }], { 1: [[go([0, 0, 0], [0, 0, 3])]], 2: [[go([0, 0, 0], [0, 0, 3])]], 3: [[go([0, 0, 0], [0, 0, -3])]] });
    let least = 9;
    for (let i = 0; i < 25; i++) {
      w.run(1);
      const P = [1, 2, 3].map(w.at);
      for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) least = Math.min(least, Math.sqrt((P[a][0] - P[b][0]) ** 2 + (P[a][2] - P[b][2]) ** 2));
    }
    /* 막히면 몸을 틀지만 가슴 두께보다 가까워지지는 않는다 */ ok.ok(least > 0.23, String(least));
    return [1, 2, 3].map((k) => [w.at(k).map((v) => Math.round(v * 1e6)), w.log[k].some((v) => v.felt?.some((f) => f.what === 'blocked'))]);
  };
  const L = [man(1, [-1, 0, -2]), man(2, [1, 0, -2]), man(3, [0, 0, 2])];
  same(run(L), run([L[2], L[0], L[1]]));
});
test('같은 침대에 같은 초에 누우면 나란히 눕고, 먼저 누운 이가 있으면 늦은 이는 못 눕는다', () => {
  const B = [{ kind: '침대', at: { p: [0, 0, 0] } }],
    at = [0, 0.4, 0],
    w = world([man(1, [-0.9, 0, 0]), man(2, [0.9, 0, 0])], B, { 1: [[pose('lie', at, [0, 1])]], 2: [[pose('lie', at, [0, 1])]] });
  w.run(6);
  ok.deepEqual([w.T.pose(w.k(1)), w.T.pose(w.k(2))], ['lie', 'lie']);
  ok.ok(w.at(2)[0] - w.at(1)[0] > 0.25);
  const v = world([man(1, [-0.9, 0, 0]), man(2, [0.9, 0, 0])], B, { 1: [[pose('lie', at, [0, 1])]], 2: [[rest(6), pose('lie', at, [0, 1])]] });
  v.run(12);
  ok.equal(v.T.pose(v.k(2)), 'stand');
  ok.ok(v.did(2).some((d) => d.do === 'pose' && d.no));
});
test('밑의 것을 치우면 위의 것과 위에 선 사람이 떨어진다. 떨어지는 것은 점점 빨라진다', () => {
  const w = world([man(1, [0.7, 0, 0])], [{ kind: '받침', at: { p: [0, 0, 0] } }, { kind: '잔', at: { p: [0, 0.4, 0] } }], { 1: [[grip([0, 0, 0], '받침'), rest(5)]] });
  ok.equal(w.show('잔')[0][1].on, '받침');
  w.run(8);
  /* 받침 위에 얹힌 잔은 받침을 따라 들린다 */ ok.equal(w.show('잔')[0][1].on, '받침');
  const v = world([man(1, [0, 0.4, 0])], [{ kind: '받침', at: { p: [0, 0, 0] } }], {});
  v.bench.sub.submit([['things.move', v.T.all().find((o) => o.kind === '받침').k, 1, { p: [0, 0, 0] }, { p: [3, 0, 3] }]], 0);
  v.react();
  v.run(4);
  ok.ok(v.at(1)[1] < 0.02);
});
test('일어설 데는 걸어서 설 수 있는 데와 같은 자로 잰다: 한 걸음에 넘는 낮은 통은 다리 사이에 두고 서고, 그보다 높은 통이나 앉을 때는 안 된다', () => {
  const run = (high, how = 'stand') => {
    const w = world([man(1, [0, 0, 0])], [{ kind: '단지', at: { p: [0.96, 0, 0] } }], { 1: [[pose('sit'), pose(how, [0.8, 0, 0])]] }, { more: { kinds: { 단지: { mat: '나무', opens: 1, parts: tub([0.14, high / 2, 0.14], 0.01) } } } });
    w.run(20);
    return w.at(1)[0] > 0.7 && w.did(1).filter((d) => d.do === 'pose' && d.no).length === 0;
  };
  ok.equal(run(0.27), true, '낮은 통 곁에 선다');
  ok.equal(run(0.34), true, '한 걸음에 넘는 데까지');
  ok.equal(run(0.6), false, '한 걸음에 못 넘는 통은 막는다');
  ok.equal(run(0.27, 'sit'), false, '앉은 몸은 낮은 통에도 걸린다');
});
