// 물. 비가 내려 흐르고 고이고 새고, 젖고 마르고, 띄우고 떠내려가고, 숨을 막는다
import test from 'node:test';
import ok from 'node:assert/strict';
import { go, grip, lay, rest, man, drop, gulp, pose, mats } from './kit.js';
import { scene, ground, cell } from './kit4.js';
import { more as tools } from './tools.js';
import { live, yard } from './yard.js';
const post = { 말뚝: { mat: '나무', parts: [{ block: [0, 1.1, 0], h: [0.05, 1.1, 0.05] }] } },
  hut = (kind, y = 2.2) => [{ kind, at: { p: [0, y, 0] } }, ...[-1.4, 1.4].flatMap((x) => [-1.4, 1.4].map((z) => ({ kind: '말뚝', at: { p: [x, 0, z] } })))],
  depth = (w, x, z) => w.own.ground.read.water(x, z);
test('비는 낮은 데로 흘러 고이고, 온 것과 스민 것과 마른 것과 나간 것을 다 더하면 0이다', () => {
  const w = scene([], { sky: '비', ground: ground((x, z) => 40 - (Math.abs(x) < 1.6 && Math.abs(z) < 1.6 ? 30 : 0)) });
  w.run(3600);
  ok.ok(depth(w, 0, 0) > 0.0145, String(depth(w, 0, 0)));
  ok.ok(depth(w, 5, 5) < 0.006);
  ok.ok(w.even() < 1e-6);
  const dry = scene([], { sky: '맑음', ground: ground((x, z) => (Math.abs(x) < 1.6 && Math.abs(z) < 1.6 ? 10 : 40)) });
  dry.run(3600);
  ok.equal(depth(dry, 0, 0), 0);
});
test('지붕 밑은 마르고 처마 끝에 물이 떨어진다. 눕힌 짚은 새고, 새는 데 받친 그릇에 물이 찬다', () => {
  const run = (kind, x = []) => {
    const w = scene([...hut(kind), ...x], { sky: '비', more: { kinds: post }, ground: ground((x, z) => (Math.abs(x) < 1.2 && Math.abs(z) < 1.2 ? 15 : 0)) });
    /* 짚은 제가 다 젖은 뒤에 샌다: 10cm 짚이 비 13mm 를 먹고, 한 시간에 12mm 가 온다 */ w.run(5400);
    return w;
  };
  const wood = run('판'),
    straw = run('지붕'),
    pan = run('지붕', [{ kind: '양동이', at: { p: [0, 0.15, 0] } }]);
  ok.ok(depth(wood, 0.25, 0.75) < 1e-6);
  const to = wood.bench.from.rain.map().to;
  ok.equal(to[cell(0.25, 0.75)], cell(0.75, 1.75), '덮인 데의 비는 가까운 처마 밑으로 간다');
  ok.equal(to[cell(5, 5)], -1);
  ok.ok(straw.own.ground.read.damp(cell(0.1, 0.1)) > wood.own.ground.read.damp(cell(0.1, 0.1)));
  ok.ok(pan.find('물')?.n > 1, String(pan.find('물')?.n));
  ok.equal(run('판', [{ kind: '양동이', at: { p: [0, 0.15, 0] } }]).find('물'), undefined);
  ok.ok(pan.even() < 1e-6);
});
test('한데 놓은 옷은 비에 젖고 볕에 마른다. 지붕 밑의 것은 젖지 않는다', () => {
  const wet = (sky, first, x) => {
    const w = scene(first, { sky, ground: ground((x, z) => (Math.abs(x) < 1.2 && Math.abs(z) < 1.2 ? 15 : 0)), more: { kinds: post, top: { first: x ?? [] } } });
    w.run(3 * 3600);
    return w.find('옷').s.wet ?? 0;
  };
  ok.ok(wet('비', [{ kind: '옷', at: { p: [0, 0.15, 0] } }]) > 0.9);
  /* 비 오는 날의 축축한 공기에서는 지붕 밑의 옷에도 이슬이 조금 앉는다 */ ok.ok(wet('비', [{ kind: '옷', at: { p: [0, 0.15, 0] } }, ...hut('판', 2.2)]) < 0.01);
  ok.ok(wet('맑음', [{ kind: '옷', at: { p: [0, 0.15, 0] } }], [{ s: { wet: 1 } }]) < 0.95);
});
const LAKE = ground((x) => (x > 0 ? -200 : 0), (x) => (x > 0 ? 180 : 0));
test('13-4 물 담긴 양동이를 집다 그만두어도, 물 뜨다 그만두어도 물은 하나도 사라지지 않는다', () => {
  const first = [{ kind: '양동이', at: { p: [-1, 0, 0] } }, { kind: '물', n: 8, at: { in: 0 } }],
    run = (sec, plan) => {
      const w = scene(first, { people: [man(1, [-0.6, 0, 0.3], { dir: [1, 0] })], plans: { 1: [plan] }, ground: LAKE });
      w.run(sec);
      ok.ok(w.even() < 1e-6);
      return w;
    };
  for (const s of [1, 2, 3]) {
    const w = run(s, [grip([-1, 0, 0], '양동이'), rest(1), drop(0), rest(50)]);
    ok.ok(Math.abs(w.T.all().filter((o) => o.kind === '물').reduce((n, o) => n + o.n, 0) - 8) < 1e-9);
  }
  /* 물가에서 뜨다 그만둔다. 뜬 만큼은 그릇에 있고, 두 배 오래 뜨면 두 배다 */ const cup = [{ kind: '양동이', at: { p: [-0.9, 0, 0] } }],
    dip = (sec) => scene(cup, { people: [man(1, [-0.5, 0, 0.2], { dir: [1, 0] })], plans: { 1: [[grip([-0.9, 0, 0], '양동이'), { act: { do: 'join', how: 'lay', what: { p: [0.25, -0.2, 0.25], like: '물' }, to: { in: { hand: 0 } } }, for: sec }, rest(50)]] }, ground: LAKE }),
    w = dip(2),
    half = dip(1);
  w.run(6);
  half.run(6);
  ok.ok(Math.abs(w.find('물').n - 2 * half.find('물').n) < 0.01 && w.T.room(w.find('양동이').k) > 1, String([w.find('물')?.n, half.find('물')?.n]));
  ok.deepEqual(w.show('물')[0][1], { in: '양동이' });
  ok.ok(w.even() < 1e-6);
});
test('든 그릇의 물을 불에 부으면 꺼지고, 곁의 땅에 부으면 안 꺼진다. 부은 물은 김과 땅의 물이 된다', () => {
  const run = (x) => {
    const w = scene([{ kind: '가지', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [-1, 0, 0.3] } }, { kind: '물', n: 5, at: { in: 1 } }], {
      light: [['가지', 0]],
      people: [man(1, [-0.8, 0, 0], { dir: [1, 0] })],
      plans: { 1: [[grip([-1, 0, 0.3], '양동이'), { act: { do: 'join', how: 'lay', what: { hand: 0, in: '물' }, n: 4, to: { p: [x, 0.1, 0] } } }, rest(50)]] },
    });
    w.run(20);
    ok.ok(w.even() < 1e-6);
    return w;
  };
  const a = run(-0.1),
    b = run(-0.75);
  ok.equal(a.fires().length, 0);
  ok.equal(b.fires().length, 1);
  ok.ok(Math.abs(a.find('물').n - 1) < 0.01);
  ok.ok(depth(b, -0.75, 0.1) + depth(b, -0.75, -0.1) > 0.005);
});
test('쥔 물은 손에서 새고, 엮은 바구니의 물도 샌다. 그릇의 물은 그대로다', () => {
  const left = (kind) => {
    const w = scene([{ kind, at: { p: [0, 0, 0] } }, { kind: '물', n: 3, at: { in: 0 } }], {});
    w.run(180);
    ok.ok(w.even() < 1e-6);
    return w.find('물')?.n ?? 0;
  };
  ok.ok(left('바구니') < 0.8);
  /* 그릇의 입으로 마르는 것뿐이다 */ ok.ok(left('양동이') > 2.999);
  const w = scene([{ kind: '양동이', at: { p: [0, 0, 0.4] } }, { kind: '물', n: 3, at: { in: 0 } }], { people: [man(1, [0, 0, 0])], plans: { 1: [[grip([0, 0, 0.4], '물', 0.4), rest(200)]] } });
  w.run(5);
  ok.ok(w.show('물').some(([n, a]) => a.hand && n > 0.3));
  w.run(120);
  ok.ok(!w.show('물').some(([, a]) => a.hand));
  ok.ok(w.even() < 1e-6);
});
const RIVER = { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: 32 }, (_, j) => [j * 32 + 18, 8]) }] },
  bed = (x, z) => (x > 1 && x < 5 ? -150 : 0),
  STREAM = { ground: { stream: { q: 3, slope: 0.0004, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } },
  brook = () => ground(bed, (x) => (x > 1 && x < 5 ? 130 : 0), RIVER);
test('뜨는 것은 물을 따라 떠내려가고, 가라앉는 것은 바닥에 있고, 물 밖의 것은 그대로다', () => {
  const w = scene([{ kind: '통나무', at: { p: [3, -0.3, -4] } }, { kind: '돌', at: { p: [3, -1.5, -4] } }, { kind: '양동이', at: { p: [-2, 0, 0] } }], { ground: brook(), more: STREAM });
  const v = w.own.ground.read.run(3, 0);
  ok.ok(v[1] > 0.2 && v[1] < 1.5, String(v));
  w.run(300);
  ok.equal(w.find('통나무'), undefined, '땅의 끝을 지나 떠났다');
  ok.ok(w.out()['물에 떠나감'] < -50);
  ok.deepEqual(w.show('돌')[0][1].p, [3, -1.5, -4]);
  ok.deepEqual(w.show('양동이')[0][1].p, [-2, 0, 0]);
  ok.ok(w.even() < 1e-5, String(w.even()));
});
test('물에 잠긴 떨기는 뿌리가 흙에 박힌 만큼 버틴다. 안 박힌 것은 떠내려가고, 산 것인지는 묻지 않는다', () => {
  /* 같은 떨기를 물 바닥에 얼마나 묻었나(cm)를 훑는다. 마른 나무로 된 것도 같다 */ const left = (deep, mat) => {
    const kinds = { 떨기: { mat, parts: [{ rod: [[0, -1, 0], [0, 0.6, 0]], r: 0.05 }] } },
      w = scene([{ kind: '떨기', at: { p: [3, -0.5 - deep / 100, -4] } }], { ground: brook(), more: { ...STREAM, kinds } });
    w.run(300);
    return w.find('떨기') ? Math.abs(w.show('떨기')[0][1].p[2] + 4) < 0.3 : false;
  };
  ok.deepEqual([0, 5, 30, 60].map((d) => left(d, '생나무')), [false, false, true, true]);
  ok.deepEqual([0, 60].map((d) => left(d, '나무')), [false, true]);
});
// 얕게 흐르는 물에 앉은 사람이 쥔 것. 바람을 버티는 손이 물도 버틴다
const wade = (kind, slope, strong) => {
  const w = scene([{ kind, at: { p: [0.5, 0.45, 0] } }], {
    people: [man(1, [0, 0, 0], { strong })],
    plans: { 1: [[grip([0.5, 0.45, 0], kind), go([2, 0, 0]), pose('sit'), rest(9000)]] },
    ground: ground((x) => (x > 1 && x < 5 ? -45 : 0), (x) => (x > 1 && x < 5 ? 40 : 0), RIVER),
    sky: { wind: 0 },
    more: { kinds: { 널: { mat: '나무', parts: [{ block: [0, 0, 0], h: [0.003, 0.45, 0.6] }], fill: 0.3 }, 막대: { mat: '나무', parts: [{ block: [0, 0, 0], h: [0.03, 0.45, 0.03] }] } }, ground: { stream: { ...STREAM.ground.stream, slope } } },
  });
  w.run(20);
  ok.ok(w.find(kind).at.hand, '쥐었다');
  w.run(280);
  return !w.find(kind)?.at.hand;
};
test('흐르는 물도 쥔 것을 채 간다. 빠를수록, 넓을수록, 손이 여릴수록 그렇다', () => {
  ok.deepEqual([wade('널', 0.0001, 2), wade('널', 0.004, 2), wade('막대', 0.004, 2), wade('널', 0.004, 14)], [false, true, false, false]);
});
test('땅의 끝을 넘은 것은 묶여 있었어도 떠나고, 밀려 넘어간 몸은 끝에 남는다. 세계는 그대로 간다', () => {
  const w = scene([2.75, 3, 3.25].map((x) => ({ kind: '토막', at: { p: [x, -0.35, -5] } })), { ground: brook(), more: { ground: { stream: { ...STREAM.ground.stream, slope: 0.004 } }, kinds: { 토막: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.12, 0.1, 0.3] }] } } } }),
    L = w.T.all().filter((o) => o.kind === '토막').sort((a, b) => a.at.p[0] - b.at.p[0]);
  for (let i = 1; i < 3; i++) w.bench.sub.submit([['joins.tie', { a: L[i - 1].k, pa: [0.12, 0.1, 0], b: L[i].k, pb: [-0.12, 0.1, 0], by: { fit: 1 }, firm: 1 }]], 0);
  w.run(600);
  ok.equal(w.T.all().filter((o) => o.kind === '토막').length, 0);
  const m = scene([], { people: [man(1, [0, 0, 0])], plans: { 1: [[rest(1e6)]] } }),
    k = m.k(1),
    out = m.own.ground.read.half + 0.4;
  m.bench.sub.submit([['things.move', k, 1, m.T.of(k).at, { p: [out, 0, 0] }]], 0);
  m.run(130);
  ok.ok(m.own.bodies.read.of(k).alive && m.at(1)[0] < m.own.ground.read.half, String(m.at(1)));
});
test('땅의 끝 너머로 던져진 몸도 떨어진 높이만큼 다친다. 끝에 그냥 서 있으면 안 다친다', () => {
  const flung = (x, h, v = 6) => {
    const w = scene([], { people: [man(1, [x, 0, 0])], plans: { 1: [[rest(1e6)]] } }),
      k = w.k(1),
      t = w.own.time.read.now(),
      p = [x, h, 0];
    w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { way: [p, p], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [v, 0, 0], w: [0, 0, 0] } }]], 0);
    w.run(30);
    const b = w.own.bodies.read.of(k);
    return { hurt: Object.values(b.wounds).reduce((a, v) => a + v, 0), out: w.at(1)[0] > w.own.ground.read.half, y: w.at(1)[1] };
  };
  const [far, edge, still] = [flung(0, 8), flung(7, 8), flung(7.9, 0, 0)];
  ok.ok(far.hurt > 50 && Math.abs(edge.hurt - far.hurt) < 0.3 * far.hurt && still.hurt < 1, JSON.stringify([far, edge, still]));
  ok.ok(![far, edge, still].some((o) => o.out || Math.abs(o.y) > 0.3));
});
test('기둥에 매인 채 뜬 통나무도 물에 밀려 돈다. 물이 빠를수록 물길과 나란해지고, 떠나가지는 않는다', () => {
  const moor = (slope) => {
    const S2 = Math.SQRT1_2,
      w = scene([{ kind: '기둥', at: { p: [1.2, 0, 0] } }, { kind: '통나무', at: { p: [2.8, -0.32, 0], q: [0, S2, 0, S2] } }, { kind: '끈', at: { p: [-1, 0, 0] } }], { ground: brook(), more: { ground: { stream: { ...STREAM.ground.stream, slope } }, kinds: { 기둥: { mat: '나무', parts: [{ rod: [[0, -2, 0], [0, 1.6, 0]], r: 0.06 }] }, 끈: tools.kinds.끈 }, truth: { 끈: { tie: 170 } } } }),
      [a, o, r] = ['기둥', '통나무', '끈'].map((k) => w.find(k)),
      /* 두 끝 가운데 기둥에 가까운 데 */ end = (z) => w.T.at(o.k, 0).p[0] + z,
      h = -0.2;
    w.bench.sub.submit([['things.move', r.k, 1, r.at, { hung: a.k, on: a.k, p: [0.06, h, 0] }], ['joins.tie', { a: a.k, pa: [0.06, h, 0], b: o.k, pb: [0, 0.1, end(1.42) < end(-1.42) ? 1.42 : -1.42], /* 헐겁게 한 번 감아 맨 것이다. 여러 번 감으면 비트는 힘도 버텨 느린 물에는 안 돈다(두 번: 0 · 0 · 865, 여섯 번: 0 · 0 · 0) */ by: { k: r.k, turns: 1, pull: 168 } }]], 0);
    w.run(300);
    const b = w.T.boxes(o.k, w.own.time.read.now())[0],
      long = [b.u, b.v, b.w][b.h.indexOf(Math.max(...b.h))];
    return Math.round(1000 * Math.abs(long[2]));
  };
  const L = [0.0001, 0.0004, 0.002].map(moor);
  ok.ok(L[1] > L[0] + 50 && L[2] > L[1] + 50, L.join());
});
test('떠 있는 것은 고인 물에서도 바람에 밀려간다. 물 위로 솟은 만큼 더 간다', () => {
  const block = (mat) => ({ mat, parts: [{ block: [0, 0.2, 0], h: [0.3, 0.2, 0.3] }] }),
    kinds = { 상자배: block('성긴나무'), 젖은토막: block('밴나무') },
    mats = { 성긴나무: { dens: 112, hard: 1e6 }, 밴나무: { dens: 896, hard: 1e6 } },
    POND = ground((x, z) => (Math.abs(x) < 7 && Math.abs(z) < 7 ? -150 : 0), (x, z) => (Math.abs(x) < 7 && Math.abs(z) < 7 ? 130 : 0)),
    far = (kind, wind) => {
      const w = scene([{ kind, at: { p: [-6, -0.4, 0] } }], { ground: POND, sky: { wind, to: [1, 0] }, more: { kinds, mats } });
      w.run(80);
      return w.T.at(w.find(kind).k, w.own.time.read.now()).p[0] + 6;
    },
    L = [0, 4, 9].map((v) => far('상자배', v));
  ok.ok(Math.abs(L[0]) < 0.05 && L[1] > 0.5 && L[2] > L[1] + 1, L.join());
  ok.ok(far('젖은토막', 9) < L[2] / 2, String(far('젖은토막', 9)));
});
test('깊은 물에 빠진 몸은 떠서 버티고, 헤엄쳐 나온다. 힘이 다한 몸은 가라앉아 숨진다', () => {
  const pit = (x, z) => x > 0 && x < 6 && Math.abs(z) < 5,
    POND = ground((x, z) => (pit(x, z) ? -250 : 0), (x, z) => (pit(x, z) ? 235 : 0)),
    run = (body, plan, sec) => {
      const w = scene([], { people: [man(1, [3, -0.5, 0], { body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0, ...body } })], plans: { 1: plan }, ground: POND });
      w.run(sec);
      return w;
    },
    out = [[rest(70), { act: { do: 'go', path: [[-1, 0, 0]], pace: 0.8 } }, { act: { do: 'pose', pose: 'stand' } }, rest(999)]];
  const a = run({}, [[rest(9999)]], 600);
  ok.equal(a.own.bodies.read.of(a.k(1)).alive, 1);
  ok.ok(a.at(1)[1] > -0.7, String(a.at(1)));
  /* 버티는 데 쓴 일만큼 태우고 지친다. 뭍에서 쉬는 몸은 그러지 않는다. 63kg이 십 분에 27kcal쯤 더 태운다 */ const need = (w) => w.own.bodies.read.of(w.k(1)).g,
    d = scene([], { people: [man(1, [3, 0, 0], { body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0 } })], plans: { 1: [[rest(9999)]] } });
  d.run(600);
  const more = d.fuel(1) - a.fuel(1);
  ok.ok(more > 20 && more < 35, String(more));
  ok.ok(need(a).tired > need(d).tired + 0.3, [need(a).tired, need(d).tired].join());
  const b = run({}, out, 120);
  ok.ok(b.at(1)[0] < 0 && b.at(1)[1] === 0, String(b.at(1)));
  const c = run({ tired: 99 }, [[rest(9999)]], 900);
  ok.equal(c.own.bodies.read.of(c.k(1)).alive, 0);
  ok.ok(c.at(1)[1] < -2);
});
test('떠서 버티는 데 드는 일은 몸과 짐의 무게와 부피에서 나온다. 돌을 지면 더 들고 많이 지면 가라앉고, 나무를 지면 덜 든다. 나이의 금에서 뚝 갈리지 않는다', () => {
  const run = (who, mat, h) => {
    const w = scene([], { people: [man(1, [3, -0.5, 0], { ...who, body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0 } })], plans: { 1: [[rest(9999)]] }, ground: ground((x, z) => (x > 0 && x < 6 && Math.abs(z) < 5 ? -250 : 0), (x, z) => (x > 0 && x < 6 && Math.abs(z) < 5 ? 235 : 0)), more: { kinds: { 짐: { mat: mat ?? '돌', parts: [{ block: [0, h ?? 0.1, 0], h: [h ?? 0.1, h ?? 0.1, h ?? 0.1] }] } } } });
    if (mat) w.bench.sub.submit([['things.gain', { kind: '짐', n: 1 }, { back: w.k(1) }, 'x']]);
    w.run(600);
    const b = w.own.bodies.read.of(w.k(1));
    return { y: w.at(1)[1], tired: b.g.tired - 20, alive: b.alive };
  };
  const bare = run({}),
    L = [0.03, 0.05, 0.06].map((h) => run({}, '돌', h).tired),
    W = [0.05, 0.07, 0.09].map((h) => run({}, '나무', h).tired);
  ok.ok(L[0] > bare.tired && L[1] > L[0] && L[2] > L[1], [bare.tired, ...L].join());
  ok.ok(W[0] < bare.tired && W[1] < W[0] && W[2] < W[1], [bare.tired, ...W].join());
  ok.ok(run({}, '돌', 0.12).y < -2);
  /* 앓아 힘이 없으면 같은 몸이 못 버틴다 */ ok.ok(bare.y > -0.7 && run({ strong: 2 }).y < -2);
  const [a, b, c, d] = [13.99, 14, 65, 65.01].map((age) => run({ age }).tired);
  ok.ok(Math.abs(a - b) < 0.02 && Math.abs(c - d) < 0.02, [a, b, c, d].join());
});
test('뜨기 · 담기 · 붓기는 한 법칙이다: 그릇에서 그릇으로, 바닥에 남을 만큼 적으면 마저 턴다. 물이 아닌 것은 땅에 더미로 남는다. 맨손은 느리고, 안 쥔 그릇은 못 붓는다', () => {
  const pour = (what, to, n) => ({ act: { do: 'join', how: 'lay', what, to, ...(n ? { n } : {}) } }),
    run = (acts, sec, first = []) => {
      const w = scene([{ kind: '양동이', at: { p: [-0.5, 0, 0.3] } }, { kind: '물', n: 5.004, at: { in: 0 } }, { kind: '솥', at: { p: [0.5, 0, 0.3] } }, ...first], { people: [man(1, [0, 0, 0])], plans: { 1: [[...acts, rest(500)]] } });
      w.run(sec);
      ok.ok(w.even() < 1e-6);
      return w;
    },
    into = (w, kind) => w.show('물').filter(([, a]) => a.in === kind).reduce((s, [n]) => s + n, 0),
    take = grip([-0.5, 0, 0.3], '양동이'),
    pot = { in: { p: [0.5, 0, 0.3], like: '솥' } };
  const a = run([take, pour({ hand: 0, in: '물' }, pot, 5)], 20);
  ok.deepEqual([into(a, '솥'), into(a, '양동이')], [5.004, 0]);
  /* 맨손으로 떠 나르면 열 초에 2kg쯤이다 */ const b = run([{ ...pour({ p: [-0.5, 0, 0.3], like: '물' }, pot), for: 10 }], 15);
  ok.ok(into(b, '솥') > 1 && into(b, '솥') < 3, `${into(b, '솥')}`);
  ok.equal(into(run([pour({ p: [-0.5, 0, 0.3], like: '물' }, { p: [0.3, 0, 0.4] })], 20), '양동이'), 5.004);
  const c = run([grip([0, 0, 0.6], '그릇'), pour({ hand: 0, in: '국' }, { p: [0.3, 0, 0.5] })], 20, [{ kind: '그릇', at: { p: [0, 0, 0.6] } }, { kind: '국', n: 0.3, at: { in: 3 } }]);
  ok.ok(c.show('국')[0][1].p, JSON.stringify(c.show('국')));
});
test('든 그릇을 기울이면 온전한 것도 하나씩 굴러 나와 거기 쌓인 것 위에 얹힌다. 덜 부으면 남고, 안 쥔 그릇에서는 안 나온다', () => {
  const run = ({ hold = 1, n, pile = 0 } = {}) => {
    const what = hold ? { hand: 0, in: '돌' } : { p: [-0.5, 0, 0.3], like: '돌' },
      w = scene([{ kind: '바구니', at: { p: [-0.5, 0, 0.3] } }, { kind: '돌', n: 2, at: { in: 0 } }, ...(pile ? [{ kind: '돌', at: { p: [0.4, 0, 0.5] } }] : [])], { people: [man(1, [0, 0, 0], { strong: 40 })], plans: { 1: [[...(hold ? [grip([-0.5, 0, 0.3], '바구니')] : []), { act: { do: 'join', how: 'lay', what, to: { p: [0.4, 0, 0.5] }, ...(n ? { n } : {}) } }, rest(500)]] }, /* 둘이 다 담기는 크기 */ more: { kinds: { 돌: { mat: '돌', parts: [{ block: [0, 0.06, 0], h: [0.07, 0.06, 0.07] }] } } } });
    w.run(60);
    ok.ok(w.even() < 1e-6);
    const L = w.T.all().filter((o) => o.kind === '돌'),
      out = L.filter((o) => o.at.p);
    return [out.reduce((s, o) => s + o.n, 0), L.filter((o) => o.at.in !== undefined).reduce((s, o) => s + o.n, 0), Math.max(0, ...out.map((o) => w.T.at(o.k, 0).p[1])) > 0.1];
  };
  ok.deepEqual(run(), [2, 0, false]);
  ok.deepEqual(run({ n: 1 }), [1, 1, false]);
  ok.deepEqual(run({ hold: 0 }), [0, 2, false]);
  ok.deepEqual(run({ n: 1, pile: 1 }), [2, 1, true]);
});
void go, lay, gulp;
// 물에 닿은 것은 남은 자리와 그동안 스미는 만큼 받고, 모자란 물은 바라는 만큼에 비례해 나눈다. 어디의 물이든 같다
const HERB = { 마른잎: { mat: '마른풀', parts: [{ block: [0, 0.01, 0], h: [0.05, 0.01, 0.05] }] } },
  POOL = (cm) => ground((x, z) => (cell(x, z) === cell(0.25, 0.25) ? -10 : 0), (x, z) => (cell(x, z) === cell(0.25, 0.25) ? cm : 0)),
  wets = (w, kind) => w.own.things.read.all().filter((o) => o.kind === kind).map((o) => o.s.wet ?? 0),
  held = (w, kind) => w.own.things.read.all().filter((o) => o.kind === kind).reduce((s, o) => s + (o.s.wet ?? 0) * w.own.things.read.sips(o.k), 0);
