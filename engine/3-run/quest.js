import { passTime, forecast, travelFree } from './world.js';
import { fieldWork } from './field.js';
// 의뢰 흐름 — 진행(progress.js)과 싸움 엔진(night · mission)을 잇는다(PROGRESSION.md §2).
//   로비: 이동(travel) · 의뢰 받기(accept) · 상점 마을에서 사기(buy) · 학교에서 배우기(learn)
//   의뢰 안: 'plan'(칸마다 일 넣기) → next_slot → (공격 칸이면 'fight' 또는 'choice') → 다시 'plan' → 끝 조건이면 'win' | 'lose'
//   판(룬 · 젬)은 싸움 밖이면 언제든 시간 없이 고친다(board_open → 'shop'(prep) → shop_next로 'plan').
import { ownsRune } from '../../shared/rack.js';
import { emit } from '../0-base/events.js';
import { encounter, grant, remaining } from './journey.js';
import { Rand } from '../0-base/rand.js';
import { syncBoard } from '../2-rules/spells.js';
import { liveTownsfolk } from '../2-rules/units.js';
import { createProgress, travel, acceptRequest, cancelAction, assignAction, startSlot, chooseReturn, fightOutcome, endSlot, reachEnd, abandonRequest, failActive, progressView, worldEvent } from './progress.js';
import { nowOf } from './worldclock.js';
import { trustOf, addTrust, grow } from './villages.js';
import { startRun, endRun } from './mission.js';
import { newWorld, setPhase, startNight, startRaze } from './night.js';
import { startOffense } from './day.js';
import { openBoard } from './shop.js';

const P = (G) => G.meta.prog;
const env = (G) => { const S = P(G); return { fame: S.rep.fame, infamy: S.rep.infamy, trust: S.villages[S.at] ? trustOf(S.villages, S.at) : 0 }; };
/** 진행의 씨앗 난수: 판 밖 저장에 담기도록 meta에 상태를 둔다 */
function rnd(G) { const S = P(G); const r = new Rand(1); r.s = S.seed >>> 0; return { next() { const v = r.next(); S.seed = r.s; return v; } }; }
const progChanged = (G) => { G.saveDirty = true; G.dirty.meta = true; G.dirty.screen = true; };

export function ensureProgress(G) { if (!G.meta.prog) G.meta.prog = createProgress(G.C); if (G.meta.prog.seed == null) G.meta.prog.seed = 12345; }
export function lobbyView(G) {
  const C = G.C, S = P(G), v = progressView(C, S, G.meta.relics || []), O = C.PROG.OFFERS[S.at], e = env(G);
  if (S.roam) v.roam = { ...S.roam, forecast: forecast(G) };
  v.kind = C.PROG.PLACES[S.at].kind;
  if (O) v.offers = { sell: O.sell.map((s, i) => ({ i, type: s.type, key: s.key, price: s.price, ok: !!s.cond(e), owned: owned(G, s) })), teach: O.teach.map((t, i) => ({ i, spell: t.spell, price: t.price, span: t.span, cap: t.cap, ok: !!t.cond(e), mastery: (G.meta.mastery || {})[t.spell] || 0 })) };
  v.encounters = Object.fromEntries(v.open.map(to => [to, encounter(C, G.meta, to)]));
  v.rewards = Object.fromEntries(v.here.map(id => [id, remaining(C, G.meta, id)]));
  v.collection = [...(G.meta.collection || G.meta.relics)];
  return v;
}
function owned(G, s) { const m = G.meta; if(m.weave && ownsRune(G.data.spells.kit,s.key,m,null))return true; if (s.type === 'equip') return m.equip.includes(s.key); if (s.type === 'book') return !!(m.books || {})[s.key]; return false; }

