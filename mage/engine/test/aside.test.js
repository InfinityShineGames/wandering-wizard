// 부딪힌 힘은 받는 쪽도 움직인다. 땅은 파이고 물은 튄다. 가르는 것은 받는 것의 단단함과 빽빽함과 들어온 빠르기뿐이다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, rest, tub, mats as plain } from './kit.js';
import { scene } from './kit4.js';
import { more } from './tools.js';
import { stands, parted } from '../0-kernel/yields.js';
const N = 32,
  kinds = { ...more.kinds, 큰돌: { mat: '돌', parts: [{ block: [0, 0.35, 0], h: [0.35, 0.35, 0.35] }], fill: 0.9 }, 돌멩이: { mat: '돌', parts: [{ block: [0, 0.03, 0], h: [0.03, 0.03, 0.03] }] }, 토막: { mat: '나무', parts: [{ rod: [[-0.6, 0.1, 0], [0.6, 0.1, 0]], r: 0.1 }] }, 판돌: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.9, 0.15, 0.9] }] }, 울: { mat: '나무', parts: [{ block: [0, 1.2, 0], h: [2, 1.2, 0.05] }] } },
  mats = { ...more.mats, 물: { dens: 1000, hard: 200, of: { 물: 1 } } },
  M = { ...more, kinds, mats };
// 가운데에 깊이 d 인 네모난 못(한 변 6m). 물낯은 땅보다 10cm 낮다
const pond = (d) => {
  const at = (i) => Math.abs(((i % N) + 0.5) * 0.5 - 8) < 3 && Math.abs((Math.floor(i / N) + 0.5) * 0.5 - 8) < 3,
    fill = (v) => Array.from({ length: N * N }, (_, i) => (at(i) ? v : 0));
  return { rain: '물', y: fill(-100 * d - 10), water: fill(100 * d) };
};
const all = (w, kind) => w.T.all().filter((o) => o.kind === kind),
  at = (w, kind) => w.T.at(all(w, kind)[0].k, w.own.time.read.now()).p,
  y = (w, x, z) => w.own.ground.read.y(x, z);