test('모자란 물은 닿은 것들이 저마다 받을 수 있는 만큼에 비례해 나눠 받는다. 담긴 물이든 고인 물이든 같고, 셈한 차례도 멀리 있는 것도 답을 가르지 않는다', () => {
  const pot = (kg, salt, sec = 1210) => {
      const w = scene([{ kind: '양동이', at: { p: [0, 0, 0] } }, { kind: '물', n: kg, at: { in: 0 } }, { kind: '마른잎', n: 2, at: { in: 0 } }, { kind: '마른잎', n: 6, at: { in: 0 }, marks: { cut: 1 } }], { more: { kinds: HERB }, salt });
      w.run(sec);
      ok.ok(w.even() < 1e-9, '무게');
      return [wets(w, '마른잎'), held(w, '마른잎'), w.find('물')?.n ?? 0];
    },
    /* 마른 잎은 떠서 밑으로만 먹는다 */ many = pot(3, undefined, 5410),
    few = pot(0.1);
  ok.ok(many[0].every((v) => v > 0.9), JSON.stringify(many));
  /* 짝: 물이 모자라면 둘 다 그만큼씩 덜 젖고, 있는 물은 다 먹는다 */ ok.ok(few[0].length === 2 && few[0][0] > 0 && Math.abs(few[0][0] - few[0][1]) < 0.01 && few[2] < 1e-3 && few[1] > 0.09, JSON.stringify(few));
  for (const salt of [7, 21]) ok.deepEqual(pot(0.1, salt)[0], few[0]);
  const pool = (cm, n) => {
      const w = scene([{ kind: '마른잎', n, at: { p: [0.25, -0.1, 0.25] } }, { kind: '옷', at: { p: [5, 0, 5] } }], { ground: POOL(cm), more: { kinds: HERB, top: { first: [{}, { s: { wet: 0.8 } }] } } });
      w.run(1210);
      ok.ok(w.even() < 1e-6, '무게');
      return [wets(w, '마른잎')[0], held(w, '마른잎'), w.find('옷').s.wet];
    },
    deep = pool(1, 1),
    thin = pool(1, 200);
  ok.ok(deep[0] > thin[0] + 0.1 && thin[1] > 1.5, JSON.stringify([deep, thin]));
  ok.equal(deep[2], thin[2], '멀리 있는 젖은 옷은 웅덩이의 물이 모자라든 남든 똑같이 마른다');
});
test('쏟은 물은 높은 낯부터 저마다 받을 만큼 받고 남은 것이 밑으로 간다. 마른 것 위에 쏟아도 물이 늘지 않고, 같은 초의 두 물은 번호를 바꿔도 같다', () => {
  const SHELF = { 시렁: { mat: '나무', parts: [{ block: [0, 1, 0], h: [0.3, 0.02, 0.3] }, { block: [0.28, 0.49, 0], h: [0.02, 0.49, 0.3] }, { block: [-0.28, 0.49, 0], h: [0.02, 0.49, 0.3] }] } },
    pour = (first, S, at, salt) => {
      const w = scene(first, { more: { kinds: { ...SHELF, ...HERB }, top: { first: S } }, ground: ground(() => 0), salt }),
        T = w.own.things,
        a = T.read.total() + w.own.ground.read.total();
      at.forEach(([p, n], i) => T.do.gain({ kind: '물', n }, { p }, 777 + ((salt ?? 0) * (i + 1)) % 5 + i * 10));
      w.bench.sub.placed(T.read.all().filter((o) => o.kind === '물').map((o) => o.k));
      w.run(2);
      ok.ok(Math.abs(T.read.total() + w.own.ground.read.total() - a - at.reduce((s, x) => s + x[1], 0)) < 1e-9, '무게');
      return w;
    },
    cloth = (n, first = [{ kind: '옷', at: { p: [0, 0, 0] } }], S) => held(pour(first, S ?? [], [[[0, 1.6, 0], n]]), '옷');
  /* 위의 시렁이 먼저 받고, 넘친 것은 시렁의 가장자리로 떨어진다. 짝: 시렁이 벌써 젖어 있으면 그만큼 더 떨어진다 */ const shelf = [{ kind: '시렁', at: { p: [0, 0, 0] } }, ...[0.35, -0.35].flatMap((x) => [0.2, -0.2, 0].map((z) => ({ kind: '옷', at: { p: [x, 0, z] } })))],
    mid = [{ kind: '시렁', at: { p: [0, 0, 0] } }, { kind: '옷', at: { p: [0, 0, 0] } }],
    [bare, under, full, core] = [cloth(0.3), cloth(0.3, shelf), cloth(0.3, shelf, [{ s: { wet: 1 } }]), cloth(0.3, mid, [{ s: { wet: 1 } }])];
  ok.ok(bare > 0.15 && under < 0.01 && full > 0.05 && core < 0.01, [bare, under, full, core].join());
  const two = (salt) => wets(pour([{ kind: '옷', at: { p: [0.4, 0, 0] } }, { kind: '옷', at: { p: [-0.4, 0, 0] } }, { kind: '시렁', at: { p: [0, 0, 0] } }], [], [[[0.15, 1.5, 0], 1.2], [[-0.15, 1.5, 0], 1.2]], salt), '옷').sort();
  const L = [1, 2, 3].map(two);
  ok.ok(Math.abs(L[0][0] - L[0][1]) < 1e-9 && L[0][0] > 0, JSON.stringify(L));
  for (const l of L) ok.deepEqual(l, L[0]);
  /* 그릇에 다 못 담을 만큼 부으면 담길 만큼 담기고 나머지는 땅으로 간다. 짝: 다 담길 만큼이면 다 담긴다 */ const fill = (n) => ((w) => w.T.in(w.find('양동이').k).reduce((s, o) => s + o.n, 0))(pour([{ kind: '양동이', at: { p: [0, 0, 0] } }], [], [[[0, 0.6, 0], n]])),
    L9 = ((w) => w.T.cave(w.find('양동이').k).L)(scene([{ kind: '양동이', at: { p: [0, 0, 0] } }], {}));
  ok.ok(Math.abs(fill(60) - L9) < 0.01 && fill(1) > 0.5 && fill(1) < 1.001, String([L9, fill(60), fill(1)]));
});
test('물이 빠진 것은 비에도, 담긴 물에도, 겉에 묻은 물에서도 도로 품는다. 껍질이 성하면 그만큼 더디다', () => {
  const back = ({ s, sky, pot, kind = '나물', hours = 0.4 }) => {
    const w = live(yard('brook', { bare: 1, sky, damp: 20, air: { day: 20, night: 20 }, first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind, at: pot ? { in: 0 } : { p: [2, 0, 0] }, s: { sere: 0.8, dead: 1, ...s } }, ...(pot ? [{ kind: '개울물', n: 4, at: { in: 0 } }] : [])] }), { plans: {} });
    w.run(hours * 3600);
    return w.all(kind)[0].s.sere ?? 0;
  };
  const [dry, rain, bath, film, skin, cut] = [{}, { sky: '비' }, { pot: 1 }, { s: { wet: 1 } }, { pot: 1, kind: '마', hours: 24, s: { dead: 0 } }, { pot: 1, kind: '마', hours: 24 }].map(back);
  ok.ok(dry > 0.75 && rain < dry - 0.05 && bath < dry - 0.3 && film < dry && skin > cut + 0.02, [dry, rain, bath, film, skin, cut].join());
});
test('비도 쏟은 물도 높은 것부터 만나 나뉜다. 하늘에서 온 물은 무엇이 놓여 있든 같고, 위의 것이 받은 만큼 밑의 것은 덜 받는다', () => {
  const RAIN = { rain: 10 },
    sheet = { 홑청: { mat: '천', parts: [{ block: [0, 0.01, 0], h: [0.4, 0.01, 0.4] }] } },
    rained = (first, o = {}) => {
      const w = scene(first, { sky: RAIN, more: { kinds: { ...sheet, ...HERB, ...o.kinds }, top: { first: o.S ?? [] } }, people: o.people, plans: { 1: [[rest(1e6)]] }, ground: ground(o.dip ?? (() => 0), o.water ?? (() => 0)) });
      w.run(o.sec ?? 1210);
      ok.ok(w.even() < 1e-6, '무게');
      return w;
    },
    came = (w) => w.bench.sub.outside()['하늘이 내림'] ?? 0,
    cloth = (w) => w.own.things.read.all().filter((o) => o.kind === '홑청').sort((a, b) => (a.at.p?.[1] ?? 0) - (b.at.p?.[1] ?? 0)).map((o) => (o.s.wet ?? 0) * w.own.things.read.sips(o.k)),
    spread = Array.from({ length: 24 }, (_, i) => ({ kind: '홑청', at: { p: [-5 + 2 * (i % 6), 0, -4 + 2 * Math.floor(i / 6)] } })),
    [bare, many] = [rained([]), rained(spread)];
  ok.ok(cloth(many).reduce((s, v) => s + v, 0) > 5 && Math.abs(came(many) - came(bare)) < 1e-6 * came(bare), String([came(bare), came(many)]));
  /* 포갠 셋은 닿은 데로 물을 나눠 고르게 젖는다. 하늘도 땅도 못 보는 가운데 것도 젖는다. 짝: 위의 둘이 벌써 젖어 있으면 셋 다 더 젖는다 */ const pile = [0, 1, 2].map((i) => ({ kind: '홑청', at: { p: [0, 0.02 * i, 0] } })),
    dry = cloth(rained(pile)),
    soaked = cloth(rained(pile, { S: [{}, { s: { wet: 1 } }, { s: { wet: 1 } }] }));
  /* 맨 밑의 것은 젖은 땅에서도 먹는다 */ ok.ok(dry[2] > 0.3 && dry[1] > 0.3 && dry[1] < Math.max(dry[0], dry[2]) && soaked.every((v, i) => v > dry[i] + 0.3), JSON.stringify([dry, soaked]));
  /* 겹쳐 입으면 겉의 것이 받는다: 네 벌이 네 곱을 받지 않는다 */ const worn = (n) => {
    const w = rained([], { people: [man(1, [0, 0, 0], { clad: Array.from({ length: n }, () => ({ kind: '옷' })) })], sec: 610 });
    /* 살이 나눠 받은 것까지 */ const R = w.own.things.read,
      k = w.k(1);
    return held(w, '옷') + (R.of(k).s.wet ?? 0) * R.sips(k);
  };
  ok.ok(worn(1) > 0.05 && worn(4) < 1.6 * worn(1), String([worn(1), worn(4)]));
  /* 고인 물에 선 몸도 비를 맞고, 트인 바구니에 담긴 것도 맞는다 */ const stand = (dip) => ((w) => w.own.things.read.of(w.k(1)).s.wet ?? 0)(rained([], { people: [man(1, [0.25, dip ? -0.1 : 0, 0.25])], sec: 1210, dip: (x, z) => (dip && cell(x, z) === cell(0.25, 0.25) ? -10 : 0), water: (x, z) => (dip && cell(x, z) === cell(0.25, 0.25) ? 2 : 0) }));
  ok.ok(stand(1) >= stand(0) - 0.05 && stand(0) > 0.1, String([stand(1), stand(0)]));
  ok.ok(held(rained([{ kind: '바구니', at: { p: [0, 0, 0] } }, { kind: '마른잎', at: { in: 0 } }]), '마른잎') > 0.01);
  /* 달군 돌은 비에 식는다 */ const stone = (sky) => ((w) => (w.run(1210), w.find('돌').s.heat))(scene([{ kind: '돌', at: { p: [0, 0, 0] } }], { sky, more: { top: { first: [{ s: { heat: 500 } }] } }, ground: ground() }));
  ok.ok(stone(RAIN) < stone({}) - 10, String([stone(RAIN), stone({})]));
});
test('물에 잠긴 것은 겉 1㎡ 마다 같은 물을 먹는다. 굵으면 그만큼 늦게 차고, 네 곱절 기다려야 두 곱절 먹는다. 천은 곧 차고, 틈이 없는 돌은 안 먹는다', () => {
  const deep = (v) => (x, z) => (Math.abs(x) < 3 && Math.abs(z) < 3 ? v : 0),
    PIT = ground(deep(-120), deep(100));
  /* 가라앉도록 무겁게 하고, 떠오르지 않게 돌로 누른다 */ const soaked = (th, mins, mat = '나무', cut = {}) => {
    const w = scene([{ kind: '널', at: { p: [0, -1.2, 0] } }, { kind: '돌', at: { p: [0, 2 * th - 1.2, 0] } }], { ground: PIT, more: { mats: { [mat]: { ...mats[mat], dens: 1100, ...cut } }, kinds: { 널: { mat, parts: [{ block: [0, th, 0], h: [0.2, th, 0.2] }] } } } }),
      o = w.find('널');
    return mins.map((m, i) => (w.run(60 * (m - (mins[i - 1] ?? 0))), ((w.T.of(o.k).s.wet ?? 0) * w.T.sips(o.k)) / w.T.form(o.k).skin));
  };
  const [thin, mid, thick] = [0.0005, 0.01, 0.1].map((th) => soaked(th, [10, 40, 240]));
  ok.ok(Math.abs(thin[0] / thick[0] - 1) < 0.02 && Math.abs(mid[1] / thick[1] - 1) < 0.02 && thick[0] > 0.02, JSON.stringify([thin, mid, thick]));
  ok.ok(Math.abs(thick[1] / thick[0] - 2) < 0.02, String(thick));
  /* 얇은 것은 먼저 차서 더 못 먹는다 */ ok.ok(thin[2] < 0.7 * thick[2], JSON.stringify([thin, thick]));
  /* 짝: 두 곱절 빨리 빨아들이는 나무는 두 곱절 먹는다 */ ok.ok(Math.abs(soaked(0.1, [10], '나무', { wick: 2 * mats.나무.wick })[0] / thick[0] - 2) < 0.02);
  const cloth = soaked(0.01, [2, 10], '천');
  ok.ok(cloth[0] > 0.9 * cloth[1] && cloth[1] > thick[2], String(cloth));
  ok.equal(soaked(0.01, [10], '돌')[0], 0);
});
test('아주 적은 물도 무거운 것에 든다. 땅에서 뜬 만큼 벽이 무거워지고 가벼운 것에서도 같다. 도로 다 빼면 젖은 적 없는 것과 같다', () => {
  const kinds = { 벽: { mat: '나무', parts: [{ block: [0, 1, 0], h: [0.1, 1, 0.2] }] }, 쪽: { mat: '나무', parts: [{ block: [0, 0.01, 0], h: [0.1, 0.01, 0.2] }] } };
  const sip = (kind, n) => {
    const w = scene([{ kind, at: { p: [0.1, 0, 0.1] } }], { more: { kinds }, ground: ground(undefined, (x, z) => (x > 6 && z > 6 ? 10 : 0)) }),
      k = w.find(kind).k,
      full = w.T.sips(k),
      wet = () => (w.T.of(k).s.wet ?? 0) * full,
      move = (kg) => w.bench.sub.submit([['things.turn', k, { wet: kg / full }], ['ground.pour', cell(7.1, 7.1), -kg]]);
    for (let i = 0; i < 100; i++) move(n);
    const got = wet();
    /* 든 만큼을 셋에 나눠 도로 뺀다 */ for (const f of [0.1, 0.2, 0.7]) move(-100 * n * f);
    return { full, got, even: w.even(), left: w.T.of(k).s.wet };
  };
  /* 한 번에 0.01mg. 벽이 머금을 수 있는 물의 백억분의 몇이다 */ const [wall, chip, much] = [sip('벽', 1e-8), sip('쪽', 1e-8), sip('벽', 1e-3)];
  ok.ok(wall.full > 50 * chip.full);
  for (const [x, n] of [[wall, 1e-6], [chip, 1e-6], [much, 0.1]]) {
    ok.ok(Math.abs(x.got / n - 1) < 1e-6 && x.even < 1e-9, JSON.stringify([wall, chip, much]));
    ok.equal(x.left, undefined);
  }
});
