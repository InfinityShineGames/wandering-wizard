// 만드는 일과 살림을 하는 마음. 할 일을 시키지 않는다: 있는 것과 아는 것과 배고픔만 놓고 며칠 몇 시간을 살린다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, one, live } from './yard.js';
const HOME = [{ name: '물가', p: [6, 0, 6], r: 1.5 }, { name: '마밭', p: [5, 0, -4], r: 2 }],
  /* 집 안: 화로와 솥, 땔감 받침 곁의 나뭇가지, 선반 삼은 바닥의 먹을 것. 밭은 9m 떨어져 있다 */ house = (more = [], { fuel = 6, raw = 4 } = {}) => [
    { kind: '화로', at: { p: [-4, 0, -4] } },
    { kind: '솥', at: { p: [-4.065, 0.619, -4] } },
    ...(fuel ? [{ kind: '나뭇가지', n: fuel, at: { p: [-4.6, 0, -2.6] } }] : []),
    ...(raw ? [{ kind: '마', n: raw, at: { p: [-3, 0, -5.2] } }] : []),
    ...more,
  ],
  field = (n) => ({
    plants: Array.from({ length: n }, (_, i) => ({ kind: '마 덩굴', p: [4 + (i % 4) * 0.8, 0, -4 + Math.floor(i / 4) * 0.8], bears: ['마'] })),
    hung: Array.from({ length: n }, (_, i) => ({ kind: '마', n: 2, at: { twig: i, p: [4 + (i % 4) * 0.8, 0.05, -4 + Math.floor(i / 4) * 0.8] } })),
  }),
  cook = (key, p, x = {}) => one(key, p, { roams: [0, 1, 2], knows: { eaten: ['마', '구운 마', '개울물'] }, ...x, skill: x.skill ?? { '마 굽기': 0.8 }, body: { hunger: 48, ...x.body } }),
  scene = ({ people = [cook(1, [-3, 0, -3])], more, fuel, raw, plants = 6 } = {}) => {
    const F = field(plants);
    return yard('brook', { common: { skill: {} }, first: [...house(more, { fuel, raw }), ...F.hung], plants: F.plants, people, places: [...HOME, { home: 0, p: [-4, 0, -4], r: 2.7, first: [0, 3] }], water: [[6, 6, 40], [6.5, 6, 40], [6, 6.5, 40], [6.5, 6.5, 40]], start: 36000 });
  },
  hours = (w, n) => (w.run(n * 3600), w),
  /* 그 사람이 있던 데와 때 */ walk = (w, key) => (w.log[key - 1] ?? []).filter((v) => v.self).map((v) => [v.t, v.self.p]),
  did = (w, key) => w.did(key - 1),
  near = (p, x, z, d) => (p[0] - x) * (p[0] - x) + (p[2] - z) * (p[2] - z) < d * d;
