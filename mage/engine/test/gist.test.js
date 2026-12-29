// 새는 데를 재는 시험: 마음으로 건너간 것을 통째로 글로 적어 견준다. 칸 이름을 적지 않는다(docs/SIGHT.md 6절, 검토 69의 8)
// 진실을 사람이 못 가를 만큼만 바꾸면 글자까지 같아야 하고, 가를 만큼 바꾸면 달라야 한다. 아직 안 고친 감각은 까닭을 적어 todo 로 둔다
import test from 'node:test';
import ok from 'node:assert/strict';
import { feel, gist, PLAIN } from '../0-kernel/gist.js';
import { layer } from '../1-world/2-from/smears.js';
import { credit, shocked } from '../2-mind/credit.js';
import { man, rest, tub } from './kit.js';
import { scene } from './kit4.js';
import { live, yard } from './yard.js';
const kinds = { 흙: { mat: '흙', flows: 1, fill: 0.75 }, 독: { mat: '나무', holds: 30, opens: 1, parts: tub([0.2, 0.2, 0.2], 0.01) }, 궤: { mat: '나무', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }] }, 콩알: { mat: '날것', parts: [{ block: [0, 0.03, 0], h: [0.03, 0.03, 0.03] }] } },
  put = (w, kind) => w.T.all().find((o) => o.kind === kind).k,
  /* 한 자리에 물독, 콩, 궤, 앉은 이웃. set 이 진실을 바꾸고, 건너간 것 모두를 글로 */ all = (set, x = {}) => {
    const w = scene(
      [
        { kind: '독', at: { p: [0.5, 0, 0.6] } },
        { kind: '물', n: 9, at: { in: 0 } },
        { kind: '콩알', n: 40, at: { p: [-0.5, 0, 0.7] } },
        { kind: '궤', at: { p: [0, 0, 2.5] } },
        { kind: '옷', at: { p: [-1, 0, 1.2] } },
      ],
      { sky: { wind: 1 }, people: [man(1, [0, 0, 0], { body: { hunger: 40, thirst: 40, tired: 20, sleepy: 8, gut: 0 }, ...x }), man(2, [1.5, 0, 2], { at: { pose: 'sit' } })], plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]] }, more: { kinds, top: { start: 39600 } } },
    );
    w.run(1);
    set?.(w, w.k(1));
    const { t, ...v } = { ...w.bench.sense.round(w.k(1)), ...w.bench.sense.near(w.k(1)) };
    /* 이름의 차례는 뜻이 없다 */ return JSON.stringify(v, (_, o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1))) : o));
  },
  need = (g) => (n) => (w, k) => w.own.bodies.do.need(k, { [g]: n }),
  /* 배고픔은 당이 빈 만큼, 목마름은 물이 빠진 만큼이다. 느낌 n 만큼 몸에서 던다 */ sap = (g) => (n) => (w, k) => {
    const f = () => w.bench.from.flesh.now(k)[g],
      a = f(),
      d = g === 'hunger' ? '당' : '물';
    for (let i = 0; i < 400 && f() < a + n; i++) w.own.things.do.turn(k, { of: { [d]: -0.0004 * Math.max(1, n) } });
  },
  /* 때는 살에 묻은 흙이다. 느낌 n 이 될 만큼 묻힌다(몸은 처음에 깨끗하다) */ soil = (n) => (w, k) => w.own.things.do.gain({ kind: '흙', n: layer(n) * w.bench.from.smears.area(k), s: { heat: w.T.of(k).s.heat } }, { smear: k }, 1234567),
  turn = (kind, s) => (w) => w.own.things.do.turn(put(w, kind), s),
  tell = (n) => (w) => w.own.news.do.put({ t: w.own.time.read.now(), loud: 0, ...n(w) }),
  fell = (z) => tell(() => ({ kind: 'event', p: [0, 0, z], what: { like: '궤', n: 1, fell: 1 } })),
  took = (n) => tell((w) => ({ kind: 'deed', by: w.k(2), p: [1.5, 0, 2], like: '콩알', n, wide: 0.1, a: { p: [1.5, 0, 2] }, b: { hand: [w.k(2)], who: [w.k(2)] } })),
  /* 이웃이 여기 앉아 있다 */ walk = (z) => (w) => ((o) => w.own.things.do.move(o.k, 1, o.at, { ...o.at, p: [0.4, 0, z] }, 0))(w.T.of(w.k(2))),
  /* [무엇, 못 가를 만큼, 가를 만큼, 아직이면 그 까닭, 견줄 처음] */ CASES = [
    ...['hunger', 'thirst'].map((g) => ['몸의 느낌 ' + g, sap(g)(0.1), sap(g)(20)]),
    ['몸의 느낌 tired', need('tired')(0.1), need('tired')(20)],
    ['몸의 느낌 dirt', soil(0.1), soil(20)],
    ['상처', (w, k) => w.own.bodies.do.hurt(k, '팔', 40.4), (w, k) => w.own.bodies.do.hurt(k, '팔', 80), null, (w, k) => w.own.bodies.do.hurt(k, '팔', 40)],
    ['앓음', (w, k) => w.own.bodies.do.ail(k, 0.4), (w, k) => w.own.bodies.do.ail(k, 40)],
    ['제 몸의 젖은 만큼', (w, k) => w.own.things.do.turn(k, { wet: 0.02 }), (w, k) => w.own.things.do.turn(k, { wet: 0.6 })],
    ['독의 물', (w) => w.own.things.do.lose(put(w, '물'), 0.05), (w) => w.own.things.do.lose(put(w, '물'), 7)],
    ['마흔 알의 콩', (w) => w.own.things.do.lose(put(w, '콩알'), 1), (w) => w.own.things.do.lose(put(w, '콩알'), 30)],
    ['옷의 젖은 만큼', turn('옷', { wet: 0.42 }), turn('옷', { wet: 0.9 }), null, turn('옷', { wet: 0.4 })],
    ['궤가 있는 자리', (w) => ((o) => w.own.things.do.move(o.k, 1, o.at, { p: [0.01, 0, 2.5] }, 0))(w.T.of(put(w, '궤'))), (w) => ((o) => w.own.things.do.move(o.k, 1, o.at, { p: [1.5, 0, 2.5] }, 0))(w.T.of(put(w, '궤')))],
    ['난 일의 자리', fell(3.01), fell(4), null, fell(3)],
    ['남의 손이 집은 콩의 수', took(39), took(3), null, took(40)],
    ['이웃의 자리', walk(2.02), walk(2.5), null, walk(2)],
  ];
