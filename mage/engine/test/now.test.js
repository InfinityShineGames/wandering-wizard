// 재질의 지금 세기는 하나다. 젖고 타고 썩고 벤 만큼 준 그 값을, 얹는 것도 꺾는 것도 부딪히는 것도 박힌 것도 함께 읽는다(큰 법칙 3의 「같은 것이 여러 처지다」)
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, rest, grip, force } from './kit.js';
import { more } from './tools.js';
import { load } from '../0-land/load.js';
import { scene } from './kit4.js';
import { steady } from './skies.js';
import { nowOf } from '../0-kernel/force.js';
const L = load('river'),
  kinds = {
    ...more.kinds,
    막대기: { mat: '나무', parts: [{ rod: [[-0.45, 0.012, 0], [0.45, 0.012, 0]], r: 0.012 }] },
    널: { mat: '나무', parts: [{ block: [0, 0.01, 0], h: [0.8, 0.01, 0.1] }] },
    받침돌: { mat: '돌', parts: [{ block: [0, 0.2, 0], h: [0.05, 0.2, 0.3] }] },
    턱: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.02, 0.15, 0.3] }] },
  },
  M = (x = {}) => ({ ...more, kinds: { ...kinds, ...x }, mats: { ...more.mats, 나무: L.truth.mats.나무, 쇠: L.truth.mats.쇠 } }),
  all = (w, kind) => w.T.all().filter((o) => o.kind === kind),
  Q = [0, 0, 0, 1];
