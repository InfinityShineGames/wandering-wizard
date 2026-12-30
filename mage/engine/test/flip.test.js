// 까닭을 뒤집은 짝: 법칙 쪽. 까닭이 다르면 결과도 달라야 하고, 까닭이 같으면 자리를 조금 옮겨도 같아야 한다
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { load } from '../0-land/load.js';
import { home } from './home.js';
import { yet } from './yet.js';
import { go, man, rest } from './kit.js';
import { ground, scene } from './kit4.js';
import { live, one, yard } from './yard.js';
// 마를 이틀 둔다. 상한 만큼
const rot = (air, o = {}) => {
  const L = yard('hill', { first: [{ kind: '마', at: { p: [1.2, 0, 1.2] } }], people: [one(1, [-5, 0, -5])], ...o });
  L.truth.sky.air = { day: air, night: air, rain: 0 };
  const w = live(L, { plans: { 1: [[rest(1e7)]] } });
  w.run(48 * 3600);
  return w.all('마')[0]?.s.rot ?? 0;
};
test('썩기: 더우면 빨리 썩고 얼면 거의 안 썩는다', () => {
  const [ice, mild, hot] = [-15, 20, 35].map((t) => rot(t));
  ok.ok(hot > mild * 1.5 && ice < mild * 0.3, `얼음 ${ice} 보통 ${mild} 더위 ${hot}`);
});
test('썩기: 물에 잠긴 것은 마른 데 둔 것과 다르게 썩는다', () => {
  const dry = rot(20),
    sunk = rot(20, { water: [[1.25, 1.25, 30]] });
  ok.ok(Math.abs(sunk - dry) > dry * 0.2, `마른 데 ${dry} 물속 ${sunk}`);
});
// 삼십 분을 오간다. fill 은 등에 진 돌의 속이 찬 만큼
const walk = (fill) => {
  const w = scene([{ kind: '짐', at: { p: [0, 0, 3] } }], { people: [man(1, [0, 0, 0])], plans: { 1: [[go(...Array.from({ length: 200 }, (_, i) => [i % 2 ? 6 : -6, 0, i % 2 ? 2 : -2]))]] }, more: { kinds: { 짐: { mat: '돌', parts: [{ block: [0, 0.16, 0], h: [0.16, 0.16, 0.16] }], fill: fill || 0.5 } } } }),
    g = () => ({ ...w.own.bodies.read.of(w.k(1)).g });
  if (fill) {
    const o = w.find('짐');
    w.bench.sub.submit([['things.move', o.k, 1, o.at, { back: w.k(1) }]], 0);
  }
  const was = g();
  w.run(1800);
  return { tired: g().tired - was.tired, hunger: g().hunger - was.hunger };
};
test('지치기: 짐을 지고 걸으면 빈 몸보다 더 지치고 더 배고프다', () => {
  const [bare, half, full] = [0, 0.25, 0.5].map(walk);
  ok.ok(half.tired > bare.tired * 1.05 && full.tired > half.tired * 1.05, `빈 몸 ${bare.tired} 짐 ${half.tired} 무거운 짐 ${full.tired}`);
  ok.ok(full.hunger > bare.hunger * 1.05, `허기 ${bare.hunger} ${full.hunger}`);
});
const { known: K, truth: B } = load('brook'),
  LIVED = JSON.parse(fs.readFileSync(new URL('./lived.json', import.meta.url))),
  NAMES = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '오줌'];
// 네모난 못 한가운데 떠 있는 어른이 십 분 안에 제 발로 나오나. half 못의 반 너비(m) · f 처음 기억에서 물속에 있던 줄을 고친다
const out = (half, f = (r) => [r]) => {
  const IN = (x, z) => Math.abs(x) < half && Math.abs(z) < 7,
    g = ground((x, z) => (IN(x, z) ? -250 : 0), (x, z) => (IN(x, z) ? 235 : 0), { rain: '개울물' }),
    /* 목마르면 물속의 줄이 없어도 물가로 마시러 나온다. 나올 딴 까닭을 뺀다 */ body = { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0 },
    lived = { ...LIVED, body: LIVED.body.flatMap((r) => (r.deep === undefined ? [r] : f(r))) };
  g.wet = g.wet.map((q) => q && '개울물');
  const w = home([man(1, [0, -0.5, 0], { dir: [0, 1], body, nature: { 부지런: 0.5, 겁: 0.5, 창의력: 0, 성미: 0.5 } })], [], { ground: g, sky: { air: { day: 24, night: 24 } }, more: { kinds: Object.fromEntries(NAMES.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { dung: '뒷거름', urine: '오줌' }, known: { lived, places: [{ p: [-7.5, 0, 7.5], r: 0.5 }] } } });
  for (let t = 0; t < 600; t += 10) {
    w.run(10);
    if (t > 60 && w.own.bodies.read.of(w.k(1)).told.deep === undefined) return 1;
  }
  return 0;
};
test('물가가 칸에 맞게 놓인 못에서는 스스로 나온다', () => {
  ok.deepEqual([3, 4, 5, 6].filter((h) => !out(h)), []);
});
test('물가가 반 칸 옮겨 가도 스스로 나온다', () => {
  ok.deepEqual([3.4, 4.4, 5.4, 6.4].filter((h) => !out(h)), []);
});
test('짝: 물속에 있던 줄이 처음 기억에 없는 이는 같은 못에서 십 분이 지나도 안 나온다', () => {
  ok.deepEqual([3, 5, 3.4, 5.4].filter((h) => out(h, () => [])), []);
});
