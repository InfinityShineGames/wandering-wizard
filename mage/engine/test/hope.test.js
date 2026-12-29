// 숨을 보고 듣고 살로 아는 것과, 그 몸이 더 겪으리라고 믿는 만큼. 까닭을 뒤집은 짝으로 적는다
import test from 'node:test';
import assert from 'node:assert/strict';
import { yard, K } from '../../scenes/tmp/kit.mjs';
import { make as folk } from '../2-mind/people.js';
const R = { act: { do: 'rest' }, for: 1e5 };
// 1이 [0,0,0]에 앉아 z 만큼 앞의 2를 본다. dead 숨이 멎었다, h 몇 시, gasp 모자란 숨, fires 그 곁의 불, free 1이 제 마음대로 한다
const pair = ({ z = 1.2, dead, h = 12, gasp, fires = 0, free, back, knew } = {}) => {
  const twigs = Array.from({ length: fires }, (_, i) => ({ kind: '나뭇가지', at: { p: [0.3 + (i % 2) * 0.1, 0, -z - 0.4 + i * 0.09] } })),
    w = yard({ n: 6, food: ['익은 마'], H: 0, h, x: 60, force: { 1: free ? [[{ act: { do: 'rest' }, for: 4 }]] : [[R]], 2: [[R]] }, more: twigs,
      who: [{ face: 0, at: { pose: 'sit' }, p: [0, 0, 0], home: 0, nature: { 인정: 0.8 }, likes: { 1: 75 }, body: { hunger: 20, thirst: 5, tired: 0, sleepy: 0 } }, { face: 1, at: { pose: 'sit' }, p: [0, 0, -z], home: 0 }] }),
    [a, b] = [w.k(1), w.k(2)],
    t = () => w.own.time.read.now();
  if (dead) w.bench.sub.submit([['bodies.die', b, t(), 'breath']], b);
  if (gasp) w.bench.sub.submit([['bodies.gasp', b, gasp, t(), -1]], b);
  w.run(2);
  const m = w.mind(1);
  m.rel[1] = { like: 75, sore: 0, no: -1e9, base: 75 };
  m.who[1] = { f: 0, nm: '세찬', told: 1, kin: 1 };
  if (back) m.revived = back;
  /* 숨이 없는 줄 안 지 knew 초 */ if (knew) m.mute = { 1: m.t - knew };
  /* 알 것을 다 안 뒤에 불이 붙는다 */ for (const o of w.own.things.read.all().filter((x) => fires && x.kind === '나뭇가지')) (w.own.things.do.turn(o.k, { heat: 500 }), w.own.fire.do.light({ k: o.k, t: t() }));
  return { w, m, him: () => w.bench.sense.round(a).people[0], hears: () => w.bench.sense.near(a).heard.some((o) => o.noise === 'breath') };
};
test('가까이서 밝으면 가슴이 오르내리는지 보이고, 멀거나 캄캄하면 어느 쪽인지 모른다. 숨진 이의 손은 쉬는 이의 손과 같아 보인다', () => {
  const see = (o) => pair(o).him();
  assert.equal(see({}).breath, 1);
  assert.equal(see({ dead: 1 }).breath, 0);
  for (const o of [{ z: 5 }, { h: 3 }]) for (const dead of [0, 1]) assert.equal(see({ ...o, dead })?.breath, undefined, JSON.stringify(o));
  assert.equal(see({ dead: 1 }).act, 'rest');
  assert.ok(!JSON.stringify(see({ dead: 1 })).includes('alive'));
});
test('헐떡이는 숨은 곁에서 들린다. 가만히 쉬는 숨과 숨 없는 몸은 안 들린다', () => {
  assert.ok(pair({ gasp: 50 }).hears());
  assert.ok(!pair({}).hears());
  assert.ok(!pair({ gasp: 50, dead: 1 }).hears());
});
test('숨이 없는 줄 안 뒤로 바라는 만큼이 준다. 오래 멎었다가 돌아온 것을 본 사람은 그만큼 더 기다리고, 산 이는 그대로다', () => {
  const { hope } = folk({ kinds: K.kinds }),
    left = (o, sec) => (({ w }) => (w.run(sec), hope(w.mind(1), 1)))(pair(o));
  assert.equal(left({ free: 1 }, 60), 1);
  const [near, far, back] = [left({ dead: 1, free: 1 }, 60), left({ dead: 1, z: 5 }, 60), left({ dead: 1, back: 600, free: 1 }, 60)];
  assert.ok(near < 0.1, String(near));
  /* 짝: 멀어서 모르면 그대로 바란다 */ assert.deepEqual([far, back], [1, 1]);
});
test('숨이 없다가 도로 쉬는 것을 보면 그만큼 더 기다릴 줄 안다', () => {
  const meets = (o) => (({ w, m }) => (w.bench.minds.get(w.k(1)).receive(w.bench.sense.round(w.k(1))), [Math.round((m.revived ?? 0) / 10) * 10, 1 in m.mute]))(pair({ knew: 120, ...o }));
  assert.deepEqual(meets({}), [120, false]);
  /* 짝: 여전히 없거나, 멀어서 모르면 안 고친다 */ assert.deepEqual([meets({ dead: 1 }), meets({ z: 5 })], [[0, true], [0, true]]);
});
test('숨이 없는 줄 아는 이를 위해서는 불에 손을 안 넣는다. 짝: 그러다 돌아온 것을 본 사람과, 숨이 없는 줄 모르는 사람은 넣는다', () => {
  const grips = (o) => (({ w }) => (w.run(20), w.did(1).filter((d) => d.act.how === 'grip' && d.act.what.like === '나뭇가지').length))(pair({ z: 1.5, fires: 10, free: 1, h: 10, dead: 1, ...o }));
  const [knows, back, not] = [grips({ knew: 60 }), grips({ knew: 60, back: 600 }), grips({})];
  assert.ok(knows === 0 && back > 0 && not > 0, JSON.stringify([knows, back, not]));
});
test('업은 몸은 캄캄해도 등으로 안다: 산 이의 가슴은 오르내리고 살이 따뜻하다. 숨이 멎고 식은 몸은 둘 다 없다', () => {
  const on = ({ dead, heat }) => {
    const { w } = pair({ dead, h: 3 }),
      [a, b] = [w.k(1), w.k(2)];
    if (heat !== undefined) w.own.things.do.turn(b, { heat, core: heat });
    w.bench.sub.submit([['things.move', b, 1, w.own.things.read.of(b).at, { back: a }]], 0);
    return w.bench.sense.near(a).self.touch.back[0];
  };
  const [live, cold] = [on({}), on({ dead: 1, heat: -20 })];
  assert.equal(live.breath, 1);
  assert.equal(cold.breath, 0);
  assert.ok(Math.abs(live.warm) <= 2 && cold.warm < -10, JSON.stringify([live, cold]));
});