// ---------- 로비 ----------
export function toggleRelic(G, key) {
  const m = G.meta;
  if (G.run || G.saved || !(m.collection || m.relics).includes(key)) return;
  m.collection ??= [...m.relics];
  const i = m.relics.indexOf(key);
  if (i >= 0) m.relics.splice(i, 1);
  else if (m.relics.length < G.C.RELIC_SLOTS) m.relics.push(key);
  progChanged(G);
}
export function travelCmd(G, to, stop) {
  if (G.run || G.saved) return;
  const event = stop ? encounter(G.C, G.meta, to) : null;
  if (stop && (!event || event.id !== stop || G.meta.gold < event.price)) {
    emit(G.E, 'notice', { id: 'cant_go' }); return;
  }
  const from = P(G).at, n = P(G).roam ? travelFree(G,to) : travel(G.C, P(G), to);
  if (n < 0) { emit(G.E, 'notice', { id: 'cant_go' }); return; }
  if (event) {
    G.meta.gold -= event.price;
    if (event.item) grant(G.C, G.meta, event.item);
    if (event.rep) worldEvent(G.C, P(G), event.rep);
    if (event.once) (G.meta.encounters ??= []).push(event.id);
    passTime(G,event.span,true);
    emit(G.E, 'road_stop', { name: event.name, desc: event.desc });
  }
  if (G.world.kind === 'village' && from !== to) newWorld(G, 'village', true);
  emit(G.E, 'traveled', { to, slots: n + (event?.span || 0) }); progChanged(G);
}
export function acceptCmd(G, id) {
  if (G.run) return; const C = G.C, S = P(G);
  if (!acceptRequest(C, S, id, rnd(G))) { emit(G.E, 'notice', { id: 'cant_accept' }); return; }
  const Q = C.PROG.REQUESTS[id], v = S.villages[Q.place];
  startRun(G, { id, name: Q.name, lv: Q.power, days: Q.days, villagers: C.PROG.FOLK + (Q.goal === 'raze' ? 0 : v.grown.folk || 0), boar: Q.power >= 3, reward: Q.reward, goal: Q.goal, targets: Q.targets });
  progChanged(G); setPhase(G, 'plan');
}
export function buyCmd(G, i) {
  if (G.run || G.saved) return; const C = G.C, S = P(G), O = C.PROG.OFFERS[S.at], s = O && O.sell[i], m = G.meta; if (!s || !s.cond(env(G)) || owned(G, s) || m.gold < s.price) return;
  m.gold -= s.price;
  grant(C, m, s);
  emit(G.E, 'bought', { type: s.type, key: s.key }); progChanged(G);
}
export function learnCmd(G, i) {
  if (G.run || G.saved) return; const C = G.C, S = P(G), O = C.PROG.OFFERS[S.at], t = O && O.teach[i], m = G.meta; if (!t || !t.cond(env(G)) || m.gold < t.price) return;
  const now = m.mastery[t.spell] || 0; if (m.unl[t.spell] && now >= t.cap) return;
  m.gold -= t.price; passTime(G,t.span); m.unl[t.spell] = true; m.mastery[t.spell] = Math.min(t.cap, now + 1);
  emit(G.E, 'learned', { spell: t.spell, mastery: m.mastery[t.spell] }); progChanged(G);
}