// 같은 나무의 처지들. 벤 것은 가운데를 반 벤다
const AS = { 마름: {}, 젖음: { wet: 1 }, '많이 탐': { burnt: 0.65 }, '반 썩음': { rot: 0.5 } };
const mark = (w, k, s, cut) => {
  for (const n in s) w.bench.sub.submit([['things.turn', k, { [n]: s[n] }, n === 'wet' ? '하늘이 내림' : '탐']]);
  if (cut) w.bench.sub.submit([['things.turn', k, { work: { 'cut:0:0': cut * w.bench.from.need(k, 0) } }]]);
};
// 두 받침에 걸친 널이 버티는 무게(kg)
const bears = (s, cut) => {
  for (let kg = 8; kg < 900; kg *= 1.25) {
    const a = Math.cbrt(kg / 7800) / 2,
      w = world([man(1, [0, 0, -4])], [...[-0.7, 0.7].map((x) => ({ kind: '받침돌', at: { p: [x, 0, 0] } })), { kind: '널', at: { p: [0, 0.4, 0] } }, { kind: '짐', at: { p: [5, 0, 5] } }], { 1: [[rest(99)]] }, { more: M({ 짐: { mat: '쇠', parts: [{ block: [0, a, 0], h: [a, a, a] }] } }) });
    mark(w, all(w, '널')[0].k, s, cut);
    const o = all(w, '짐')[0];
    w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [0, 0.4205, 0], q: Q }]]);
    w.run(2);
    if (all(w, '널').length > 1) return kg;
  }
  return Infinity;
};
// 턱 위로 떨어져 깨지는 높이(m)
const falls = (s) => {
  for (let h = 0.05; h < 20; h *= 1.25) {
    const w = world([man(1, [0, 0, -4])], [{ kind: '턱', at: { p: [0, 0, 0] } }, { kind: '널', at: { p: [5, 0, 5] } }], { 1: [[rest(99)]] }, { more: M() }),
      o = all(w, '널')[0],
      t = w.own.time.read.now();
    mark(w, o.k, s);
    const p = w.T.of(o.k).at;
    w.bench.sub.submit([['things.move', o.k, 1, p, { way: [[0, 0.3 + h, 0]], from: t, v: 0, end: t + 1, q: Q, falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]);
    w.run(4);
    if (all(w, '널').length > 1) return h;
  }
  return Infinity;
};
// 두 손으로 꺾는 데 드는 힘의 몫
const snaps = (s, cut) => {
  for (let size = 0.03; size <= 1; size *= 1.2) {
    const w = world([man(1, [0, 0, 0])], [{ kind: '막대기', at: { p: [0, 0, 0.4] } }], { 1: [[rest(1), grip([0, 0, 0.4], '막대기'), force({ hand: 0 }, [0, 0, 1], size, 3), rest(9)]] }, { more: M() });
    mark(w, all(w, '막대기')[0].k, s, cut);
    w.run(8);
    if (all(w, '막대기').length > 1) return size;
  }
  return Infinity;
};
test('마른 널, 젖은 널, 많이 탄 널, 반 썩은 널이 버티는 차례는 얹든 꺾든 떨어뜨리든 같다', () => {
  const R = [bears, snaps, falls].map((f) => Object.values(AS).map((s) => f(s)));
  for (const r of R) ok.ok(r[0] < Infinity && r.slice(1).every((v) => v < r[0]), JSON.stringify(R));
});
test('반 벤 막대는 훨씬 쉽게 꺾이고, 반 벤 널은 덜 버틴다', () => {
  ok.ok(snaps({}, 0.5) < 0.7 * snaps({}), [snaps({}, 0.5), snaps({})].join());
  ok.ok(bears({}, 0.5) < 0.7 * bears({}), [bears({}, 0.5), bears({})].join());
});
test('박힌 기둥을 붙드는 흙은 그 자리의 지금 흙이다: 젖으면 쉽게 뽑히고, 뒤집힌 흙은 돌에도 삽에도 무르다', () => {
  const at = (damp) => world([man(1, [0, 0, -4])], [{ kind: '기둥', at: { p: [0, 0, 0] } }], { 1: [[rest(9)]] }, { more: { ...more, top: { ground: { damp, soils: { 흙: { in: 7, hold: 24, film: 0.6 } } } } } }),
    up = (damp) => ((w) => w.bench.from.root(all(w, '기둥')[0].k))(at(damp));
  ok.ok(up(0) > 2 * up(1) && up(1) > 0 && up(0.5) < up(0) && up(0.5) > up(1), [up(0), up(0.5), up(1)].join());
  const w = at(0.4),
    g = w.own.ground.read,
    was = w.bench.from.bed([2, 0, 2]).hard;
  w.bench.sub.submit([['ground.dig', g.cellOf(2, 2), 0.1], ['ground.dig', g.cellOf(4, 4), -0.1]]);
  ok.ok(w.bench.from.bed([2, 0, 2]).hard < 0.5 * was);
});
test('무엇이 묻든 이 하나다: 결을 가로지르면 여리고, 뜨거운 쇠는 무르고, 다 타도 숯만큼은 남는다', () => {
  const m = L.truth.mats;
  ok.ok(nowOf(m.나무, {}, { grain: 0 }).hold < 0.2 * nowOf(m.나무).hold);
  ok.ok(nowOf(m.쇠, { heat: 800 }).hold < 0.5 * nowOf(m.쇠, { heat: 20 }).hold);
  const burnt = nowOf(m.나무, { burnt: 0.8 }).hold;
  ok.ok(burnt > 0 && burnt < 0.15 * nowOf(m.나무).hold);
  ok.equal(nowOf(m.돌, { wet: 1 }).hold, nowOf(m.돌).hold);
});
test('썩거나 탄 장대는 그만큼 빨리 베인다. 베는 데 드는 일도 이 하나를 읽는다', () => {
  const cuts = (s) => {
    const on = { p: [0, 0.06, 0.5], like: '장대', at: [0, 0.14, 0.5] },
      w = world([man(1, [-0.4, 0, 0])], [{ kind: '널', at: { p: [0, 0, 0.5] } }, { kind: '장대', at: { p: [0, 0.06, 0.5] } }, { kind: '도끼', at: { p: [-0.6, 0, 0] } }], { 1: [[grip([-0.6, 0, 0], '도끼'), force(on, [0, -1, 0], 1, 0, { with: 0, till: { give: 0 } }), rest(3000)]] }, { more: M({ 널: { mat: '나무', parts: [{ block: [0, 0.03, 0], h: [0.6, 0.03, 0.3] }] } }) });
    mark(w, all(w, '장대')[0].k, s);
    for (let t = 0; t < 900; t++) if ((w.run(1), all(w, '장대').length > 1)) return t;
    return Infinity;
  };
  const [dry, char, rot] = [{}, { burnt: 0.4 }, { rot: 0.85 }].map(cuts);
  ok.ok(dry < 900 && char < 0.7 * dry && rot < 0.3 * dry, JSON.stringify([dry, char, rot]));
});
test('벤 자국의 깊이는 벤 만큼이다. 베어 둔 막대가 젖고 썩고 타도 힘을 안 주면 한 덩이고, 다 베면 둘이다', () => {
  const lies = (cut, s) => {
    const w = world([man(1, [0, 0, -4])], [{ kind: '막대기', at: { p: [0, 0, 0] } }], { 1: [[rest(99)]] }, { more: M() }),
      k = all(w, '막대기')[0].k;
    mark(w, k, {}, cut);
    w.run(1);
    mark(w, k, s);
    w.run(2);
    return all(w, '막대기').length;
  };
  ok.deepEqual([{ wet: 1 }, { rot: 0.7 }, { burnt: 0.6 }].map((s) => lies(0.7, s)), [1, 1, 1]);
  ok.equal(lies(1, {}), 2);
});
test('바람을 한 번 버틴 막대도 썩거나 베이거나 타면 다시 잰다. 줄곧 산 세계와 저장해 이은 세계가 같다', () => {
  const kinds = { 막대: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 3, 0]], r: 0.01 }] } },
    copy = (x) => JSON.parse(JSON.stringify(x)),
    run = (d, wind = 9) => {
      const make = (saved) => scene([{ kind: '막대', at: { p: [0, -0.4, 0] } }], { saved, more: { kinds, top: { start: 36000, sky: steady({ wind }) } } }),
        a = make();
      a.run(600);
      const k = a.find('막대').k;
      a.own.things.do.turn(k, d.cut ? { work: { 'cut:0:-1.1': d.cut * a.bench.from.need(k, 0) } } : d);
      a.run(600);
      const b = make(copy(a.save()));
      a.run(1200), b.run(1200);
      ok.equal(JSON.stringify(a.save()), JSON.stringify(b.save()), JSON.stringify(d));
      return a.T.all().filter((o) => o.kind === '막대').length;
    };
  ok.equal(run({ rot: 0.05 }), 1);
  for (const d of [{ rot: 0.9 }, { cut: 0.9 }, { burnt: 0.72 }]) ok.ok(run(d) > 1, JSON.stringify(d));
  /* 짝: 바람이 없으면 썩어도 서 있다 */ ok.equal(run({ rot: 0.9 }, 1), 1);
});
test('버티던 것이 겨우 버티고 있었으면 조금만 달라져도 다시 잰다: 비에 물러진 땅의 푯말, 한계에 가까운 바람의 조금 썩은 막대', () => {
  const copy = (x) => JSON.parse(JSON.stringify(x)),
    both = (kinds, at, wind, change) => {
      const make = (saved) => scene([{ kind: Object.keys(kinds)[0], at: { p: at } }], { saved, more: { kinds, top: { start: 36000, sky: steady({ wind }) } } }),
        a = make();
      a.run(600);
      const stood = copy(a.save());
      change(a);
      a.run(120);
      const b = make(copy(a.save()));
      a.run(1200), b.run(1200);
      ok.equal(JSON.stringify(a.save()), JSON.stringify(b.save()));
      return [stood, copy(a.save())];
    },
    sign = { 푯말: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 2, 0]], r: 0.05 }, { block: [0, 1.6, 0], h: [0.02, 0.4, 1.4] }] } },
    stands = (s, w = scene([], { saved: s, more: { kinds: sign, top: { start: 36000, sky: steady({ wind: 13 }) } } }), k = w.find('푯말')?.k) => k !== undefined && Math.abs(w.T.at(k, w.own.time.read.now()).q[0]) + Math.abs(w.T.at(k, w.own.time.read.now()).q[2]) < 0.05,
    rain = (mm) => (w) => { for (let i = 0; i < 60; i++) w.own.ground.do.flow({ mm }); };
  const [dry, wet] = both(sign, [0, -0.32, 0], 13, rain(6));
  ok.deepEqual([dry, wet].map((s) => stands(s)), [true, false]);
  /* 짝: 비가 안 오면 그대로 선다 */ ok.ok(stands(both(sign, [0, -0.32, 0], 13, rain(0))[1]));
  const thin = { 막대: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 3, 0]], r: 0.01 }] } },
    n = (s) => s && scene([], { saved: s, more: { kinds: thin } }).T.all().filter((o) => o.kind === '막대').length,
    holds = (wind) => { const w = scene([{ kind: '막대', at: { p: [0, -0.4, 0] } }], { more: { kinds: thin, top: { start: 36000, sky: steady({ wind }) } } }); w.run(180); return w.T.all().filter((o) => o.kind === '막대').length === 1; };
  let lo = 9, hi = 40;
  for (let i = 0; i < 9; i++) holds((lo + hi) / 2) ? (lo = (lo + hi) / 2) : (hi = (lo + hi) / 2);
  const rot = (by) => (w) => w.own.things.do.turn(w.find('막대').k, { rot: by }),
    [was, now] = both(thin, [0, -0.4, 0], lo - 0.2, rot(0.05));
  ok.equal(n(was), 1);
  ok.ok(n(now) > 1);
  /* 짝: 넉넉히 여린 바람이면 그만큼 썩어도 선다 */ ok.equal(n(both(thin, [0, -0.4, 0], lo / 2, rot(0.05))[1]), 1);
});
test('물이 안 배는 것도 겨우 버티고 있으면 이은 세계가 그것을 안다: 비에 물러지는 땅의 돌 푯대가 언제 저장했든 같은 분에 쓰러진다', () => {
  const kinds = { 푯대: { mat: '돌', parts: [{ rod: [[0, 0, 0], [0, 2, 0]], r: 0.06 }, { block: [0.35, 1.9, 0], h: [0.35, 0.06, 0.06] }] } },
    make = (saved) => scene([{ kind: '푯대', at: { p: [0, -0.2, 0] } }], { saved, more: { kinds, top: { start: 36000, sky: steady({ rain: 24, wind: 1 }) } } }),
    falls = (w, S = []) => {
      for (let i = 1; i < 240; i++) {
        w.run(60);
        const q = w.T.at(w.find('푯대').k, w.own.time.read.now()).q;
        if (Math.abs(q[0]) + Math.abs(q[2]) > 0.05) return i;
        S.push(JSON.stringify(w.save()));
      }
      return Infinity;
    },
    S = [],
    fell = falls(make(), S);
  ok.ok(fell > 12 && fell < 240, '' + fell);
  ok.deepEqual([1, 5, 10].map((d) => falls(make(JSON.parse(S[fell - d - 1])))), [1, 5, 10]);
});
