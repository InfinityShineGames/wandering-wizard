// 의뢰 안의 하루 — 칸마다 일을 하고, 위협이 오는 칸에는 싸움(PROGRESSION.md §2 · §4 · §5). 진행(progress.js)이 이 포트들을 낸다.
//   칸 하나의 차례: startSlot(이 칸의 일 효과 · 공격이 오나) → (싸움이면 뷰의 싸움 또는 마을 혼자 싸움) → endSlot(칸을 넘기고 끝 조건을 본다)
//   공격 칸: 의뢰를 받을 때 하루마다 한 칸을 정한다(data/progress.json attack.weights의 무게) [C].
//   마법사가 마을 밖(탐색 · 원흉 치기)일 때 공격이 오면: 소식이 닿으면 돌아갈지 고르고, 아니면 마을 혼자 싸움(alone.js).
//   마을이 지는 것: 쓰러진 마을 사람이 마을 사람 수(progress.folk + 키운 folk) 이상이면 의뢰 실패 [C].
import { nowOf, advance } from './worldclock.js';
import { createSchedule, assign, unassign, wizAway } from './schedule.js';
import { knows } from './info.js';
import { aloneFight } from './alone.js';
import { spendBudget, refundBudget, grow, hurtVillage, trustOf } from './villages.js';

