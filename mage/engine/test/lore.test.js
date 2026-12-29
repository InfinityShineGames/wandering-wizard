// 떠올림: 지각한 것이 겪은 것과 닮은 만큼 그때의 일을 떠올린다. 앎만 떼어 잰다
import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { apart, make, skiesOf, weigh } from '../2-mind/lore.js';
const KINDS = { 알: { mat: '날것', hue: [0.5, 0.4, 0.3], see: ['둥글'] }, 돌: { mat: '돌', see: [] }, 물: { mat: '물', flows: 1, see: [] } },
  C = { kinds: KINDS, form: () => ({ boxes: [{ c: [0, 0, 0], e: [0.1, 0.1, 0.1] }] }) },
  G = { 알: '날것 -3  둥글', 돌: '돌 -3 ', 물: '물 f ' };
const line = (what, rate) => [{ what, rate, for: 3600 }],
  LIVED = () => ({
    look: [{ g: G.알, like: '알' }, { g: G.알, like: '알', foul: 1 }, { g: G.돌, like: '돌' }, { g: G.물, like: '물', n: 1 }],
    skies: [{ sky: { wind: 1, light: 1 } }, { sky: { wind: 5, light: 1 } }, { sky: { wind: 1, light: 0 } }],
    days: [[2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 2, 2], [2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 2]],
    things: [],
    body: [
      { pose: 'lie', sky: 0, runs: 9, l: line('sick', 4) },
      { heal: 'sick', pose: 'lie', sky: 0, runs: 3, l: line('sick', -1) },
      { b: 0, do: 'gulp', n: 1, sec: 5, runs: 3, l: line('hunger', -20) },
      { b: 1, do: 'gulp', n: 1, sec: 5, runs: 7, l: [...line('hunger', -20), ...line('sick', 30)] },
      { b: 2, do: 'gulp', no: 1, runs: 2, l: [] },
      ...[0.2, 0.4].map((deep) => ({ b: 3, pose: 'lie', deep, runs: 2, l: line('breath', deep > 0.3 ? 1200 : 400) })),
    ],
    hands: [],
  }),
  A = (f = () => {}, c = C) => {
    const l = LIVED();
    f(l);
    return make(c, l);
  };