const throwIn = (w, kind, p, go = { v: [0, 0, 0], w: [0, 0, 0] }) => {
  const o = all(w, kind)[0],
    t = w.own.time.read.now();
  w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [p], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, ...(go ? { go } : {}) }]]);
};
const drop = (kind, h, { d = 0, p = [0, 0], people = [man(1, [0, 0, 3.3], { dir: [0, -1] })], first = [], ground } = {}) => {
  const w = world(people, [{ kind, at: { p: [7, 0, 7] } }, ...first], Object.fromEntries(people.map((_, i) => [i + 1, [[rest(99)]]])), { more: M, ground: d ? pond(d) : (ground ?? {}) }),
    was = w.kg?.() ?? null;
  throwIn(w, kind, [p[0], h + (d ? -0.1 : 0), p[1]]);
  w.run(6);
  return Object.assign(w, { was });
};
test('무거운 돌이 떨어지면 땅이 파이고, 파인 흙은 둘레에 쌓인다. 흙은 늘지도 줄지도 않는다', () => {
  const deep = (w) => Math.abs(y(w, 0, 0));
  const a = drop('큰돌', 6),
    b = drop('큰돌', 1);
  ok.ok(deep(a) > 0.03 && deep(a) > 4 * deep(b) && deep(b) > 0, [deep(a), deep(b)].join());
  ok.ok(y(a, 0.95, 0) > 0.005, '둘레가 솟는다 ' + y(a, 0.95, 0));
  let sum = 0;
  for (let c = 0; c < N * N; c++) sum += a.own.ground.read.dug(c);
  ok.ok(Math.abs(sum) < 1e-9, '' + sum);
  /* 짝: 돌바닥은 안 파인다 */ const c = drop('큰돌', 6.3, { first: [{ kind: '판돌', at: { p: [0, 0, 0] } }] });
  ok.equal(deep(c), 0);
  /* 짝: 살짝 내려놓은 것은 자국이 없다. 눌린 흙이 도로 펴진다 */ ok.equal(deep(drop('돌멩이', 0.05)), 0);
});
test('파이는 만큼은 흙의 단단함과 젖은 만큼에서 나온다. 다진 길 < 풀밭 < 갈아엎은 밭, 마른 흙 < 젖은 흙', () => {
  const V = (hard) => parted({ hard, dens: 1600, stiff: 2e8, deep: Infinity }, { J: 45000, v: 10.8, foot: 0.49 }).V;
  ok.ok(V(3e6) < 0.5 * V(1.4e6) && V(1.4e6) < 0.5 * V(5e5));
  /* 물은 천천히 들어가면 거의 안 버티고 빠르면 살만큼 단단하다 */ const W = { hard: 200, dens: 1000 };
  ok.ok(stands(W, 1) < 1000 && stands(W, 25) > 3e5);
});
test('돌이 물에 떨어지면 물이 튀어 가까운 사람을 적신다. 먼 사람과 벽 뒤의 사람은 안 젖고, 작은 돌은 조금만 튄다', () => {
  const wet = (w, k = 1) => w.T.of(w.k(k)).s.wet ?? 0;
  const a = drop('큰돌', 6, { d: 2, p: [0, 1.2], people: [man(1, [0, 0, 3.3], { dir: [0, -1] }), man(2, [0, 0, 7], { dir: [0, -1] })] });
  ok.ok(wet(a, 1) > 0.05 && wet(a, 2) === 0, [wet(a, 1), wet(a, 2)].join());
  ok.ok((a.log[1] ?? []).some((v) => (v.happened ?? []).some((e) => e.how === 'splash')), '보인다');
  const b = drop('돌멩이', 6, { d: 2, p: [0, 2.4] });
  ok.ok(wet(b) < 0.1 * wet(a), '' + wet(b));
  /* 짝: 사이에 벽이 있으면 안 젖는다 */ const behind = (first) => wet(drop('큰돌', 6, { d: 2, p: [0, 1.2], people: [man(1, [0, 0, 3.9], { dir: [0, -1] })], first }));
  ok.ok(behind([]) > 0.05 && behind([{ kind: '울', at: { p: [0, 0, 3.5] } }]) === 0, [behind([]), behind([{ kind: '울', at: { p: [0, 0, 3.5] } }])].join());
  /* 짝: 물이 없으면 튈 것이 없다 */ ok.equal(wet(drop('큰돌', 6, { p: [0, 1.2] })), 0);
});
test('튄 물은 무엇이든 적신다. 사람도 살덩이도 나무도 보이는 넓이만큼 받고, 먼 것은 안 젖는다', () => {
  const K = { ...M, kinds: { ...kinds, 선살: { mat: '살', parts: [{ block: [0, 0.75, 0], h: [0.14, 0.75, 0.14] }] }, 짚둥치: { mat: '나무', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }], fill: 0.1 } } },
    w = world([man(1, [0, 0, 3.3], { dir: [0, -1] })], [{ kind: '큰돌', at: { p: [7, 0, 7] } }, { kind: '선살', at: { p: [0.9, 0, 3.3] } }, { kind: '짚둥치', at: { p: [-0.9, 0, 3.3] } }, { kind: '짚둥치', at: { p: [0, 0, 7] } }], { 1: [[rest(99)]] }, { more: K, ground: pond(2) });
  throwIn(w, '큰돌', [0, 5.9, 1.2]);
  w.run(6);
  const got = (k) => (w.T.of(k).s.wet ?? 0) * w.T.sips(k),
    [near, far] = all(w, '짚둥치').sort((a, b) => ((z) => z(a) - z(b))((o) => w.T.at(o.k, w.own.time.read.now()).p[2]));
  ok.ok(got(w.k(1)) > 0.03 && got(all(w, '선살')[0].k) > 0.03 && got(near.k) > 0.01 && got(far.k) === 0, [w.k(1), all(w, '선살')[0].k, near.k, far.k].map(got).join());
});
test('물결은 떠 있는 것이면 산 몸도 숨진 몸도 민다', () => {
  for (const die of [0, 1]) {
    const w = world([man(1, [1.6, -0.45, 0], { at: { pose: 'lie' } })], [{ kind: '큰돌', at: { p: [7, 0, 7] } }], { 1: [[rest(99)]] }, { /* 물보다 가벼운 살 */ more: { ...M, mats: { ...mats, 살: { ...plain.살, dens: 940 } } }, ground: pond(2) }),
      k = w.k(1);
    if (die) w.own.bodies.do.die(k, 36000, 'x');
    throwIn(w, '큰돌', [0, 5.9, 0]);
    w.run(6);
    const P = w.own.ledger.read.lines().flatMap((l) => (l.ops ?? []).filter((o) => o[0] === 'blows.put' && o[1].on === k).map((o) => o[1].P));
    ok.ok(Math.max(0, ...P) > 5, die + ' ' + P.join());
  }
});
test('물결은 떠 있는 것을 민다. 살며시 들어간 것은 튀지 않는다', () => {
  const log = { kind: '토막', at: { p: [1.6, -0.2, 0] } },
    far = (h, kind = '큰돌') => at(drop(kind, h, { d: 2, first: [log] }), '토막')[0] - 1.6;
  ok.ok(far(6) > 0.1, '' + far(6));
  ok.ok(Math.abs(far(6, '돌멩이')) < 0.2 * far(6));
  const gentle = parted({ hard: 200, dens: 1000, deep: 2 }, { J: 50, v: 0.3, foot: 0.49 }),
    hard = parted({ hard: 200, dens: 1000, deep: 2 }, { J: 45000, v: 10.8, foot: 0.49 });
  ok.ok(gentle.flung < 0.01 * hard.flung);
});
test('사람도 같다. 6m에서 깊은 물에 뛰어들면 거의 안 다치고 물이 튀며, 땅이나 발목 깊이 물이면 다친다', () => {
  const run = (d, h = 6) => {
    const w = world([man(1, [0, 0, 0]), man(2, [0, 0, 3.2], { dir: [0, -1] })], [], { 1: [[rest(99)]], 2: [[rest(99)]] }, { more: M, ground: d ? pond(d) : {} }),
      o = w.T.of(w.k(1)),
      t = w.own.time.read.now();
    w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [[0, h, 1.4], [0, d ? -0.1 : 0, 1.4]], from: t, v: 5.4, end: t + 2, q: [0, 0, 0, 1], falls: 1 }]]);
    w.run(4);
    return { hurt: Object.values(w.own.bodies.read.of(w.k(1)).wounds).reduce((s, v) => s + v, 0), splash: (w.log[2] ?? []).some((v) => (v.happened ?? []).some((e) => e.how === 'splash')) };
  };
  const [deep, ankle, land] = [run(2), run(0.1), run(0)];
  ok.ok(deep.hurt < 0.03 * land.hurt && deep.splash, JSON.stringify([deep, land]));
  ok.ok(land.hurt > 20 && !land.splash, JSON.stringify(land));
  ok.ok(ankle.hurt > 0.5 * land.hurt, JSON.stringify([ankle, land]));
  /* 짝: 서른 미터 위에서면 물도 단단하다 */ ok.ok(run(2, 30).hurt > 20 * deep.hurt, JSON.stringify(run(2, 30)));
});
test('머리 위에서 쏟은 물은 지나온 몸과 입은 것을 적신다. 옆에 쏟으면 안 젖는다', () => {
  const run = (x) => {
    const w = world([man(1, [0, 0, 0])], [{ kind: '저고리', at: { p: [6, 0, 7] } }], { 1: [[rest(99)]] }, { more: M, ground: { rain: '물' } }),
      t = w.own.time.read.now();
    const c = all(w, '저고리')[0];
    w.bench.sub.submit([['things.move', c.k, 1, c.at, { worn: w.k(1) }]]);
    w.bench.sub.submit([['things.gain', { kind: '물', n: 4 }, { way: [[x, 1.9, 0], [x, 0, 0]], from: t, v: 1.9, end: t + 1, q: [0, 0, 0, 1], falls: 1 }, '하늘이 내림']]);
    w.run(3);
    return [w.T.of(w.k(1)).s.wet ?? 0, all(w, '저고리')[0].s.wet ?? 0];
  };
  const [body, coat] = run(0);
  ok.ok(body > 0.1 && coat > 0.1, [body, coat].join());
  ok.deepEqual(run(1.5), [0, 0]);
});
// 돌바닥에 두께 th 인 mat 를 깔고 h 에서 떨어진다
const padded = (th, h, mat = '마른풀') => {
  const soft = { 마른풀: { soft: 1, dens: 150, hard: 8e6, pile: { hard: 3e4, solid: 1500 } } },
    w = world([man(1, [0, 0, 0])], [{ kind: '판돌', at: { p: [0, 0, 0] } }, { kind: '깔개', at: { p: [0, 0.3, 0] } }], { 1: [[rest(99)]] }, { more: { ...M, mats: { ...mats, ...soft }, kinds: { ...kinds, 깔개: { mat, parts: [{ block: [0, th / 2, 0], h: [0.9, th / 2, 0.9] }] } } } }),
    o = w.T.of(w.k(1)),
    t = w.own.time.read.now();
  w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [[0, 0.3 + th + h, 0], [0, 0.3 + th, 0]], from: t, v: 5, end: t + 1, q: [0, 0, 0, 1], falls: 1 }]]);
  w.run(3);
  return Object.values(w.own.bodies.read.of(w.k(1)).wounds).reduce((s, v) => s + v, 0);
};
test('깔린 것은 제 두께만큼만 눌리고 나머지는 그 밑의 것이 받는다. 두꺼울수록 덜 다치고, 높을수록 두꺼워야 한다', () => {
  const A = [0.01, 0.1, 0.5, 1].map((th) => padded(th, 5));
  ok.ok(A[0] > 100 && A.every((v, i) => !i || v < A[i - 1]) && A[3] < 1, A.join());
  ok.ok(padded(1, 20) > 100, '1m 에 20m');
  /* 짝: 까닭은 부드럽다는 이름이 아니라 눌리는 압력과 빈 데다. 같은 두께의 돌은 아무것도 안 줄인다 */ ok.ok(padded(1, 5, '돌') >= A[0], [padded(1, 5, '돌'), A[0]].join());
  /* 천도 같다 */ ok.ok(padded(0.01, 5, '천') > 100 && padded(1, 5, '천') < 1);
});
test('그릇에 고인 물도 웅덩이의 물처럼 부딪힌 것을 받고 튄다. 입까지 깊이 남은 물은 안 나온다', () => {
  const kinds = { 큰통: { mat: '나무', holds: 600, opens: 1, parts: tub([0.6, 0.35, 0.6], 0.03) }, 큰돌: { mat: '돌', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }] }, 짚: { mat: '마른풀', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2], fill: 0.4 }] } },
    by = (kg, high = 4) => {
      const w = scene([{ kind: '큰통', at: { p: [0, 0, 0] } }, ...(kg ? [{ kind: '물', n: kg, at: { in: 0 } }] : []), { kind: '짚', at: { p: [1.1, 0, 0] } }, { kind: '큰돌', at: { p: [0, high, 0] } }], { more: { kinds } }),
        T = w.own.things.read,
        k = w.find('큰통').k,
        J = [];
      for (let i = 0; i < 4; i++) {
        w.run(1);
        J.push(...w.own.blows.read.all().filter((b) => b.on === k).map((b) => b.J));
      }
      return { left: T.in(k).filter((o) => o.kind === '물').reduce((s, o) => s + o.n, 0), wet: w.find('짚').s.wet ?? 0, even: w.even() };
    },
    [full, half, dry, soft] = [by(600), by(400), by(0), by(600, 0.9)];
  ok.ok(full.left < 595 && full.wet > 0, JSON.stringify(full));
  /* 까닭을 바꾼 짝: 깊이 남은 물 · 물이 없는 통 · 낮은 데서 놓은 돌 */ ok.ok(600 - full.left > 2 * (400 - half.left) && 600 - full.left > 2 * (600 - soft.left), JSON.stringify([full, half, soft]));
  ok.equal(dry.wet, 0);
  for (const x of [full, half, soft]) ok.ok(x.even < 1e-6);
});
