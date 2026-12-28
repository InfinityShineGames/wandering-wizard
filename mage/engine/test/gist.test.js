// 새는 데를 재는 시험: 마음으로 건너간 것을 통째로 글로 적어 견준다. 칸 이름을 적지 않는다(docs/SIGHT.md 6절, 검토 69의 8)
// 진실을 사람이 못 가를 만큼만 바꾸면 글자까지 같아야 하고, 가를 만큼 바꾸면 달라야 한다. 아직 안 고친 감각은 까닭을 적어 todo 로 둔다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest, tub } from './kit.js';
import { scene } from './kit4.js';
const kinds = { 독: { mat: '나무', holds: 30, opens: 1, parts: tub([0.2, 0.2, 0.2], 0.01) }, 궤: { mat: '나무', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }] }, 콩알: { mat: '날것', parts: [{ block: [0, 0.03, 0], h: [0.03, 0.03, 0.03] }] } },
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
    return JSON.stringify(v);
  },
  need = (g) => (n) => (w, k) => w.own.bodies.do.need(k, { [g]: n }),
  turn = (kind, s) => (w) => w.own.things.do.turn(put(w, kind), s),
  /* [무엇, 못 가를 만큼, 가를 만큼, 아직이면 그 까닭, 견줄 처음] */ CASES = [
    ...['hunger', 'thirst', 'tired', 'dirt'].map((g) => ['몸의 느낌 ' + g, need(g)(0.1), need(g)(20)]),
    ['상처', (w, k) => w.own.bodies.do.hurt(k, '팔', 40.4), (w, k) => w.own.bodies.do.hurt(k, '팔', 80), null, (w, k) => w.own.bodies.do.hurt(k, '팔', 40)],
    ['앓음', (w, k) => w.own.bodies.do.ail(k, 0.4), (w, k) => w.own.bodies.do.ail(k, 40)],
    ['제 몸의 젖은 만큼', (w, k) => w.own.things.do.turn(k, { wet: 0.02 }), (w, k) => w.own.things.do.turn(k, { wet: 0.6 })],
    ['독의 물', (w) => w.own.things.do.lose(put(w, '물'), 0.05), (w) => w.own.things.do.lose(put(w, '물'), 7), '양의 구간을 아직 안 지었다'],
    ['마흔 알의 콩', (w) => w.own.things.do.lose(put(w, '콩알'), 1), (w) => w.own.things.do.lose(put(w, '콩알'), 30), '양의 구간을 아직 안 지었다'],
    ['옷의 젖은 만큼', turn('옷', { wet: 0.42 }), turn('옷', { wet: 0.9 }), '겉모습의 구간을 아직 안 지었다', turn('옷', { wet: 0.4 })],
    ['궤가 있는 자리', (w) => ((o) => w.own.things.do.move(o.k, 1, o.at, { p: [0.01, 0, 2.5] }, 0))(w.T.of(put(w, '궤'))), (w) => ((o) => w.own.things.do.move(o.k, 1, o.at, { p: [1.5, 0, 2.5] }, 0))(w.T.of(put(w, '궤'))), '자리의 구간을 아직 안 지었다'],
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