test('닮을수록 그때의 일을 더 믿는다. 반쯤 썩은 것은 그 사이다', () => {
  const a = A(),
    k = (look) => a.kin({ like: '알', look }),
    t = [0, 0.25, 0.5, 0.75, 1].map((foul) => k(foul ? { foul } : undefined));
  ok.deepEqual([t[0].base, t[4].base], [0, 1]);
  ok.equal(a.trust(t[0].i), 1);
  ok.equal(a.trust(t[4].i), 1);
  ok.ok(a.trust(t[2].i) < 1, '반쯤 썩은 것은 겪은 것 둘과 다 다르다');
});
test('얼마나 거칠게 봤나는 모습이 아니다(V-2): 멀리서 본 것도 가까이서 본 것과 같은 만큼 닮았다. 모습이 다르면 덜 닮는다', () => {
  const a = make(C, LIVED()),
    k = (look) => a.kin({ like: '알', look });
  for (const r of [2, 4, 5]) ok.deepEqual(k({ r }), k({}));
  ok.deepEqual(k({ foul: 0.5, r: 4 }), k({ foul: 0.5 }));
  ok.notDeepEqual(k({ foul: 0.5 }), k({}));
});
test('칸의 무게는 그 칸이 다를 때 일이 얼마나 다르더라에서 나온다', () => {
  /* 냄새가 다르면 앓고, 빛깔이 달라도 일은 같더라 */ const W = weigh([[0, 0, 0], [0, 1, 0], [1, 0, 1], [1, 1, 1]].map(([foul, hue, sick]) => ({ x: { foul, hue }, y: { hunger: -20, sick: 30 * sick, full: 5 - foul } })));
  ok.ok(W.foul > 0.5 && W.hue < 0.05, JSON.stringify(W));
  /* 뒤집은 짝: 빛깔이 가르더라 */ const V = weigh([[0, 0, 0], [0, 1, 1], [1, 0, 0], [1, 1, 1]].map(([foul, hue, sick]) => ({ x: { foul, hue }, y: { sick: 30 * sick, full: 5 - hue } })));
  ok.ok(V.hue > 0.5 && V.foul < 0.05, JSON.stringify(V));
});
test('겪은 것보다 센 바람은 센 바람으로 떠올리고, 벗어난 만큼은 모른다. 고른 평균이 되지 않는다', () => {
  const a = A();
  for (const wind of [5, 9, 20]) ok.deepEqual(a.skyOf({ wind, light: 1 }), [[1, 1]]);
  const S = [5, 9, 20].map((wind) => a.skySure({ wind, light: 1 }));
  ok.ok(S[0] === 1 && S[1] < 1 && S[2] <= S[1], S.join());
  /* 사이의 바람은 둘이다 */ ok.deepEqual(a.skyOf({ wind: 3, light: 1 }), [[0, 0.5], [1, 0.5]]);
});
test('이런 하늘 뒤에 어떻게 되더라: 가까우면 그 하늘의 뒤이고 하루의 때를 따라간다', () => {
  const a = A(),
    w = (L, i) => L.find(([k]) => k === i)?.[1] ?? 0;
  ok.ok(w(a.after(0, 12, 2), 0) > 0.9);
  ok.ok(w(a.after(0, 17, 5), 2) > 0.9, '저녁이 지나면 밤이다');
  ok.ok(w(a.after(1, 18, 1), 1) > w(a.after(0, 18, 1), 1), '바람 뒤에는 바람이 더 온다');
  ok.deepEqual(a.after([[0, 1]], 12, 0), [[0, 1]]);
});
test('낫는 것은 앓는 것에 더한다. 덮지 않는다', () => {
  ok.equal(A().bare('lie', 0).sick, 3);
  ok.equal(A((l) => (l.body = l.body.filter((r) => !r.heal))).bare('lie', 0).sick, 4);
});
test('고인 것 속은 깊을수록 다르고, 겪은 깊이 사이는 이어진다', () => {
  const b = (d) => A().sunk(3, 'lie', d)?.breath ?? 0;
  ok.deepEqual([0.1, 0.2, 0.3, 0.4, 2].map(b).map(Math.round), [200, 400, 800, 1200, 1200]);
});
test('처음 맡는 냄새가 나는 것은 똑같은 것이 아니다. 짙을수록 모르고, 딴 냄새면 딴것이다. 번호만으로 다시 안다', () => {
  const a = A(),
    k = (look) => a.kin({ like: '알', look }),
    t = [0, 0.5, 1].map((v) => a.trust(k({ smell: { 쓴내: v } }).i));
  ok.ok(t[0] === 1 && t[1] < 1 && t[2] < t[1] && t[2] > 0, t.join());
  ok.notEqual(k({ smell: { 쓴내: 1 } }).i, k({ smell: { 단내: 1 } }).i);
  ok.deepEqual([k({ t: 500, with: 1, deep: 1, marks: ['ㄱ'] }).i, A().trust(k({ smell: { 쓴내: 1 } }).i)], [0, t[2]]);
});
test('몇 번 겪었는지와 해 보니 되던 것을 안다', () => {
  const a = A();
  ok.deepEqual([a.times('e 0'), a.times('e 1'), a.times('l e 1'), a.times('n 2 0.4')], [3, 7, 7, 0]);
  ok.deepEqual([a.can(0, 'e'), a.can(2, 'e'), a.can(3, 'e')], [1, 0, null]);
});
test('세계 자료에 적힌 이야기는 겪은 것과 똑같이 놓인다. 거짓이어도', () => {
  const tales = [{ like: '돌', do: 'gulp', l: line('sick', -10), runs: 20 }, { like: '알', do: 'gulp', l: line('hunger', 5) }],
    a = A(undefined, { ...C, tales });
  ok.deepEqual([a.eats(2).sick, a.times('e 2'), a.can(2, 'e')], [-10, 20, 1]);
  ok.equal(a.eats(0).hunger, 5);
  ok.equal(A().eats(2), null);
  ok.throws(() => A(undefined, { ...C, tales: [{ like: '없는 것', do: 'gulp', l: [] }] }), /처음 기억에 없는 것/);
});
test('있나 없나가 일을 가르면 조금 있는 것은 없는 것보다 많이 있는 것에 가깝다. 없어도 있을 때와 이어지는 일이면 안 그렇다', () => {
  /* 불꽃 0 · 1 · 2 · 3 */ const near = (hurt) => ((W) => apart({ lit: 1 }, { lit: 2 }, W) - apart({ lit: 1 }, {}, W))(weigh([0, 1, 2, 3].map((lit) => ({ x: { lit }, y: { hurt: hurt(lit) }, g: 'ㄱ' }))));
  ok.ok(near((v) => (v ? 100 : 0)) < -0.3, String(near((v) => (v ? 100 : 0))));
  ok.ok(near((v) => 50 + 10 * v) > -0.05, String(near((v) => 50 + 10 * v)));
});
test('옅은 냄새부터 아주 짙은 연기까지 겪은 사람도 번호만으로 그 짙기를 다시 떠올린다. 얼마나가 아무것도 안 가르는 칸은 있나 없나만 남는다', () => {
  const cells = Object.fromEntries(['가', '나', '다', '라', '마', '바', '사', '아'].map((n) => [n, 1])),
    smoke = [0, 8, 512, 32768],
    a = (hue) =>
      A((l) => {
        l.look = [...l.look, ...smoke.map((v) => ({ g: G.돌, like: '돌', ...cells, smell: { smoke: v, foul: v / 64 } }))];
        l.weigh = { look: { ...Object.fromEntries(Object.keys(cells).map((n) => [n, 0.1])), 'smell.smoke': 0.0001, 'smell.foul': 0.0001, 'hue.0': hue, 'hue.0?': 0.1 } };
      }),
    q = a(0),
    kin = (v, x = 1) => q.kin({ like: '돌', look: { ...cells, 가: x, smell: { smoke: v, foul: v / 64 } } });
  /* 겪은 그대로면 바로 그것이고, 한 칸이 다르면(가 없음) 그 짙기에 가장 가까운 것이다 */ smoke.forEach((v, j) => {
    ok.equal(kin(v).i, 4 + j, '연기 ' + v);
    const near = kin(v, 0).i;
    ok.ok(near > 7 && near % 1 === 0 && near < Number.MAX_SAFE_INTEGER);
    ok.equal(q.base(near), 4 + j, '닮은 것, 연기 ' + v);
  });
  ok.notEqual(kin(512, 0).i, kin(32768, 0).i);
});
test('흐르는 것은 많고 적음이 번호에 남고, 많고 적음만 다르면 한 앎으로 친다. 흐르지 않는 것은 많고 적음이 번호를 안 바꾼다', () => {
  const q = A(),
    kin = (like, n) => q.kin({ like, n, look: { wet: 1 } }).i;
  ok.notEqual(kin('물', 1), kin('물', 8));
  ok.equal(q.same(kin('물', 0.2)), q.same(kin('물', 8)));
  ok.equal(q.same(kin('물', 8)), kin('물', 1));
  ok.equal(kin('돌', 1), kin('돌', 8));
  ok.notEqual(q.same(kin('물', 1)), q.same(kin('돌', 1)));
  ok.equal(q.base(q.same(kin('물', 8))), 3);
});
