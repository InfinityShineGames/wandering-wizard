// 렌더러가 받는 흐름대로 로비 방문부터 방어전, 복귀와 다음 장소까지 검사한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../engine/3-run/game.js';
import { DATA } from './rig.mjs';
import { accept, toFight, finish } from './quest.mjs';
import { villageTargets, villageShot, resolveTarget } from '../view/village.js';

function visit(g) {
  g.full();
  g.command({ cmd: 'visit' });
  const change = g.changed();
  assert.equal(change.world.kind, 'village');
  assert.ok(change.cellsAll && change.cells.length);
  g.takeEvents();
}
const coords = g => g.tickMsg().actors.map(a => [a.id, a.kind, a.x, a.z, a.face]);
const targets = g => {
  const f = g.full();
  return villageTargets(f.meta.lobby.at, f.world, f.actors, DATA.missions.night.townsfolk);
};

test('로비 → 계획 → 첫 방어전은 같은 세계와 개체를 유지한다', () => {
  const g = createGame(DATA, { seed: 7 }), G = g.state;
  visit(g);
  const world = G.world, people = G.A.list.slice(), grid = g.full().world.cells, before = coords(g);
  g.command({ cmd: 'visit' });
  assert.equal(g.changed(), null);
  accept(g); assert.equal(toFight(g), 'fight');
  const change = g.changed();
  assert.equal(change.world, undefined);
  assert.equal(change.cells, undefined);
  assert.equal(G.world, world);
  assert.ok(people.every(a => G.A.list.includes(a)));
  assert.deepEqual(coords(g), before);
  assert.deepEqual(g.full().world.cells, grid);
  assert.ok(!g.takeEvents().some(e => e.t === 'spawn'));
});

test('전투 뒤 마을로 돌아와도 부서진 집과 주민의 위치가 유지되고 이어하기는 저장본 그대로다', () => {
  const g = createGame(DATA, { seed: 3 });
  visit(g); accept(g); toFight(g);
  const start = g.full().world;
  g.command({ cmd: 'debug', op: 'break_house', n: 1 });
  const saved = g.takeRunSave().save, meta = structuredClone(g.state.meta);
  const after = g.full().world, before = coords(g);
  assert.notDeepEqual(after.cells, start.cells);
  g.command({ cmd: 'to_map' });
  assert.deepEqual(g.full().world, after);
  assert.deepEqual(coords(g), before);
  const cold = createGame(DATA, { seed: 99, meta, run: structuredClone(saved) });
  visit(cold);
  assert.deepEqual(cold.full().world, after);
  assert.deepEqual(coords(cold), before);
  assert.equal(cold.state.run, null);
  assert.deepEqual(cold.state.saved, saved);
  cold.command({ cmd: 'resume' });
  assert.equal(cold.state.run.phase, 'fight');
  assert.deepEqual(cold.full().world, after);
  assert.deepEqual(coords(cold), before);
});

test('주민과 건물은 실제 월드에 연결되며 이동 전 대상은 새 마을에서 무효다', () => {
  const g = createGame(DATA, { seed: 1 });
  visit(g);
  const town = targets(g), house = town.find(t => t.house);
  const shot = villageShot(g.state.player, town, () => 0);
  const resident = resolveTarget(town, shot.resident);
  assert.equal(house.house, g.state.C.WORLD.houses[house.key.index]);
  assert.ok(g.state.A.list.some(e => e.id === resident.key.id && e.kind === g.state.C.TOWNSFOLK));
  assert.ok(Number.isFinite(shot.yaw) && shot.width > 0);
  g.command({ cmd: 'travel', to: 'school' });
  assert.equal(g.state.world.seq, house.key.seq);
  accept(g); assert.equal(finish(g), 'win');
  g.command({ cmd: 'to_map' });
  assert.ok(resolveTarget(targets(g), house.key));
  g.command({ cmd: 'travel', to: 'school' });
  const school = targets(g);
  assert.equal(school[0].key.place, 'school');
  assert.notEqual(school[0].key.seq, house.key.seq);
  assert.equal(resolveTarget(school, house.key), undefined);
  assert.equal(resolveTarget(school, resident.key), undefined);
});

test('굴과 부수기 전장의 개체를 로비 상호작용 대상으로 쓰지 않는다', () => {
  const g = createGame(DATA, { seed: 5 });
  visit(g); accept(g);
  for (const kind of ['den', 'raze']) {
    g.command({ cmd: 'debug', op: 'world', kind });
    assert.deepEqual(targets(g), []);
  }
  g.command({ cmd: 'to_map' });
  visit(g);
  assert.ok(targets(g).length > 0);
});
