// 의뢰 — 런 하나 = 마을 하나의 의뢰. 시작(장착을 판으로) · 날짜 · 끝(완료 · 실패) · 보상.
import { emit } from '../0-base/events.js';
import { clearGrid, rebuildHouses } from '../1-world/grid.js';
import { clearActors, occupied } from '../1-world/actors.js';
import { clearMissiles } from '../1-world/missiles.js';
import { SIDE_KEYS, createBoard, buildBoard } from '../2-rules/board.js';
import { createWiz, syncBoard, addBaseMana } from '../2-rules/spells.js';
import { claim } from './journey.js';
import { createRelics } from '../2-rules/relics.js';
import { createScore } from '../2-rules/score.js';
import { createLater } from '../2-rules/status.js';
import { spawnAlly } from '../2-rules/units.js';
import { resetControl } from '../2-rules/control.js';
import { addGold, bodyOpenOf } from './meta.js';
import { holdNew, place, handToBag } from '../2-rules/board.js';
import { levelsEnv } from '../2-rules/content.js';
import { newWorld, startNight } from './night.js';
import { dropEquip } from './day.js';
import { giveRelic } from '../2-rules/relics.js';

/** 유물이 얻고 잃을 때 부르는 규칙 함수들 */
export function relicApi(G) {
  return {
    scaleWizardHp(k) { if (!G.run) return; G.run.hpK *= k; const p = G.player; if (p) { p.maxhp = Math.round(p.maxhp * k); p.hp = Math.min(p.hp, p.maxhp); } },
    spawnAlly(kind) { spawnAlly(G, kind); },
    addMaxMana(v) { addBaseMana(G, v); },
    addWizardHp(v) { G.player.maxhp += v; G.player.hp = G.player.maxhp; },
    healVillagers() { for (const e of G.A.list) if (!e.dead && e.ai === 'villager') e.hp = e.maxhp; },
    repairWalls() { rebuildHouses(G.grid, G.C.WORLD, (k) => occupied(G.A, k)); },
  };
}
/** 의뢰를 시작한다(M: 의뢰에서 만든 싸움 값 — id · name · lv(세기) · days · villagers · boar · reward · goal): 장착으로 판을 짓고, 가진 조각을 놓던 자리에 다시 놓는다 */
export function startRun(G, M) {
  const C = G.C, m = G.meta, L = m.load, mi = M.id;
  G.runSerial = (G.runSerial || 0) + 1;
  G.run = { serial: G.runSerial, mi, M, day: 1, night: null, nightSeq: 0, open: bodyOpenOf(C, m), mode: 'defense', wave: -1, phase: 'start', queue: [], spawnT: 0, hpK: 1, hp: null,
    ally: L.ally && m.unl[L.ally] ? { kind: L.ally, lv: 1 } : null, offers: null, rerollCost: C.SHOP.rerollBase, cards: [], villagers: M.villagers,
    weak: false, relicBonus: 0, found: [], freeLeft: -1, shopKind: 'wave', relOffer: null, foundId: null, over: null };
  const slots = {}, levels = {}, order = [];
  const lvOf = (id) => 1 + ((m.mastery || {})[id] || 0); // 숙련 = 마법 단계 [C읽음]
  for (const s of SIDE_KEYS) { const id = L.spells[s]; if (id && C.SPELLS[id] && (!C.SPELLS[id].unlock || m.unl[id]) && !levels[id]) { slots[s] = id; levels[id] = lvOf(id); order.push(id); } }
  if (!order.length) for (const [s, id] of Object.entries(C.START_LOAD.spells)) if (id && !levels[id]) { slots[s] = id; levels[id] = lvOf(id); order.push(id); }
  G.board = createBoard({ equip: L.equip, slots, levels, order });
  const RW = C.RULES.wizard, Lv = levelsEnv(C, m.lv);
  G.wiz = createWiz({ maxMana: RW.max_mana(Lv), regen: RW.regen(Lv), power: RW.power(Lv) });
  G.relics = createRelics(); G.score = createScore(); G.later = createLater(); G.inRun = true; resetControl(G.ctl);
  G.unit = { wizMaxHp: RW.max_hp(Lv), townMul: C.RULES.units.town_hp(Lv), enemyHpMul: 1, lv: M.lv };
  G.board.weave=m.weave;
  buildBoard(C, G.board, G.run.open);
  for (const pc of m.pieces || []) { const h = holdNew(G.board, pc.type, pc.key); h.lv = pc.lv || 1; h.rot = pc.rot || 0; if (pc.x == null || !place(C, G.board, pc.x, pc.y)) handToBag(G.board); }
  for (const id of m.relics || []) giveRelic(C, G.relics, id, null, relicApi(G));
  syncBoard(G);
  G.dirty.board = true; G.dirty.run = true;
  emit(G.E, 'run_start', { mission: mi });
}
/** 판의 조각을 영구 성장(meta.pieces)에 되돌린다: 놓인 것은 자리째 */
export function keepPieces(G) {
  const B = G.board; if (!B) return; handToBag(B);
  G.meta.pieces = [...B.pieces.map((q) => ({ type: q.type, key: q.key, lv: q.lv, x: q.x, y: q.y, rot: q.rot || 0 })), ...B.bag.map((q) => ({ type: q.type, key: q.key, lv: q.lv }))];
}
/** 의뢰 끝(win: 성공). r: {result(결과 이름), gold(의뢰 보상)} — 진행은 이미 끝냈다. 보상을 판 밖에 더하고 저장한다 */
export function endRun(G, win, r = { result: win ? 'done' : 'failed', gold: 0 }) {
  const run = G.run; if (!run || run.phase === 'win' || run.phase === 'lose') return;
  run.phase = win ? 'win' : 'lose'; G.dirty.screen = true;
  const reward = G.score.gold + r.gold; addGold(G.meta, reward); keepPieces(G); G.saveDirty = true;
  G.saved = null; G.runDirty = false; G.savedOut = 'clear'; // 판이 끝남: 보상은 판 밖에 더했으므로 판 안 저장을 지운다
  const gifts = win ? claim(G, r.result) : [];
  const eq = win ? dropEquip(G) : null;
  run.over = { gifts, win, result: r.result, reqName: run.M.name, wizAlive: !!(G.player && !G.player.dead), day: run.day, days: run.M.days, kills: G.score.kills, reward, missionReward: r.gold, eq, hasNext: false };
  emit(G.E, 'run_end', { win });
}
/** 메인화면으로(판을 버림) */
export function toMap(G) {
  if (G.run && G.run.phase !== 'win' && G.run.phase !== 'lose') keepPieces(G);
  G.run = null; G.inRun = false; G.board = null; G.userPause = false;
  G.timers.length = 0; G.wizDown = 0; G.later = [];
  G.dirty.screen = G.dirty.board = G.dirty.meta = true;
  if (G.world.kind === 'village') { newWorld(G, 'village'); return; }
  clearGrid(G.grid); clearActors(G.A); clearMissiles(G.M); G.player = null;
  G.world = { kind: 'none', seq: (G.world ? G.world.seq : 0) + 1 }; G.dirty.world = true;
}
/** 저장: 판(의뢰 정의 M은 빼고 의뢰 번호로 다시 찾는다) */
export function saveRun(run) { return JSON.parse(JSON.stringify(run)); }
export function loadRun(C, s) { return JSON.parse(JSON.stringify(s)); }
