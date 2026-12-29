// 반사(2-law/reflex). 살에 닿아 생긴 느낌이 1초 새 한 칸 넘게 오르면 그 살은 닿은 것에서 떨어지는 쪽으로 힘을 낸다. 판단은 없다: 여기의 몸은 차례대로만 한다. 까닭마다 뒤집은 짝을 둔다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest, grip } from './kit.js';
import { scene } from './kit4.js';
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }),
  kinds = { 주먹돌: box('돌', [0.05, 0.05, 0.05]), 쇠알: box('쇠', [0.015, 0.015, 0.015]), 쇠공: box('쇠', [0.04, 0.04, 0.04]), 판돌: box('돌', [0.5, 0.05, 0.5]), 판쇠: box('쇠', [0.5, 0.05, 0.5]), 판나무: box('나무', [0.5, 0.05, 0.5]), 불씨: box('돌', [0.02, 0.02, 0.02]), 누름돌: box('돌', [0.3, 0.15, 0.4]) },
  who = (p, pose, x = {}) => man(1, p, { ...x, body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0, ...x.body }, at: { p, dir: [0, 1], pose } }),
  set = (first, people, plan) => scene(first, { sky: '맑음', people, plans: { 1: [plan] }, more: { kinds } }),
  B = (w) => w.own.bodies.read.of(w.k(1)),
  now = (w) => w.own.time.read.now(),
  at = (w, k = w.k(1)) => w.own.things.read.at(k, now(w)).p,
  far = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]),
  act = (g, bear) => (bear === undefined ? g : { ...g, act: { ...g.act, bear } }),
  /* 온도를 바꾸고 그 초부터 닿은 것으로 세게 있던 데에 다시 놓는다 */ heat = (w, k, T) => {
    w.own.things.do.turn(k, { heat: T - (w.T.of(k).s.heat ?? 0) });
    const o = w.T.of(k);
    if (!o.at.hand) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at }]], 0);
  };
