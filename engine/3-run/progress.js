// 진행 — 세계 시계 · 평판 · 장소 · 마을 · 의뢰를 묶어 진행의 포트를 낸다(PROGRESSION.md §2 · §9.2).
// 각 데이터의 소유자는 그 모듈이고, 여기서는 그 모듈의 함수로만 읽고 바꾼다.
import { createClock, advance, clockView } from './worldclock.js';
import { createRep, repResult, repEvent, repView } from './reputation.js';
import { createPlaces, refreshOpen, isOpen, travelSlots } from './places.js';
import { createVillages, trustOf, addTrust, startRequest, endRequest, villageView } from './villages.js';
import { createRequests, refreshRequests, expire, incomingAt, accept, finish, requestsView } from './requests.js';
import { cancelAction, setupDay, hasFor, assignAction, startSlot, chooseReturn, fightOutcome, endSlotResult, endOn } from './requestday.js';
import { scheduleView } from './schedule.js';
import { nowOf } from './worldclock.js';
import { knows } from './info.js';
export { cancelAction, assignAction, startSlot, chooseReturn, fightOutcome };

export function createProgress(C) {
  const S = { clock: createClock(), rep: createRep(), places: createPlaces(C), villages: createVillages(C), req: createRequests(), at: C.PROG.START, tut: 0, plan: null };
  refresh(C, S);
  return S;
}
const placeEnv = (S) => ({ fame: S.rep.fame, infamy: S.rep.infamy, tut: S.tut });
/** 장소 열림과 들어온 의뢰를 다시 본다(평판 · 시계가 바뀐 뒤) */
export function refresh(C, S) {
  refreshOpen(C, S.places, placeEnv(S));
  expire(S.req, S.clock.day);
  refreshRequests(C, S.req, S.clock.day, (id) => ({ ...placeEnv(S), trust: trustOf(S.villages, C.PROG.REQUESTS[id].place) }), (p) => isOpen(S.places, p));
}
/** 칸을 넘긴다(일 · 이동 · 기다림) */
export function passSlots(C, S, n) { advance(C, S.clock, n); refresh(C, S); }
/** 다른 장소로 간다. 열리지 않은 곳 · 의뢰 중이면 못 간다. 쓴 칸 수를 돌려준다(못 가면 -1) */
export function travel(C, S, to) {
  if (!C.PROG.PLACES[to] || !isOpen(S.places, to) || S.req.active) return -1;
  const n = travelSlots(C, S.at, to); S.at = to; passSlots(C, S, n); return n;
}
/** 지금 있는 마을의 의뢰를 받는다. rnd: 씨앗 난수(공격 칸을 정한다). 받으면 그날의 첫 칸(오전)부터 시작한다 */
export function acceptRequest(C, S, id, rnd) {
  const Q = C.PROG.REQUESTS[id]; if (!Q || Q.place !== S.at) return false;
  // 수락 기한은 지금 확인한다. 다음 날로 넘길 때 이미 받은 의뢰가 만료되지 않게 한다.
  const start = S.clock.day + (S.clock.slot ? 1 : 0);
  if (!accept(C, S.req, id, start)) return false;
  if (S.clock.slot) passSlots(C, S, C.PROG.SLOTS.length - S.clock.slot);
  startRequest(C, S.villages, Q.place); setupDay(C, S, rnd); return true;
}
/** 칸을 끝낸다. 의뢰가 끝났으면 {result, gold}, 아니면 null */
export function endSlot(C, S) {
  const r = endSlotResult(C, S); if (!r) { refresh(C, S); return null; }
  return { result: r, gold: finishRequest(C, S, r) };
}
/** 끝 조건(root · targets)이 채워졌다 */
export function reachEnd(C, S, on) { const r = endOn(C, S, on); if (!r) return null; return { result: r, gold: finishRequest(C, S, r) }; }
/** 의뢰를 버린다 */
export function abandonRequest(C, S) { if (!S.req.active) return 0; S.req.active.pending = null; return finishRequest(C, S, 'abandoned'); }
/** 의뢰 실패(싸움에서 짐) */
export function failActive(C, S) { if (!S.req.active) return 0; S.req.active.pending = null; return finishRequest(C, S, 'failed'); }
/** 진행 중인 의뢰를 결과(progress.results의 이름)로 끝낸다. 마법사 돈 보상을 돌려준다 */
export function finishRequest(C, S, result) {
  const Q = finish(C, S.req, result); if (!Q) return 0;
  const R = C.PROG.RESULTS[result];
  repResult(C, S.rep, result); addTrust(S.villages, Q.place, R.trust); endRequest(C, S.villages, Q.place);
  if (Q.tutorial && R.ok) S.tut = 1;
  S.plan = null;
  refresh(C, S);
  return R.ok ? Q.reward : 0;
}
/** 평판 일(싸움에서 생긴 일). 그 마을의 신뢰도도 함께 바뀌는 일이면 trustKind를 준다 */
export function worldEvent(C, S, kind, n = 1, place = null, trustKind = null) {
  repEvent(C, S.rep, kind, n);
  if (place && trustKind) addTrust(S.villages, place, C.PROG.TRUST[trustKind] * n);
}
/** relics: 가진 유물 id(아는 것의 원인) */
export function progressView(C, S, relics = []) {
  const a = S.req.active, now = nowOf(C, S.clock);
  return { clock: clockView(C, S.clock), rep: repView(S.rep), at: S.at, tut: S.tut, open: C.PROG.PLACE_ORDER.filter((id) => isOpen(S.places, id)),
    here: incomingAt(C, S.req, S.at).map((x) => x.id), req: requestsView(C, S.req),
    villages: Object.fromEntries(Object.keys(S.villages).map((id) => [id, villageView(S.villages, id)])),
    plan: S.plan && S.req.active ? scheduleView(S.plan, nowOf(C, S.clock), C.PROG.SLOTS.length) : null,
    attacks: a && a.attacks && knows(C, 'attack_time', hasFor(C, S, relics), C.PROG.REQUESTS[a.id].tell) ? a.attacks.filter((t) => t >= now) : null,
    news: a && a.attacks ? knows(C, 'news', hasFor(C, S, relics)) : false,
    travel: Object.fromEntries(C.PROG.PLACE_ORDER.filter((id) => isOpen(S.places, id)).map((id) => [id, travelSlots(C, S.at, id)])) };
}
