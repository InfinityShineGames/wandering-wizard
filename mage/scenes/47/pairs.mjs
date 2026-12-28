// 검토 47이 남기는 짝. 지금은 모두 떨어진다. 돌리는 법: node --test r36/pairs.test.mjs
import test from 'node:test';
import ok from 'node:assert/strict';
import { still, cold, box, room, wall, scene, wild } from './lib.mjs';
const kinds = { 큰돌: box('돌', [0.3, 0.15, 0.3]), 덩이돌: box('돌', [0.12, 0.1, 0.12]), 이불: box('천', [0.7, 0.03, 0.95], { fill: 0.2 }), 장작단: box('나무', [0.7, 0.08, 0.95], { fill: 0.185 }), 널판: box('나무', [0.7, 0.08, 0.95], { fill: 1 }), 토막: { mat: '나무', parts: [{ rod: [[0, 0.07, -0.24], [0, 0.07, 0.24]], r: 0.07 }], fill: 0.3 } },
  AIR = [5, 0];
test('옷을 입은 사람도 달군 돌 곁에서는 찬 돌 곁에서보다 덜 춥다. 겹쳐 입어도 그렇다', () => {
  for (const n of [0, 1, 2, 3]) {
    const f = (T) => cold({ kinds, wears: 0, who: { clad: Array.from({ length: n }, () => ({ kind: '옷' })) }, air: AIR, sec: 1800, first: [{ kind: '큰돌', at: { p: [1.5, 0, 0] } }], S: [T ? { heat: T } : {}] });
    const [hot, chill] = [f(400), f(0)];
    ok.ok(hot <= chill, `옷 ${n}벌: 달군 돌 ${hot}, 찬 돌 ${chill}`);
  }
});
test('젖은 옷을 입은 사람도 불을 쬐면 불이 없을 때보다 덜 춥다', () => {
  const f = (lit) => cold({ sec: 1200, air: AIR, wet: ['옷'], first: [{ kind: '가지', at: { p: [1.5, 0, 0] } }], light: lit ? [['가지', 0]] : [] });
  const [fire, none] = [f(1), f(0)];
  ok.ok(fire < none, `불 ${fire}, 없음 ${none}`);
});
test('이불 밑에 따뜻한 돌을 안고 자면 찬 돌을 안은 것보다 덜 춥다', () => {
  const [a, b, c] = [0, 60, 120].map((T) => cold({ kinds, on: '이불', sec: 5400, air: [5, -5], first: [{ kind: '덩이돌', at: { p: [0.34, 0, 0] } }], S: [T ? { heat: T } : {}] }));
  ok.ok(b <= a && c < b, [a, b, c].join());
});
test('꽉 막힌 돌 상자 속의 불은 그 안의 공기를 다 쓰면 불꽃이 죽는다', () => {
  const r = 0.4, h = 0.25,
    상자 = { mat: '돌', parts: [wall([0, h, r], [r, h, 0.05]), wall([0, h, -r], [r, h, 0.05]), wall([r, h, 0], [0.05, h, r]), wall([-r, h, 0], [0.05, h, r]), wall([0, 2 * h + 0.05, 0], [r + 0.05, 0.05, r + 0.05])] },
    w = scene([{ kind: '상자', at: { p: [0, 0, 0] } }, { kind: '토막', at: { p: [0, 0, 0] } }], { light: [['토막', 0]], more: { kinds: { ...kinds, 상자 } } });
  w.run(3600);
  const f = w.fires()[0];
  ok.ok(!f || f.ember > 0, JSON.stringify(f && [f.W, f.ember]));
});
test('방을 데우는 것은 불이라는 종류가 아니라 낸 열이다: 달군 돌 셋도 방을 데운다', () => {
  const f = (T) => cold({ kinds: { ...kinds, 방: room(2.6) }, air: AIR, sec: 3600, first: [{ kind: '방', at: { p: [0, 0, 0] } }, ...[-0.7, 0, 0.7].map((z) => ({ kind: '큰돌', at: { p: [2.2, 0, z] } }))], S: [{}, ...[1, 2, 3].map(() => (T ? { heat: T } : {}))] });
  const [hot, none] = [f(500), f(0)];
  ok.ok(hot < none - 5, `달군 돌 ${hot}, 찬 돌 ${none}`);
});
test('같은 방에서 불이 한 뼘 더 멀어졌다고 추위가 뛰지 않는다', () => {
  const [a, b] = [4.8, 5.1].map((d) => cold({ kinds: { 큰방: room(7) }, air: AIR, sec: 3600, first: [{ kind: '큰방', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [d, 0, 0] } }], light: [['가지', 0]] }));
  ok.ok(Math.abs(a - b) < 2, [a, b].join());
});
test('곁에 누운 사람이 1cm 더 멀어졌다고 추위가 뛰지 않는다', () => {
  const [a, b] = [0.57, 0.58].map((two) => cold({ two }));
  ok.ok(Math.abs(a - b) < 2, [a, b].join());
});
test('얇은 천막과 두꺼운 돌집은 밤의 추위가 다르다', () => {
  const [a, b] = [['천', 0.0015], ['돌', 0.2]].map(([mat, th]) => cold({ kinds: { 방: { mat, parts: [wall([0, 1.1, 2.6], [2.6, 1.1, th]), wall([0, 1.1, -2.6], [2.6, 1.1, th]), wall([2.6, 1.1, 0], [th, 1.1, 2.6]), wall([-2.6, 1.1, 0], [th, 1.1, 2.6]), wall([0, 2.3, 0], [2.7, th, 2.7])] } }, first: [{ kind: '방', at: { p: [0, 0, 0] } }], sec: 7200 }));
  ok.ok(a > b + 1, `천막 ${a}, 돌집 ${b}`);
});
test('키가 같으면 무거운 몸이 천천히 식는다', () => {
  const [a, b, c] = [45, 63, 110].map((kg) => cold({ who: { tall: 1.7, kg }, wears: 0 }));
  ok.ok(a > b && b > c, [a, b, c].join());
});
test('틈이 많은 장작단은 바람 속에서 통판보다 덜 막는다', () => {
  const [a, b] = ['장작단', '널판'].map((on) => cold({ kinds, on, wind: 3 }));
  ok.ok(a > b, [a, b].join());
});
test('비를 많이 맞는 불은 꺼지기 앞에도 여리다', () => {
  const W = [0, 10].map((mm) => {
    const w = scene([{ kind: '토막', at: { p: [0, 0, 0] } }], { light: [['토막', 0]], sky: mm ? '비' : '맑음', more: { kinds, top: { sky: { ...wild('비').top.sky, start: mm ? '비' : '맑음', rain: { start: 0, stop: 0, fogAfter: 0, mm: [{ of: 1, from: 10, to: 10 }] } } } } });
    w.run(480);
    return w.fires()[0]?.W ?? 0;
  });
  ok.ok(W[1] < W[0], W.join());
});