// ---------- 의뢰 안 ----------
const inPlan = (G) => G.run && G.run.phase === 'plan';
export function assignCmd(G, at, id) {
  if (!inPlan(G)) return; const r = assignAction(G.C, P(G), at, id, { gold: G.meta.gold });
  if (r.why) { emit(G.E, 'notice', { id: 'cant_assign', why: r.why }); return; }
  if (G.world.kind !== 'village' && G.C.PROG.ACTIONS[id].field?.line) newWorld(G, 'village');
  G.meta.gold -= r.gold; progChanged(G);
}
export function unassignCmd(G, at, who) {
  if (!inPlan(G)) return;
  const refund = cancelAction(G.C, P(G), at, who);
  if (refund === null) return;
  G.meta.gold += refund; progChanged(G);
}
export function boardOpen(G) { if (!inPlan(G)) return; const run = G.run; run.shopKind = 'prep'; run.freeLeft = -1; run.offers = []; setPhase(G, 'shop'); openBoard(G); }
/** 칸 하나를 진행한다 */
export function nextSlot(G, cmd = {}) {
  if (!inPlan(G)) return; const C = G.C, S = P(G), run = G.run;
  const bonuses = fieldWork(G,cmd);
  if (!bonuses) { emit(G.E,'notice',{id:'invalid_site'}); return; }
  const r = startSlot(C, S, G.meta.relics || []);
  applyEffects(G,bonuses,r.effects);
  progChanged(G);
  if (run.phase !== 'plan') return; // 원흉 치기로 싸움이 시작됨
  if (r.attack === 'wizard') { fightNow(G,cmd.prepare === true); return; }
  if (r.attack === 'choice') { setPhase(G, 'choice'); emit(G.E, 'notice', { id: 'news' }); return; }
  if (r.attack === 'alone') emit(G.E, 'alone', { ...r.alone });
  finishSlot(G);
}
export function chooseCmd(G, back, prepare = false) {
  if (!G.run || G.run.phase !== 'choice') return; const r = chooseReturn(G.C, P(G), !!back); if (!r) return;
  progChanged(G);
  if (r.attack === 'wizard') { setPhase(G, 'plan'); fightNow(G,prepare); return; }
  emit(G.E, 'alone', { ...r.alone }); setPhase(G, 'plan'); finishSlot(G);
}
function fightNow(G,prepare) {
  const run = G.run, S = P(G), a = S.req.active;
  const v = S.villages[G.C.PROG.REQUESTS[a.id].place]; run.day = S.clock.day - a.start + 1;
  run.villagers = Math.max(1, G.C.PROG.FOLK + (v.grown.folk || 0) - (v.damage.folk || 0));
  run.before = run.villagers; startNight(G,prepare);
}
/** 싸움이 끝날 때마다: 마법사 손으로 해친 것(G.blame)과 살린 마을 사람을 평판 · 신뢰도의 일로 넘긴다(PROGRESSION.md §3.2).
 *  해친 집 · 사람의 신뢰도는 지키는 마을의 것만 깎는다(부수러 간 마을은 의뢰한 마을이 아니다). saved: 살아남은 마을 사람(지킨 싸움만) */
function settle(G, saved) {
  const C = G.C, S = P(G), a = S.req.active, B = G.blame; if (!a) return;
  const place = G.world.kind === 'village' ? C.PROG.REQUESTS[a.id].place : null;
  if (B && B.houses.length) worldEvent(C, S, 'house_burned', B.houses.length, place, 'harm_house');
  if (B && B.people) worldEvent(C, S, 'person_down', B.people, place, 'harm_person');
  if (saved) worldEvent(C, S, 'villager_saved', saved);
  if (B && (B.houses.length || B.people || saved)) emit(G.E, 'blame', { houses: B.houses.length, people: B.people, saved });
  G.blame = null;
}
/** 싸움 엔진의 밤이 끝났을 때(night.js의 nightEnd가 부른다) */
export function afterFight(G) {
  const run = G.run; run.hp = G.player.hp; const live = liveTownsfolk(G), lost = Math.max(0, (run.before || 0) - live);
  settle(G, live); fightOutcome(G.C, P(G), lost, 0); progChanged(G); setPhase(G, 'plan'); emit(G.E, 'fight_over', { lost }); finishSlot(G);
}
/** 부수기: 목표물을 다 부쉈을 때(night.js의 stepWave가 부른다) — 마법사는 그 자리를 떠난다 */
export function razeWon(G) {
  const run = G.run; run.hp = G.player.hp; settle(G, 0); const r = reachEnd(G.C, P(G), 'targets'); progChanged(G);
  emit(G.E, 'notice', { id: 'razed' });
  if (r) { endRun(G, true, r); return; }
  setPhase(G, 'plan'); finishSlot(G);
}
/** 원흉을 쓰러뜨렸을 때(오펜스 굴을 무너뜨림) */
export function afterRoot(G) {
  const run = G.run; run.hp = G.player.hp; settle(G, 0); const r = reachEnd(G.C, P(G), 'root'); progChanged(G);
  if (r) { endRun(G, true, r); return; }
  setPhase(G, 'plan'); finishSlot(G);
}
/** 싸움에서 졌을 때(마법사가 쓰러짐 · 마을 사람이 다 쓰러짐): 의뢰 실패 */
export function failRequest(G) { settle(G, 0); const r = failActive(G.C, P(G)); progChanged(G); return r; }
function finishSlot(G) {
  const r = endSlot(G.C, P(G)); progChanged(G);
  if (r) endRun(G, !!G.C.PROG.RESULTS[r.result].ok, r);
  else if (G.world.kind !== 'village') {
    const c = P(G).plan?.cells[nowOf(G.C,P(G).clock)];
    if ([c?.wiz,c?.town].some(x => x?.first && G.C.PROG.ACTIONS[x.id].field?.line)) newWorld(G,'village');
  }
}
export function abandonCmd(G) { if (!G.run || !P(G).req.active) return; abandonRequest(G.C, P(G)); progChanged(G); endRun(G, false, { result: 'abandoned', gold: 0 }); }

