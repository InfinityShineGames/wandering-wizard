// @kind 까닭을 뒤집은 짝(큰 법칙 9): 녹고 어는 동안에는 드는 열이 모두 바뀌는 데 쓰여 그 온도에 머문다. 물도 밀랍도 같은 줄 하나씩이다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, live } from './yard.js';
import { scene } from './kit4.js';
import { gulp, man, rest } from './kit.js';
import { loses, settle } from '../0-kernel/heat.js';
const wall = (c, h) => ({ block: c, h }),
  KINDS = {
    덩이: [{ mat: '밀랍', parts: [wall([0, 0.05, 0], [0.05, 0.05, 0.05])] }, {}],
    나무덩이: [{ mat: '나무', parts: [wall([0, 0.05, 0], [0.05, 0.05, 0.05])] }, {}],
    달군돌: [{ mat: '돌', parts: [wall([0, 0.1, 0], [0.15, 0.1, 0.15])] }, {}],
    살코기: [{ mat: '날것', parts: [wall([0, 0.02, 0], [0.05, 0.02, 0.05])] }, { of: { 물: 0.64, 단백질: 0.2, 밀랍: 0.14, 광물: 0.02 } }],
    독: [{ mat: '질그릇', holds: 9, opens: 1, parts: [wall([0, 0.01, 0], [0.12, 0.01, 0.12]), wall([-0.11, 0.14, 0], [0.01, 0.12, 0.12]), wall([0.11, 0.14, 0], [0.01, 0.12, 0.12]), wall([0, 0.14, -0.11], [0.12, 0.12, 0.01]), wall([0, 0.14, 0.11], [0.12, 0.12, 0.01])] }, {}],
  };
