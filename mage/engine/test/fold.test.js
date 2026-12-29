// 못 간 까닭과 닥친 불: 길 탓은 길 탓일 때만 하고, 접은 길이 풀리면 그때 다시 따지고, 살이 뜨거워지면 돌아보고 비킨다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, one, live } from './yard.js';
import { beside } from '../../scenes/G13/fire.mjs';
import { yard as lot } from '../../scenes/tmp/kit.mjs';
const go = { act: { do: 'go', path: [[3, 0, 0]], pace: 0.3 } },
  mind = (w) => w.bench.minds.get(w.k(1)).save();
/* 한 발도 못 뗀 이가 그쪽 길을 몇 번 막힌 데로 적었나 */ const jams = (o, back) => {
  const w = live(yard('sky', o), { acts: { 1: Array(60).fill([go, { act: { do: 'rest' }, for: 1 }]) } });
  if (back) w.own.things.do.move(w.k(2), 1, w.own.things.read.of(w.k(2)).at, { back: w.k(1) });
  w.run(8);
  return [w.did(0).filter((d) => d.do === 'go' && !d.moved).length, Math.max(0, ...(mind(w).jams ?? []).map((j) => j.n))];
};
test('앉은 채이거나 진 것이 무거워 못 떼면 길을 접지 않는다. 벽에 막히면 접는다', () => {
  const sat = jams({ people: [one(1, [0, 0, 0], { at: { pose: 'sit' } })] }),
    laden = jams({ people: [one(1, [0, 0, 0]), one(2, [0, 0, 1], { kg: 130 })] }, 1),
    wall = jams({ kinds: { 담: [{ mat: '나무', parts: [{ block: [0, 0.6, 0], h: [0.1, 0.6, 3] }] }, {}] }, first: [{ kind: '담', at: { p: [0.32, 0, 0] } }], people: [one(1, [0, 0, 0])] });
  ok.ok(sat[0] > 3 && laden[0] > 0 && wall[0] > 3, `장면이 틀렸다 ${[sat, laden, wall].join(' / ')}`);
  ok.deepEqual([sat[1], laden[1], wall[1] > 3], [0, 0, true], [sat, laden, wall].join(' / '));
});
test('접은 길이 풀리는 때에 다시 따져 먹으러 간다', () => {
  const O = { n: 12, food: ['익은 마', '익은 마'], h: 10, H: 0, who: { p: [0, 0, 2.2], at: {}, nature: { 성미: 0.3 }, body: { hunger: 80 } } },
    w = lot(O);
  mind(w).jams = [[0, 1], [1, 0], [0, -1], [-1, 0]].map((u) => ({ p: [0, 0, 2.2], u, n: 5, t: mind(w).t }));
  w.run(170);
  ok.ok(!w.did(1).some((d) => d.do === 'gulp'), '접은 동안에는 안 간다');
  w.run(430);
  ok.ok(w.did(1).some((d) => d.do === 'gulp' && d.n > 0), w.did(1).map((d) => d.do).join());
});
test('깨어 누워 쉬는 이 앞에 불이 붙으면 곧 비킨다. 안 붙으면 그대로 쉰다', () => {
  const [lit, calm] = [1, 0].map((l) => beside(0.8, { lit: l, sec: 60 }));
  ok.ok(lit.off !== null && lit.off <= 15, JSON.stringify(lit));
  ok.equal(calm.off, null);
});
