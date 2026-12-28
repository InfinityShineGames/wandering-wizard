// 잠. 몸이 드는 것이지 마음이 고르는 것이 아니다. 깨어 있게 하는 것(모자라고 상한 만큼 · 몸이 쓰는 힘 · 빛 · 머리를 세운 높이)과 쌓인 졸음이 겨루고, 졸음은 쌓일수록 무엇이든 덮는다. 까닭마다 뒤집은 짝을 둔다
import test from 'node:test';
import ok from 'node:assert/strict';
import { drift, dozes, wakes } from '../0-kernel/sleep.js';
import { stirs } from '../0-kernel/press.js';
import { man, rest, go } from './kit.js';
import { scene } from './kit4.js';
import { NAMES, steady } from './skies.js';
const WELL = { hunger: 5, thirst: 5, tired: 20, sleepy: 60, gut: 0 },
  mild = steady({ ...NAMES['맑음'], air: { day: 22, night: 20 } });
// 옷 입은 어른 하나가 가만히 있는다. 처음 잠든 때와 처음 깬 때(시간), 잔 시간의 합
const body = ({ pose = 'lie', at = 22, hours = 3, step = 300, has, first = [], S = [], acts = [rest(1e7)], who = {}, asleep } = {}) => {
  const w = scene(first, { people: [man(1, [0, 0, 0], { at: { p: [0, 0, 0], dir: [0, 1], pose, ...(asleep ? { asleep: 1 } : {}) }, clad: [{ kind: '옷' }], ...who, body: { ...WELL, ...has } })], plans: { 1: [acts, [rest(1e7)]] }, more: { top: { start: at * 3600, sky: mild, first: S.map((s) => ({ s })) } } }),
    b = () => w.own.bodies.read.all()[0];
  let slept = null,
    woke = null,
    sum = 0;
  for (let t = step; t <= hours * 3600; t += step) {
    w.run(step);
    if (b().asleep) sum += step / 3600;
    if (b().asleep && slept === null) slept = t / 3600;
    if (!b().asleep && (slept !== null || asleep) && woke === null) woke = t / 3600;
  }
  return { slept, woke, sum, w, b: b(), pose: w.own.things.read.pose(b().k) };
};
test('며칠을 깬 몸은 무엇도 못 막는다. 같은 괴로움이 갓 일어난 몸은 못 재운다', () => {
  const pain = { hunger: 100, thirst: 100, sore: 100, cold: 100 };
  for (const [E, day] of [[0, 1], [stirs({ hunger: 100 }, {}), 1.6], [stirs(pain, {}), 3.5], [10 * stirs(pain, {}), 8]]) {
    /* 줄곧 깨어 있으면 언제 드나(날). 몸의 시계가 어디에 있든 그 안에 든다 */ let s = 17,
      m = 0;
    for (; !dozes(s, 1, E) && m < 30 * 1440; m++) s += drift(s, 0, 30);
    ok.ok(m / 1440 < day, `${E} ${m / 1440}일`);
    ok.ok(!dozes(17, -1, E), '갓 일어난 몸');
  }
  const worn = body({ has: { hunger: 100, thirst: 100, sleepy: 94 }, hours: 1 }),
    fresh = body({ has: { hunger: 100, thirst: 100, sleepy: 40 }, hours: 1 });
  ok.ok(worn.slept !== null && fresh.slept === null);
});
test('앉은 채로도 선 채로도 든다. 덜 졸리면 안 든다. 걷는 몸은 더 졸려야 든다', () => {
  for (const pose of ['sit', 'stand']) {
    const nods = body({ pose, at: 11, has: { sleepy: 90 }, hours: 0.2, step: 60 }),
      no = body({ pose, at: 11, has: { sleepy: 60 }, hours: 0.2, step: 60 });
    ok.ok(nods.slept !== null && no.slept === null, pose);
    /* 힘이 빠져 눕는다 */ ok.equal(nods.pose, 'lie');
  }
  const walk = (sleepy) => body({ pose: 'stand', at: 11, has: { sleepy }, hours: 0.1, step: 60, acts: Array.from({ length: 80 }, (_, i) => go([0, 0, i % 2 ? 0 : 6])) });
  const [awake, drops] = [85, 99].map(walk);
  ok.ok(awake.slept === null && drops.slept !== null);
  /* 하던 걸음은 거기서 끊긴다 */ ok.ok(!drops.b.feet);
});
test('어두운 데 누우면 일찍 든다. 볕 아래 누웠거나 어두워도 서 있으면 아직이다', () => {
  const at = (x) => body({ has: { sleepy: 50 }, hours: 0.5, ...x }).slept;
  ok.ok(at({}) !== null);
  ok.equal(at({ at: 12 }), null);
  ok.equal(at({ pose: 'stand' }), null);
});
test('자다가 깬 사람은 까닭이 풀리면 다시 든다', () => {
  ok.ok(!dozes(40, -0.8, 100, 0, 0.14) && dozes(40, -0.8, 5, 0, 0.14));
});
test('크게 모자라면 깨고 조금이면 안 깬다. 깊이 잘 때는 덜 깨고, 작은 것도 셋이 겹치면 깬다', () => {
  const E = (g, w = {}) => stirs(g, w);
  /* 첫잠과 새벽녘 */ ok.ok(!wakes(62, 0, E({ thirst: 80 })) && wakes(35, 0, E({ thirst: 80 })));
  ok.ok(!wakes(35, 0, E({ thirst: 10 })));
  ok.ok(!wakes(35, 0, E({ thirst: 60 })) && wakes(35, 0, E({ thirst: 60, cold: 60, sore: 60 })));
  /* 느낌의 이름은 안 읽는다. 다쳐도 같다 */ ok.equal(E({ thirst: 70 }), E({ cold: 70 }));
  ok.equal(E({ thirst: 70 }), E({}, { arm: 70 }));
  /* 졸림과 지침은 깨우지 않는다 */ ok.equal(E({ sleepy: 100, tired: 100 }), 0);
  const dry = body({ asleep: 1, has: { thirst: 95, sleepy: 50 }, hours: 2 }),
    well = body({ asleep: 1, has: { sleepy: 50 }, hours: 2 });
  ok.ok(dry.woke !== null && well.woke === null);
});
test('깨우는 것은 모자란 양이 아니라 느낌이다: 배를 채운 것이 기운을 안 주어도 덜 깬다', () => {
  /* 삭지 않는 것으로 배를 채운 사람과 빈 배의 사람. 둘 다 똑같이 굶었다 */ const woke = (n) => {
    const w = scene([], { people: [man(1, [0, 0, 0], { at: { p: [0, 0, 0], dir: [0, 1], pose: 'lie', asleep: 1 }, clad: [{ kind: '옷' }], body: { ...WELL, hunger: 90, sleepy: 45 } })], plans: { 1: [[rest(1e7)]] }, more: { top: { start: 82800, sky: mild } } }),
      k = w.own.bodies.read.all()[0].k;
    if (n) w.own.things.do.gain({ kind: '돌', n, s: { heat: 37 } }, { gut: k }, 999);
    const near = w.bench.sense.near(k).self.g.hunger;
    for (let m = 1; m <= 60; m++) {
      w.run(60);
      if (!w.own.bodies.read.of(k).asleep) return { m, near };
    }
    return { m: 999, near };
  };
  const [empty, stuffed] = [0, 0.05].map(woke);
  ok.ok(stuffed.near < empty.near && stuffed.m > empty.m, JSON.stringify([empty, stuffed]));
});
test('누운 몸은 뒤척여 한 데가 오래 안 눌린다. 앉은 몸은 배긴다', () => {
  const sore = (pose) => body({ pose, at: 10, hours: 4, has: { sleepy: 20 } }).b.g.sore,
    [lie, sit] = ['lie', 'sit'].map(sore);
  ok.ok(lie > 0.5 && lie < 20 && sit > 2 * lie, [lie, sit].join());
});
