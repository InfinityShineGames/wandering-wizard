// 떨림. 부딪쳐 잃은 힘은 공기로는 소리로, 땅과 단단한 것으로는 흔들림으로 간다. 까닭(힘 · 단단함 · 거리 · 닿음 · 사이의 재질)을 하나씩 바꿔 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, rest, pose, force } from './kit.js';
import { bone, bursts, crosses, knocks, rolls, stops } from '../0-kernel/tremble.js';
const at = (w, k) => w.bench.sense.near(w.k(k));
const box = (mat, [x, y, z], fill = 1) => ({ mat, parts: [{ block: [0, y / 2, 0], h: [x / 2, y / 2, z / 2], fill }] });
const mats = { 돌: { dens: 2500, hard: 1e9, stiff: 5e10, hold: 6e6, c: 850, lead: 2.2, sip: 0 } };
// 높이 h 에서 떨어뜨린 것 하나. 듣는 이의 자세와 거리, 깔린 것
const fall = ({ kind = '돌', size = [0.15, 0.15, 0.15], mat = '돌', h = 1, far = 6, how = 'stand', bed } = {}) => {
  const seen = [],
    w = world([man(1, [far, 0, 0])], [{ kind, at: { p: [0, h, 0] } }, ...(bed ? [{ kind: '깔개', at: { p: [0, 0, 0] } }] : [])], { 1: [[...(how === 'lie' ? [pose('lie')] : []), rest(1e6)]] }, { more: { kinds: { [kind]: box(mat, size), 깔개: box(bed ?? '돌', [2, 0.3, 2]) }, mats } });
  w.run(1);
  for (let i = 0; i < 8; i++) {
    w.run(1);
    seen.push(...(w.log[1] ?? []).splice(0));
  }
  const L = seen.flatMap((v) => (v.heard ?? []).map((o) => ({ ...o, shake: v.shake ?? 0 })));
  return { loud: Math.max(0, ...L.map((o) => o.loud)), shake: Math.max(0, ...seen.map((v) => v.shake ?? 0)), L };
};
test('소리는 이름이 아니라 부딪힌 힘과 단단함에서 난다: 높이 떨어질수록, 단단한 데일수록 크다', () => {
  const high = [0.2, 1, 3].map((h) => fall({ h }).loud),
    on = ['천', undefined, '돌'].map((bed) => fall({ h: 2, bed }).loud);
  for (const L of [high, on]) for (let i = 1; i < L.length; i++) ok.ok(L[i] > L[i - 1], String([high, on]));
});
test('떨림의 셈: 무르면 천천히 서서 조용하고, 힘이 두 배면 소리도 두 배다. 재질이 다를수록 덜 건너가고 멀수록 여리다', () => {
  const k = (x) => knocks({ J: 10, m: 1, dens: 2500, hard: 1e9, round: 0.05, ...x }).loud;
  ok.ok(k({}) > k({ hard: 1e7 }) && k({ hard: 1e7 }) > k({ hard: 1e5 }) && Math.abs(k({ J: 20 }) / k({}) - 2) < 1e-9);
  ok.ok(stops(1, 1e5, 0.05) > stops(1, 1e9, 0.05) && bursts(1, 500) > k({ J: 1 }));
  ok.ok(crosses(1, 1) === 1 && crosses(1, 10) > crosses(1, 100) && Math.abs(crosses(3, 7) - crosses(7, 3)) < 1e-12);
  ok.ok(rolls(100, 2) > rolls(100, 8) && rolls(100, 2) < rolls(400, 2) && bone(2e-6) > bone(1e-6));
});
