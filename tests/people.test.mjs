// 4단계 시험(PROGRESSION.md §3.2 · §8): 관계로 판단하는 사람, 부수기 의뢰, 마법사 손으로 해친 것(악명) · 살린 사람(명성)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../engine/3-run/game.js';
import { hostile } from '../engine/2-rules/units.js';
import { hurt } from '../engine/2-rules/hit.js';
import { DATA } from './rig.mjs';
import { driver, WAIT } from './drive.mjs';
import { accept, toFight, finish } from './quest.mjs';
const META = { gold: 300, unl: { zap: true }, load: { spells: { n: null, e: 'zap', s: null, w: 'fire' }, ally: null, equip: { n: null, e: null, s: null, w: 'oakstaff' } } };
const mk = (seed = 3) => createGame(DATA, { seed, meta: JSON.parse(JSON.stringify(META)) });
const slotAt = (G) => G.meta.prog.clock.day * 4 - 4 + G.meta.prog.clock.slot;
function toRaze(seed = 5) {
  const g = mk(seed), G = g.state; accept(g, 'tut_oak'); finish(g); g.command({ cmd: 'to_map' });
  g.command({ cmd: 'debug', op: 'rep', infamy: 15 }); g.command({ cmd: 'travel', to: 'fog' }); accept(g, 'fog_granary');
  g.command({ cmd: 'assign', at: slotAt(G), id: 'raid' }); g.command({ cmd: 'next_slot' }); return g;
}

test('관계: 짐승 세계에서 마을 사람은 늑대를 위협으로 보고, 부수기 세계에서는 마을 사람과 경비가 마법사를 위협으로 본다', () => {
  const wild = { world: { sides: 'wild' } }, raze = { world: { sides: 'raze' } }, wiz = { team: 'player' }, folk = { team: 'ally' }, wolf = { team: 'enemy' }, town = { team: 'town' };
  assert.ok(hostile(wild, folk, wolf)); assert.ok(!hostile(wild, folk, wiz)); assert.ok(hostile(wild, wolf, wiz));
  assert.ok(hostile(raze, town, wiz)); assert.ok(hostile(raze, wiz, town)); assert.ok(!hostile(raze, town, town));
});
test('부수기 의뢰: 습격하면 마을 사람 · 경비가 마법사에게 맞서고, 목표물을 부수면 끝난다(razed — 악명)', () => {
  const g = toRaze(), G = g.state, d = driver(g);
  assert.equal(G.run.phase, 'fight'); assert.equal(G.world.kind, 'raze'); assert.equal(G.world.sides, 'raze');
  const town = G.A.list.filter((e) => e.team === 'town'); assert.ok(town.some((e) => e.ai === 'knight'), '경비'); assert.ok(town.some((e) => e.ai === 'villager'), '마을 사람');
  const k = town.find((e) => e.ai === 'knight'); G.player.x = k.x + 2; G.player.z = k.z + 1; // 경비 곁으로
  d.frames(120); assert.ok(G.A.list.some((e) => e.ai === 'knight' && e.tgt === G.player), '경비가 마법사를 노린다');
  const inf = G.meta.prog.rep.infamy;
  g.command({ cmd: 'debug', op: 'break_house', n: G.run.M.targets[0], blame: true }); d.frames(3);
  assert.equal(G.run.phase, 'win'); assert.equal(G.run.over.result, 'razed');
  assert.equal(G.meta.prog.rep.infamy, inf + 10 + 3, '부수기 결과 10 + 탄 집 하나 3');
});
test('습격은 부수기 의뢰에서만', () => {
  const g = mk(), G = g.state; accept(g, 'tut_oak'); finish(g); g.command({ cmd: 'to_map' }); g.command({ cmd: 'travel', to: 'reed' }); accept(g, 'reed_wolves');
  g.command({ cmd: 'assign', at: slotAt(G), id: 'raid' }); assert.ok(g.takeEvents().some((e) => e.t === 'notice' && e.why === 'no_target'));
});
test('지키는 싸움: 마법사 손으로 쓰러진 마을 사람은 악명과 그 마을의 신뢰 하락, 살아남은 마을 사람은 명성', () => {
  const g = mk(), G = g.state, d = driver(g); accept(g, 'tut_oak'); toFight(g); d.frames(60, { ...WAIT, wait: false });
  G.meta.prog.villages.oak.trust = 20; const folk = G.A.list.filter((e) => e.ai === 'villager' && !e.dead), f0 = G.meta.prog.rep.fame, i0 = G.meta.prog.rep.infamy, t0 = G.meta.prog.villages.oak.trust;
  hurt(G, folk[0], 9999, G.player, 0, 0, { kind: 'fire' });
  g.command({ cmd: 'debug', op: 'night_end' });
  assert.equal(G.meta.prog.rep.infamy, i0 + 5, '쓰러진 사람 하나'); assert.equal(G.meta.prog.villages.oak.trust, t0 - 8);
  assert.equal(G.meta.prog.rep.fame, f0 + folk.length - 1, '살아남은 마을 사람마다 명성 1');
});
test('짐승에게 쓰러진 마을 사람은 악명이 아니다', () => {
  const g = mk(), G = g.state, d = driver(g); accept(g, 'tut_oak'); toFight(g); d.frames(60, { ...WAIT, wait: false });
  const folk = G.A.list.find((e) => e.ai === 'villager'), wolf = G.A.list.find((e) => e.kind === 'wolf') || { team: 'enemy', id: -1, x: 0, z: 0 };
  const i0 = G.meta.prog.rep.infamy; hurt(G, folk, 9999, wolf, 0, 0); g.command({ cmd: 'debug', op: 'night_end' });
  assert.equal(G.meta.prog.rep.infamy, i0);
});
test('마법사의 화염구가 마을 집을 부수면 탄 집으로 센다(집마다 한 번)', () => {
  const g = mk(), G = g.state; accept(g, 'tut_oak'); toFight(g);
  g.command({ cmd: 'debug', op: 'break_house', n: 0, blame: true }); g.command({ cmd: 'debug', op: 'break_house', n: 0, blame: true });
  assert.deepEqual(G.blame.houses, [0]);
  const i0 = G.meta.prog.rep.infamy; g.command({ cmd: 'debug', op: 'night_end' }); assert.equal(G.meta.prog.rep.infamy, i0 + 3);
});
test('부수기 싸움 도중 저장해도 관계 · 해친 것이 이어진다', () => {
  const g = toRaze(), G = g.state; g.command({ cmd: 'debug', op: 'break_house', n: 0, blame: true });
  const s = g.state.saved || null; g.command({ cmd: 'pause', on: false }); const snap = JSON.parse(JSON.stringify((G.saved && G.saved.state) || {}));
  const h = createGame(DATA, { seed: 9, meta: JSON.parse(JSON.stringify(G.meta)), run: JSON.parse(JSON.stringify(G.saved)) }); h.command({ cmd: 'resume' });
  assert.equal(h.state.world.sides, 'raze'); assert.ok(snap.world && s);
});
