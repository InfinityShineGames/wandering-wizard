// 살이 뜨겁고 찬 것에 상하고 그것을 느끼는 것. 닿은 데의 온도와 그러고 있은 동안에서만 나온다. 까닭마다 뒤집은 짝을 둔다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest, grip } from './kit.js';
import { scene } from './kit4.js';
import { deep } from '../0-kernel/sear.js';
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  kinds = { 판돌: box('돌', [0.5, 0.05, 1]), 판쇠: box('쇠', [0.5, 0.05, 1]), 판나무: box('나무', [0.5, 0.05, 1]), 조약돌: box('돌', [0.01, 0.01, 0.01]), 주먹돌: box('돌', [0.05, 0.05, 0.05]), 토막: box('나무', [0.1, 0.1, 0.12]), 큰토막: box('나무', [0.12, 0.12, 0.35]), 긴막대: { mat: '나무', parts: [{ rod: [[0, 0.03, -0.6], [0, 0.03, 0.6]], r: 0.03 }] }, 쇠공: box('쇠', [0.04, 0.04, 0.04]), 쇠알: box('쇠', [0.015, 0.015, 0.015]), 부스러기: box('쇠', [0.003, 0.003, 0.003]) },
  who = (p, pose, body = {}) => man(1, p, { body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0, ...body }, at: { p, dir: [0, 1], pose } }),
  set = (first, o = {}) => scene(first, { sky: '맑음', plans: { 1: [[rest(1e6)]] }, ...o, more: { kinds } }),
  B = (w) => w.own.bodies.read.of(w.k(1)),
  all = (w) => Object.values(B(w).wounds).reduce((s, v) => s + v, 0),
  heat = (w, kind, T) => w.own.things.do.turn(w.find(kind).k, { heat: T - (w.find(kind).s.heat ?? 0), ...(w.find(kind).s.spot ? { spot: -w.find(kind).s.spot } : {}) });
test('살이 죽는 데 드는 동안은 책의 값과 두 배 안이다: 물에 담근 살과 불을 쬔 살', () => {
  const S = { T: 33, e: Math.sqrt(0.4 * 1000 * 3500), lead: 0.4 },
    /* 그 깊이(mm)까지 죽는 때 */ when = (x, mm) => {
      let [lo, hi] = [0.01, 1e6];
      for (let i = 0; i < 50; i++) {
        const m = Math.sqrt(lo * hi);
        if (deep(x, S, m) * 2 > mm) hi = m;
        else lo = m;
      }
      return hi;
    };
  /* 깊은 화상까지의 초(Moritz · Henriques 1947) */ for (const [T, sec] of [[45, 10800], [50, 300], [55, 30], [60, 5], [65, 2], [70, 1]]) ok.ok(when({ T, e: 0 }, 0.2) / sec < 2.2 && when({ T, e: 0 }, 0.2) / sec > 0.5, `${T}도 ${when({ T, e: 0 }, 0.2)}초`);
  /* 물집이 잡히기까지의 초(NOAA, FEMA 1988) */ for (const [q, sec] of [[3, 92], [5, 40], [8, 20], [12, 11]]) ok.ok(Math.abs(when({ T: 20, R: 1 / 13, q: q * 1000 }, 0.9) / sec - 1) < 0.3, `${q}kW ${when({ T: 20, R: 1 / 13, q: q * 1000 }, 0.9)}초`);
  /* 짝: 몸의 온도와 해의 빛에는 하루를 있어도 안 상한다 */ ok.equal(when({ T: 38, e: 0 }, 0.01) > 9e5 && when({ T: 20, R: 1 / 13, q: 800 }, 0.01) > 9e5, true);
});
// 70도 돌판에 두 분 누워 있다
const slab = (x) => {
  const w = set([{ kind: '판돌', at: { p: [0, 0, 0] } }], { people: [who([0, 0.1, 0], 'lie')] }),
    k = w.k(1);
  heat(w, '판돌', 70);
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
  if (T !== undefined) heat(w, kind, T);
  if (lit !== undefined) w.own.fire.do.light({ k: w.find(kind).k, t: w.own.time.read.now() - lit });
  w.run(50);
  return { hurt: B(w).wounds.arm ?? 0, held: w.T.held(w.k(1)).length, felt: w.log[1].flatMap((v) => v.felt ?? []) };
};
test('뜨거운 것을 쥐면 그 초에 손이 펴지고, 그 1초에도 덴다. 식은 것은 그대로 쥔다', () => {
  const hot = hold('토막', { T: 800, lit: 3600 }),
    cool = hold('토막');
  ok.ok(hot.hurt > 1 && hot.hurt < 5 && hot.held === 0, JSON.stringify(hot));
  ok.ok(hot.felt.some((f) => f.what === 'pain' && f.where === 'arm' && f.n > 90) && !hot.felt.some((f) => f.what === 'heavy'), JSON.stringify(hot.felt));
  ok.deepEqual([cool.hurt, cool.held], [0, 1]);
  /* 긴 막대는 불이 손까지 번지기 앞에는 들고 다닐 수 있고, 다 번지면 놓친다 */ ok.deepEqual([60, 3600].map((s) => hold('긴막대', { T: 800, lit: s }).held), [1, 0]);
});
test('놓치는 자는 무게와 하나다: 덜 아프면 가벼운 것은 쥐고 있고 무거운 것은 놓친다', () => {
  /* 같은 쇠, 같은 온도라 같은 만큼 아프다. 0.2kg 과 4kg */ ok.deepEqual([hold('쇠알', { T: 59.5 }).held, hold('쇠공', { T: 59.5 }).held], [1, 0]);
  /* 끝까지 아프면 몇 그램짜리도 놓친다. 안 뜨거우면 무거워도 쥐고 있다 */ ok.deepEqual([hold('쇠알', { T: 90 }).held, hold('부스러기', { T: 300 }).held, hold('부스러기').held, hold('쇠공', { T: 30 }).held], [0, 0, 1, 1]);
});
test('무엇에 상했든 팔이 아프면 같은 길로 놓친다. 다리가 아픈 것으로는 안 놓친다', () => {
  const run = (where) => {
    const w = set([{ kind: '쇠공', at: { p: [-0.1, 0, 0.35] } }], { people: [who([0, 0, 0], 'stand')], plans: { 1: [[rest(2), grip([-0.1, 0, 0.35], '쇠공'), rest(1e6)]] } });
    w.run(10);
    w.bench.sub.submit([['bodies.hurt', w.k(1), where, 90]], 0);
    w.run(5);
    return w.T.held(w.k(1)).length;
  };
  ok.deepEqual([run('arm'), run('leg')], [0, 1]);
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
  const w = set([{ kind: '큰토막', at: { p: [d, 0, 0] } }], { people: [who([0, 0, 0], 'lie', { sleepy: 95, tired: 60 })], light: [['큰토막', 0]] }),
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
test('상한 채 있는 동안 줄곧 아프고, 아문 만큼 덜 아프다. 안 상했으면 안 아프다', () => {
  const run = (hurt) => {
    const w = set([], { people: [who([0, 0, 0], 'lie')] }),
      pain = () => w.log[1].filter((v) => v.self).at(-1).self.g.pain;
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