/** 일정과 자유 행동에서 같은 순서로 현장 보너스와 마법사 효과를 적용한다. */
export function applyEffects(G, bonuses, effects) {
  const s = P(G);
  for (const kind of bonuses) {
    if (kind === 'trust') { if (s.villages[s.at]) addTrust(s.villages,s.at,1); }
    else if (kind === 'folk') { if (s.villages[s.at]) grow(s.villages,s.at,kind,1); }
    else wizardEffect(G,{kind});
  }
  for (const e of effects) wizardEffect(G,e);
}
/** 마법사 쪽 일 효과(진행이 돌려준 것) */
function wizardEffect(G, e) {
  const C = G.C, m = G.meta, cap = C.PROG.SPELLS.book_cap, run = G.run;
  if (e.kind === 'rest') {
    if (run) run.hp = null;
    else if (m.prog.roam) { delete m.prog.roam.hp; delete m.prog.roam.mana; }
    return;
  }
  if (e.kind === 'train_self') {
    const order = G.board?.order ?? equipped(C,m);
    for (const id of order) if ((m.mastery[id] || 0) < cap) {
      m.mastery[id] = (m.mastery[id] || 0) + 1;
      if (G.board) G.board.levels[id] = 1 + m.mastery[id];
    }
    if (G.board) { syncBoard(G); G.dirty.board = true; }
    return;
  }
  if (e.kind === 'read_book') {
    const books = Object.keys(m.books || {}); const learn = books.find((id) => C.SPELLS[id].unlock && !m.unl[id]);
    if (learn) { m.unl[learn] = true; emit(G.E, 'learned', { spell: learn, mastery: m.mastery[learn] || 0 }); return; }
    const up = books.find((id) => (m.mastery[id] || 0) < cap); if (up) { m.mastery[up] = Math.min(cap, (m.mastery[up] || 0) + C.PROG.SPELLS.book_step); if (G.board?.levels[up]) { G.board.levels[up] = 1 + m.mastery[up]; syncBoard(G); G.dirty.board = true; } emit(G.E, 'learned', { spell: up, mastery: m.mastery[up] }); }
    return;
  }
  if (e.kind === 'strike_root') { startOffense(G); return; }
  if (e.kind === 'raze') startRaze(G);
}
function equipped(C,m) {
  const ids = Object.values(m.load.spells).filter(id => id && C.SPELLS[id] && (!C.SPELLS[id].unlock || m.unl[id]));
  return new Set(ids.length ? ids : Object.values(C.START_LOAD.spells).filter(Boolean));
}
export const nowSlot = (G) => nowOf(G.C, P(G).clock);
