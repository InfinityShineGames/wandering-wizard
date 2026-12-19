// 의뢰 — 런 하나 = 마을 하나의 의뢰. 시작(장착을 판으로) · 날짜 · 끝(완료 · 실패) · 보상.
import { emit } from '../0-base/events.js';
import { clearGrid, rebuildHouses } from '../1-world/grid.js';
import { clearActors, occupied } from '../1-world/actors.js';
import { clearMissiles } from '../1-world/missiles.js';
import { SIDE_KEYS, createBoard, buildBoard } from '../2-rules/board.js';
import { createWiz, syncBoard, addBaseMana } from '../2-rules/spells.js';
import { createRelics } from '../2-rules/relics.js';
import { createScore } from '../2-rules/score.js';
import { createLater } from '../2-rules/status.js';
import { spawnAlly } from '../2-rules/units.js';
import { resetControl } from '../2-rules/control.js';
import { missions, addGold, finishMission, bodyOpenOf } from './meta.js';
import { levelsEnv } from '../2-rules/content.js';
import { startNight } from './night.js';
import { dropEquip } from './day.js';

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
/** 의뢰 mi를 시작한다: 장착(마법 네 쪽 · 동료 · 장비)으로 판을 짓고 첫날 밤 */
export function startRun(G, mi) {
  const C = G.C, m = G.meta, M = missions(C)[mi], L = m.load; if (!M) return;
  G.runSerial = (G.runSerial || 0) + 1;
  G.run = { serial: G.runSerial, mi, M, day: 1, night: null, nightSeq: 0, open: bodyOpenOf(C, m), mode: 'defense', wave: -1, phase: 'start', queue: [], spawnT: 0, hpK: 1, hp: null,
    ally: L.ally && m.unl[L.ally] ? { kind: L.ally, lv: 1 } : null, offers: null, rerollCost: C.SHOP.rerollBase, cards: [], villagers: M.villagers,
    weak: false, relicBonus: 0, found: [], freeLeft: -1, shopKind: 'wave', relOffer: null, foundId: null, over: null };
  const slots = {}, levels = {}, order = [];
  for (const s of SIDE_KEYS) { const id = L.spells[s]; if (id && C.SPELLS[id] && (!C.SPELLS[id].unlock || m.unl[id]) && !levels[id]) { slots[s] = id; levels[id] = 1; order.push(id); } }
  if (!order.length) for (const [s, id] of Object.entries(C.START_LOAD.spells)) if (id && !levels[id]) { slots[s] = id; levels[id] = 1; order.push(id); }
  G.board = createBoard({ equip: L.equip, slots, levels, order });
  const RW = C.RULES.wizard, Lv = levelsEnv(C, m.lv);
  G.wiz = createWiz({ maxMana: RW.max_mana(Lv), regen: RW.regen(Lv), power: RW.power(Lv) });
  G.relics = createRelics(); G.score = createScore(); G.later = createLater(); G.inRun = true; resetControl(G.ctl);
  G.unit = { wizMaxHp: RW.max_hp(Lv), townMul: C.RULES.units.town_hp(Lv), enemyHpMul: 1, lv: M.lv };
  buildBoard(C, G.board, G.run.open); syncBoard(G);
  G.dirty.board = true; G.dirty.run = true;
  emit(G.E, 'run_start', { mission: mi });
  startNight(G);
}
/** 의뢰 끝(win: 완료). 보상을 판 밖에 더하고 저장한다 */
export function endRun(G, win) {
  const run = G.run; if (!run || run.phase === 'win' || run.phase === 'lose') return;
  run.phase = win ? 'win' : 'lose'; G.dirty.screen = true;
  const reward = G.score.gold + (win ? run.M.reward : 0); addGold(G.meta, reward); if (win) finishMission(G.meta, run.mi); G.saveDirty = true;
  G.saved = null; G.runDirty = false; G.savedOut = 'clear'; // 판이 끝남: 보상은 판 밖에 더했으므로 판 안 저장을 지운다
  const eq = win ? dropEquip(G) : null;
  run.over = { win, wizAlive: !!(G.player && !G.player.dead), day: run.day, days: run.M.days, kills: G.score.kills, reward, missionReward: win ? run.M.reward : 0, eq, hasNext: win && run.mi + 1 < missions(G.C).length };
  emit(G.E, 'run_end', { win });
}
/** 끝 화면의 「다시 도전 / 다음 의뢰」 */
export function again(G) { const run = G.run; if (!run) return; const n = run.phase === 'win' && run.mi + 1 < missions(G.C).length ? run.mi + 1 : run.mi; startRun(G, n); }
/** 메인화면으로(판을 버림) */
export function toMap(G) {
  G.run = null; G.inRun = false; G.board = null; clearGrid(G.grid); clearActors(G.A); clearMissiles(G.M); G.player = null; G.userPause = false;
  G.world = { kind: 'none', seq: (G.world ? G.world.seq : 0) + 1 }; G.dirty.world = true; G.dirty.screen = true; G.dirty.board = true; G.dirty.meta = true;
}
/** 저장: 판(의뢰 정의 M은 빼고 의뢰 번호로 다시 찾는다) */
export function saveRun(run) { const { M, ...rest } = run; return JSON.parse(JSON.stringify(rest)); }
export function loadRun(C, s) { const run = JSON.parse(JSON.stringify(s)); run.M = missions(C)[run.mi]; return run; }
