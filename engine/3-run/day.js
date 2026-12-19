// 낮 — 결과 화면(유물 후보 · 다음 밤 미리보기 · 활동 고르기), 활동(오펜스 · 연구 · 훈련 · 휴식), 준비, 오펜스의 끝과 장비.
import { emit } from '../0-base/events.js';
import { giveRelic, moveRelic, sellRelic } from '../2-rules/relics.js';
import { levelUp, setEquip, buildBoard } from '../2-rules/board.js';
import { syncBoard, addBaseMana, fillMana } from '../2-rules/spells.js';
import { addPurse } from '../2-rules/score.js';
import { gainEquip, setLoadEquip } from './meta.js';
import { setPhase, startNight, newWorld } from './night.js';
import { pieceOffers, openBoard } from './shop.js';
import { relicApi } from './mission.js';
import { afterRoot } from './quest.js';

export function showDayEnd(G) {
  const run = G.run; setPhase(G, 'dayend'); run.relOffer = relicChoices(G, G.C.RULES.day.relic_choices + run.relicBonus); run.relicBonus = 0;
  emit(G.E, 'day_end', { day: run.day });
}
function relicChoices(G, n) { const owned = new Set(G.relics.list), pool = Object.keys(G.C.RELICS).filter((id) => !owned.has(id)), R = G.rand; for (let k = pool.length - 1; k > 0; k--) { const j = R.next() * (k + 1) | 0; [pool[k], pool[j]] = [pool[j], pool[k]]; } return pool.slice(0, n).map((id) => ({ id })); }
/** 다음 밤 미리보기: 웨이브 수 · 적마다 수 · 우두머리 · 마지막 밤 */
export function nightPreview(G) {
  const run = G.run, nt = G.C.CHAPTERS[0].night(run.M, run.day + 1, false), tot = {};
  for (const w of nt.waves) for (const [t, c] of w.list) tot[t] = (tot[t] || 0) + c;
  return { day: run.day + 1, waves: nt.waves.length, totals: Object.entries(tot), boss: nt.boss, last: run.day + 1 === run.M.days };
}
/** 유물 후보 i를 받는다. 줄이 차 있으면 slot 칸과 바꾼다 */
export function takeRelic(G, i, slot) {
  const run = G.run, o = run.relOffer && run.relOffer[i]; if (!o || o.taken || run.relOffer.some((x) => x.taken)) return;
  const full = G.relics.list.length >= G.C.RELIC_SLOTS;
  if (full && (slot == null || !G.relics.list[slot])) return;
  giveRelic(G.C, G.relics, o.id, full ? slot : null, relicApi(G));
  o.taken = true; emit(G.E, 'relic_taken', { id: o.id }); G.dirty.screen = true;
}
export function swapRelics(G, i, j) { if (moveRelic(G.relics, i, j)) G.dirty.screen = true; }
export function sellRelicAt(G, i) { const v = sellRelic(G.C, G.relics, i, relicApi(G)); if (v) addPurse(G.score, v); G.dirty.screen = true; }
/** 활동을 고른다(활동 데이터의 kind로 갈림) */
export function doActivity(G, id) {
  const run = G.run, A = G.C.ACTIVITIES.find((a) => a.id === id); if (!A) return; run.act = id;
  if (A.kind === 'offense') { startOffense(G); return; }
  if (A.kind === 'research') { const RR = G.C.RULES.day.research; run.shopKind = 'research'; run.freeLeft = RR.free; run.offers = pieceOffers(G, RR.offers, true); setPhase(G, 'shop'); openBoard(G); return; }
  if (A.kind === 'training') { run.cards = trainingCards(G); setPhase(G, 'pick'); return; }
  if (A.kind === 'rest') { run.hp = null; run.villagers = run.M.villagers; emit(G.E, 'notice', { id: 'rested' }); prep(G); }
}
/** 훈련 후보: 마법마다 다음 단계, 동료 다음 단계, 둘 다 없으면 마나 단련 */
function trainingCards(G) {
  const run = G.run, B = G.board, C = G.C, cs = [];
  for (const id of B.order) { const l = B.levels[id]; if (l < C.SPELL_MAX) cs.push({ kind: 'spell', id, lv: l + 1, from: C.SPELLS[id].stats(l), to: C.SPELLS[id].stats(l + 1) }); }
  if (run.ally) cs.push({ kind: 'ally', id: run.ally.kind, lv: run.ally.lv + 1, pct: C.RULES.units.ally_step_pct });
  if (!cs.length) cs.push({ kind: 'mana', v: C.RULES.day.train_mana });
  return cs;
}
export function train(G, i) {
  const run = G.run, c = run.cards && run.cards[i]; if (!c || run.phase !== 'pick') return;
  if (c.kind === 'spell') levelUp(G.board, c.id); else if (c.kind === 'ally') run.ally.lv++; else addBaseMana(G, c.v);
  G.dirty.board = true; prep(G);
}
/** 낮의 끝: 판을 고치고 밤을 맞는다 */
export function prep(G) { const run = G.run; run.shopKind = 'prep'; run.freeLeft = -1; run.offers = []; setPhase(G, 'shop'); openBoard(G); }
/** 오펜스: 늑대 굴로 쳐들어가는 짧은 싸움. 굴과 둘레 늑대를 다 쓰러뜨리면 이긴다 */
export function startOffense(G) {
  const run = G.run, nt = run.night || G.C.CHAPTERS[0].night(run.M, Math.max(1, run.day), false); run.mode = 'offense'; run.wave = -1; run.queue = []; G.unit.enemyHpMul = nt.hpMul;
  newWorld(G, 'den'); fillMana(G); setPhase(G, 'fight'); emit(G.E, 'notice', { id: 'offense' });
}
export function offenseWon(G) {
  if (G.run.M.goal) { const eq = G.rand.next() < G.C.RULES.offense.equip_p ? dropEquip(G) : null; if (eq) emit(G.E, 'found', { id: eq }); afterRoot(G); return; }
  const run = G.run, O = G.C.RULES.offense; run.hp = G.player.hp; run.weak = true; run.relicBonus = O.relic_bonus;
  const eq = G.rand.next() < O.equip_p || !G.meta.equip.some((k) => k !== G.C.START_EQUIP[0]) ? dropEquip(G) : null;
  const msg = ['weak_next', 'relic_plus'];
  if (eq) { run.foundId = eq; run.foundMsg = msg; setPhase(G, 'found'); emit(G.E, 'found', { id: eq }); }
  else { emit(G.E, 'notice', { id: 'den_cleared', msg }); prep(G); }
}
/** 장비가 떨어진다(가진 것이 다면 금화 — data/rules.json day.equip_gold) */
export function dropEquip(G) { const id = gainEquip(G.C, G.meta, G.rand); if (!id) { addPurse(G.score, G.C.RULES.day.equip_gold); return null; } G.saveDirty = true; G.run.found.push(id); return id; }
/** 얻은 장비를 지금 낀다 */
export function wearFound(G) {
  const run = G.run, id = run.foundId; if (!id) return; const E = G.C.EQUIPS[id];
  setEquip(G.board, E.side, id); setLoadEquip(G.meta, E.side, id); G.saveDirty = true; buildBoard(G.C, G.board, G.run.open); syncBoard(G);
  if (G.board.bag.length) emit(G.E, 'notice', { id: 'to_bag' });
  run.foundId = null; G.dirty.board = true; if (run.phase === 'over') return; prep(G);
}
export function skipFound(G) { const run = G.run; run.foundId = null; if (run.phase === 'over') return; prep(G); }
export { startNight };
