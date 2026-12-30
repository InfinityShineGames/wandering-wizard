// 잠긴 몫은 하나다. 땅에 고인 물이든 그릇의 물이든, 무엇이 읽든 같다. 까닭(물의 양 · 물의 무게 · 잠긴 것의 무게와 모양)을 하나씩 바꿔 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, mats, rest, tub } from './kit.js';
import { scene, ground } from './kit4.js';
import { load } from '../0-land/load.js';
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x });
const more = {
  kinds: { 통: { mat: '나무', holds: 200, opens: 1, parts: tub([0.3, 0.2, 0.3], 0.01) }, 돌: box('돌', [0.05, 0.05, 0.05]), 토막: box('나무', [0.05, 0.05, 0.05]), 무른것: box('무른', [0.05, 0.05, 0.05]), 짠물: { mat: '짠물', flows: 1 }, 물둘: { mat: '물', flows: 1 }, 옷: box('천', [0.2, 0.02, 0.15]) },
  mats: { 돌: { dens: 2500, hard: 1e9 }, 무른: { dens: 1100, hard: 1e6 }, 짠물: { dens: 1200, hard: 200, of: { 물: 0.8, 광물: 0.2 } } },
};
// 통에 물 kg 을 붓고 하나를 담근다 · 땅의 웅덩이 cm 에 둔다
const inPot = (kind, kg, { water = '물', of = [], salt, sec = 0 } = {}) => {
  const w = scene([{ kind: '통', at: { p: [0, 0, 0] } }, ...(kg ? [{ kind: water, n: kg, at: { in: 0 } }] : []), ...of, { kind, at: { in: 0 } }], { more, salt });
  if (sec) w.run(sec);
  return w;
};
const part = (w, kind) => w.bench.from.bath(w.find(kind).k)?.part ?? 0;
const rises = (L) => L.forEach((v, i) => ok.ok(!i || v > L[i - 1], String(L)));
test('물이 많을수록 더 잠기고, 다 잠긴 뒤에는 그대로다. 물이 없으면 안 잠긴다', () => {
  const L = [0, 3, 10, 20].map((kg) => part(inPot('돌', kg), '돌'));
  rises(L);
  ok.ok(L[0] === 0 && L[3] < 1 && part(inPot('돌', 60), '돌') === 1, String(L));
});
/* 웅덩이의 깊이는 1cm 눈금이라 그만큼은 다르다 */ test('그릇의 물에서나 웅덩이에서나 물낯이 같으면 같은 만큼 잠긴다', () => {
  const pot = inPot('돌', 20),
    [x] = pot.bench.from.sunk(pot.find('돌').k),
    deep = x.part * 0.1,
    pond = scene([{ kind: '돌', at: { p: [0, -1, 0] } }], { more, ground: ground(() => -100, () => Math.round(100 * deep)) }),
    [y] = pond.bench.from.sunk(pond.find('돌').k);
  ok.ok(Math.abs(x.part - y.part) < 0.05 && Math.abs(x.m3 / x.part - y.m3 / y.part) < 1e-9 && Math.abs(x.A / x.part - y.A / y.part) < 1e-9 && x.dens === y.dens, JSON.stringify([x, y]));
  ok.ok(x.of.length === 1 && x.in === pot.find('통').k && y.c0 >= 0);
});
test('물보다 가벼운 것은 제 무게만큼의 물을 밀어낼 때까지만 잠긴다. 무거운 물에서는 더 높이 뜨고, 물보다 조금 무거운 것도 거기서는 뜬다', () => {
  const at = (kind, water) => part(inPot(kind, 60, { water }), kind);
  ok.ok(Math.abs(at('토막', '물') - 0.56) < 0.01 && Math.abs(at('토막', '짠물') - 560 / 1200) < 0.01);
  ok.ok(at('무른것', '물') === 1 && Math.abs(at('무른것', '짠물') - 1100 / 1200) < 0.01 && at('돌', '짠물') === 1);
});
test('한 통의 두 물은 함께 줄고, 어느 것이 먼저 생겼나는 답을 가르지 않는다', () => {
  const run = (salt) => {
    const w = inPot('옷', 3, { of: [{ kind: '물둘', n: 1, at: { in: 0 } }], salt, sec: 610 });
    return [w.find('물').n, w.find('물둘').n].map((x) => Math.round(x * 1e6) / 1e6);
  };
  const [a, b] = run();
  ok.ok(a < 2.9 && b < 0.97 && Math.abs(a / 3 - b) < 0.02, String([a, b]));
  for (const s of [7, 21]) ok.deepEqual(run(s), [a, b]);
});
test('떠 있던 것은 받치던 물이 준 만큼 내려앉고, 물이 다 빠지면 바닥에 있다. 얇든 두껍든 같다', () => {
  for (const th of [0.02, 0.05, 0.2]) {
    const w = scene([{ kind: '널쪽', at: { p: [0, -0.5, 0] } }], { ground: ground(() => -100, () => 80), more: { kinds: { 널쪽: { mat: '나무', parts: [{ block: [0, th / 2, 0], h: [0.2, th / 2, 0.2] }] } } } }),
      at = () => w.T.at(w.find('널쪽').k, w.own.time.read.now()).p[1],
      top = () => w.own.ground.read.level(0, 0);
    w.run(600);
    /* 나무는 0.56만큼 잠긴다. 앞의 한 분에 물이 5cm 준다 */ ok.ok(Math.abs(at() + 0.56 * th - top()) < 0.06, [th, at(), top()].join());
    w.run(5 * 3600);
    ok.ok(at() < -0.96, [th, at()].join());
  }
});
test('물가에 걸친 것은 물에 든 만큼 잠긴다. 밀어 넣을수록 이어져 는다', () => {
  const more = { kinds: { 긴널: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [1.5, 0.03, 0.15] }] } } },
    part = (x) => ((w) => w.bench.from.bath(w.find('긴널').k)?.part ?? 0)(scene([{ kind: '긴널', at: { p: [x, 0, 0] } }], { ground: ground(() => 0, (a) => (a > 0 ? 30 : 0)), more }));
  /* 물낯은 반 미터마다 본다 */ for (const x of [-1.6, -1, -0.5, -0.01, 0.01, 0.5, 1, 1.6]) ok.ok(Math.abs(part(x) - Math.max(0, Math.min(1, (x + 1.5) / 3))) < 0.09, [x, part(x)].join());
});
test('쌓인 여럿은 쌓인 높이로 잠긴다. 물이 같으면 많을수록 잠긴 몫이 줄고, 밀려난 물낯은 틈을 채운 만큼이다', () => {
  const part = (n) => {
    const w = scene([{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '물', n: 1, at: { in: 0 } }, { kind: '알', n, at: { in: 0 } }], { more: { ...more, kinds: { ...more.kinds, 알: box('무른', [0.01, 0.01, 0.01]) } } });
    return w.bench.from.bath(w.find('알').k).part;
  };
  const [a, b, c, d] = [500, 1000, 2000, 4000].map(part);
  ok.ok(a > b && b > c && c > d, [a, b, c, d].join());
  /* 천 알 8L 이 0.36㎡ 에 틈 4할로 쌓이면 3.7cm. 물 1L 는 그 틈에서 6.9mm 까지 찬다 */ ok.ok(Math.abs(b - 0.19) < 0.03, String(b));
});
// 깊이 cm 의 물에 63kg의 몸이나 같은 무게 · 부피의 살덩이
const body = (cm, { dens = 1000, die, doll, up = cm / 100 - 0.5, ...who } = {}) => {
  const w = scene(doll ? [{ kind: '인형', at: { p: [0, up, 0] } }] : [], { ground: ground(() => 0, () => cm), people: doll ? [] : [man(1, [0, up, 0], { at: { pose: 'lie' }, ...who })], plans: { 1: [[rest(1e6)]] }, more: { mats: { 살: { ...mats.살, dens } }, kinds: { 인형: { mat: '살', parts: [{ block: [0, 0.14, 0], h: [63 / dens / 8 / 0.14 / 0.85, 0.14, 0.85] }] } } } });
  if (die) w.own.bodies.do.die(w.k(1), 36000, 'x');
  w.run(180);
  const k = doll ? w.find('인형').k : w.k(1);
  return { y: w.T.at(k, w.own.time.read.now()).p[1], /* 마음에 건너간 어림이 아니라 몸의 정밀한 값 */ gasp: doll || die ? 0 : w.bench.from.feels.of(k).breath, top: w.own.ground.read.level(0, 0) };
};
test('흘러 모이는 것은 마른 만큼 덜 밀어낸다: 뱃속의 똥이 마른다고 몸이 뜨지 않는다. 안 말랐으면 그대로다', () => {
  const take = (sere) => {
    const w = scene([{ kind: '짠물', n: 2, at: { p: [0, 0, 0] } }], { more }),
      k = w.find('짠물').k;
    if (sere) w.own.things.do.turn(k, { sere });
    return [w.T.kg(k), w.bench.from.float.hull(k)];
  };
  /* 처음부터 얼마쯤 말라 있다. 덜 마른 것과 견준다 */ const [[a, A], [b, B]] = [take(0), take(-0.5)];
  ok.ok(b > 2 * a && B > 2 * A && Math.abs(b / B - a / A) < 1e-6 && Math.abs(a / A - 1200) < 1e-6, JSON.stringify([a, A, b, B]));
});
test('숨진 몸은 같은 무게와 부피의 살덩이처럼 뜨거나 가라앉는다', () => {
  for (const dens of [900, 1100]) {
    const [a, b] = [body(200, { dens, die: 1 }), body(200, { dens, doll: 1 })];
    ok.ok(dens < 1000 ? a.y > 1.5 && b.y > 1.5 : a.y < 0.05 && b.y < 0.05, [dens, a.y, b.y].join());
  }
});
test('떠서 버티던 몸은 물이 빠지면 버티는 일도 0이다. 물이 그대로면 줄곧 일하고 지친다', () => {
  const tired = (left) => {
    const w = scene([], { ground: ground(() => 0, () => 160), people: [man(1, [0, 1.1, 0], { at: { pose: 'lie' } })], plans: { 1: [[rest(1e6)]] } }),
      b = () => w.own.bodies.read.of(w.k(1)),
      G = w.own.ground;
    w.run(60);
    ok.equal(b().told.deep, 'afloat');
    const at = b().g.tired;
    for (let c = 0; G.can.pour(c, 0); c++) G.do.pour(c, -(1 - left) * 1000 * 0.25 * G.read.depth(c));
    w.run(120);
    return [b().g.tired - at, b().told.deep];
  };
  const [dry, out] = tired(0),
    [wet, still] = tired(1);
  ok.ok(dry <= 0 && wet > 0.1 && out === undefined && still === 'afloat', [dry, out, wet, still].join());
});
test('누운 채 물이 든 산 몸은 얕든 깊든 입을 내놓는다. 힘이 다한 몸은 어디서도 못 그런다', () => {
  for (const cm of [26, 32, 38, 45, 60, 80, 90, 120]) {
    ok.equal(body(cm, { up: 0 }).gasp, 0, cm + 'cm');
    ok.ok(body(cm, { up: 0, body: { hunger: 20, thirst: 20, tired: 100, sleepy: 8, gut: 0 } }).gasp > 20, cm + 'cm 힘이 다함');
  }
});
test('기슭에 걸쳐 반쯤 뜬 것은 물과 기슭이 함께 받치는 데에서 멎는다. 멎었다가 도로 뜨기를 되풀이하지 않는다', () => {
  const { known: K, truth: B } = load('brook'),
    IN = (x) => x > 5 && x < 7,
    by = (kind, p, q, cm = 55) => {
      const w = scene([{ kind, at: { p, q } }], { ground: ground((x) => (IN(x) ? -60 : 0), (x) => (IN(x) ? cm : 0)), more: { kinds: { 양동이: K.kinds.양동이 }, truth: { 양동이: B.kinds.양동이 } } }),
        T = w.own.things.read;
      let go = 0;
      for (let i = 0; i < 60; i++) {
        w.run(1);
        for (const o of T.all()) if (o.at.go) go++;
      }
      return { go, y: T.at(T.all().find((x) => x.kind === kind).k, 60).p[1] };
    },
    twig = [[4.8603, 0.0347, -4.35], [0.532, 0.466, 0.466, 0.532]],
    pail = [[4.88919, -0.04535, 0.71874], [0.390516, 0.787563, 0.372821, -0.297063]];
  /* 까닭을 지운 짝: 물이 없으면 같은 데의 가지가 바닥까지 내려간다 */ const [wet, dry, lies] = [by('가지', ...twig), by('가지', ...twig, 0), by('양동이', ...pail)];
  ok.ok(wet.go < 15 && lies.go < 30, JSON.stringify([wet, lies]));
  ok.ok(wet.y > dry.y + 0.05, JSON.stringify([wet, dry]));
});
test('기운 그릇이 막는 속은 놓여 있을 때나 가는 동안이나 같다. 반듯하면 막고 엎어지면 안 막는다', () => {
  const at = (q) => {
      const w = scene([{ kind: '통', at: { p: [0, 0.5, 0], q } }], { more }),
        k = w.find('통').k,
        still = w.bench.from.float.hull(k),
        o = w.own.things.read.of(k),
        { p } = w.own.things.read.at(k, 0);
      w.own.things.do.move(k, 1, o.at, { way: [p], from: 0, v: 0, end: 1, q, falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } });
      return [still, w.bench.from.float.hull(k)];
    },
    [up, side] = [at([0, 0, 0, 1]), at([0.7071068, 0, 0, 0.7071068])];
  ok.equal(up[0], up[1]);
  ok.equal(side[0], side[1]);
  ok.ok(up[0] > 3 * side[0], String([up, side]));
});
test('땅의 끝을 넘은 것은 딸린 것까지 떠난다. 떠내려가든 던져지든 같다. 타고 있던 몸은 산 이도 숨진 이도 끝에 남는다', () => {
  const river = ground((x) => (x > 1 && x < 5 ? -150 : 0), (x) => (x > 1 && x < 5 ? 130 : 0), { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: 32 }, (_, j) => [j * 32 + 18, 8]) }] }),
    stream = { ground: { stream: { q: 3, slope: 0.0004, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } }, kinds: { 뗏목: { mat: '나무', parts: [{ block: [0, 0.15, 0], h: [1, 0.15, 1.2] }] } } },
    raft = (dead, dens = 1000) => {
      const w = scene([{ kind: '뗏목', at: { p: [3, -0.4, 5] } }], { ground: river, more: { ...stream, mats: { 살: { ...mats.살, dens } } }, people: [man(1, [-3, 0, 0])], plans: { 1: [[rest(1e6)]] } }),
        k = w.k(1);
      w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { on: w.find('뗏목').k, p: [0, 0.3, 0] }], ['things.gain', { kind: '돌', n: 1 }, { on: w.find('뗏목').k, p: [0.6, 0.3, 0.6] }, '놓는다']], 0);
      if (dead) w.bench.sub.submit([['bodies.die', k, 0, '재어 봄']], 0);
      w.run(120);
      return [!w.find('뗏목'), !w.find('돌'), !!w.T.of(k) && Math.max(...w.at(1).map(Math.abs)) < 8, w.even() < 1e-6];
    },
    toss = (go) => {
      const w = scene([{ kind: '바구니', at: { p: [7.5, 0, 0] } }]),
        k = w.find('바구니').k;
      w.bench.sub.submit([['things.gain', { kind: '돌', n: 1 }, { in: k }, '담는다']], 0);
      w.run(2);
      w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { way: [w.T.at(k, 2).p], from: 2, v: 0, end: 3, falls: 1, go: { v: [go, 2, 0], w: [0, 0, 0] } }]], 0);
      w.run(30);
      return [!w.find('바구니'), !w.find('돌'), w.even() < 1e-6];
    };
  /* 물보다 가벼운 몸은 뗏목이 떠난 그 초에 저도 물에 뜬다. 떠난 뒤의 자리에서 본다 */ ok.deepEqual([raft(0), raft(1), raft(1, 900), toss(4)], [[true, true, true, true], [true, true, true, true], [true, true, true, true], [true, true, true]]);
  /* 까닭을 뒤집은 짝: 안쪽으로 던지면 둘 다 남는다 */ ok.deepEqual(toss(-4), [false, false, true]);
});
test('뜨나 가라앉나는 틈을 뺀 부피와 성분이 정한다. 날것은 성분의 빽빽함을, 나무는 숨은 구멍까지 든 재질의 것을 따른다', () => {
  const { known: K, truth: B } = load('brook'),
    G = ground(() => -100, () => 90),
    kinds = { 마: K.kinds.마, 성긴단: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.2, 0.1, 0.2], fill: 0.3 }] }, 통째: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.2, 0.1, 0.2] }] }, 돌무더기: { mat: '돌', parts: [{ block: [0, 0.1, 0], h: [0.2, 0.1, 0.2], fill: 0.3 }] } },
    by = (kind, of) => {
      const w = scene([{ kind, at: { p: [0, -0.5, 0] } }], { ground: G, more: { kinds, truth: { 마: of ? { ...B.kinds.마, of } : B.kinds.마 } } }),
        k = w.find(kind).k;
      return [w.bench.from.float.draft(k) !== null, w.own.things.read.dry(k) / w.bench.from.float.hull(k)];
    };
  const [yam, fat, loose, whole, stones] = [by('마'), by('마', { 물: 0.3, 기름: 0.7 }), by('성긴단'), by('통째'), by('돌무더기')];
  ok.ok(!yam[0] && yam[1] > 1050 && yam[1] < 1130, String(yam));
  /* 성분을 기름으로 바꾸면 뜬다 */ ok.ok(fat[0] && fat[1] < 960, String(fat));
  /* 성기게 쌓은 것도 살의 빽빽함은 같다: 물이 틈에 든다 */ ok.ok(loose[0] && Math.abs(loose[1] - whole[1]) < 1e-6 && !stones[0], String([loose, whole, stones]));
});
