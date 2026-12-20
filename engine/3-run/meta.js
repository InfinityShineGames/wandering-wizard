// 판 밖 — 금화 · 강화 단계(lv) · 해금(unl) · 끝낸 의뢰 수(done) · 가진 장비(equip) · 장착(load: 마법 네 쪽 · 동료 · 장비 네 쪽).
// 저장할 모양만 정한다. 실제로 저장소에 쓰는 것은 host(1단계: localStorage 'wolfwiz-meta-v1')다.
import { SIDE_KEYS, createBoard, buildBoard } from '../2-rules/board.js';
import { levelsEnv } from '../2-rules/content.js';
import { createProgress } from './progress.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
/** 저장된 값(없거나 깨졌으면 {})을 받아 빈 칸을 처음 값으로 채운다 */
export function normalizeMeta(C, raw) {
  // 틀: 빈 저장(금화 0 · 강화 없음 · 해금 없음 · 끝낸 의뢰 0). 진행(prog) · 가진 조각(pieces) · 마법서(books) · 숙련(mastery) · 유물(relics)은 영구 성장(PROGRESSION.md §7)
  const m = Object.assign({ gold: 0, lv: {}, unl: {}, done: 0, equip: [...C.START_EQUIP], load: null, prog: null, pieces: [], books: {}, mastery: {}, relics: [] }, raw && typeof raw === 'object' ? raw : {});
  if (!m.load) m.load = clone({ ally: null, ...C.START_LOAD });
  if (!m.prog) { m.prog = createProgress(C); m.prog.seed = 12345; }
  return m;
}
/** 강화로 더 열린 몸 칸 수(data/rules.json board.open) */
export const bodyOpenOf = (C, m) => C.RULES.board.open(levelsEnv(C, m.lv));
export const knownSpells = (C, m) => Object.keys(C.SPELLS).filter((id) => m.weave && C.SPELLS[id].circuit ? m.weave.routes[id] : !C.SPELLS[id].unlock || m.unl[id]);
export const knownAllies = (C, m) => Object.keys(C.ALLIES).filter((id) => C.ALLIES[id].unlock && m.unl[id]);
export const missions = (C) => C.CHAPTERS[0].missions;
export function canBuy(C, m) {
  for (const u of C.META) { const l = m.lv[u.id] || 0; if (l < u.max && m.gold >= u.cost(l)) return true; }
  for (const [id, s] of Object.entries(C.ALLIES)) if (s.unlock && !m.unl[id] && m.gold >= s.unlock) return true;
  return false;
}
/** 강화 하나를 산다 */
export function buyUpgrade(C, m, id) { const u = C.META.find((x) => x.id === id); if (!u) return false; const l = m.lv[id] || 0, c = u.cost(l); if (m.gold < c || l >= u.max) return false; m.gold -= c; m.lv[id] = l + 1; return true; }
/** 동료를 해금한다(값은 내용 데이터의 unlock). 마법은 마법서 · 배우기로만 얻는다(PROGRESSION.md §7) */
export function unlock(C, m, id) { const s = C.ALLIES[id]; if (!s || !s.unlock || m.unl[id] || m.gold < s.unlock) return false; m.gold -= s.unlock; m.unl[id] = true; return true; }
/** 장착 창: 마법 자리 side를 다음 후보로(최대 data/rules.json load.max_spells개, 하나는 남긴다) */
export function cycleLoadSpell(C, m, s) {
  const L = m.load, used = new Set(SIDE_KEYS.filter((k) => k !== s).map((k) => L.spells[k]).filter(Boolean)), n = used.size, MAX = C.RULES.load.max_spells;
  const opts = [null, ...knownSpells(C, m).filter((id) => !used.has(id))].filter((o) => o || n > 0); const cand = n >= MAX ? [null] : opts;
  const i = cand.indexOf(L.spells[s]); L.spells[s] = cand[(i + 1) % cand.length]; if (!SIDE_KEYS.some((k) => L.spells[k])) L.spells[s] = knownSpells(C, m)[0];
}
export function cycleLoadAlly(C, m) { const o = [null, ...knownAllies(C, m)], i = o.indexOf(m.load.ally); m.load.ally = o[(i + 1) % o.length]; }
export function cycleLoadEquip(C, m, s) { const o = [null, ...m.equip.filter((k) => C.EQUIPS[k] && C.EQUIPS[k].side === s)], i = o.indexOf(m.load.equip[s]); m.load.equip[s] = o[(i + 1) % o.length]; }
export function setLoadEquip(m, side, id) { m.load.equip[side] = id; }
export function addGold(m, n) { m.gold += n; }
export function finishMission(m, mi) { m.done = Math.max(m.done || 0, mi + 1); }
/** 아직 없는 장비 하나를 얻는다(없으면 null) */
export function gainEquip(C, m, rnd) { const pool = Object.keys(C.EQUIPS).filter((k) => !m.equip.includes(k)); if (!pool.length) return null; const id = pool[rnd.next() * pool.length | 0]; m.equip.push(id); return id; }
/** 메시지로 보낼 판 밖 요약 */
export function metaView(C, m) {
  const B = createBoard({ equip: m.load.equip, slots: m.load.spells, levels: {}, order: [] }); B.weave=m.weave; buildBoard(C, B, bodyOpenOf(C, m));
  return { ...(m.weave && {weave:clone(m.weave)}), ...(m.lesson && { lesson: clone(m.lesson) }), gold: m.gold, lv: { ...m.lv }, unl: { ...m.unl }, done: m.done || 0, equip: [...m.equip], load: clone(m.load), pieces: clone(m.pieces), books: { ...m.books }, mastery: { ...m.mastery }, relics: [...m.relics],
    upgrades: C.META.map((u) => { const l = m.lv[u.id] || 0; return { id: u.id, lv: l, max: u.max, cost: u.cost(l) }; }),
    known: { spells: knownSpells(C, m), allies: knownAllies(C, m) }, canBuy: canBuy(C, m), maxSpells: C.RULES.load.max_spells,
    preview: { cells: [...B.cells.values()], bb: B.bb } };
}