// 때마다의 [온도, 녹으며 머금은 열(J/kg), 키(m), 흐르는 끈끈함]
const watch = (first, kind, air, sec, n) => {
  const w = live(yard('brook', { kinds: KINDS, air: { day: air, night: air, rain: 0 }, first }), { plans: {} }),
    L = [];
  for (let i = 0; i < n; i++) {
    w.run(sec);
    const o = w.all(kind)[0];
    L.push([o.s.heat ?? air, o.s.thaw ?? 0, w.T.form(o.k).hi[1], w.T.visc(o.k)]);
  }
  return L;
};
const pot = (s, kind = '개울물') => [{ kind: '독', at: { p: [0, 0, 0] } }, { kind, n: 3, at: { in: 0 }, s }];
test('밀랍은 62도에서 다 녹을 때까지 머물고 녹으면 퍼진다. 안 녹는 덩이는 그냥 지나간다', () => {
  const on = (kind, T) => watch([{ kind: '달군돌', at: { p: [0, 0, 0] }, s: { heat: T, core: T } }, { kind, at: { p: [0, 0.2, 0] } }], kind, 20, 300, 10),
    [wax, wood, cool] = [on('덩이', 500), on('나무덩이', 250), on('덩이', 58)],
    say = JSON.stringify([wax, wood, cool].map((L) => L.map((v) => v.slice(0, 3).map((x) => Math.round(x * 1000) / 1000))));
  ok.ok(wax.filter((v) => Math.abs(v[0] - 62) < 0.1).length >= 4, say);
  /* 다 녹은 뒤에야 더 뜨거워진다 */ ok.ok(wax.every((v) => v[0] < 62.1 || v[1] > 199000) && wax.at(-1)[0] > 70 && wax.at(-1)[2] < 0.01, say);
  ok.ok(wood.every((v) => !v[1] && v[2] === 0.1) && wood.filter((v) => Math.abs(v[0] - 62) < 0.1).length < 2, say);
  ok.ok(cool.every((v) => v[1] === 0 && v[2] === 0.1), say);
});
test('밀랍이 조금 든 것은 그것이 녹아도 제 모양이다', () => {
  const L = watch([{ kind: '달군돌', at: { p: [0, 0, 0] }, s: { heat: 600, core: 600 } }, { kind: '살코기', at: { p: [0, 0.2, 0] } }], '살코기', 20, 300, 10);
  ok.ok(L.some((v) => v[1] > 5000) && L.every((v) => v[2] === L[0][2]), JSON.stringify(L));
});
test('물은 0도에서 다 얼 때까지 머물고 얼면 안 흐른다. 영상이면 안 언다. 언 것은 녹을 때까지 0도다', () => {
  const cold = watch(pot({ heat: 10 }), '개울물', -10, 3600, 18),
    mild = watch(pot({ heat: 10 }), '개울물', 5, 3600, 4),
    thaw = watch(pot({ heat: -10, thaw: -334000 }), '개울물', 4, 3600, 14),
    say = JSON.stringify([cold, mild, thaw].map((L) => L.map((v) => v.map((x) => x && Math.round(x * 1000) / 1000))));
  ok.ok(cold.filter((v) => Math.abs(v[0]) < 0.01).length >= 5 && cold.at(-1)[0] < -5, say);
  ok.ok(cold.every((v) => v[0] > -0.01 || v[1] < -333000), say);
  ok.ok(cold[0][3] !== undefined && cold.at(-1)[3] === undefined, say);
  ok.ok(mild.every((v) => v[1] === 0 && v[3] !== undefined), say);
  ok.ok(thaw.every((v) => v[0] < 0.01 || v[1] > -1) && thaw.some((v) => Math.abs(v[0]) < 0.01) && thaw.at(-1)[1] > -200000, say);
});
test('언 것과 더운 물을 섞어도 열은 그대로다. 얼음이 많으면 0도에 멎고, 적으면 다 녹는다', () => {
  const run = (ice) => {
    const w = live(yard('brook', { kinds: KINDS, air: { day: 20, night: 20, rain: 0 }, first: [{ kind: '독', at: { p: [0, 0, 0] }, s: { heat: 1 } }, { kind: '개울물', n: ice, at: { in: 0 }, s: { heat: -1, thaw: -334000 } }, { kind: '독', at: { p: [3, 0, 0] } }, { kind: '개울물', n: 1, at: { in: 2 }, s: { heat: 60 } }] }), { plans: {} }),
      J = () => w.all('개울물').reduce((s, o) => s + o.n * (4190 * (o.s.heat ?? 20) + (o.s.thaw ?? 0)), 0),
      was = J(),
      [to, from] = [w.all('개울물').find((o) => o.s.thaw), w.all('개울물').find((o) => !o.s.thaw)];
    w.bench.sub.submit([['things.move', from.k, 1, from.at, to.at]], 0);
    ok.ok(Math.abs(J() - was) < 1, `${was} ${J()}`);
    w.run(120);
    return w.all('개울물')[0].s;
  };
  const [much, few] = [run(3), run(0.3)],
    say = JSON.stringify([much, few]);
  ok.ok(Math.abs(much.heat) < 0.1 && much.thaw < -150000, say);
  ok.ok(few.heat > 10 && !(few.thaw < -1), say);
});
test('삼킨 얼음은 몸의 열로 녹는다. 같은 온도의 물보다 그만큼 더 식힌다', () => {
  const run = (s, drink = 1) => {
    const w = scene([{ kind: '그릇', at: { p: [0.4, 0, 0.3] } }, { kind: '물', n: 0.4, at: { in: 0 } }], { people: [man(1, [0, 0, 0], { body: { hunger: 20, thirst: 60, tired: 5, sleepy: 5, gut: 0 } })], plans: { 1: [[...(drink ? [gulp({ p: [0.4, 0.02, 0.3], like: '물' }, 0.4)] : []), rest(1e7)]] }, more: { top: { first: [{}, { s }] } } });
    w.run(300);
    const o = w.T.of(w.k(1));
    return [o.s.core, /* 배에 남은 물. 다 내려가 볼일로 모인 것은 뺀다 */ w.T.gut(w.k(1)).filter((x) => !x.at.low).map((x) => x.s.thaw ?? 0), w.T.warmth(w.k(1))];
  };
  const [none, water, ice] = [run({ heat: 0 }, 0), run({ heat: 0, thaw: 0 }), run({ heat: 0, thaw: -334000 })],
    say = JSON.stringify([none, water, ice]);
  ok.ok(ice[1].length === 1 && Math.abs(ice[1][0]) < 1, say);
  /* 0.4kg을 녹이는 134kJ만큼 */ ok.ok(Math.abs(((water[0] - ice[0]) * ice[2]) / 133600 - 1) < 0.35, say);
  ok.ok(water[0] < none[0], say);
});
test('불길에 싸인 것은 불의 온도에 이르고 넘지 않는다. 속이 막는 만큼은 더딜 뿐 끝은 같다', () => {
  const end = (q, Ri, n = 3000) => {
    let T = 20;
    for (let i = 0; i < n; i++) T = settle([{ T, C: 50, A: 0.02, W: q * 0.02, Ri }], [], 20, 60)[0].T;
    return T;
  };
  for (const Ri of [0, 0.05, 0.4]) ok.ok(Math.abs(end(loses(800, 20), Ri) - 800) < 2, String([Ri, end(loses(800, 20), Ri)]));
  ok.ok(end(loses(800, 20), 0.4, 2) < end(loses(800, 20), 0, 2) - 50, '속이 막으면 더디다');
  ok.ok(Math.abs(end(loses(300, 20), 0.05) - 300) < 2);
});
