// 몸의 힘은 하나다. 앓고 춥고 지치고 굶고 다친 만큼 드는 것 · 지는 것 · 던지는 것 · 다리로 받는 것이 함께 준다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, rest, grip, force, carry, go } from './kit.js';
import { more } from './tools.js';
import { fit, limb } from '../0-kernel/might.js';
const kinds = { ...more.kinds, 돌짐: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.28, 0.15, 0.07] }] }, 작은돌: { mat: '돌', parts: [{ block: [0, 0.04, 0], h: [0.04, 0.04, 0.04] }] } },
  M = { ...more, kinds },
  all = (w, kind) => w.T.all().filter((o) => o.kind === kind),
  /* 몸의 처지 */ AILS = {
    앓음: (w, k) => w.own.bodies.do.ail(k, 60),
    지침: (w, k) => w.own.bodies.do.need(k, { tired: 79 }),
    /* 온몸이 2.85도 식었다 */ 추위: (w, k) => w.own.things.do.turn(k, { heat: -2.85, core: -2.85 }),
    '팔 상처': (w, k) => w.own.bodies.do.hurt(k, 'arm', 80),
  };
const lifts = (f = () => {}, x = {}) => {
  const w = world([man(1, [0, 0, 0], x)], [], { 1: [[rest(9)]] }, { more: M });
  f(w, w.k(1));
  return w.bench.from.grasp(w.k(1));
};
const throws = (f = () => {}) => {
  const w = world([man(1, [0, 0, 0])], [{ kind: '작은돌', at: { p: [0.3, 0, 0.1] } }], { 1: [[grip([0.3, 0, 0.1], '작은돌'), force({ hand: 0 }, [0, 0.2, 1], 0.25, 1, { let: 1 }), rest(99)]] }, { more: M });
  f(w, w.k(1));
  w.run(8);
  return w.T.at(all(w, '작은돌')[0].k, w.own.time.read.now()).p[2];
};
const bears = (f = () => {}, x = {}) => {
  const w = world([man(1, [0, 0, 0], x)], [{ kind: '돌짐', at: { p: [0, 0, 0.6] } }], { 1: [[carry({ p: [0, 0, 0.6], like: '돌짐' }), go([3, 0, 0]), rest(99)]] }, { more: M });
  f(w, w.k(1));
  w.run(30);
  return all(w, '돌짐')[0].at.back === w.k(1);
};
test('무엇으로 약해졌든 드는 힘도 던지는 힘도 함께 준다', () => {
  const [a, b] = [lifts(), throws()];
  for (const [n, f] of Object.entries(AILS)) ok.ok(lifts(f) < 0.85 * a && throws(f) < b - 0.2, `${n}: 든다 ${lifts(f)} / ${a}, 던진다 ${throws(f)} / ${b}`);
  /* 짝: 다리를 다친 것은 팔의 힘을 안 줄인다. 온몸이 앓는 만큼만 줄고, 그것은 딴 까닭으로 그만큼 앓는 것과 같다 */ const leg = (heal) => lifts((w, k) => (w.own.bodies.do.hurt(k, 'leg', 80), w.own.bodies.do.ail(k, heal)));
  ok.ok(Math.abs(leg(-32) - a) < 1e-6 && Math.abs(leg(0) - lifts((w, k) => w.own.bodies.do.ail(k, 32))) < 1e-6 && leg(0) < 0.75 * a, [a, leg(-32), leg(0)].join());
});
test('성한 어른이 지는 짐을 앓거나 팔을 다치거나 힘이 반인 사람은 못 진다', () => {
  ok.ok(bears());
  for (const n of ['앓음', '팔 상처']) ok.ok(!bears(AILS[n]), n);
  ok.ok(!bears(undefined, { strong: 6 }));
});
test('한 몸의 힘은 이어져서 준다. 문턱이 없고, 자거나 숨진 몸은 0이다', () => {
  const b = { alive: 1, asleep: 0, strong: 1, sick: 0, wounds: {}, g: { tired: 0, cold: 0, hunger: 0 } };
  let was = 1.1;
  for (let s = 0; s <= 100; s += 5) {
    const v = fit({ ...b, sick: s });
    ok.ok(v < was && was - v < 0.06, s + ' ' + v);
    was = v;
  }
  ok.equal(fit({ ...b, asleep: 9 }) + fit({ ...b, alive: 0 }), 0);
  ok.ok(limb({ ...b, wounds: { leg: 50 } }, 'leg') < 0.7 && limb({ ...b, wounds: { leg: 50 } }, 'arm') === 1);
});
