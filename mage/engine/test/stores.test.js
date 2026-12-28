// 몸의 0 ~ 100 은 제 몸이 지닌 것의 몫이다. 까닭(몸무게)을 바꿔 본다. 몸무게가 같으면 같다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, rest, pose } from './kit.js';
import { scene } from './kit4.js';
import { points } from '../0-kernel/body.js';
/* 키는 몸무게의 세제곱근을 따른다: 모양이 같은 몸 */ const tall = { 10: 0.92, 30: 1.33, 63: 1.7, 110: 2.05 };
const who = (kg, x = {}) => man(1, [0, 0, 0], { kg, tall: tall[kg], body: { hunger: 20, thirst: 20, tired: 0, sleepy: 0, gut: 0 }, ...x });
// 그 느낌이 93에 이르는 시간
const lasts = (kg, what) => {
  const w = world([who(kg)], [], { 1: [[pose('sit'), rest(1e7)]] }, {}),
    g = () => w.own.bodies.read.all()[0].g[what];
  let h = 0;
  while (g() < 93 && h < 90) {
    w.run(1800);
    h += 0.5;
  }
  return h;
};
test('작은 몸은 지닌 것이 쓰는 것에 견주어 적어 먼저 굶고 먼저 마른다. 넷제곱근만큼 다르다', () => {
  for (const what of ['hunger', 'thirst']) {
    const T = [10, 30, 63, 110].map((kg) => lasts(kg, what));
    for (let i = 1; i < T.length; i++) ok.ok(T[i] > T[i - 1], what + ' ' + T);
    ok.ok(Math.abs(T[0] / T[2] - Math.sqrt(Math.sqrt(10 / 63))) < 0.12, what + ' ' + T);
  }
});
test('같은 것을 먹고 마셔도 작은 몸이 더 많이 풀린다. 제 몸무게만큼씩 먹으면 똑같이 풀린다', () => {
  const eased = (kg, n) => {
    const w = scene([{ kind: '그릇', at: { p: [0.4, 0, 0.3] } }, { kind: '국', n, at: { in: 0 } }], { people: [who(kg, { body: { hunger: 50, thirst: 50, tired: 0, sleepy: 0, gut: 0 } })], plans: { 1: [[{ act: { do: 'gulp', what: { p: [0.4, 0.02, 0.3], like: '국' }, n } }, rest(1e7)]] } }),
      bare = scene([], { people: [who(kg, { body: { hunger: 50, thirst: 50, tired: 0, sleepy: 0, gut: 0 } })], plans: { 1: [[rest(1e7)]] } }),
      g = (w) => w.own.bodies.read.all()[0].g;
    for (const x of [w, bare]) x.run(3 * 3600);
    return ['hunger', 'thirst'].map((k) => g(bare)[k] - g(w)[k]);
  };
  const small = eased(30, 0.15),
    big = eased(63, 0.15),
    same = eased(63, 0.15 * 2.1);
  for (const i of [0, 1]) {
    ok.ok(Math.abs(small[i] / big[i] - 2.1) < 0.1, String([small, big]));
    ok.ok(Math.abs(small[i] - same[i]) < 0.5, String([small, same]));
  }
});
test('같은 짐을 같은 데까지 날라도 작은 몸이 제 지닌 것에 견주어 더 쓴다', () => {
  ok.ok(points(30).kcal > points(63).kcal * 2 && points(63).L < points(30).L / 2);
});
