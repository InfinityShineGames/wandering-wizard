// 시험용 엔진 상태(2-rules만으로): 빈 세계에 마법사와 판을 둔다. 3-run 없이 규칙을 시험할 때 쓴다.
import { Rand } from '../engine/0-base/rand.js';
import { createEvents } from '../engine/0-base/events.js';
import { createGrid } from '../engine/1-world/grid.js';
import { createActors } from '../engine/1-world/actors.js';
import { createPath } from '../engine/1-world/path.js';
import { createMissiles } from '../engine/1-world/missiles.js';
import { build } from '../engine/2-rules/content.js';
import { spawnUnit } from '../engine/2-rules/units.js';
import { createRelics } from '../engine/2-rules/relics.js';
import { createScore } from '../engine/2-rules/score.js';
import { createWiz, syncBoard } from '../engine/2-rules/spells.js';
import { createControl } from '../engine/2-rules/control.js';
import { createBoard, buildBoard } from '../engine/2-rules/board.js';
import { loadData } from './load.mjs';
export const DATA = loadData();
export function rig({ seed = 1, slots = { w: 'fire', e: 'zap', n: 'frost' }, equip = { w: 'oakstaff' } } = {}) {
  const C = build(DATA);
  const order = Object.values(slots), levels = Object.fromEntries(order.map((id) => [id, 1]));
  const G = { C, rand: new Rand(seed), E: createEvents(), grid: createGrid(C.WORLD.materials), A: createActors(), M: createMissiles(), path: createPath(), player: null,
    ctl: createControl(), relics: createRelics(), score: createScore(), wiz: createWiz({ maxMana: 100, regen: 1, power: 1 }), later: [],
    unit: { wizMaxHp: 100, townLv: 0, enemyHpMul: 1, lv: 1 }, inRun: true, board: createBoard({ equip, slots, levels, order }) };
  buildBoard(C, G.board, 0); syncBoard(G);
  G.player = spawnUnit(G, 'wizard', 22, 22, null, true);
  return G;
}
