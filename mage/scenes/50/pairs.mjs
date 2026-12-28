// 검토 40(50번)의 짝. 모두 지금 떨어진다. node --test scenes/50/pairs.mjs
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, line, g } from '../45/kit.mjs';
import { idle } from './idle.mjs';
import { dirty } from './dirt.mjs';
import { spots, scat } from '../../engine/test/lives.js';
const near = (w) => Object.keys(w.mind(1).seen);
test('1. 더러움을 풀 길을 모르는 사람도 잠자리를 곁에 두고 배긴 채 앉아 있지 않는다', () => {
  const s = g(dirty(4).w).sore, c = g(dirty(4, { dirt: 0 }).w).sore;
  ok.ok(s < c + 40, `배김 ${s}, 깨끗한 사람은 ${c}`);
});
test('2. 못 삼킨 것도 해 본 것으로 적는다', () => {
  const r = dirty(4);
  ok.ok(r.n <= 2, `양동이를 ${r.n}번 삼키려 했다`);
});
test('3. 곁에 있어 본 것은 있어 보려던 그 거리로 적힌다', () => {
  const r = dirty(4);
  ok.ok(near(r.w).includes('n 0 0.4'), near(r.w).filter((k) => k.startsWith('n 0 ')).join(' | '));
});
test('4. 풀 것이 없는 사람도 데는 줄 아는 불 곁에서는 비켜난다', () => {
  const d = (tired) => { const { w } = idle({ tired, sleepy: 0, H: 2 }), p = w.at(1); return Math.hypot(p[0], p[2]); };
  const a = d(3), b = d(0);
  ok.ok(a > 1, '장면이 틀렸다');
  ok.ok(b > 1, `지친 사람은 ${a.toFixed(2)}m, 다 쉰 사람은 ${b.toFixed(2)}m`);
});
test('5. 시험 도구가 저장한 것에서 잇는다', () => {
  const S = spots(4), a = scat(S);
  a.run(600);
  ok.equal(scat(S, { saved: a.save() }).own.time.read.now(), a.own.time.read.now());
});
