// 1-world 단위 시험: 칸 세계 · 개체 충돌 · 길찾기 · 날아가는 것
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Rand } from '../engine/0-base/rand.js';
import { createEvents, take } from '../engine/0-base/events.js';
import { createGrid, buildWorld, setCol, dmgCol, dmgTree, addTree, kOf, G, takeCells, solidAt } from '../engine/1-world/grid.js';
import { createActors, addActor, collide, los } from '../engine/1-world/actors.js';
import { createPath, astar } from '../engine/1-world/path.js';
import { createMissiles, addBall, stepBalls } from '../engine/1-world/missiles.js';
import { loadData } from './load.mjs';
const D = loadData();

test('마을은 씨앗 5로 늘 같게 지어진다', () => {
  const a = createGrid(D.world.materials), b = createGrid(D.world.materials);
  buildWorld(a, new Rand(5), D.world, D.rules.world, true); buildWorld(b, new Rand(5), D.world, D.rules.world, true);
  assert.deepEqual([...a.hgt], [...b.hgt]); assert.deepEqual([...a.tree], [...b.tree]);
  const trees = [...a.tree].filter((t) => t > 0).length, cols = [...a.hgt].filter((h) => h > 0).length;
  assert.ok(trees > 40 && trees <= 74, `나무 ${trees}`); assert.ok(cols > 200, `기둥 ${cols}`);
});
test('나무 벽(체력 1)은 피해 2에 두 칸, 돌(체력 2)은 한 칸 부서진다', () => {
  const g = createGrid(D.world.materials), E = createEvents();
  setCol(g, 100, 1, 3); assert.equal(dmgCol(g, E, 100, 2), 2); assert.equal(g.hgt[100], 1);
  setCol(g, 101, 2, 3); assert.equal(dmgCol(g, E, 101, 2), 1); assert.equal(g.hgt[101], 2);
  assert.equal(dmgCol(g, E, 101, 1), 0); assert.equal(g.topHp[101], 1);
  const ev = take(E); assert.deepEqual(ev.map((e) => [e.t, e.k, e.n]), [['break', 100, 2], ['break', 101, 1]]);
});
test('나무는 체력 2: 한 번 맞으면 흔들리고 두 번이면 쓰러진다', () => {
  const g = createGrid(D.world.materials), E = createEvents(); addTree(g, 50, D.rules.world.trees.hp);
  dmgTree(g, E, 50, 1); assert.equal(g.blk[50], 1); dmgTree(g, E, 50, 1); assert.equal(g.blk[50], 0);
  assert.deepEqual(take(E).map((e) => e.t), ['tree_hit', 'tree_fall']);
});
test('바뀐 칸만 나간다', () => {
  const g = createGrid(D.world.materials); takeCells(g); setCol(g, 7, 2, 1, true);
  assert.deepEqual(takeCells(g), { all: false, cells: [[7, 1, 2, 2, 0, 1]] });
});
test('개체는 블록 밖으로 밀리고, 벽 너머는 안 보인다', () => {
  const g = createGrid(D.world.materials), A = createActors(); for (let j = 0; j < G; j++) setCol(g, 40 + j * G, 2, 2);
  const e = addActor(A, 'x', 20.1, 10, { r: 0.3 }); collide(g, e); assert.ok(e.x <= 20 - 0.3 + 1e-9, `x ${e.x}`);
  assert.equal(los(g, 18, 10, 23, 10, 0), false); assert.equal(los(g, 18, 10, 19, 12, 0), true);
});
test('A*는 벽의 틈으로 돌아간다', () => {
  const g = createGrid(D.world.materials), P = createPath(); for (let j = 0; j < G; j++) if (j !== 60) setCol(g, 40 + j * G, 2, 2);
  const p = astar(P, g, 15, 10, 25, 10); assert.ok(p && p.length > 20); assert.ok(p.some(([x, z]) => Math.abs(z - 30.25) < 0.6));
  assert.ok(p.every(([x, z]) => !solidAt(g, x, z)));
});
test('화염구는 len만큼 날고 멈춘 자리에서 터진다', () => {
  const g = createGrid(D.world.materials), A = createActors(), M = createMissiles();
  addBall(M, { x: 10, z: 10, y: 1.3, ux: 1, uz: 0, len: 3, trav: 0 }); const hits = [];
  for (let i = 0; i < 30 && M.balls.length; i++) stepBalls(M, g, A, null, 1 / 60, D.rules.missiles.ball, D.rules.world.trees.height, (b, x, z) => hits.push([x, z]));
  assert.equal(hits.length, 1); assert.ok(Math.abs(hits[0][0] - 13) < 0.3);
});
