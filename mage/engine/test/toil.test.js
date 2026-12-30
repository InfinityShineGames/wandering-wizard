// 쓴 힘만큼 지치고 배고프다. 진 무게, 간 거리, 오른 높이, 세게 친 만큼을 하나씩 바꿔 본다. 까닭이 같으면 결과도 같다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, go, grip, rest, pose, carry, force } from './kit.js';
import { ground, scene } from './kit4.js';
import { climbs, strides, idles } from '../0-kernel/toil.js';
import { steady } from './skies.js';
const more = { kinds: { 짐: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.2, 0.15, 0.1] }] } }, mats: { 돌: { dens: 2500 } } },
  sack = (kg) => ({ kinds: { 짐: { ...more.kinds.짐, parts: [{ ...more.kinds.짐.parts[0], fill: kg / 60 }] } }, mats: more.mats }),
  g = (w) => w.own.bodies.read.all()[0].g;
// 14m를 스무 번 오간다. 걸은 것만 세도록 서 있던 만큼은 뺀다
const walk = ({ kg = 0, pace = 0.3, laps = 20, slope = 0, wade = 0, sec = 900 } = {}) => {
  const P = Array.from({ length: laps }, (_, i) => (i % 2 ? [-6, 0, 0] : [6, 0, 0])),
    w = world([man(1, [-6, slope ? -6 * slope : wade ? -wade : 0, 0], { strong: 16 })], [{ kind: '짐', at: { p: [-6, slope ? -6 * slope : wade ? -wade : 0, 0.5] } }], { 1: [[...(kg ? [carry({ p: [-6, slope ? -6 * slope : wade ? -wade : 0, 0.5], like: '짐' })] : []), ...P.map((p) => ({ act: { do: 'go', path: [p], pace } }))], [rest(9999)]] }, { more: sack(kg || 1), ground: slope ? ground((x) => 100 * slope * x) : wade ? ground(() => -100 * wade, () => 100 * wade) : {} });
  w.run(sec);
  return { tired: g(w).tired - 20, hunger: g(w).hunger - 40, went: w.did(1).filter((d) => d.do === 'go').reduce((s, d) => s + d.moved, 0) };
};
test('같은 길을 걸어도 무겁게 질수록, 비탈일수록, 물이 깊을수록 더 지치고 더 배고프다', () => {
  const more = (L, why) => {
    for (let i = 1; i < L.length; i++) ok.ok(L[i].tired > L[i - 1].tired + 0.03 && L[i].hunger > L[i - 1].hunger + 0.02, why + ' ' + JSON.stringify(L));
  };
  more([0, 20, 41].map((kg) => walk({ kg })), '짐');
  more([0, 0.05, 0.12].map((slope) => walk({ slope })), '비탈');
  more([0, 0.3, 0.6].map((wade) => walk({ wade, sec: 1500 })), '물');
  more([5, 10, 20].map((laps) => walk({ laps })), '거리');
});
test('여느 걸음은 몸무게 1kg에 1km마다 0.5kcal쯤을 더 태운다. 비탈을 오르는 데는 오른 높이만큼이 넷 곱으로 든다', () => {
  const J = strides({ kg: 63, load: 0, v: 1.35, d: 1000, up: 0, deep: 0 }).J;
  ok.ok(Math.abs(J / 4184 / 63 - 0.5) < 0.05, String(J / 4184 / 63));
  const up = strides({ kg: 63, load: 0, v: 1.35, d: 1000, up: 100, deep: 0 }).J - J;
  ok.ok(Math.abs(up / (63 * 9.8 * 100) - 3.6) < 0.4, String(up / (63 * 9.8 * 100)));
  /* 가만히 있는 60kg은 한 시간에 60kcal쯤이다. 하루를 자고 깨어 있으면 1,800kcal 안팎 */ const day = 8 * idles(60, 1, 30) + 16 * idles(60, 0, 30);
  ok.ok(day > 1600 && day < 2000, String(day));
});
test('턱을 오르는 데는 어디서 떼든 몸을 올린 만큼의 때와 힘이 든다. 턱에 꼭 붙어 떼도 튀지 않는다', () => {
  const run = (gap, h, to = [2, 0]) => {
    const w = scene([], { ground: ground((x) => (x >= 0 ? 100 * h : 0)), people: [man(1, [-0.002 - gap, 0, 0.25], { strong: 12 })], plans: { 1: [[go([to[0], h, 0.25]), rest(99)]] } }),
      k = w.k(1),
      B = w.own.bodies.read;
    let v = 0,
      sec = 0;
    for (let i = 0; i < 12; i++) {
      w.run(1);
      const a = w.T.of(k).at;
      if (a.way) ((v = Math.max(v, a.v)), sec++);
    }
    return { v, sec, x: w.T.at(k, w.own.time.read.now()).p[0], tired: B.of(k).g.tired };
  };
  for (const gap of [0, 5e-14, 1e-9, 1e-4, 0.3]) for (const h of [0.05, 0.3, -0.3]) ok.ok(((r) => r.v < 1.4 && r.x > 1.9 && r.tired < 21)(run(gap, h)), `${gap} ${h} ${JSON.stringify(run(gap, h))}`);
  /* 힘이 하나도 없는 몸은 턱 앞에서 서고, 평지로는 긴다. 때가 끝없이 길어지지 않는다 */ const limp = [0.3, 0].map((h) => {
    const w = scene([], { ground: ground((x) => (x >= 0 ? 100 * h : 0)), people: [man(1, [-1, 0, 0.25], { strong: 12, at: { p: [-1, 0, 0.25], pose: 'crawl', dir: [1, 0] } })], plans: { 1: [[go([1, h, 0.25]), rest(99)]] } });
    w.own.bodies.do.ail(w.k(1), 100);
    for (let i = 0; i < 40; i++) {
      w.run(1);
      const a = w.T.of(w.k(1)).at;
      ok.ok(!a.way || Number.isFinite(a.end), JSON.stringify(a));
    }
    return w.T.at(w.k(1), w.own.time.read.now()).p[0];
  });
  ok.ok(limp[0] < 0, JSON.stringify(limp));
  /* 턱을 넘자마자 멎는 짧은 길에서도 */ for (const h of [0.05, 0.3, -0.3]) ok.ok(((r) => r.v > 0 && r.v < 1.4 && r.tired < 21)(run(0, h, [1e-6])), `${h} ${JSON.stringify(run(0, h, [1e-6]))}`);
  /* 높을수록 오래 걸리고, 오르는 것이 내리는 것보다 오래 걸린다. 무거우면 더 걸리고 힘이 세면 덜 걸린다 */ ok.ok(climbs(60, 0.3, 1) > climbs(60, 0.1, 1) && climbs(60, 0.3, 1) > climbs(60, -0.3, 1) && climbs(90, 0.3, 1) > climbs(60, 0.3, 1) && climbs(60, 0.3, 2) < climbs(60, 0.3, 1) && climbs(60, 0, 1) === 0);
  /* 잘게 나눠 올라도 더한 때는 같다 */ ok.ok(Math.abs(3 * climbs(60, 0.1, 1) - climbs(60, 0.3, 1)) < 1e-9);
});
test('세게 칠수록 더 지친다. 헛쳐도 친 만큼은 지친다. 앉아 쉬면 풀린다', () => {
  const run = (size, sit) => {
    const w = world([man(1, [0, 0, 0])], [{ kind: '상', at: { p: [0, 0, 0.7] } }], { 1: [[...(sit ? [pose('sit')] : []), ...(size ? [force({ p: [0, 0, 0.7], like: '상' }, [0, -1, 0], size, 600)] : [rest(600)])]] }, {});
    w.run(620);
    return g(w).tired;
  };
  const [none, soft, hard] = [0, 0.3, 1].map((s) => run(s));
  ok.ok(hard > soft + 0.3 && soft > none + 0.1, String([none, soft, hard]));
  ok.ok(run(0, 1) < none, String([run(0, 1), none]));
});
test('드는 것도 힘이다: 무거운 것을 드는 사람이 가벼운 것을 드는 사람보다 더 쓴다', () => {
  const run = (kg) => {
    const w = world([man(1, [0, 0, 0])], [{ kind: '짐', at: { p: [0, 0, 0.5] } }], { 1: [Array.from({ length: 30 }, () => [grip([0, 0, 0.5], '짐'), { act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p: [0, 0, 0.5] } } }]).flat(), [rest(999)]] }, { more: sack(kg) });
    w.run(150);
    return g(w).hunger;
  };
  ok.ok(run(20) > run(2) + 0.03, String([run(20), run(2)]));
});
test('둘이 나눠 지면 저마다 덜 지친다', () => {
  const run = (two) => {
    const w = world([man(1, [-6, 0, 0]), man(2, [-6, 0, 0.9])], [{ kind: '짐', n: 2, at: { p: [-6, 0, 0.45] } }], { 1: [[{ act: { do: 'join', how: 'lay', what: { p: [-6, 0, 0.45], like: '짐' }, to: { back: 1 }, n: two ? 1 : 2 } }, ...Array.from({ length: 10 }, (_, i) => ({ act: { do: 'go', path: [[i % 2 ? -6 : 6, 0, -0.5]], pace: 0.3 } }))], [rest(9999)]], 2: [[rest(3), ...(two ? [carry({ p: [-6, 0, 0.45], like: '짐' })] : []), ...Array.from({ length: 10 }, (_, i) => ({ act: { do: 'go', path: [[i % 2 ? -6 : 6, 0, 1.5]], pace: 0.3 } }))], [rest(9999)]] }, { more: sack(20) });
    w.run(600);
    return w.own.bodies.read.all().map((b) => [b.g.tired, w.T.back(b.k).reduce((s, o) => s + o.n, 0)]);
  };
  const one = run(0),
    two = run(1);
  ok.deepEqual([one.map((x) => x[1]).sort(), two.map((x) => x[1])], [[0, 2], [1, 1]]);
  const most = (L) => Math.max(...L.map((x) => x[0])) - 20;
  ok.ok(most(two) < 0.7 * most(one), JSON.stringify([one, two]));
});
// 물 n L가 든 양동이를 들고 자세 p 로 있는다. 손에서 떠난 초와 그때의 것
const held = ({ p, n = 10, strong = 12, sleepy = 8, sec = 3600, then = [] }) => {
  const s = scene([{ kind: '양동이', at: { p: [0.5, 0, 0.3] } }, { kind: '물', n, at: { in: 0 } }], { people: [man(1, [0, 0, 0], { strong, body: { hunger: 40, thirst: 40, tired: 20, sleepy, gut: 0 } })], plans: { 1: [[grip([0.5, 0, 0.3], '양동이'), ...(p ? [pose(p)] : []), ...then, rest(9999)]] } }),
    k = s.find('양동이').k,
    b = () => s.own.bodies.read.all()[0];
  let off = Infinity;
  for (let t = 5; t <= sec && off === Infinity; t += 5) {
    s.run(5);
    if (t > 5 && !s.T.of(k).at.hand) off = t;
  }
  s.run(5);
  ok.ok(s.even() < 1e-6);
  return { off, s, k, b, y: s.T.at(k, s.own.time.read.now()).p[1], in: s.T.in(k).reduce((a, o) => a + o.n, 0) };
};
test('든 채 버티는 팔은 지친다: 무거울수록 빨리 밑에 내려앉고, 가벼운 것은 줄곧 든다. 힘센 사람은 더 오래 든다', () => {
  const [a, b, c] = [14, 10, 6].map((n) => held({ n }).off);
  ok.ok(a < b && b < c && a > 60 && b < 900, String([a, b, c]));
  ok.equal(held({ n: 0.5 }).off, Infinity);
  ok.ok(held({ strong: 16 }).off > b);
});
test('선 채든 앉든 눕든 무거운 것을 몇 시간씩 쥐고 있을 수 없다. 처진 팔은 짐을 밑에 앉히고(누웠으면 배 위), 든 채 잠들면 손이 풀려 놓인다', () => {
  for (const p of [null, 'sit', 'lie']) {
    const r = held({ p });
    /* 누운 이의 짐 밑에는 제 배가 있다 */ ok.ok(r.off < 900 && Math.abs(r.y - (p === 'lie' ? 0.28 : 0)) < 0.03 && r.in > 9.9, JSON.stringify([p, r.off, r.y, r.in]));
  }
  const z = held({ p: 'lie', sleepy: 95 });
  ok.ok(z.off < 120 && z.off < held({ p: 'lie' }).off && Math.abs(z.y - 0.28) < 0.03, String([z.off, z.y]));
});
test('지친 팔로는 바로 다시 못 들고, 몇 분 쉬면 든다', () => {
  const again = (wait) => {
    const r = held({ n: 10, then: [rest(400), rest(wait), grip([0, 0, 0.3], '양동이')] });
    r.s.run(400 + wait + 10 - r.off);
    return !!r.s.T.of(r.k).at.hand;
  };
  ok.deepEqual([again(5), again(600)], [false, true]);
});
// 한 시간쯤 살며 허기로 빠진 기운(J)과 몸을 데운 것(J)을 따로 센다
const burnt = (list, { kg = 20, more: x = sack(kg), ground: q = {}, first = [], sec = 1200, dung = 0 } = {}) => {
  const w = world([man(1, [0, 0, 0], { strong: 16, body: { hunger: 20, thirst: 20, tired: 10, sleepy: 5, gut: 0 } })], [{ kind: '짐', at: { p: [0, 0, 0.6] } }, ...first], { 1: [[...list, rest(1e6)]] }, { more: x, ground: q }),
    b = () => w.own.bodies.read.all()[0],
    k = b().k;
  /* 큰창자의 균이 삭혀 몸에 넘기는 기운이 있으면 지닌 기운이 준 만큼이 태운 만큼이 아니다. 비우고 센다 */ if (!dung) for (const o of w.T.gut(k)) w.own.things.do.lose(o.k, o.n, o.at);
  const was = w.fuel(1);
  let heat = 0;
  for (let i = 0; i < sec / 60; i++) w.run(60), (heat += b().warm * 60);
  return { J: (was - w.fuel(1)) * 4184, heat, W: heat / sec, cold: b().g.cold };
};
const BACK = carry({ p: [0, 0, 0.6], like: '짐' }),
  LAPS = Array.from({ length: 40 }, (_, i) => ({ act: { do: 'go', path: [i % 2 ? [-6, 0, 0] : [6, 0, 0]], pace: 0.3 } })),
  HIT = Array.from({ length: 400 }, () => force({ p: [0, 0, 0.6], like: '짐' }, [0, -1, 0], 1, 3));