// 쥔다. { held 끝에도 쥐었나, hurt 팔의 상처, T 끝의 온도 }. x { bear 실은 버틸 양, man 사람의 물성, slow 쥔 뒤 초마다 오르는 도, sec 쥐고 볼 동안 }
const hold = (kind, T, x = {}) => {
  const w = set([{ kind, at: { p: [-0.1, 0, 0.35] } }], [who([0, 0, 0], 'stand', x.man)], [rest(2), act(grip([-0.1, 0, 0.35], kind), x.bear), act(rest(1e6), x.bear)]),
    k = w.find(kind).k;
  if (!x.slow) heat(w, k, T);
  w.run(4);
  for (let t = 0; t < (x.sec ?? (x.slow ? 40 : 10)); t++) {
    if (x.slow && w.T.of(k).at.hand) w.own.things.do.turn(k, { heat: x.slow }), w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { ...w.T.of(k).at }]], 0);
    w.run(1);
  }
  return { held: w.T.held(w.k(1)).length, hurt: B(w).wounds.arm ?? 0, T: w.T.of(k).s.heat };
};
test('모르고 쥔 뜨거운 것은 그 초에 놓친다. 내다본 만큼을 실은 몸짓은 쥐고 있고 그만큼 덴다. 내다본 것보다 뜨거우면 알고도 놓친다', () => {
  /* 60도 돌은 1초에 44가 오른다 */ ok.deepEqual([hold('주먹돌', 60).held, hold('주먹돌', 60, { bear: 50 }).held, hold('주먹돌', 60, { bear: 40 }).held], [0, 1, 0]);
  /* 100도는 끝까지 오른다. 끝까지 실어야 쥔다. 한 분을 쥐고 있으면 그만큼 덴다 */ const [blind, short, ready] = [hold('주먹돌', 100, { sec: 70 }), hold('주먹돌', 100, { bear: 50, sec: 70 }), hold('주먹돌', 100, { bear: 100, sec: 70 })];
  ok.deepEqual([blind.held, short.held, ready.held], [0, 0, 1]);
  ok.ok(blind.hurt > 0 && short.hurt === blind.hurt && ready.hurt > 3 * blind.hurt, JSON.stringify([blind, short, ready]));
  /* 짝: 안 뜨거우면 싣든 안 싣든 쥐고 있고 안 덴다 */ ok.deepEqual([hold('주먹돌', 40), hold('주먹돌', 40, { bear: 100 })].map((x) => [x.held, x.hurt]), [[1, 0], [1, 0]]);
});
test('놓치는 것은 오른 빠르기만 읽는다: 무게도 힘도 나이도 아니다. 찬 쇠도 같은 길이다', () => {
  ok.deepEqual([hold('쇠알', 59.5).held, hold('쇠공', 59.5).held], [0, 0]);
  const kid = { man: { age: 8, tall: 1.25, kg: 25, strong: 4 } },
    ox = { man: { strong: 120 } };
  ok.deepEqual([hold('쇠알', 59.5, kid).held, hold('쇠알', 59.5, ox).held, hold('쇠알', 45, kid).held, hold('쇠알', 45, ox).held], [0, 0, 1, 1]);
  /* -20도 쇠는 1초에 여든 남짓 오른다 */ ok.deepEqual([hold('쇠공', -20).held, hold('쇠공', -20, { bear: 90 }).held, hold('쇠공', -20, { bear: 80 }).held], [0, 1, 0]);
});
test('천천히 데워지면 반사가 없다: 끝까지 아파도 쥐고 있고 그동안 덴다. 빨리 데워지면 놓친다', () => {
  const [slow, fast] = [hold('주먹돌', 0, { slow: 2 }), hold('주먹돌', 0, { slow: 30 })];
  ok.ok(slow.held === 1 && slow.T > 90 && slow.hurt > 1, JSON.stringify(slow));
  ok.ok(fast.held === 0 && fast.hurt < slow.hurt, JSON.stringify(fast));
});
// 닿는다. { moved 옮겨 간 거리, on 아직 닿았나, hurt 상처의 합, asleep }. x { pose, asleep, bear, tie 돌에 매였나, dead, sec 볼 동안 }
const lie = (kind, T, x = {}) => {
  const w = set([{ kind, at: { p: [0, 0, 0] } }], [who([0, 0.1, 0], x.pose ?? 'lie', { body: x.asleep ? { sleepy: 60 } : {} })], [act(rest(1e6), x.bear)]),
    k = w.find(kind).k,
    p0 = at(w);
  if (x.asleep) w.own.bodies.do.sleep(w.k(1), now(w) - 3600);
  w.run(2);
  if (x.tie) w.bench.sub.submit([['joins.tie', { a: w.k(1), pa: [0, 0.1, 0], b: k, pb: [0, 0.1, 0], by: { fit: 1 }, firm: 1 }]], 0, '대역');
  if (x.dead) w.own.bodies.do.die(w.k(1), now(w), '대역');
  heat(w, k, T);
  w.run(x.sec ?? 10);
  return { moved: Math.round(far(at(w), p0) * 100) / 100, on: w.bench.from.bonds.of(w.k(1)).some((b) => b.k === k && b.C > 0), hurt: Object.values(B(w).wounds).reduce((s, v) => s + v, 0), asleep: !!B(w).asleep };
};
test('뜨거워진 돌 위의 몸은 서 있든 앉았든 누웠든 그 초에 물러나 덜 덴다. 미지근하면 그대로 있다. 찬 쇠에서도 물러나고 찬 나무에서는 그대로다', () => {
  const stay = lie('판돌', 100, { bear: 100, sec: 70 });
  for (const pose of ['stand', 'sit', 'lie']) {
    const v = lie('판돌', 100, { pose });
    ok.ok(v.moved > 0.5 && !v.on && v.hurt > 0, pose + JSON.stringify(v));
  }
  ok.ok(stay.moved === 0 && stay.on && stay.hurt > 3 * lie('판돌', 100, { sec: 70 }).hurt, JSON.stringify(stay));
  ok.deepEqual([lie('판돌', 40).moved, lie('판돌', 40).hurt], [0, 0]);
  ok.ok(lie('판쇠', -30).moved > 0.5 && lie('판나무', -30).moved === 0);
  /* 덜 뜨거우면 덜 세게 민다 */ ok.ok(lie('판돌', 60).moved > 0.1 && lie('판돌', 60).moved < lie('판돌', 100).moved, JSON.stringify([lie('판돌', 60), lie('판돌', 100)]));
});
test('움직이는지는 있는 힘과 붙듦이 정한다: 매인 몸과 숨진 몸은 그대로 덴다. 자는 몸도 물러나고, 버틸 양을 실은 채 잠든 몸은 못 버틴다', () => {
  const [free, tied, dead, asleep, bore] = [lie('판돌', 100, { sec: 70 }), lie('판돌', 100, { tie: 1, sec: 70 }), lie('판돌', 100, { dead: 1 }), lie('판돌', 100, { asleep: 1 }), lie('판돌', 100, { asleep: 1, bear: 100 })];
  ok.ok(tied.moved === 0 && tied.on && tied.hurt > 3 * free.hurt, JSON.stringify([free, tied]));
  ok.ok(dead.moved === 0 && dead.on, JSON.stringify(dead));
  ok.ok(asleep.moved > 0.5 && !asleep.asleep && bore.moved > 0.5, JSON.stringify([asleep, bore]));
  /* 짝: 미지근한 돌에서는 자는 이가 그대로 잔다 */ ok.deepEqual(((v) => [v.moved, v.asleep])(lie('판돌', 40, { asleep: 1 })), [0, true]);
});
test('자는 몸 위에 떨어진 불씨: 몸이 빠지고 불씨는 제 자리에 남아 바닥에 떨어진다. 식은 것은 그대로 얹혀 있다. 깔린 몸은 못 빠진다', () => {
  const run = (kind, T) => {
    const w = set([{ kind, at: { p: [0, 0.6, 0.3] } }], [who([0, 0, 0], 'lie', { body: { sleepy: 60 } })], [rest(1e6)]),
      k = w.find(kind).k,
      p0 = at(w);
    w.own.bodies.do.sleep(w.k(1), now(w) - 3600);
    w.own.things.do.turn(k, { heat: T - (w.T.of(k).s.heat ?? 0) });
    w.run(20);
    return { moved: Math.round(far(at(w), p0) * 100) / 100, on: w.T.of(k).at.on === w.k(1), at: at(w, k), hurt: Object.values(B(w).wounds).reduce((s, v) => s + v, 0), asleep: !!B(w).asleep };
  };
  const [hot, cool, big] = [run('불씨', 600), run('불씨', 30), run('누름돌', 600)];
  ok.ok(hot.moved > 0.5 && !hot.on && far(hot.at, [0, 0, 0.3]) < 0.05 && hot.at[1] < 0.05 && !hot.asleep && hot.hurt < 1, JSON.stringify(hot));
  ok.deepEqual([cool.moved, cool.on, cool.asleep, cool.hurt], [0, true, true, 0]);
  ok.ok(big.moved === 0 && big.on && big.hurt > 20, JSON.stringify(big));
});
// 발이나 등이 뜨거운 판돌에 닿는다. walls 막힌 쪽의 수, body 곁에 누운 숨진 이의 자리, till 버티는 동안(초). { moved, on, hurt }
const pen = (T, { walls = 0, body, till, pose = 'stand', sec = 10 } = {}) => {
  const W = [[[0.61, 0, 0], '담'], [[-0.61, 0, 0], '담'], [[0, 0, 0.61], '담2'], [[0, 0, -0.61], '담2']].slice(0, walls).map(([p, kind]) => ({ kind, at: { p } })),
    more = { 담: box('돌', [0.1, 1, 1.5]), 담2: box('돌', [1.5, 1, 0.1]) },
    w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }, ...W], { sky: '맑음', people: [who([0, 0.1, 0], pose), ...(body ? [man(2, body, { at: { p: body, dir: [0, 1], pose: 'lie' } })] : [])], plans: { 1: [till ? [act(rest(till), 100), rest(1e6)] : [rest(1e6)]], ...(body ? { 2: [[rest(1e6)]] } : {}) }, more: { kinds: { ...kinds, ...more } } }),
    k = w.find('판돌').k,
    p0 = at(w);
  w.run(2);
  if (body) w.own.bodies.do.die(w.k(2), now(w), '대역');
  heat(w, k, T);
  w.run(sec);
  return { moved: far(at(w), p0), on: w.bench.from.bonds.of(w.k(1)).some((b) => b.k === k && b.C > 0), hurt: Object.values(B(w).wounds).reduce((s, v) => s + v, 0) };
};
test('버티던 몸짓이 그치면 그때 물러난다: 다 오른 아픔도 닿아 있는 동안은 살을 민다. 손도 발도 등도 같다. 미지근하면 그대로다', () => {
  for (const pose of ['stand', 'lie']) {
    const [once, bore, warm] = [pen(100, { pose }), pen(100, { pose, till: 6 }), pen(40, { pose, till: 6 })];
    ok.ok(once.moved > 0.5 && !once.on && bore.moved > 0.5 && !bore.on && bore.hurt > once.hurt, pose + JSON.stringify([once, bore]));
    ok.deepEqual([warm.moved, warm.hurt], [0, 0]);
  }
  const w = set([{ kind: '주먹돌', at: { p: [-0.1, 0, 0.35] } }], [who([0, 0, 0], 'stand')], [rest(2), act(grip([-0.1, 0, 0.35], '주먹돌'), 100), act(rest(4), 100), rest(1e6)]);
  heat(w, w.find('주먹돌').k, 500);
  w.run(5);
  ok.equal(w.T.held(w.k(1)).length, 1);
  w.run(6);
  ok.equal(w.T.held(w.k(1)).length, 0);
});
test('가까운 쪽이 막혔으면 트인 쪽으로 물러난다. 네 쪽이 다 막혔으면 못 물러나고 더 덴다. 곁에 누운 몸은 거기서 멀어지는 것을 안 막는다', () => {
  const [three, four] = [pen(100, { walls: 3, sec: 30 }), pen(100, { walls: 4, sec: 30 })];
  ok.ok(!three.on && three.moved > 0.5 && four.on && four.hurt > 1.5 * three.hurt, JSON.stringify([three, four]));
  for (const body of [[0.3, 0, 0], [-0.3, 0, 0], [0, 0, 0.3]]) ok.ok(((v) => !v.on && v.moved > 0.5)(pen(100, { body })), JSON.stringify([body, pen(100, { body })]));
});
