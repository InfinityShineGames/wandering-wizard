// 가린다: 무엇이든 제 크기와 찬 만큼 가린다. 크기의 역치도, 산 것과 아닌 것의 갈림도, 표준 키도 없다(docs/BIG.md 13)
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest, go, town, tub, world } from './kit.js';
import { scene, ground } from './kit4.js';
const box = (x, y = x, z = x, o = {}) => ({ mat: '나무', parts: [{ block: [0, y, 0], h: [x, y, z] }], ...o }),
  look = (first, { kinds = {}, people = [], x = {}, sec = 1, ...o } = {}) => {
    const w = scene(first, { sky: { wind: 1 }, people: [man(1, [0, 0, 0], x), ...people], plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]] }, more: { kinds, top: { start: 39600 } }, ...o });
    w.run(sec);
    const all = w.bench.sense.round(w.k(1));
    return { w, all, sees: (i) => all.things.some((o) => o.i === i), near: () => w.bench.sense.near(w.k(1)) };
  };
// 눈에서 p 의 이만한 것이 받는 빛의 몫
const share = (w, p, size, x = {}) => {
  const e = [0, 1.58, 0],
    d2 = p.reduce((s, v, i) => s + (v - e[i]) * (v - e[i]), 0);
  return w.bench.from.between.passes(e, p, { sky: (size * size) / d2, but: w.k(1), ...x });
};
test('가리는 만큼은 가리는 것의 크기를 따라 이어져 달라진다. 어느 크기에서도 뛰지 않고, 가까이 댄 것이 더 가린다', () => {
  const at = (h, z) => share(look([{ kind: '판', at: { p: [0, 1.2 - h, z] } }], { sec: 0, kinds: { 판: box(h, h, 0.02) } }).w, [0, 0.8, 3], 1),
    L = Array.from({ length: 20 }, (_, i) => at(0.1 + i * 0.02, 1.5));
  for (let i = 1; i < L.length; i++) ok.ok(L[i] <= L[i - 1] && L[i - 1] - L[i] < 0.2, L.map((v) => v.toFixed(2)).join());
  ok.ok(L[0] > 0.7 && L[19] === 0, L.join());
  ok.ok(at(0.15, 1) < at(0.15, 1.5) && at(0.15, 1.5) < at(0.15, 2));
});
test('작은 것 뒤의 작은 것은 안 보이고, 같은 것 뒤의 큰 것은 보인다', () => {
  const see = (back, stone) => look([{ kind: back, at: { p: [0, 0, 2] } }, ...(stone ? [{ kind: '돌멩이', at: { p: [0, 0, 1.9] } }] : [])], { kinds: { 콩알: box(0.04), 궤: box(0.5), 돌멩이: box(0.08, 0.12) } }).sees(0);
  ok.ok(see('콩알', 0) && !see('콩알', 1) && see('궤', 1));
});
test('성긴 것은 성긴 만큼만 가린다. 같은 발 뒤에서 큰 통은 보이고 작은 것은 안 보인다', () => {
  const see = (fill, back) => look([{ kind: '발', at: { p: [0, 0, 1.5] } }, { kind: back, at: { p: [0, 0, 3] } }], { kinds: { 발: { mat: '나무', parts: [{ block: [0, 1.2, 0], h: [3, 1.2, 0.01] }], fill }, 통: box(0.4, 0.5), 잔: box(0.05) } }).sees(1);
  ok.ok(see(0.3, '통') && !see(1, '통'));
  ok.ok(see(0.01, '잔') && !see(0.6, '잔'));
});
test('산 몸도 제 키만큼 가린다. 아이 너머의 선반은 보이고 어른 너머는 안 보인다', () => {
  const see = (tall, z = 1.5) => look([{ kind: '단지', at: { p: [0, 1.25, 3] } }, { kind: '단', at: { p: [0, 0, 3] } }], { people: [man(2, [0, 0, z], { tall, kg: tall < 1.2 ? 16 : 60 })], kinds: { 단지: box(0.12), 단: box(0.2, 0.625) } }).sees(0);
  ok.ok(see(1) && !see(1.7) && see(1.7, -1.5));
});
test('언덕 너머는 안 보이고, 언덕을 깎으면 보인다', () => {
  const see = (cm) => look([{ kind: '궤', at: { p: [0, 0, 5] } }], { kinds: { 궤: box(0.4) }, ground: ground((x, z) => (z > 1.5 && z < 3.5 ? cm : 0)) }).sees(0);
  ok.ok(see(0) && see(40) && !see(200));
});
test('눈앞에서 난 일도 물건과 같은 셈으로 보인다. 못 볼 만큼 작은 것이 떨어진 것은 모르고, 큰 것은 안다. 가리면 모른다', () => {
  const fell = (kind, z, more = [], x = {}) => {
    const r = look([{ kind, at: { p: [0, 0, z] } }, ...more], { x, kinds: { 알: box(0.01), 바위: box(0.3), 벽: box(2, 1.2, 0.05) } });
    r.w.own.news.do.put({ t: r.w.own.time.read.now(), kind: 'event', p: [0, 0, z], what: { like: kind, n: 1, fell: 1 }, loud: 0 });
    return r.near().happened.some((o) => o.like === kind);
  };
  ok.ok(!fell('알', 7) && fell('알', 0.5, [], { at: { pose: 'sit' } }) && fell('바위', 7));
  ok.ok(!fell('바위', 7, [{ kind: '벽', at: { p: [0, 0, 3] } }]));
});
test('가려서 안 보이는 작은 것을 없어졌다고 여기지 않는다. 가린 것이 없으면 없어진 줄 안다', () => {
  for (const hid of [1, 0]) {
    const w = town([{ at: [0, 0, 0] }], [{ kind: '잔돌', at: { p: [0, 0, 2.2] } }, { kind: '단지', at: { p: [hid ? 0 : 1.5, 0, 1.9] } }], { more: { kinds: { 잔돌: box(0.05), 단지: box(0.12, 0.15) } }, start: 39600 });
    w.bench.minds.get(w.k(0)).save().on[0] = 1;
    w.run(2);
    w.own.things.do.lose(w.T.all().find((o) => o.kind === '잔돌').k, 1);
    /* 자리를 뜨기 앞에 한 번 둘러본다 */ const m = w.bench.minds.get(w.k(0));
    m.receive(w.bench.sense.round(w.k(0)));
    ok.equal(m.save().on[0], hid);
  }
});
test('붙들어 둔 눈길은 처음부터 센 것과 같다. 물건이 옮겨지고 사람이 오가는 동안에도, 저장했다 이어도', () => {
  const kinds = { 단지: box(0.12, 0.2), 궤: box(0.4), 상: box(0.5, 0.3, 0.3) },
    first = [['단지', -1, 2], ['단지', 1, 2.5], ['궤', 0, 3], ['상', 2, 4], ['단지', 0.4, 1.6]].map(([kind, x, z]) => ({ kind, at: { p: [x, 0, z] } })),
    people = () => [man(1, [0, 0, 0]), man(2, [-3, 0, 1.2])],
    plans = { 1: [[rest(1e6)]], 2: [[rest(2), go([3, 0, 1.2]), rest(3), go([-3, 0, 1]), rest(1e6)]] },
    w = world(people(), first, plans, { more: { kinds } }),
    all = (w) => JSON.stringify([w.bench.sense.round(w.k(1)), w.bench.sense.near(w.k(1)).light]);
  let k = 0;
  const seen = new Set();
  for (let i = 0; i < 24; i++) {
    w.run(1);
    const o = w.T.all().filter((o) => kinds[o.kind])[k++ % 5];
    if (i % 3 === 0) w.own.things.do.move(o.k, 1, o.at, { p: [((i * 7) % 5) / 2 - 1, 0, 1.2 + ((i * 3) % 7) / 3] }, 0);
    const v = world(people(), first, plans, { more: { kinds }, saved: w.save() });
    ok.equal(all(w), all(v), String(i));
    seen.add(all(w));
  }
  ok.ok(seen.size > 10, String(seen.size));
});
test('쌓인 것은 한 더미로 보인다. 낱개로는 안 보일 콩도 많으면 보이고, 그사이 쌓여도, 이웃이 안고 있어도 같다', () => {
  const K = { 콩알: { mat: '날것', parts: [{ block: [0, 0.005, 0], h: [0.005, 0.005, 0.005] }] }, 돌멩이: box(0.05) },
    mk = (first, o = {}) => scene(first, { sky: { wind: 1 }, people: [man(1, [0, 0, 0]), ...(o.people ?? [])], plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]] }, more: { kinds: K, top: { start: 39600 } } }),
    seen = (w) => w.bench.sense.round(w.k(1)).things.some((q) => q.i === 0),
    at = (kind, n, z) => ((w) => (w.run(1), seen(w)))(mk([{ kind, n, at: { p: [0, 0, z] } }]));
  ok.deepEqual([1, 5, 400].map((n) => at('콩알', n, 2)), [false, false, true]);
  ok.deepEqual([1, 40].map((n) => at('돌멩이', n, 7.5)), [false, true]);
  /* 보고 있는 동안 쌓인다 */ const w = mk([{ kind: '콩알', n: 2, at: { p: [0, 0, 2] } }]);
  w.run(1);
  ok.equal(seen(w), false);
  const o = w.T.all().find((q) => q.kind === '콩알');
  w.own.things.do.gain({ kind: '콩알', n: 398, s: o.s }, o.at, 999);
  w.run(1);
  ok.equal(w.bench.sense.round(w.k(1)).things.some((q) => q.i === 0 || q.like === '콩알'), true);
  const held = (n) => ((w) => (((q) => w.own.things.do.move(q.k, n, q.at, { hand: [w.k(2)] }, 0))(w.T.all().find((q) => q.kind === '콩알')), w.run(1), w.bench.sense.round(w.k(1)).people[0].hands.length))(mk([{ kind: '콩알', n, at: { p: [1, 0, 1] } }], { people: [man(2, [0, 0, 2])] }));
  ok.deepEqual([held(2), held(400)], [0, 1]);
});
test('어두워 속의 것을 못 알아보면 비었다고 하지 않는다. 국은 낯을 다 덮으므로 솥의 속이 보이면 국도 보인다', () => {
  const pot = (n, hour) => {
    const w = scene([{ kind: '큰솥', at: { p: [0, 0, 1.2] } }, ...(n ? [{ kind: '국', n, at: { in: 0 } }] : [])], { sky: { wind: 1 }, people: [man(1, [0, 0, 0])], plans: { 1: [[rest(1e6)]] }, more: { kinds: { 큰솥: { mat: '쇠', holds: 100, opens: 1, parts: tub([0.4, 0.15, 0.4], 0.01) } }, top: { start: hour * 3600 } } });
    w.run(1);
    const q = w.bench.sense.round(w.k(1)).things.find((o) => o.i === 0);
    return !q ? '솥이 안 보임' : q.look?.in ? '있다' : q.look?.deep ? '속을 못 봄' : '비었다';
  };
  ok.deepEqual([pot(6, 11), pot(0, 11)], ['있다', '비었다']);
  for (const hour of [18, 19, 20, 23]) for (const n of [0.5, 6]) ok.notEqual(pot(n, hour), '비었다', `${hour}시 ${n}kg`);
});
