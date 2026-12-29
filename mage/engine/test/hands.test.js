// 사람 사이의 손: 건네기 · 뺏기 · 입기 · 업기 · 손 얹기, 그리고 그것이 곁의 눈과 살에 닿는 모양. 마음은 대역이다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, go, grip, lay, gulp, rest, drop, give, wear, carry, touch, tug } from './kit.js';
const same = (a, b) => ok.equal(JSON.stringify(a), JSON.stringify(b));
const BREAD = [{ kind: '빵', n: 3, at: { p: [0, 0, 0] } }];
// 1은 빵을 쥐고 2에게 내민다. 2는 sec 초에 손을 뻗는다
const pass = ({ n, take = 1, at2 = [0.5, 0, 0], order = 0, sec = 5, plans2, strict } = {}) => {
  const L = [man(1, [-0.4, 0, 0]), man(2, at2)],
    w = world(order ? L.reverse() : L, BREAD, { 1: [[grip([0, 0, 0], '빵', 3), give(0, 2, at2, n)]], 2: plans2 ?? (take ? [[rest(sec), grip([-0.4, 0.93, 0.3], '빵', n ?? 3)]] : [[rest(100)]]) });
  void strict;
  return w;
};
test('건넨 것은 그 손이 쥐는 초에 받은 손에만 있다. 안 받으면 안 간다. 사람 차례는 상관없다', () => {
  for (const order of [0, 1]) {
    const w = pass({ order });
    w.run(4);
    same(w.show('빵'), [[3, { hand: [1] }]]);
    w.run(4);
    same(w.show('빵'), [[3, { hand: [2] }]]);
    ok.ok(w.did(1).some((d) => d.how === 'lay' && d.left[0]?.n === 3 && !d.no));
    const v = pass({ order, take: 0 });
    v.run(40);
    same(v.show('빵'), [[3, { hand: [1] }]]);
    ok.ok(v.did(1).some((d) => d.how === 'lay' && d.no && !d.left.length));
  }
});
test('셋 가운데 둘만 내밀면 둘만 가고 하나는 남는다. 내밀지 않은 손에서는 함께 쥐게 된다', () => {
  const w = pass({ n: 2 });
  w.run(9);
  same(
    w.show('빵').sort((a, b) => a[0] - b[0]),
    [
      [1, { hand: [1] }],
      [2, { hand: [2] }],
    ],
  );
  const v = world([man(1, [-0.4, 0, 0]), man(2, [0.5, 0, 0])], BREAD, { 1: [[grip([0, 0, 0], '빵', 3), rest(50)]], 2: [[rest(5), grip([-0.4, 0.93, 0.3], '빵', 3)]] });
  v.run(9);
  same(v.show('빵'), [[3, { hand: [1, 2] }]]);
});
test('건네는데 받을 이가 떠나면 손에 그대로 있다. 내미는 동안 저장해 이어도 같다', () => {
  const w = pass({ plans2: [[rest(3), go([6, 0, 0])]] });
  w.run(30);
  same(w.show('빵'), [[3, { hand: [1] }]]);
  const a = pass({});
  a.run(3);
  const b = world([man(1, [-0.4, 0, 0]), man(2, [0.5, 0, 0])], BREAD, { 1: [], 2: [] }, { saved: a.save() });
  a.run(10);
  b.run(10);
  same(b.save(), a.save());
  same(a.show('빵'), [[3, { hand: [2] }]]);
});
test('물이 담긴 잔을 건네면 물도 함께 간다', () => {
  const w = world(
    [man(1, [-0.4, 0, 0]), man(2, [0.5, 0, 0])],
    [
      { kind: '잔', at: { p: [0, 0, 0] } },
      { kind: '물', n: 0.3, at: { in: 0 } },
    ],
    { 1: [[grip([0, 0, 0], '잔'), give(0, 2, [0.5, 0, 0])]], 2: [[rest(4), grip([-0.4, 0.93, 0.3], '잔'), gulp({ p: [0.5, 0.93, 0.3], like: '물' }, 0.1)]] },
  );
  w.run(8);
  same(w.show('잔'), [[1, { hand: [2] }]]);
  same(
    w.show('물').find((x) => x[1].in),
    [0.3, { in: '잔' }],
  );
});
test('내미는 것과 가져간 것이 곁에서 보인다. 벽 너머와 먼 데서는 안 보인다', () => {
  const F = [...BREAD, { kind: '벽', at: { p: [0, 0, -1] } }],
    w = world([man(1, [-0.4, 0, 0]), man(2, [0.5, 0, 0]), man(3, [0, 0, 3], { dir: [0, -1] }), man(4, [0, 0, -3]), man(5, [1, 0, 3])], F, { 1: [[grip([0, 0, 0], '빵', 3), give(0, 2, [0.5, 0, 0])]], 2: [[rest(5), grip([-0.4, 0.93, 0.3], '빵', 3)]] });
  w.run(9);
  const seen = (k) => w.log[k].flatMap((v) => v.happened ?? []);
  ok.ok(seen(2).some((h) => h.offer && h.to.hand === 'me' && h.who.face === 1 && h.like === '빵' && h.n === 3));
  ok.ok(seen(1).some((h) => h.from?.hand === 'me' && h.to?.hand?.face === 2));
  const L = seen(3);
  ok.ok(L.some((h) => h.from.p && h.to.hand.face === 1) && L.some((h) => h.from?.hand?.face === 1 && h.to.hand.face === 2));
  same(seen(4), []);
  /* 등지고 선 사람은 못 본다 */ same(seen(5), []);
});
test('함께 쥔 것은 센 손에 남는다. 둘이 똑같이 당기면 그대로 함께 쥔다. 힘을 맞바꾸면 이긴 쪽이 바뀌고 차례는 상관없다', () => {
  const run = (s1, s2, order, pull2 = 1) => {
    const L = [man(1, [-0.4, 0, 0], { strong: s1 }), man(2, [0.5, 0, 0], { strong: s2 })],
      w = world(order ? L.reverse() : L, BREAD, { 1: [[grip([0, 0, 0], '빵', 3), rest(6), tug()]], 2: [[rest(3), grip([-0.4, 0.93, 0.3], '빵', 3), ...(pull2 ? [rest(3), tug()] : [rest(60)])]] });
    w.run(12);
    return w.show('빵')[0][1].hand;
  };
  for (const order of [0, 1]) {
    same(run(12, 7, order), [1]);
    same(run(7, 12, order), [2]);
    same(run(12, 12, order), [1, 2]);
    /* 쥐고만 있는 손은 덜 버틴다 */ same(run(9, 12, order, 0), [1]);
    same(run(5, 12, order, 0), [1, 2]);
  }
});
test('함께 쥔 빵은 저마다 베어 문다. 팔이 안 닿게 떨어져 쥐었거나 더 센 손이 당기고 있으면 입으로 못 가져온다', () => {
  // [1이 먹은 만큼, 2가 먹은 만큼, 남은 만큼]. x 둘째가 선 데, s2 둘째의 힘, act 쥔 뒤에 둘째가 하는 것
  const run = ({ x = 0.5, s2 = 12, act = [rest(200)], first = [gulp({ hand: 0, like: '빵' })] } = {}) => {
    const w = world([man(1, [-0.4, 0, 0]), man(2, [0.5, 0, 0], { strong: s2 })], [{ kind: '빵', at: { p: [0, 0, 0] } }], { 1: [[grip([0, 0, 0], '빵'), rest(12), ...first, rest(200)]], 2: [[rest(3), grip([-0.4, 0.93, 0.3], '빵'), ...(x === 0.5 ? [] : [go([x, 0, 0])]), rest(x === 0.5 ? 9 : 1), ...act, rest(200)]] });
    w.run(130);
    const n = (k) => Math.round(100 * w.T.all().reduce((n, o) => n + (o.kind === '빵' && o.at.gut === w.k(k) ? o.n : 0), 0)) / 100,
      left = w.show('빵').filter((r) => r[1].hand);
    return [n(1), n(2), left[0]?.[1].hand ?? null];
  };
  const [a, b, h] = run();
  ok.ok(a > 0.1 && b === 0, `${a} ${b} ${h}`);
  /* 둘이 함께 먹으면 똑같이 준다 */ const [c, d] = run({ act: [gulp({ hand: 0, like: '빵' })] });
  ok.ok(c > 0.1 && Math.abs(c - d) < 0.05, `${c} ${d}`);
  /* 짝: 두 팔 끝에서 쥐고 있으면 못 먹는다 */ same(run({ x: 1.7 }), [0, 0, [1, 2]]);
  /* 짝: 센 손이 당기면 못 먹고 뺏긴다. 아이가 당기면 먹는다 */ const T = Array.from({ length: 60 }, () => tug());
  same(run({ s2: 24, act: T }).slice(0, 2), [0, 0]);
  ok.ok(run({ s2: 3, act: T })[0] > 0.1);
});
test('잠든 사람의 손은 풀려 여린 사람도 가져간다. 깬 사람은 버틴다', () => {
  const run = (sleepy) => {
    const w = world([man(1, [-0.4, 0, 0], { strong: 5 }), man(2, [0.5, 0, 0], { at: { pose: 'lie' }, body: { hunger: 10, thirst: 10, tired: 60, sleepy, gut: 0 } })], [{ kind: '빵', at: { p: [0.4, 0, 0.2] } }], { 1: [[rest(3000)]], 2: [[grip([0.4, 0, 0.2], '빵'), rest(9000)]] });
    w.run(10);
    const p = w.T.at(w.T.held(w.k(2))[0].k, 0).p;
    w.run(200);
    const down = !w.T.held(w.k(2)).length;
    w.bench.minds.get(w.k(1)).load({ key: 1, n: 0, plans: [[grip(down ? w.show('빵')[0][1].p : p, '빵'), tug(), rest(20)]] });
    w.own.bodies.do.begin(w.k(1), null);
    w.run(8);
    return [down, w.show('빵')[0][1].hand];
  };
  same(run(95), [true, [1]]);
  same(run(0), [false, [1, 2]]);
});
test('입은 옷 위에 또 걸치면 앞의 것도 몸에 남는다. 걸친 것은 손으로 벗는다', () => {
  const w = world(
    [man(1, [0, 0, 0])],
    [
      { kind: '저고리', n: 2, at: { p: [0.4, 0, 0] } },
      { kind: '빵', at: { p: [-0.4, 0, 0] } },
    ],
    { 1: [[grip([0.4, 0, 0], '저고리'), wear(), grip([0.4, 0, 0], '저고리'), wear(), { act: { do: 'join', how: 'grip', what: { worn: 0 }, n: 1 } }, rest(5), grip([-0.4, 0, 0], '빵'), wear(1)]] },
  );
  const till = (f) => {
    for (let i = 0; i < 60 && !f(); i++) w.run(1);
  };
  till(() => w.T.worn(w.k(1)).length === 2);
  same(
    w.show('저고리').map((x) => x[1]),
    [{ worn: 1 }, { worn: 1 }],
  );
  till(() => w.T.worn(w.k(1)).length === 1);
  same(
    w
      .show('저고리')
      .map((x) => Object.keys(x[1])[0])
      .sort(),
    ['hand', 'worn'],
  );
  w.run(30);
  /* 뻣뻣하고 작은 것은 어깨에 걸리지 않는다 */ same(w.show('빵')[0][1], { hand: [1] });
});
test('짐은 등에 지면 손이 남는다. 사람도 업힌다. 힘이 모자라면 안 업힌다. 내려놓으면 바닥에 눕는다', () => {
  const run = (strong) => {
    const w = world([man(1, [0, 0, 0], { strong }), man(2, [0.5, 0, 0], { at: { pose: 'lie' } })], [], { 1: [[rest(3), carry({ p: [0.5, 0, 0], face: 2 }), go([0, 0, 3]), { act: { do: 'join', how: 'lay', what: { back: 0 }, to: { p: [0.5, 0, 3.2] } } }]], 2: [[rest(500)]] });
    w.run(10);
    const up = w.T.of(w.k(2)).at.back !== undefined;
    w.run(20);
    return [up, w.at(2).map((v) => Math.round(v * 10) / 10), w.T.pose(w.k(2)), w.log[2].some((v) => v.felt?.some((f) => f.what === 'touch'))];
  };
  same(run(12), [true, [0.5, 0, 3.2], 'lie', true]);
  same(run(8)[0], false);
  /* 손이 안 닿는 데 누운 사람은 업히지 않는다 */ const far = world([man(1, [0, 0, 0]), man(2, [2, 0, 0], { at: { pose: 'lie' } })], [], { 1: [[rest(3), carry({ p: [2, 0, 0], face: 2 })]], 2: [[rest(500)]] });
  far.run(8);
  same(far.T.of(far.k(2)).at.back === undefined, true);
  const v = world(
    [man(1, [0, 0, 0])],
    [
      { kind: '자루', at: { p: [0.4, 0, 0] } },
      { kind: '빵', at: { p: [-0.4, 0, 0] } },
    ],
    { 1: [[grip([0.4, 0, 0], '자루'), carry({ hand: 0 }), grip([-0.4, 0, 0], '빵')]] },
  );
  v.run(10);
  same([v.show('자루')[0][1], v.show('빵')[0][1]], [{ back: 1 }, { hand: [1] }]);
});
test('손을 얹으면 그 사람이 살로 느끼고 누구인지 본다. 손이 안 닿으면 아무 일도 없다', () => {
  for (const [x, felt] of [
    [0.7, true],
    [3, false],
  ]) {
    const w = world([man(1, [0, 0, 0]), man(2, [x, 0, 0])], [], { 1: [[rest(2), touch(2, [x, 0, 0])]] });
    w.run(6);
    ok.equal(
      w.log[2].some((v) => v.felt?.some((f) => f.what === 'touch') && v.happened.some((h) => h.touch && h.to.hand === 'me' && h.who.face === 1)),
      felt,
    );
    ok.equal(
      w.did(1).some((d) => d.act.what?.self && d.no),
      !felt,
    );
  }
});
test('소리는 멀수록 벽이 겹칠수록 여리다. 여리면 말뜻은 모르고, 자는 사람은 큰 소리만 듣는다', () => {
  const heard = ({ z = 2, wall = 0, loud = 0.3, asleep = 0 }) => {
    const w = world(
      [man(1, [0, 0, 0]), man(2, [0, 0, z])],
      Array.from({ length: wall }, (_, i) => ({ kind: '벽', at: { p: [0, 0, 0.5 + 0.4 * i] } })),
      { 1: [{ acts: [rest(50)], say: { to: { p: [0, 0, z], face: 2 }, loud, c: { s: 'hunger', w: 'i' } } }] },
    );
    /* 안 졸린 이는 재워도 곧 깬다 */ if (asleep) w.own.bodies.do.need(w.k(2), { sleepy: 50 }), w.own.bodies.do.sleep(w.k(2), 36000);
    w.run(8);
    return (w.log[2] ?? []).flatMap((v) => v.heard ?? []).filter((h) => h.voice === 1)[0];
  };
  ok.equal(heard({}).to, 'me');
  ok.equal(heard({}).c.s, 'hunger');
  const L = [0, 1, 2].map((wall) => heard({ wall, loud: 1 }));
  ok.ok(L[0].loud > L[1].loud && L[1].loud > L[2].loud);
  /* 바깥에 홀로 선 벽은 위와 옆으로 돌아온 소리만 들린다 */ ok.ok(L[1].loud / L[0].loud < 0.4, JSON.stringify(L));
  /* 여린 소리는 누구 목소리인지만 */ const far = heard({ z: 7, loud: 0.06 });
  ok.ok(far && far.voice === 1 && far.c === undefined);
  ok.equal(heard({ asleep: 1, loud: 0.1 }), undefined);
  ok.ok(heard({ asleep: 1, loud: 1 }).c);
});
test('설계 6: 1m와 1.5m에서 와 함께 업으면 둘이 맞들고, 늦게 온 사람은 못 업는다. 걷는 사람도 따라가 붙잡는다. 차례를 뒤섞어도 결과가 하나다', () => {
  const orders = [
    [0, 1, 2],
    [2, 1, 0],
    [1, 2, 0],
  ];
  const both = (order, x) => {
    const L = [man(1, [-1, 0, 0.3]), man(2, [0, 0, 0], { at: { pose: 'lie' } }), man(3, [x, 0, 0.3])],
      w = world(
        order.map((i) => L[i]),
        [],
        { 1: [[go([-0.45, 0, 0.3]), carry({ p: [0, 0, 0], face: 2 }), rest(50)]], 2: [[rest(500)]], 3: [[go([0.45, 0, 0.3]), carry({ p: [0, 0, 0], face: 2 }), rest(50)]] },
      );
    w.run(20);
    const at = w.T.of(w.k(2)).at;
    return at.back === undefined ? (at.hand ?? []).map((k) => w.own.bodies.read.of(k).key).sort() : w.own.bodies.read.of(at.back).key;
  };
  /* 4m에서 온 사람은 늦는다. 같은 초에 똑같이 가까이 닿으면 누구의 등도 아니라 둘이 맞든다 */ same(
    orders.map((o) => both(o, 4)),
    [1, 1, 1],
  );
  same(
    orders.map((o) => both(o, 1.5)),
    [
      [1, 3],
      [1, 3],
      [1, 3],
    ],
  );
  const chase = (order, pace) => {
    const L = [man(1, [-2, 0, 0]), man(2, [0, 0, 0])],
      hold = { act: { do: 'join', how: 'lay', what: { self: 1 }, to: { hand: { p: [0, 0, 0], face: 2 } } }, for: 5, feet: { after: { p: [0, 0, 0], face: 2 }, pace, gap: 0.5 } },
      w = world(
        order.map((i) => L[i]),
        [],
        { 1: [[rest(1), hold]], 2: [[rest(1), go([6, 0, 0])]] },
      );
    w.run(16);
    return w.log[2].some((v) => v.felt?.some((f) => f.what === 'touch'));
  };
  same([chase([0, 1], 0.9), chase([1, 0], 0.9), chase([0, 1], 0.3)], [true, true, false]);
});
test('쉬었다가 뻗은 손도 빈손이면 빈손인 줄 안다. 첫 몸짓일 때와 같고, 정말 있으면 쥐고 그다음까지 간다', () => {
  const go = (lead, p) => {
    const w = world([man(1, [-0.4, 0, 0])], BREAD, { 1: [[...lead, grip(p, '빵'), rest(3)]] });
    w.run(8);
    return w.did(1).map((d) => [d.do, !!d.no, d.got.reduce((s, g) => s + g.n, 0)]);
  };
  const none = [-1, 0, 0.4],
    first = go([], none);
  same(first[0], ['join', true, 0]);
  /* 쉰 뒤에도, 거듭 쉰 뒤에도 같다 */ for (const lead of [[rest(1)], [rest(1), rest(2)]]) same(go(lead, none)[lead.length], first[0]);
  same(go([rest(1)], [0, 0, 0]).slice(0, 3), [['rest', false, 0], ['join', false, 1], ['rest', false, 0]]);
});