test('13-8 솥에 앉혀 두고 밭에 나갔다가, 다 됐겠다 싶을 때 돌아와 꺼낸다', () => {
  const w = hours(live(scene(), { lit: 1 }), 3),
    P = walk(w, 1),
    lay = did(w, 1).find((d) => d.how === 'lay' && d.act.to.in);
  ok.ok(lay, '앉혔다');
  ok.ok(w.many('구운 마') + w.T.gut(w.k(1)).length > 0, '구워졌다');
  /* 불에 얹은 뒤에 밭에 있었고, 그 뒤에 다시 화로 곁에 있었다 */ const out = P.find(([, p]) => near(p, 5, -3.6, 3));
  ok.ok(out, '밭에 나갔다');
  ok.ok(P.some(([t, p]) => t > out[0] && near(p, -4, -4, 1.6)), '돌아왔다');
  ok.ok(did(w, 1).some((d) => d.how === 'grip' && d.got.some((x) => x.like === '구운 마')), '꺼냈다');
  ok.ok(!w.log.why.some(([, , , , a]) => a && a.length === 0));
});
test('불이 세어 탔으면 믿는 때가 준다. 다음에는 더 일찍 간다', () => {
  /* 다른 땅에서 곱절로 오래 걸리는 줄 배웠다 */ const L = scene({ plants: 12 }),
    slow = { truth: { ...L.truth, turns: L.truth.turns.map((r) => (r.as === '마 굽기' ? { ...r, sec: r.sec * 2.5 } : r)) } },
    craft = (w) => Object.values(w.save().minds[0][1].craft)[0].sec,
    a = live(L, { lit: 1, taught: slow }),
    was = craft(a);
  hours(a, 5);
  ok.ok(craft(a) < was, `${was} ${craft(a)}`);
});
test('까닭을 뒤집은 짝: 불씨가 없으면, 땔 것이 없으면, 하는 법을 모르면, 배가 부르고 먹을 것이 많으면 굽지 않는다', () => {
  const baked = (L, o = {}) => ((w) => w.many('구운 마'))(hours(live(L, { lit: 1, ...o }), 1.02));
  ok.ok(baked(scene()) > 0);
  ok.equal(baked(scene(), { lit: 0 }), 0);
  ok.equal(baked(scene({ fuel: 0 })), 0);
  ok.equal(baked(scene({ people: [cook(1, [-3, 0, -3], { skill: {} })] })), 0);
  const full = [{ kind: '구운 마', n: 14, at: { p: [-2.6, 0, -5.4] } }];
  ok.equal(baked(scene({ more: full, people: [cook(1, [-3, 0, -3], { body: { hunger: 10 } })] })), 14);
});
test('불씨가 죽은 화덕은 땔 것을 넣어 보아야 안다. 한 번 데이면 한동안 거기서 벌이지 않는다', () => {
  const w = hours(live(scene(), { lit: 0 }), 3),
    m = w.save().minds[0][1];
  ok.ok(Object.values(m.embers)[0].until === 0);
  ok.ok(did(w, 1).filter((d) => d.how === 'lay' && d.act.what.like === '나뭇가지').length <= 2);
});
test('곁에서 굽는 것을 보면 하는 법을 배운다. 불이 없어 안 구워지면 배울 것도 없다', () => {
  /* 둘째는 화로 앞에 앉아 있기만 한다. 셋째는 등 뒤 먼 데 있다 */ const sit = [{ act: { do: 'pose', pose: 'sit' } }, { act: { do: 'rest' }, for: 120 }],
    look = (p, dir) => cook(2, p, { dir, skill: {}, body: { hunger: 20 }, roams: [] }),
    knows = (p, o) => {
      const w = hours(live(scene({ people: [cook(1, [-3, 0, -3]), look(p, [1, 0])] }), { acts: { 2: [sit] }, ...o }), 1.2);
      return Object.values(w.save().minds.find(([, m]) => m.me === 1)[1].craft).filter((k) => k.seen > 0).length;
    };
  ok.ok(knows([-6, 0, -4], { lit: 1 }) > 0);
  ok.equal(knows([-6, 0, -4], { lit: 0 }), 0);
  ok.equal(knows([2, 0, 7], { lit: 1 }), 0);
});
test('솥에 앉힌 것을 누가 꺼내 갔으면, 가서 보고 끝난 줄 안다. 그대로 있으면 다 될 때까지 다시 들여다본다', () => {
  const run = (taken) => {
    const w = live(scene({ plants: 0 }), { lit: 1 }),
      pot = w.all('솥')[0].k,
      inside = () => w.T.in(pot).filter((o) => /마/.test(o.kind));
    for (let i = 0; i < 90 && !inside().length; i++) w.run(60);
    ok.ok(inside().length);
    w.run(600);
    if (taken) for (const o of inside()) w.own.things.do.lose(o.k, o.n);
    const from = w.log.why.length;
    w.run(4 * 3600);
    return [w.log.why.slice(from).filter(([, , keep, y]) => !keep && y === '만들기').length, w.save().minds[0][1].aims.filter((a) => a.what === '만들기').length, w.many('구운 마') + w.T.gut(w.k(1)).length];
  };
  const [n, left] = run(1);
  ok.ok(n < 12, String(n));
  ok.equal(left, 0);
  ok.ok(run(0)[2] > 0);
});
test('저장해 이으면 같고, 사람의 차례와 번호를 바꿔도 같은 하루다', () => {
  const people = [cook(1, [-3, 0, -3]), cook(2, [-2, 0, -4], { face: 1, body: { hunger: 60 } })],
    L = scene({ people, plants: 8 }),
    a = live(L, { lit: 1 });
  hours(a, 1.1);
  const b = live(L, { saved: a.save() });
  hours(a, 1.5);
  hours(b, 1.5);
  ok.deepEqual(b.save(), a.save());
  const said = (w) => people.map((q) => JSON.stringify([w.own.bodies.read.of(w.k(q.key)).g, w.T.at(w.k(q.key), 0).p])),
    c = hours(live({ ...L, truth: { ...L.truth, people: [...people].reverse() } }, { lit: 1 }), 2.6),
    d = hours(live(L, { lit: 1, salt: 7 }), 2.6);
  ok.deepEqual(said(c), said(a));
  ok.deepEqual(said(d), said(a));
});
test('무게: 굽고 먹고 놓는 동안 없어진 것은 까닭마다 적힌 만큼이다', () => {
  const w = live(scene({ plants: 8 }), { lit: 1 }),
    kg = w.kg();
  hours(w, 4);
  ok.ok(Math.abs(w.kg() - kg) < 1e-5, `${w.kg() - kg}`);
});
// 집 하나와 그 곁의 물건. 할 일은 시키지 않는다
const shed = (more, skill, { spots = [], hunger = 10 } = {}) => {
  const first = [{ kind: '화로', at: { p: [-4, 0, -5] } }, ...more.home];
  return yard('sky', { common: { skill: {} }, first: [...first, ...(more.out ?? [])], people: [one(1, [-2, 0, -3], { roams: spots.map((_, i) => i + 1).concat(0), skill, knows: { eaten: ['빵'] }, body: { hunger } })], places: [{ home: 0, p: [-4, 0, -4], r: 2.7, first: [0, first.length - 1] }, ...spots] });
};
test('땔감이 아쉬우면 통나무를 세워 놓고 도끼로 팬다. 도끼가 없거나 할 줄 모르면 벌이지 않는다', () => {
  const run = (axe, sk) => {
    const w = hours(live(shed({ home: axe ? [{ kind: '도끼', at: { p: [-3, 0, -3] } }] : [], out: [{ kind: '통나무', at: { p: [-2, 0, -2] } }] }, sk ? { '장작 패기': 0.8 } : {}), { lit: 1 }), 3);
    return [w.many('장작') > 4, did(w, 1).some((d) => d.do === 'force')];
  };
  ok.deepEqual(run(1, 1), [true, true]);
  ok.deepEqual(run(0, 1), [false, false]);
  ok.deepEqual(run(1, 0), [false, false]);
});
test('밀은 맷돌에 얹고 맷돌을 돌려 간다. 맷돌이 없으면 맨손으로 비비지 않는다', () => {
  const run = (mill) => {
    const w = hours(live(shed({ home: [{ kind: '자루', at: { p: [-3, 0, -5.2] } }, { kind: '밀', n: 2, at: { in: 1 } }, { kind: '양동이', at: { p: [-2.4, 0, -4] } }], out: mill ? [{ kind: '맷돌', at: { p: [2, 0, 0] } }] : [] }, { 빻기: 0.9, 굽기: 0.8 }, { hunger: 30, spots: [{ name: '방앗간', p: [2, 0, 1.5], r: 2 }] }), { lit: 1 }), 2.2);
    return [w.many('가루') > 1.7, did(w, 1).filter((d) => d.do === 'force').map((d) => d.act.on.like).find((k) => k !== '맷돌') ?? null];
  };
  ok.deepEqual(run(1), [true, null]);
  ok.deepEqual(run(0), [false, null]);
});
