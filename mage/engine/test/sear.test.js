// 살이 뜨겁고 찬 것에 상하고 그것을 느끼는 것. 닿은 데의 온도와 그러고 있은 동안에서만 나온다. 까닭마다 뒤집은 짝을 둔다
import test from 'node:test';
import { hold as cut } from '../../scenes/B/edge.mjs';
import ok from 'node:assert/strict';
import { man, rest, grip, pose } from './kit.js';
import { scene } from './kit4.js';
import { depth, fresh, soak } from '../0-kernel/sear.js';
import { stirs } from '../0-kernel/press.js';
import { wakes } from '../0-kernel/sleep.js';
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  kinds = { 판돌: box('돌', [0.5, 0.05, 1]), 판쇠: box('쇠', [0.5, 0.05, 1]), 판나무: box('나무', [0.5, 0.05, 1]), 조약돌: box('돌', [0.01, 0.01, 0.01]), 주먹돌: box('돌', [0.05, 0.05, 0.05]), 큰돌: box('돌', [0.1, 0.06, 0.1]), 토막: box('나무', [0.1, 0.1, 0.12]), 큰토막: box('나무', [0.12, 0.12, 0.35]), 긴막대: { mat: '나무', parts: [{ rod: [[0, 0.03, -0.6], [0, 0.03, 0.6]], r: 0.03 }] }, 쇠공: box('쇠', [0.04, 0.04, 0.04]), 쇠알: box('쇠', [0.015, 0.015, 0.015]), 부스러기: box('쇠', [0.003, 0.003, 0.003]) },
  who = (p, pose, body = {}) => man(1, p, { body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0, ...body }, at: { p, dir: [0, 1], pose } }),
  /* 데는 셈만 보는 시험의 몸은 버티고 있다: 반사(2-law/reflex)를 끝까지 누른다. 놓치고 물러나는 것은 reflex.test 가 본다 */ stay = { act: { do: 'rest', bear: 100 }, for: 1e6 },
  set = (first, o = {}) => scene(first, { sky: '맑음', plans: { 1: [[stay]] }, ...o, more: { kinds } }),
  B = (w) => w.own.bodies.read.of(w.k(1)),
  all = (w) => Object.values(B(w).wounds).reduce((s, v) => s + v, 0),
  /* 있던 데에 다시 놓는다. 온도를 손으로 바꾼 때부터 닿은 것으로 센다 */ put = (w, kind) => ((o) => w.bench.sub.submit([['things.move', o.k, 1, o.at, { ...o.at }]], 0))(w.find(kind)),
  heat = (w, kind, T) => w.own.things.do.turn(w.find(kind).k, { heat: T - (w.find(kind).s.heat ?? 0), ...(w.find(kind).s.spot ? { spot: -w.find(kind).s.spot } : {}) });
const S0 = { T: 33, e: Math.sqrt(0.4 * 1000 * 3500), lead: 0.4 },
  /* 그 깊이(mm)까지 죽는 초 */ when = (x, mm, most = 40000) => {
    let v = fresh(S0);
    for (let t = 1; t <= most; t++) if (depth((v = soak(v, x, S0, 1)), S0) * 2 >= mm) return t;
    return Infinity;
  };
