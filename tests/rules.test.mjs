// 2-rules 단위 시험: 반응 · 유물 · 판 흐름 · 시전
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { take } from '../engine/0-base/events.js';
import { spawnUnit } from '../engine/2-rules/units.js';
import { hurt } from '../engine/2-rules/hit.js';
import { giveRelic } from '../engine/2-rules/relics.js';
import { holdNew, place, spellP, spellCost } from '../engine/2-rules/board.js';
import { syncBoard, useSlot } from '../engine/2-rules/spells.js';
import { rig, DATA } from './rig.mjs';
import { build } from '../engine/2-rules/content.js';

test('불타는 적에게 번개: 과부하(폭발 반응)가 둘레 적을 다치게 한다', () => {
  const G = rig(), a = spawnUnit(G, 'wolf', 25, 22, 500, true), b = spawnUnit(G, 'wolf', 25.8, 22, 500, true);
  a.st = { burn: 2, dps: 5 }; take(G.E);
  hurt(G, a, 48, G.player, 0, 0, { kind: 'zap' });
  const ev = take(G.E), r = ev.find((e) => e.t === 'reaction'), bl = ev.find((e) => e.t === 'blast');
  assert.equal(r.id, 'overload'); assert.equal(bl.id, 'overload'); assert.equal(a.st.burn, 0, '재료(불탐)는 지워진다');
  assert.ok(b.hp < 500 && Math.abs((500 - b.hp) - 48 * 0.8) < 1e-9, `폭발 피해 ${500 - b.hp}`);
});
test('느린 적에게 화염: 증기 ×1.6, 느림이 풀린다', () => {
  const G = rig(), a = spawnUnit(G, 'wolf', 25, 22, 500, true); a.slow = 2;
  hurt(G, a, 38, G.player, 0, 0, { kind: 'fire', status: 'fire' });
  assert.ok(Math.abs((500 - a.hp) - 38 * 1.6) < 1e-9); assert.equal(a.slow, 0);
  assert.equal(a.st.burn, 3, '화염은 불을 붙인다');
});
test('유물 줄: 조건이 맞는 것만 걸린다 — 불씨 반지(+12)는 걸리고 거인 사냥꾼(보스 ×2)은 안 걸림', () => {
  const G = rig(), a = spawnUnit(G, 'wolf', 25, 22, 500, true); a.st = { burn: 2, dps: 5 }; a.slow = 0;
  giveRelic(G.C, G.relics, 'ember', null, {}); giveRelic(G.C, G.relics, 'giant', null, {});
  hurt(G, a, 10, G.player, 0, 0, { kind: 'frost' });
  assert.ok(Math.abs((500 - a.hp) - 22) < 1e-9, `${500 - a.hp}`);
  assert.deepEqual(take(G.E).filter((e) => e.t === 'relic').map((e) => e.id), ['ember']);
});
test('흐름: 왼쪽 자리 → 위력 젬(◀) → 연발 룬(★위력 칸)', () => {
  const G = rig(), B = G.board;
  const g = holdNew(B, 'gem', 'power'); g.rot = 2; assert.ok(place(G.C, B, 0, 2));
  const s = holdNew(B, 'rune', 'split'); s.rot = 2; assert.ok(place(G.C, B, -2, 2));
  syncBoard(G);
  assert.deepEqual(B.paths.fire.pieces.map((q) => q.key), ['power', 'split']);
  assert.deepEqual(B.paths.fire.sps.map((x) => x[1]), ['pow']);
  assert.ok(Math.abs(B.mods.fire.mul - 1.1 * 1.2) < 1e-12); assert.equal(B.mods.fire.split, 3);
  assert.ok(Math.abs(spellP(G.C, B, 'fire').dmg - 93 * 1.32) < 1e-9); assert.equal(spellCost(G.C, B, 'fire'), 16);
});
test('화염구 시전: 마나 16을 쓰고 공을 날린다, 쿨타임 동안 다시 누르면 기다림', () => {
  const G = rig(), B = G.board, i = B.order.indexOf('fire');
  useSlot(G, { x: 26, z: 22, k: 0, wall: false }, true, i);
  assert.equal(G.wiz.mana, 84); assert.equal(G.M.balls.length, 1); assert.ok(G.wiz.castCd > 0);
  useSlot(G, { x: 26, z: 23, k: 0, wall: false }, true, i);
  assert.ok(G.wiz.pend, '쿨타임 중 첫 누름은 기다린다'); assert.equal(G.M.balls.length, 1);
});
test('규칙 수치(data/rules.json)는 칸이 빠지거나 식이 모르는 값을 읽으면 세울 때 멈춘다 — 기본값 없음', () => {
  const D = JSON.parse(JSON.stringify(DATA));
  delete D.rules.missiles.ball.speed;
  assert.throws(() => build(D), /데이터 오류 — rules\.missiles\.ball\.speed: 없음/);
  const D2 = JSON.parse(JSON.stringify(DATA)); D2.rules.wizard.max_hp = '100+15*level';
  assert.throws(() => build(D2), /데이터 오류 — rules\.wizard\.max_hp: .*모르는 값 level.*읽을 수 있는 값: hp, mana, regen, power, town, body/);
  const D3 = JSON.parse(JSON.stringify(DATA)); D3.rules.night.player = [22.5];
  assert.throws(() => build(D3), /데이터 오류 — rules\.night\.player: 수 둘의 목록이 아님/);
  const D4 = JSON.parse(JSON.stringify(DATA)); delete D4.rules;
  assert.throws(() => build(D4), /데이터 오류 — rules: 파일이 없음/);
});
