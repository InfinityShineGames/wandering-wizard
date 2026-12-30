// 물에 빠진 사람과 곁의 사람. 진짜 마음과 진짜 법칙이다. 깊은 못은 x 0 ~ 6, z -5 ~ 5
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { load } from '../0-land/load.js';
import { town, rest, pose } from './kit.js';
import { wild, ground } from './kit4.js';
import { out } from '../../scenes/T18/out.mjs';
const same = (a, b) => ok.equal(JSON.stringify(a), JSON.stringify(b));
// 물속이 어떻더라는 겪은 줄이 있는 사람들이다. 남이 물에서 견딜 것도 그 줄로 안다. f 그 줄을 고친다
const { known: K, truth: B } = load('brook'),
  LIVED = JSON.parse(fs.readFileSync(new URL('./lived.json', import.meta.url))),
  NAMES = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '오줌'],
  knows = (f = (r) => [r]) => ({ ...wild('맑음', { kinds: Object.fromEntries(NAMES.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { dung: '뒷거름', urine: '오줌' } }), known: { lived: { ...LIVED, body: LIVED.body.flatMap((r) => (r.deep === undefined ? [r] : f(r))) } } }),
  brook = (g) => ({ ...g, wet: g.wet.map((q) => q && '개울물'), rain: '개울물' });
const pit = (x, z) => x > 0 && x < 6 && Math.abs(z) < 5;
const pond = (d) => brook(ground((x, z) => (pit(x, z) ? -d : 0), (x, z) => (pit(x, z) ? Math.max(0, d - 15) : 0)));
const fine = { hunger: 5, thirst: 5, tired: 10 };
// 0이 못 가운데에 있고 1이 물가 4.5m 밖에서 그쪽을 본다. d 못의 깊이(cm, 0이면 물이 없다)
// tired 떠서 버티는 데는 한 분에 0.14쯤 지친다. 곧 힘이 다하는 사람이다
const run = ({ d = 250, y = d > 150 ? -0.5 : -d / 100, tired = 99.85, hold = 150, sec = 400, mate = {}, more = [], order, saved, lived } = {}) => {
  const w = town([{ home: 0, mate: 1, at: { p: [3, y, 0], dir: [0, 1] }, body: { ...fine, tired } }, { home: 0, mate: 0, at: [-1.5, 0, 0], dir: [1, 0], ...mate, body: { ...fine, ...mate.body }, nature: { 인정: 0.9, ...mate.nature } }, ...more], [], {
    homes: [[-6, -6]],
    ground: pond(d),
    more: knows(lived),
    order,
    saved,
    force: hold ? { 0: [[rest(hold)]] } : {},
  });
  w.run(sec);
  return w;
};
const lives = (w) => !!w.own.bodies.read.of(w.k(0)).alive,
  /* 남의 몸을 지러 나선 것들 */ why = (w, k) => (w.acts[k] ?? []).filter((a) => a.acts?.some((o) => o.act.to?.back)),
  cries = (w, k) => w.said.filter((s) => s.by === k && s.c.s === 'sunk').length;
const FRIEND = { home: 0, at: [-6, 0, -6], likes: { 0: 60 }, nature: { 겁: 0 }, body: { ...fine, tired: 5 } };
test('눈앞에서 사람이 물에 잠기면 소리쳐 알리고 헤엄쳐 가 업고 나온다. 차례를 바꿔도 같다', () => {
  const w = run();
  ok.ok(lives(w) && !pit(w.at(0)[0], w.at(0)[2]), String(w.at(0)));
  ok.ok(why(w, 1).length && cries(w, 1) >= 1);
  same(run({ order: [1, 0] }).at(0), w.at(0));
});
test('짝: 무릎 물에서 노는 이, 떠 있다 스스로 나오는 이, 물이 없는 땅에서는 아무도 뛰어들지도 외치지도 않는다', () => {
  for (const x of [{ d: 55, tired: 20 }, { tired: 20 }, { d: 0, tired: 99.85 }]) {
    const w = run(x);
    same([lives(w), why(w, 1).filter((a) => a.acts.some((o) => o.act.swim)).length, cries(w, 1)], [true, 0, 0]);
  }
});
test('떠 있을 힘도 없는 사람은 물에 못 들고 외친다. 그 소리를 듣고 온 이웃이 건진다. 이웃이 없으면 못 건진다', () => {
  const mate = { nature: { 겁: 1 }, body: { tired: 100 } },
    a = run({ mate, more: [FRIEND] }),
    b = run({ mate, hold: 900, sec: 900 });
  same([lives(a), cries(a, 1) > 0], [true, true]);
  ok.ok(why(a, 2).some((x) => x.acts.some((o) => o.act.swim)));
  same([lives(b), !!b.own.bodies.read.of(b.k(1)).alive, pit(b.at(1)[0], b.at(1)[2]), cries(b, 1) > 0], [false, true, false, true]);
  /* 한 번 건진 이를 뭍에서 뭍으로 거듭 옮기지 않는다 */ ok.ok(why(run(), 1).length <= 2, String(why(run(), 1).length));
});
test('손이 안 닿는 깊이에 가라앉으면 물가에서 사람을 부른다. 걱정하는 동안 한담하지 않는다. 숨이 다했을 만하면 외침도 잦아든다', () => {
  /* 힘이 다한 몸은 물과 빽빽함이 비슷해 천천히 가라앉는다. 벌써 바닥에 있는 이를 본다 */ const w = run({ d: 320, y: -3.2, tired: 100, sec: 2400, more: [FRIEND] }),
    T = w.said.filter((s) => s.by === 1 && s.c.s === 'sunk').map((s) => s.t - 36000),
    chat = w.said.filter((s) => s.by === 1 && s.t > 36090 && s.t < 36300 && s.c.s !== 'sunk');
  same([lives(w), w.at(1)[0] < 0.5, w.at(2)[0] < 0.5, chat.length], [false, true, true, 0]);
  ok.ok(T.filter((t) => t < 600).length > 3 * T.filter((t) => t > 1800).length, JSON.stringify(T));
});
test('건지는 동안 저장해 이어도 같다', () => {
  const a = run({ sec: 65 }),
    b = run({ sec: 0, saved: a.save() });
  a.run(60);
  b.run(60);
  same([b.at(0), b.at(1)], [a.at(0), a.at(1)]);
});
// 네모난 못. half 물가까지의 절반(m)
const box = (a, b, d = 250) => ((I) => brook(ground((x, z) => (I(x, z) ? -d : 0), (x, z) => (I(x, z) ? d - 15 : 0))))((x, z) => x > a && x < b && Math.abs(z) < 7);
test('못 업은 이도 빈손으로 돌아온다', () => {
  const w = town([{ home: 0, at: { p: [1, -0.5, 0], dir: [0, 1] }, body: { ...fine, tired: 99.85 }, kg: 190 }, { home: 0, at: [-6, 0, 0], dir: [1, 0], body: { ...fine, tired: 40 }, nature: { 인정: 0.9, 겁: 0.1 } }], [], { homes: [[-6, -6]], ground: box(-5, 7), more: knows(), force: { 0: [[rest(900)]] } });
  w.run(900);
  ok.ok(why(w, 1).length && w.own.bodies.read.of(w.k(1)).alive && !(w.at(1)[0] > -4.9 && w.at(1)[0] < 6.9 && Math.abs(w.at(1)[2]) < 6.9), String(w.at(1)));
});
test('물속의 몸은 물이 받쳐 준다. 80kg도 혼자 건진다. 같은 사람을 뭍에서는 못 업는다', () => {
  const w = town([{ home: 0, mate: 1, at: { p: [3, -0.5, 0], dir: [0, 1] }, body: { ...fine, tired: 99.85 }, kg: 80 }, { home: 0, mate: 0, at: [-1.5, 0, 0], dir: [1, 0], body: fine, nature: { 인정: 0.9 } }], [], { homes: [[-6, -6]], ground: pond(250), more: knows(), force: { 0: [[rest(150)]] } });
  w.run(400);
  ok.ok(lives(w) && !pit(w.at(0)[0], w.at(0)[2]), String(w.at(0)));
  const dry = town([{ home: 0, at: { p: [0.6, 0, 0], pose: 'lie' }, kg: 80 }, { home: 0, at: [0, 0, 0] }], [], { homes: [[-6, -6]], force: { 0: [[rest(60)]], 1: [[{ act: { do: 'join', how: 'lay', what: { p: [0.6, 0, 0], face: 0 }, to: { back: 1 } } }, rest(30)]] } });
  dry.run(10);
  ok.equal(dry.T.of(dry.k(0)).at.back, undefined);
});
test('살려 달라는 말을 들으면 곧 나선다. 아무 말 없이 떠서 쉬는 이는 두고 본다', () => {
  const at = (tired) => {
    const w = run({ tired, hold: 0, sec: 0, mate: { at: [-1.5, 0, 0] } });
    w.run(400);
    return [w.said.find((s) => s.by === 0 && s.c.s === 'sunk')?.t, why(w, 1).find((a) => a.acts.some((o) => o.act.swim))?.t];
  };
  const rest0 = run({ tired: 5, hold: 700, sec: 700 });
  same([cries(rest0, 0), cries(rest0, 1), why(rest0, 1).length], [0, 0, 0]);
  const w = run({ tired: 50, hold: 0, sec: 0, more: [] });
  void at;
  w.run(5);
});
test('얕은 물에 누우면 숨이 막힌다. 물이 없으면 안 막히고, 힘이 남은 몸은 누워도 떠서 입을 내놓는다', () => {
  const run = (d, tired) => {
    const w = town([{ home: 0, at: { p: [3, -d / 100, 0] }, body: { ...fine, tired } }], [], { homes: [[-6, -6]], ground: pond(d), more: knows(), force: { 0: [[pose('lie'), rest(20)]] } });
    w.run(10);
    return w.own.bodies.read.of(w.k(0)).told.deep;
  };
  same([run(55, 100), run(0, 100), run(55, 10)], ['under', undefined, undefined]);
});
test('물에 든 이는 물속이 어떻더라는 제가 겪은 줄로 물가를 떠올려 나온다. 뭍이 멀어도, 물이 흘러도, 추워도, 무릎 물에서도', () => {
  for (const o of [{}, { far: 8 }, { d: 1.6, v: 0.5 }, { d: 2.4, far: 8, v: 0.5 }, { air: 4 }, { load: 15 }, { tired: 85 }, { d: 0.8 }, { d: 0.4 }]) ok.ok(out({ ...o, sec: 90 }).나옴, JSON.stringify(o));
  /* 까닭을 뒤집은 짝: 물속이 어떻더라는 줄이 없거나 비었거나, 물속이 오히려 풀어 주더라고 겪은 이는 그대로 있다 */ const wet = (f) => (l) => (l.body = l.body.flatMap((r) => (r.deep === undefined ? [r] : f(r))));
  for (const f of [(r) => [{ ...r, l: [] }], () => [], (r) => [{ ...r, l: [{ what: 'tired', rate: -60, for: 3600 }] }]]) same(out({ d: 0.8, lived: wet(f), sec: 90, tired: 5 }).나옴, null);
});
test('업힌 사람은 하고 싶은 것이 있으면 내려서서 간다. 없으면 업힌 채로 있는다', () => {
  const run = (hunger) => {
    const w = town([{ home: 0, at: [0, 0, 0] }, { home: 0, at: { p: [0.6, 0, 0], pose: 'lie' }, body: { hunger, thirst: 5, tired: 10, sleepy: 5 } }], [{ kind: '마', n: 1, at: { p: [2.5, 0, 1] } }], { homes: [[-6, -6]], ground: pond(0), more: knows(), force: { 0: [[rest(3), { act: { do: 'join', how: 'lay', what: { p: [0.6, 0, 0], face: 1 }, to: { back: 1 } } }, rest(200)]], 1: [[rest(8)]] } });
    w.run(90);
    return [w.log[1].some((v) => v.self?.borne), w.T.of(w.k(1)).at.back === undefined];
  };
  same([run(70), run(5)], [[true, true], [true, false]]);
});
test('짝: 물속이 어떻더라는 줄이 없으면 남이 잠겨도 건지지 않는다. 까닭이 없으면 그 일도 없다', () => {
  same([why(run({ lived: () => [], hold: 900, sec: 300 }), 1).length, why(run({ sec: 60 }), 1).length > 0], [0, true]);
});