for (const [n, small, big, yet, from] of CASES)
  test(`${n}: 조금 달라진 것은 모르고, 많이 달라진 것은 안다`, yet ? { todo: yet } : {}, () => {
    const base = all(from);
    ok.equal(all(small), base);
    ok.notEqual(all(big), base);
  });
test('같은 것도 사람마다 제 몸에 대어 다르게 건너간다', () => {
  /* 같은 짐이 힘센 이와 여린 이에게 */ const load = (strong) => JSON.parse(all((w, k) => w.own.things.do.move(put(w, '콩알'), 40, w.T.of(put(w, '콩알')).at, { back: k }, 0), { strong })).self.load;
  ok.notEqual(load(4), load(20));
});
// 검토 71의 3과 5: 여덟 칸으로 느끼는 사람은 제 느낌이 칸의 반만큼 틀릴 수 있음을 안다
test('한결같이 느는 느낌에는 칸이 넘어가도 놀라지 않고 아는 것이 그대로다. 틀리게 알았으면 칸이 넘어가는 데서 배운다. 두 칸을 뛰면 놀란다', () => {
  const live = (rate, know, days = 10) => {
    let [h, b, n, one, was, at, jolts, turns, last] = [0, know, 200, 1, null, 0, 0, 0, 0];
    for (let i = 0; i < days * 1440; i++) {
      h += rate / 60;
      /* 76에 닿으면 풀린다 */ if (h >= 76) [h, was] = [0, null];
      const now = feel(h),
        x = (i - at) / 60;
      if (was === null) [was, at] = [now, i];
      else if (x > 0) {
        const c = credit([{ key: 'l', x, b: { hunger: b }, one, wide: () => 400, n: { hunger: n } }], { hunger: was }, { hunger: now }, { h: x, idle: { hunger: [rate, 0] }, doubt: 0.5 });
        if (!c.shock && x < 1) continue;
        if (c.shock) jolts++;
        for (const [, , v] of c.know) {
          const d = (v - b) * x;
          /* 한 점 넘게 고친 것이 지난번과 거꾸로인가 */ if (Math.abs(d) >= 1) (turns += d * last < 0 ? 1 : 0), (last = d);
          b = v;
        }
        [one, n, was, at] = [c.seen.l.one, c.seen.l.n.hunger, now, i];
      }
    }
    return { b, jolts, turns };
  };
  for (const rate of [0.5, 2.3, 6]) {
    const v = live(rate, rate);
    ok.ok(v.jolts === 0 && v.turns === 0 && Math.abs(v.b - rate) < Math.max(0.5, 0.2 * rate), JSON.stringify([rate, v]));
  }
  ok.ok(live(6, 0).b > 3 && live(2.3, -2, 20).b > 1);
  const jolt = (a, b) => shocked([{ key: 'l', x: 1 / 60, b: { cold: 0 }, one: 1, wide: () => 400, n: { cold: 200 } }], { cold: feel(a) }, { cold: feel(b) }, { h: 1 / 60, idle: { cold: [1, 1] }, doubt: 0.5 });
  ok.ok(!jolt(18.7, 18.8) && !jolt(18.8, 18.7) && jolt(20, 45) && jolt(6.3, 81));
});
test('견줄 제 힘이 없어도 어림은 끝난다. 무엇을 쥔 채 잠든 이는 들 힘이 0이다(hands 의 「잠든 사람의 손」이 온 길을 돌린다)', () => {
  ok.ok(gist(3, 0, PLAIN) > 2 && gist(3, 0, PLAIN) < 4 && gist(0, 0, PLAIN) === 0);
});
test('포기도 물건처럼 본 만큼만 안다(검토 76의 5): 12m 앞에서 7cm 옮긴 것은 모르고, 2m 옮긴 것은 안다. 가까이서는 7cm도 안다', () => {
  const at = (x, far = 12) => {
    const w = live(yard('sky', { plants: [{ kind: '마 덩굴', p: [x, 0, 0], bears: ['마'] }], first: [], people: [man(1, [x < 0 ? -far : 6 - far, 0, 0], { dir: [1, 0] })] }), { plans: { 1: [[rest(1e6)]] } });
    w.run(1);
    const [o] = w.bench.sense.round(w.own.bodies.read.all()[0].k).plants;
    return JSON.stringify(o?.p);
  };
  ok.ok(at(6) !== undefined && at(6) === at(6.07) && at(6) !== at(8));
  ok.notEqual(at(6, 1), at(6.07, 1));
});
