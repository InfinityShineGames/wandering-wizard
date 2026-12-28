// 검토 45(대원칙)가 남기는 짝. 07a7fea 에서 모두 떨어진다. 되면 life.test.js 로 옮긴다. node --test scenes/45/pairs.mjs
import test from 'node:test';
import ok from 'node:assert/strict';
import { eve, day, gulp, tale } from '../../engine/test/lives.js';
import { RAW, name, yard, line } from './kit.mjs';
/* 고착 · 단위 · 덴 불 · 모르던 불 곁 · 목이 다 탄 사람의 짝은 engine/test/life.test.js 로 옮겼다 */ test('같은 구운 마라도 무게가 열다섯 배 다르면 하루 뒤 배고픔이 다르다', () => {
  const size = (s) => (K) => (K['구운 마'].parts = K['구운 마'].parts.map((p) => ({ ...p, rod: p.rod?.map((q) => q.map((v) => v * s)), ...(p.r ? { r: p.r * s } : {}), ...(p.block ? { block: p.block.map((v) => v * s), h: p.h.map((v) => v * s) } : {}) }))),
    [a, b] = [0.6, 1.5].map((s) => yard({ kinds: size(s), food: ['구운 마'], n: 8, H: 12 }).mind(1).self.g.hunger);
  ok.ok(Math.abs(a - b) > 3, `0.6배 ${a} · 1.5배 ${b}`);
});
test('힘이 모자라 못 옮긴 물통을 하루에 네 번 넘게 다시 쥐지 않는다', () => {
  const n = line(yard({ who: { strong: 3 }, n: 8, H: 16 }))['grip:양동이'];
  ok.ok(n <= 4, `${n}번 쥐었다`);
});