test('태운 것은 하나다: 허기로 빠진 기운이 그대로 몸을 데우고, 바깥에 한 일만큼만 덜 데운다. 무슨 몸짓인지는 묻지 않는다', () => {
  const still = burnt([]),
    held = burnt([BACK]),
    walk = burnt([BACK, ...LAPS]),
    climb = burnt(LAPS, { ground: ground((x) => 15 * x) }),
    hit = burnt(HIT),
    say = JSON.stringify({ still, held, walk, climb, hit });
  for (const o of [still, held, walk]) ok.ok(Math.abs(o.heat / o.J - 1) < 0.01, say);
  ok.ok(held.J > still.J * 1.02 && walk.J > held.J * 1.3 && hit.J > still.J * 1.2, say);
  /* 손으로 한 일은 태운 것의 넷에 하나가 밖으로 나간다 */ ok.ok(Math.abs((hit.J - hit.heat) / (hit.J - still.J) - 0.25) < 0.02, say);
  /* 짝: 큰창자에 든 것이 있으면 태우는 것은 그대로이고, 균이 삭혀 준 만큼 지닌 기운이 덜 준다. 두 번 데우지 않는다 */ const fed = burnt([], { dung: 1 });
  ok.ok(Math.abs(fed.heat / still.heat - 1) < 0.01 && fed.J < still.J * 0.99, JSON.stringify({ still, fed }));
  /* 짝: 오른 높이만큼은 몸을 안 데운다 */ ok.ok(climb.J - climb.heat > 0.05 * climb.J, say);
});
test('힘껏 일하는 몸은 같은 추위에도 덜 춥다. 까닭은 태운 만큼이지 몸짓의 이름이 아니다: 살살 치면 가만있는 것과 비슷하다', () => {
  const by = (list) => burnt(list, { more: { ...sack(20), top: { sky: steady({ air: { day: 4, night: 4 }, wind: 2 }) } }, sec: 900 }).cold,
    soft = Array.from({ length: 400 }, () => force({ p: [0, 0, 0.6], like: '짐' }, [0, -1, 0], 0.02, 3)),
    [still, weak, hard] = [[], soft, HIT].map(by);
  ok.ok(hard < still - 5 && Math.abs(weak - still) < 0.35 * (still - hard), [still, weak, hard].join());
});