test('살이 죽는 데 드는 동안은 책의 값과 두 배 안이다: 물에 담근 살과 불을 쬔 살', () => {
  /* 깊은 화상까지의 초(Moritz · Henriques 1947) */ for (const [T, sec] of [[45, 10800], [50, 300], [55, 30], [60, 5], [65, 2], [70, 1]]) ok.ok(when({ T, R: 0 }, 0.2) / sec <= 2 && when({ T, R: 0 }, 0.2) / sec >= 0.5, `${T}도 ${when({ T, R: 0 }, 0.2)}초`);
  /* 물집이 잡히기까지의 초(NOAA, FEMA 1988) */ for (const [q, sec] of [[4, 57], [5, 40], [8, 20], [12, 11]]) ok.ok(Math.abs(when({ T: 20 + (q * 1000) / 13, R: 1 / 13 }, 0.3) / sec - 1) < 0.35, `${q}kW ${when({ T: 20 + (q * 1000) / 13, R: 1 / 13 }, 0.3)}초`);
  /* 짝: 몸의 온도와 해의 빛에는 하루를 있어도 안 상한다 */ ok.deepEqual([when({ T: 38, R: 0 }, 0.01, 86400), when({ T: 20 + 800 / 13, R: 1 / 13 }, 0.01, 86400)], [Infinity, Infinity]);
});
test('한 번에 예순 초를 세든 1초씩 예순 번을 세든 같다. 지난 일은 살에 남은 열로만 이어진다', () => {
  const X = [{ T: 66, e: 2160, h: 0.011, R: 0, press: 1 }, { T: 300, R: 1 / 13 }, { T: -30, e: 13400, h: 0.0004, R: 0, press: 1 }];
  for (const x of X) {
    const one = soak(fresh(S0), x, S0, 60);
    let v = fresh(S0);
    for (let i = 0; i < 60; i++) v = soak(v, x, S0, 1);
    ok.ok(['L', 'D', 'A'].every((n) => v[n].every((q, i) => Math.abs(q - one[n][i]) < 1e-9)), JSON.stringify([v, one]));
  }
  /* 안 상하는 온도에 오래 있었다고 다음 한 분이 몇 배로 상하지 않는다. 더 데워져 있던 만큼만 더 상한다 */ const run = (T, sec) => depth(soak(soak(fresh(S0), { ...X[0], T }, S0, sec), X[0], S0, 60), S0),
    [cool, brief, long] = [run(33, 7200), run(46, 60), run(46, 7200)];
  ok.ok(cool > 0.2 && brief >= cool && long >= brief && long < 2.5 * cool, [cool, brief, long].join());
});
// 70도 돌판에 두 분 누워 있다
const slab = (x) => {
  const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')] }),
    k = w.k(1);
  heat(w, '판돌', 70);
  /* 자는 몸은 못 버티고 물러난다. 같은 동안 닿아 있게 모두 돌에 매어 둔다 */ w.bench.sub.submit([['joins.tie', { a: k, pa: [0, 0.1, 0], b: w.find('판돌').k, pb: [0, 0.1, 0], by: { fit: 1 }, firm: 1 }]], 0, '대역');
  if (x.sleep) w.own.bodies.do.sleep(k, 36000);
  if (x.die) w.own.bodies.do.die(k, 36000, 'x');
  if (x.ail) w.own.bodies.do.ail(k, x.ail);
  w.run(120);
  return all(w);
};
test('같은 데 같은 동안 닿으면 깬 이도 자는 이도 앓는 이도 숨진 이도 같게 덴다', () => {
  const awake = slab({});
  ok.ok(awake > 10, String(awake));
  for (const x of [{ sleep: 1 }, { ail: 65 }, { ail: 67 }]) ok.ok(Math.abs(slab(x) - awake) < 1e-6 * awake, JSON.stringify(x) + slab(x) + ' ' + awake);
  /* 숨진 몸은 두 분 새 제 열이 덜 나는 만큼만 다르다 */ ok.ok(Math.abs(slab({ die: 1 }) / awake - 1) < 0.05, String(slab({ die: 1 })));
});
// 검토 71의 1
test('언제 세느냐가 결과를 바꾸지 않는다: 돌이 초마다 다시 놓여도, 멀리서 딴 사람이 움직여도 같은 만큼 덴다', () => {
  const run = (how) => {
    const w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }], { sky: '맑음', people: [who([0, 0.1, 0], 'lie'), man(2, [6, 0, 0])], plans: { 1: [[stay]], 2: how === 'far' ? Array.from({ length: 200 }, (_, i) => [pose(i % 2 ? 'stand' : 'sit'), rest(7)]) : [[rest(1e6)]] }, more: { kinds } });
    heat(w, '판돌', 68);
    /* 식어 가는 돌이라 한 분마다 온도가 다르다 */ w.run(60);
    for (let s = 0; s < 300; s++) {
      if (how === 'near') put(w, '판돌');
      w.run(1);
    }
    return all(w);
  };
  const one = run();
  ok.ok(one > 10 && Math.abs(run('near') - one) < 1e-6 && Math.abs(run('far') - one) < 1e-6, [one, run('near'), run('far')].join());
});
test('안 상하는 온도에 오래 있었다고 다음 한 분에 몇 배로 데지 않는다. 데워져 있던 만큼만 더 덴다', () => {
  const run = (T, min) => {
    const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')] });
    for (const x of [...Array(min).fill(T), 66, T, T]) {
      heat(w, '판돌', x);
      put(w, '판돌');
      w.run(60);
    }
    return all(w);
  };
  const [cool, brief, long] = [run(30, 60), run(44, 1), run(44, 60)];
  ok.ok(cool > 5 && brief >= cool && long >= brief && long < 2 * cool, [cool, brief, long].join());
});
// 검토 71의 7
test('새로 상한 만큼만 더 앓는다: 가라앉은 앓음이 살짝 긁혔다고 돌아오지 않는다', () => {
  const w = set([], { people: [who([0, 0, 0], 'lie')] }),
    put = (o) => (w.bench.sub.submit([o], 0), w.run(3), B(w).sick),
    k = w.k(1);
  const full = put(['bodies.hurt', k, 'body', 45]);
  ok.ok(full > 40, String(full));
  put(['bodies.ail', k, -full]);
  ok.ok(put(['bodies.hurt', k, 'body', 0.01]) < 0.1);
  ok.ok(put(['bodies.hurt', k, 'body', 20]) > 15);
});
test('떼면 덜 덴다. 몇 초를 닿아 있었나만 세고, 정각에 걸렸는지는 묻지 않는다', () => {
  /* 누운 몸을 from 초에 75도 돌판에 올렸다가 sec 초 뒤에 내린다 */ const run = (from, sec) => {
    const w = set([{ kind: '판돌', at: { p: [3, 0, 0] } }], { people: [who([0, 0, 0], 'lie')] }),
      k = w.k(1),
      to = (p) => w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, w.T.seat(p[1] ? w.find('판돌').k : 0, p, [0, 0, 0, 1], w.own.time.read.now())]], 0);
    heat(w, '판돌', 75);
    w.run(from);
    to([3, 0.1, 0]);
    w.run(sec);
    to([0, 0, 0]);
    w.run(70);
    return all(w);
  };
  const [a, b, c] = [run(5, 8), run(57, 8), run(5, 30)];
  ok.ok(a > 0.5 && Math.abs(a - b) < 0.05 * a, [a, b].join());
  ok.ok(c > 1.3 * a, [a, c].join());
});
test('미지근한 돌에도 오래 누워 자면 상한다. 더 미지근하면 안 상한다', () => {
  const run = (T, h) => {
    const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie', { sleepy: 95, tired: 60 })] });
    for (let i = 0; i < h * 12; i++) {
      heat(w, '판돌', T);
      w.run(300);
    }
    return all(w);
  };
  ok.ok(run(60, 1) > 3, String(run(60, 1)));
  ok.equal(run(44, 1), 0);
});
// 쥔다. 1분 뒤 { hurt 팔의 다침, held 아직 쥐었나 }
const hold = (kind, { n = 1, T, lit } = {}) => {
  const w = set([{ kind, n, at: { p: [-0.1, 0, 0.35] } }], { people: [who([0, 0, 0], 'stand')], plans: { 1: [[rest(2), grip([-0.1, 0, 0.35], kind, n), rest(1e6)]] } });
  /* 불이 붙은 것은 겉의 lit 만큼이 T 도이고 통째는 아직 그대로다 */ if (lit === undefined && T !== undefined) heat(w, kind, T);
  if (lit !== undefined) w.own.fire.do.light({ k: w.find(kind).k, t: w.own.time.read.now(), from: 0, on: lit, hot: T, at: w.find(kind).s.heat ?? 20 });
  w.run(50);
  return { hurt: B(w).wounds.arm ?? 0, held: w.T.held(w.k(1)).length, felt: w.log[1].flatMap((v) => v.felt ?? []) };
};
test('뜨거운 것을 쥐면 그 초에 손이 펴지고, 그 1초에도 덴다. 식은 것은 그대로 쥔다', () => {
  const hot = hold('토막', { T: 800, lit: 0.95 }),
    cool = hold('토막');
  ok.ok(hot.hurt > 1 && hot.hurt < 5 && hot.held === 0, JSON.stringify(hot));
  ok.ok(hot.felt.some((f) => f.what === 'pain' && f.where === 'arm' && f.n > 90) && !hot.felt.some((f) => f.what === 'heavy'), JSON.stringify(hot.felt));
  ok.deepEqual([cool.hurt, cool.held], [0, 1]);
  /* 긴 막대는 불이 손까지 번지기 앞에는 들고 다닐 수 있고, 다 번지면 놓친다 */ ok.deepEqual([0.05, 0.95].map((on) => hold('긴막대', { T: 800, lit: on }).held), [1, 0]);
});
test('놓치는 것은 무게를 안 읽는다: 1초 새 오른 느낌이 한 칸을 넘으면 가벼워도 놓치고, 안 넘으면 무거워도 아픈 채 쥐고 있다', () => {
  /* 같은 쇠, 같은 온도라 같은 만큼 오른다. 0.2kg 과 4kg */ ok.deepEqual([hold('쇠알', { T: 59.5 }).held, hold('쇠공', { T: 59.5 }).held], [0, 0]);
  const warm = [hold('쇠알', { T: 47 }), hold('쇠공', { T: 47 })];
  ok.ok(warm.every((x) => x.held === 1 && x.felt.some((f) => f.what === 'pain' && f.n > 5)), JSON.stringify(warm));
  /* 끝까지 아프면 몇 그램짜리도 놓친다. 안 뜨거우면 무거워도 쥐고 있다 */ ok.deepEqual([hold('쇠알', { T: 90 }).held, hold('부스러기', { T: 300 }).held, hold('부스러기').held, hold('쇠공', { T: 30 }).held], [0, 0, 1, 1]);
});
test('맞아서 아픈 팔은 쥔 것을 안 놓는다: 놓는 것은 쥔 것에 닿아 오른 느낌이다. 다친 팔은 남은 힘만큼 든다', () => {
  const run = (where, kind = '쇠공') => {
    const w = set([{ kind, at: { p: [-0.1, 0, 0.35] } }], { people: [who([0, 0, 0], 'stand')], plans: { 1: [[rest(2), grip([-0.1, 0, 0.35], kind), rest(1e6)]] } });
    w.run(10);
    w.bench.sub.submit([['bodies.hurt', w.k(1), where, 90]], 0);
    w.run(5);
    return w.T.held(w.k(1)).length;
  };
  ok.deepEqual([run('arm'), run('leg')], [1, 1]);
  /* 짝: 팔이 못 쓰게 되어 남은 힘으로 못 드는 것은 놓친다(12kg). 다리를 다친 이는 든다 */ ok.deepEqual([run('arm', '큰돌'), run('leg', '큰돌')], [0, 1]);
});
test('언 쇠도 같은 길이다: 아파서 손이 펴지고, 닿아 있으면 살이 언다. 같은 온도의 나무에는 안 언다', () => {
  const iron = hold('쇠공', { T: -45 }),
    wood = hold('토막', { T: -45 });
  ok.ok(iron.held === 0 && iron.felt.some((f) => f.what === 'pain' && f.n > 80) && !iron.felt.some((f) => f.what === 'heavy'), JSON.stringify(iron));
  ok.deepEqual([wood.hurt, wood.held], [0, 1]);
  /* 한 분을 누워 있다 */ const lie = (kind, T) => {
    const w = set([{ kind, at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')] });
    heat(w, kind, T);
    w.run(120);
    return all(w);
  };
  ok.ok(lie('판쇠', -30) > 5, String(lie('판쇠', -30)));
  ok.deepEqual([lie('판나무', -30), lie('판쇠', 10)], [0, 0]);
});
test('쥔 것이 크고 많을수록, 열을 잘 건넬수록 많이 덴다', () => {
  const [one, ten, fist, iron, wood] = [hold('조약돌', { T: 80 }), hold('조약돌', { T: 80, n: 10 }), hold('주먹돌', { T: 80 }), hold('쇠공', { T: 80 }), hold('토막', { T: 80 })].map((x) => x.hurt);
  ok.ok(one > 0 && ten > 2 * one && fist > 2 * ten && iron > fist && wood === 0, [one, ten, fist, iron, wood].join());
});
// 불 곁에서 자는 사람. told 앞에 이만큼을 느꼈다. d 불까지의 거리. 1분마다 자고 있나
const beside = (d, told) => {
  const w = set([{ kind: '큰토막', at: { p: [d, 0, 0] } }], { people: [who([0, 0, 0], 'lie', { sleepy: 60, tired: 60 })], light: [['큰토막', 0]] }),
    k = w.k(1);
  w.run(240);
  w.own.bodies.do.sleep(k, w.own.time.read.now());
  w.own.bodies.do.told(k, 'hot', told);
  w.run(61);
  return !B(w).asleep;
};
test('자는 이를 깨우는 것은 지금 닿은 열이다. 앞에 얼마를 느꼈는지는 상관없다', () => {
  ok.deepEqual([undefined, 1500, 3000].map((v) => beside(1, v)), [true, true, true]);
  /* 짝: 멀면 앞에 느낀 것이 없어도 그대로 잔다 */ ok.deepEqual([undefined, 1500].map((v) => beside(2.6, v)), [false, false]);
});
test('살이 상하는 아픔은 졸음과 겨루는 것 가운데 하나다. 셀수록, 여러 데일수록 더 졸린 이도 깨우고, 못 상할 온도면 아무도 안 깨운다', () => {
  // 돌판에 누워 자는 이가 두 분 안에 깨나, 깨기까지 얼마나 상하나
  const run = (T, sleepy) => {
    const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie', { sleepy, tired: 60 })] });
    w.run(1);
    w.own.bodies.do.sleep(w.k(1), w.own.time.read.now());
    heat(w, '판돌', T);
    w.run(119);
    return !B(w).asleep;
  };
  /* 이틀 깬 이도 75도 돌에서는 깬다 */ ok.deepEqual([run(75, 65), run(75, 94), run(47, 65), run(38, 40)], [true, true, false, false]);
  /* 60도 돌에서도 깬다. 깊이 잘수록 더 데여야 깬다 */ ok.deepEqual([run(60, 40), run(60, 94), run(45, 94)], [true, true, false]);
  const E = (...L) => stirs({}, L);
  ok.ok(E(80) > 2 * E(50) && E(50, 50) === 2 * E(50) && E() === 0);
  /* 첫잠은 깨우고 사흘 깬 이는 못 깨운다 */ ok.ok(wakes(66, 0, E(60)) && !wakes(97, 0, E(60)));
});
test('상한 채 있는 동안 줄곧 아프고, 아문 만큼 덜 아프다. 안 상했으면 안 아프다', () => {
  const run = (hurt) => {
    const w = set([], { people: [who([0, 0, 0], 'lie')] }),
      pain = () => w.log[1].filter((v) => v.self).at(-1).self.pain;
    w.run(5);
    if (hurt) w.bench.sub.submit([['bodies.hurt', w.k(1), 'body', hurt]], 0);
    w.run(600);
    const a = pain();
    /* 앓음이 스물 풀렸다 */ w.bench.sub.submit([['bodies.ail', w.k(1), -20]], 0);
    w.run(600);
    return [a, pain()];
  };
  const [a, b] = run(30);
  ok.ok(a > 10 && b > 0 && b < a, [a, b].join());
  ok.ok(run(60)[0] > a);
  ok.deepEqual(run(0), [0, 0]);
});
test('숨진 몸도 산 몸처럼 맞고 떨어지고 데어 상한다', () => {
  const run = (dead, how) => {
    const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who(how === 'fall' ? [3, 6, 0] : [0, 0.1, 0], 'lie')] }),
      k = w.k(1);
    if (how === 'heat') heat(w, '판돌', 75);
    if (dead) w.own.bodies.do.die(k, w.own.time.read.now(), 'x');
    if (how === 'hit') w.bench.sub.submit([['blows.put', { on: k, p: [0, 0.4, 0], at: [0, 0.4, 0], dir: [0, -1, 0], J: 60, P: 20, E: 60, foot: 0.005, round: 0.03, hard: 1e9 }]], 0);
    w.run(125);
    return [all(w), B(w).felt.length];
  };
  for (const how of ['hit', 'fall', 'heat']) {
    const [a, d] = [run(0, how), run(1, how)];
    ok.ok(d[0] > 5 && Math.abs(d[0] / a[0] - 1) < 0.3, `${how} 산 몸 ${a[0]} 숨진 몸 ${d[0]}`);
    ok.equal(d[1], 0);
  }
});
test('데는 것은 느낄 때마다 그때까지를 센다: 한 분의 가운데에 돌아본 사람도 그동안 덴 만큼 아프다', () => {
  /* 정각에서 비켜 41초에 몸짓이 끝난 사람이 보는 저. 뒤집은 짝: 안 뜨거운 돌 */ const run = (T) => {
    const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')], plans: { 1: [[{ ...stay, for: 40 }], [stay]] } });
    /* 버티는 몸짓이 든 뒤에 뜨거워진다 */ w.run(1);
    heat(w, '판돌', T);
    put(w, '판돌');
    w.run(41);
    const at41 = [all(w), w.log[1].filter((v) => v.self).at(-1).self.pain];
    w.run(18);
    return [...at41, all(w)];
  };
  const [hurt, pain, end] = run(66);
  ok.ok(hurt > 0.1 * end && hurt < end && pain > 50, [hurt, pain, end].join());
  ok.deepEqual(run(35), [0, 0, 0]);
});
test('밖에서 든 열을 두 번 치지 않는다: 타는 옷을 곧 벗고 멀어지면 더 안 덴다. 입고 있으면 죽도록 덴다', () => {
  const run = (off) => {
    const w = set([], { people: [{ ...who([0, 0, 0], 'stand'), clad: [{ kind: '옷' }] }] }),
      o = w.find('옷');
    w.run(50);
    w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() });
    w.run(11);
    if (off) w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [8, 0, 0], q: [0, 0, 0, 1] }]], 0);
    w.run(185);
    return all(w);
  };
  /* 앞에는 벗은 이의 더워진 살갗(48도)에 쬐는 열을 또 얹어 171까지 갔다 */ const [off, on] = [run(1), run(0)];
  ok.ok(off < 5 && on > 100, [off, on].join());
});
// 검토 76의 2: 첫 1초의 아픔 19가 못 깨우자 정각까지 아무도 안 물어 상처 150에 깼다
test('자는 이의 옷에 불이 붙으면 아픔이 자라는 대로 깬다. 정각을 안 기다린다. 불이 없으면 그대로 잔다', () => {
  const run = (lit) => {
    const w = set([], { people: [{ ...who([0, 0, 0], 'lie', { sleepy: 75, tired: 60 }), clad: [{ kind: '옷' }] }] }),
      o = w.find('옷');
    w.own.bodies.do.sleep(w.k(1), w.own.time.read.now());
    w.run(59);
    if (lit) w.bench.sub.submit([['things.turn', o.k, { heat: 400 - o.s.heat }], ['fire.light', { k: o.k, t: w.own.time.read.now() }]], 0);
    for (let s = 1; s <= 60; s++) {
      w.run(1);
      if (!B(w).asleep) return [s, all(w)];
    }
    return [99, all(w)];
  };
  const [[sec, hurt], calm] = [run(1), run(0)];
  ok.ok(sec < 10 && hurt < 5, [sec, hurt].join());
  ok.deepEqual(calm, [99, 0]);
});
// 검토 76의 3: 길의 다섯 점을 고루 나눠, 같은 길이 한 토막이면 0이고 열이면 8.67이었다
test('불 사이를 지나며 데는 만큼은 길을 몇 토막으로 떼었나와 상관없다. 불이 길의 어디에 있어도 같고, 빨리 지나면 덜 덴다', () => {
  // 10m 를 sec 초에 간다. cuts 토막으로 떼어, off 불이 길의 가운데에서 벗어난 만큼
  const run = (cuts, sec = 30, off = 0) => {
    const w = scene(Array.from({ length: 24 }, (_, i) => ({ kind: '작은토막', at: { p: [off - 0.45 + 0.3 * (i % 4), 0.2 * Math.floor(i / 8), i % 8 < 4 ? 0.45 : -0.45] } })), { sky: '맑음', light: Array.from({ length: 24 }, (_, i) => ['작은토막', i]), more: { kinds: { 작은토막: box('나무', [0.1, 0.1, 0.12]) } }, people: [man(1, [-5, 0, 0], { dir: [1, 0] })], plans: { 1: [[rest(1e6)]] } }),
      k = w.k(1);
    w.run(122);
    for (let i = 0; i < cuts; i++) {
      const t = w.own.time.read.now(),
        x = (n) => [-5 + (10 * n) / cuts, 0, 0];
      w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { way: [x(i), x(i + 1)], from: t, v: 10 / sec, end: t + sec / cuts }]], 0);
      w.run(sec / cuts);
    }
    ok.ok(w.at(1)[0] > 4.9, '장면이 틀렸다: 못 지나갔다 ' + w.at(1));
    w.run(30);
    return all(w);
  };
  const [one, ...L] = [run(1), run(3), run(10), run(1, 30, -2), run(1, 30, 1.3)];
  ok.ok(one > 1 && L.every((v) => Math.abs(v / one - 1) < 0.1) && run(1, 10) < one / 10, [one, ...L, run(1, 10)].join());
});
test('좁은 데에 실린 힘: 날을 세게 쥐면 베여 놓치고, 버티면 더 베인다. 덜 쥐면 덜 베이고, 자루 · 무딘 날 · 가죽으로 싼 날 · 들고만 있는 날은 안 벤다. 가시도 같은 셈이다', () => {
  const [blind, bore, half, light] = [cut('날', 0, { y: 0.06 }), ...[1, 0.5, 0].map((size) => cut('날', 0, { y: 0.06, bear: 100, size }))];
  ok.ok(blind.held === 0 && bore.held === 1 && blind.hurt > 10 && bore.hurt > 1.2 * blind.hurt, JSON.stringify([blind, bore]));
  ok.ok(half.hurt > 0 && half.hurt < 0.6 * bore.hurt && light.hurt === 0 && light.held === 1, JSON.stringify([half, light]));
  for (const [k, z, y] of [['날', -0.35, 0.03], ['무딘날', 0, 0.06], ['싼날', 0.06, 0.06], ['혹', 0, 0.045]]) ok.deepEqual(((v) => [v.held, v.hurt])(cut(k, z, { y })), [1, 0], k);
  const [prick, soft] = [cut('가시', 0, { y: 0.045 }), cut('가시', 0, { y: 0.045, size: 0 })];
  ok.ok(prick.held === 0 && prick.hurt > 5 && soft.held === 1 && soft.hurt === 0, JSON.stringify([prick, soft]));
});