/** 의뢰를 받은 직후: 공격 칸 · 일정 · 한 일 기록. rnd: 씨앗 난수(0-base Rand) */
export function setupDay(C, S, rnd) {
  const a = S.req.active, Q = C.PROG.REQUESTS[a.id], W = C.PROG.ATTACK_W, n = W.length, tot = W.reduce((x, y) => x + y, 0);
  a.attacks = [];
  if (Q.goal === 'guard') for (let d = 0; d < Q.days; d++) {
    let r = rnd.next() * tot, s = 0; while (r >= W[s]) { r -= W[s]; s++; }
    a.attacks.push((a.start - 1 + d) * n + s);
  }
  a.did = {}; a.pending = null; a.cut = null; S.plan = createSchedule(C);
}
const villageOf = (C, S) => C.PROG.REQUESTS[S.req.active.id].place;
function strength(S, place) {
  const v = S.villages[place], g = v.grown, dmg = v.damage;
  return { wall: Math.max(0, (g.wall || 0) - (dmg.wall || 0)), folk: Math.max(0, (g.folk || 0) - (dmg.folk || 0)), watch: g.watch || 0 };
}
export function hasFor(C, S, relics) {
  const place = villageOf(C, S), a = S.req.active;
  return { action: (id) => !!a.did[id], grown: (k) => strength(S, place)[k] || 0, relic: (id) => relics.includes(id) };
}
/** 일을 넣을 수 있나 · 넣는다. wallet: {gold}(마법사 돈 — 진행은 모른다), 성공이면 {gold: 낼 돈}, 실패면 {why} */
export function assignAction(C, S, at, id, wallet) {
  const a = S.req.active; if (!a) return { why: 'no_request' };
  const A = C.PROG.ACTIONS[id], Q = C.PROG.REQUESTS[a.id], place = Q.place; if (!A) return { why: 'no_action' };
  if (Q.opens && !Q.opens.includes(id)) return { why: 'closed' };
  if (A.effect.some((e) => e.kind === 'strike_root') && !Q.ends.some((e) => e.on === 'root')) return { why: 'no_root' };
  if (A.effect.some((e) => e.kind === 'raze') && Q.goal !== 'raze') return { why: 'no_target' };
  if (!A.cond({ fame: S.rep.fame, infamy: S.rep.infamy, trust: trustOf(S.villages, place) })) return { why: 'cond' };
  if (!Number.isInteger(at) || at + A.span > a.deadline * C.PROG.SLOTS.length) return { why: 'deadline' };
  if (wallet.gold < A.cost.gold) return { why: 'gold' };
  if (S.villages[place].budget < A.cost.budget) return { why: 'budget' };
  const why = assign(C, S.plan, nowOf(C, S.clock), at, id); if (why) return { why };
  spendBudget(S.villages, place, A.cost.budget);
  return { gold: A.cost.gold };
}
/** 첫 칸을 시작하기 전만 취소한다. 공동 일정과 여러 칸짜리도 한 번만 돌려준다. */
export function cancelAction(C, S, at, who) {
  if (!S.req.active || !S.plan) return null;
  const cost = unassign(C, S.plan, nowOf(C, S.clock), at, who);
  if (!cost) return null;
  refundBudget(S.villages, villageOf(C, S), cost.budget);
  return cost.gold;
}
// 일 효과의 값은 의뢰 수락 여부와 무관하게 현재 장소의 신뢰로 계산한다.
export function actionEffects(S,place,A,effects) {
  for (const e of A.effect) {
    const v = e.value({ trust: trustOf(S.villages, place), lv: 1 });
    if (e.kind === 'fortify') grow(S.villages, place, 'wall', v);
    else if (e.kind === 'train_folk') grow(S.villages, place, 'folk', v);
    else if (e.kind === 'watch') grow(S.villages, place, 'watch', v);
    else effects.push({ kind: e.kind, v, action: A.id });
  }
}
/** 이 칸을 시작한다. relics: 가진 유물 id. → {effects(마법사 쪽 효과 — 게임이 적용), attack: null | 'wizard' | 'choice' | 'alone', alone} */
export function startSlot(C, S, relics) {
  const a = S.req.active, Q = C.PROG.REQUESTS[a.id], place = Q.place, now = nowOf(C, S.clock), c = S.plan.cells[now] || {}, out = { effects: [], attack: null, alone: null };
  for (const who of ['wiz', 'town']) {
    const x = c[who]; if (!x || !x.first || (who === 'town' && C.PROG.ACTIONS[x.id].slots === 'both')) continue; // 둘 다 쓰는 일은 마법사 슬롯에서 한 번(저장 뒤에도 같게 — 객체가 같은지로 보지 않는다)
    const A = C.PROG.ACTIONS[x.id]; a.did[x.id] = true;
    actionEffects(S,place,A,out.effects);
  }
  if (a.attacks.includes(now)) {
    const away = wizAway(C, S.plan, now);
    if (!away) out.attack = 'wizard';
    else if (knows(C, 'news', hasFor(C, S, relics))) out.attack = 'choice';
    else { out.attack = 'alone'; out.alone = applyAlone(C, S, now); }
    a.pending = out.attack === 'choice' ? 'choice' : out.attack === 'wizard' ? 'fight' : null;
  }
  return out;
}
function applyAlone(C, S, now) {
  const a = S.req.active, Q = C.PROG.REQUESTS[a.id], place = Q.place, day = Math.floor(now / C.PROG.SLOTS.length) + 1 - a.start + 1;
  const r = aloneFight(C, strength(S, place), Q.power, day);
  if (r.lost) hurtVillage(S.villages, place, 'folk', r.lost);
  if (r.broken) hurtVillage(S.villages, place, 'wall', r.broken);
  return r;
}
/** 소식을 듣고 고른다: 돌아간다(true — 하던 마을 밖 일의 남은 칸을 지우고 마법사가 싸운다) / 맡긴다(false — 마을 혼자 싸움) */
export function chooseReturn(C, S, back) {
  const a = S.req.active; if (!a || a.pending !== 'choice') return null;
  const now = nowOf(C, S.clock);
  if (back) {
    for (let i = now; wizAway(C, S.plan, i); i++) {
      if (i > now && S.plan.cells[i].wiz.first) break;
      S.plan.cells[i].wiz = null;
    }
    a.cut = now; a.pending = 'fight'; return { attack: 'wizard' };
  }
  a.pending = null; return { attack: 'alone', alone: applyAlone(C, S, now) };
}
/** 마법사가 싸운 결과(뷰의 싸움이 끝난 뒤): 쓰러진 마을 사람 · 무너진 목책 */
export function fightOutcome(C, S, lost, broken) {
  const a = S.req.active; if (!a) return; const place = villageOf(C, S);
  if (lost) hurtVillage(S.villages, place, 'folk', lost);
  if (broken) hurtVillage(S.villages, place, 'wall', broken);
  a.pending = null;
}
/** 마을이 졌나(쓰러진 마을 사람 ≥ 마을 사람 수) */
export function villageLost(C, S) { const v = S.villages[villageOf(C, S)]; return (v.damage.folk || 0) >= C.PROG.FOLK + (v.grown.folk || 0); }
/** 칸을 넘긴다. 끝났으면 결과 이름(끝 조건), 아니면 null. 끝내기(finishRequest)는 진행이 한다 */
export function endSlotResult(C, S) {
  const a = S.req.active; if (!a) return null;
  const Q = C.PROG.REQUESTS[a.id];
  if (a.pending) return null;
  if (villageLost(C, S)) return 'failed';
  advance(C, S.clock, 1);
  if (S.clock.day > a.deadline) { const e = Q.ends.find((x) => x.on === 'survive'); return e ? e.result : 'failed'; }
  return null;
}
/** 끝 조건 하나가 채워졌을 때(원흉을 없앰 root · 목표물을 다 부숨 targets) 그 결과 이름(없으면 null) */
export const endOn = (C, S, on) => { const e = C.PROG.REQUESTS[S.req.active.id].ends.find((x) => x.on === on); return e ? e.result : null; };
