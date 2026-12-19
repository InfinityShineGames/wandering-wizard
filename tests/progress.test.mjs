// 진행(PROGRESSION.md) 단위 시험: 세계 시계 · 평판 · 장소 열림 · 의뢰 들어옴과 기한 · 받기 · 끝내기 · 마을 신뢰도와 예산
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../engine/2-rules/content.js';
import { createProgress, travel, acceptRequest, finishRequest, passSlots, worldEvent, progressView } from '../engine/3-run/progress.js';
import { advance, createClock } from '../engine/3-run/worldclock.js';
import { travelSlots } from '../engine/3-run/places.js';
import { DATA } from './rig.mjs';
import { Rand } from '../engine/0-base/rand.js';
import { cancelAction, assignAction, startSlot, chooseReturn, fightOutcome, endSlot, reachEnd } from '../engine/3-run/progress.js';
import { nowOf } from '../engine/3-run/worldclock.js';
const rnd = () => new Rand(5);

const C = build(DATA);
const clone = (o) => JSON.parse(JSON.stringify(o));

test('세계 시계: 하루 네 칸, 넘어간 날 수', () => {
  const k = createClock(); assert.equal(advance(C, k, 3), 0); assert.deepEqual(k, { day: 1, slot: 3 });
  assert.equal(advance(C, k, 1), 1); assert.deepEqual(k, { day: 2, slot: 0 }); assert.equal(advance(C, k, 9), 2); assert.deepEqual(k, { day: 4, slot: 1 });
});
test('처음: 튜토리얼 마을만 열리고 튜토리얼 의뢰만 들어와 있다', () => {
  const S = createProgress(C), v = progressView(C, S);
  assert.deepEqual(v.open, ['oak']); assert.equal(v.at, 'oak'); assert.deepEqual(v.here, ['tut_oak']);
});
test('튜토리얼을 끝내면 마을 셋과 상점 마을 · 학교가 열린다(명성 · 악명 없이)', () => {
  const S = createProgress(C); assert.ok(acceptRequest(C, S, 'tut_oak', rnd()));
  const gold = finishRequest(C, S, 'done'); assert.equal(gold, 30); assert.equal(S.tut, 1);
  assert.deepEqual(progressView(C, S).open, ['oak', 'reed', 'bridge', 'mushroom', 'market', 'school']);
  assert.equal(S.rep.fame, 8); assert.equal(S.villages.oak.trust, 8);
});
test('명성이 쌓이면 안개 마을이 열리고, 한 번 열리면 명성이 떨어져도 열려 있다', () => {
  const S = createProgress(C); S.tut = 1; S.rep.fame = 30; passSlots(C, S, 0);
  assert.ok(progressView(C, S).open.includes('fog')); S.rep.fame = 0; passSlots(C, S, 1); assert.ok(progressView(C, S).open.includes('fog'));
});
test('악명 쪽 의뢰는 악명으로 들어온다(부수기)', () => {
  const S = createProgress(C); S.tut = 1; S.rep.infamy = 15; passSlots(C, S, 0);
  assert.ok(S.req.incoming.some((x) => x.id === 'fog_granary')); assert.equal(C.PROG.REQUESTS.fog_granary.goal, 'raze'); assert.equal(C.PROG.REQUESTS.fog_granary.days, 1);
});
test('이동은 칸을 쓴다(지도 거리 / per_slot)', () => {
  const S = createProgress(C); S.tut = 1; passSlots(C, S, 0);
  const n = travelSlots(C, 'oak', 'reed'); assert.equal(n, Math.ceil(Math.hypot(12, 6) / 10));
  assert.equal(travel(C, S, 'reed'), n); assert.equal(S.at, 'reed'); assert.equal(S.clock.slot, n % 4);
  assert.equal(travel(C, S, 'frost'), -1, '열리지 않은 곳은 못 간다');
});
test('들어온 의뢰는 wait 날 동안만 기다리고, 날이 가면 사라진다', () => {
  const S = createProgress(C); S.tut = 1; passSlots(C, S, 0);
  const x = S.req.incoming.find((q) => q.id === 'reed_wolves'); assert.equal(x.until, 1 + 6 - 1);
  passSlots(C, S, 4 * 6); assert.equal(S.clock.day, 7); assert.ok(!S.req.incoming.some((q) => q.id === 'reed_wolves'), '7일째에는 사라짐');
  passSlots(C, S, 4); assert.ok(S.req.incoming.some((q) => q.id === 'reed_wolves'), '다시 들어오는 의뢰(repeat)는 다음 날 다시');
});
test('그 마을에 있어야 받는다, 의뢰 중에는 다른 곳으로 못 간다', () => {
  const S = createProgress(C); S.tut = 1; passSlots(C, S, 0);
  assert.equal(acceptRequest(C, S, 'reed_wolves', rnd()), false); travel(C, S, 'reed'); assert.ok(acceptRequest(C, S, 'reed_wolves', rnd()));
  assert.equal(S.req.active.deadline, S.req.active.start + 3); assert.equal(travel(C, S, 'oak'), -1);
});
test('결과마다 명성 · 신뢰도가 다르고, 버리면 떨어진다. 예산은 신뢰도의 식', () => {
  const S = createProgress(C); S.tut = 1; passSlots(C, S, 0); travel(C, S, 'reed');
  acceptRequest(C, S, 'reed_wolves', rnd()); assert.equal(S.villages.reed.budget, 20); finishRequest(C, S, 'held'); assert.equal(S.rep.fame, 6); assert.equal(S.villages.reed.trust, 6);
  passSlots(C, S, 0); acceptRequest(C, S, 'reed_wolves', rnd()); assert.equal(S.villages.reed.budget, 20 + 6 * 2); finishRequest(C, S, 'abandoned');
  assert.equal(S.rep.fame, 0); assert.equal(S.villages.reed.trust, 0); assert.equal(S.req.done.reed_wolves, 1, '버린 의뢰는 끝낸 수에 들지 않는다');
});
test('싸움의 일: 마법사 손으로 해친 것은 악명, 그 마을 신뢰도도 떨어진다', () => {
  const S = createProgress(C); S.villages.oak.trust = 20;
  worldEvent(C, S, 'house_burned', 2, 'oak', 'harm_house'); assert.equal(S.rep.infamy, 6); assert.equal(S.villages.oak.trust, 14);
});
test('데이터 오류는 「파일 · 항목 · 까닭」으로 멈춘다', () => {
  const D = clone(DATA); D.requests.requests[1].goal = 'escort'; assert.throws(() => build(D), /requests.requests\[1\]: 모르는 목표: escort/);
  const E = clone(DATA); E.places.places[1].open = 'fame >= x'; assert.throws(() => build(E), /모르는 값 x/);
  const F = clone(DATA); F.offers.offers[0].sell[0].key = 'nope'; assert.throws(() => build(F), /없는 gem: nope/);
  const G = clone(DATA); G.knowledge.sources[0].from = 'action:fly'; assert.throws(() => build(G), /없는 일: fly/);
});

const atReed = () => { const S = createProgress(C); S.tut = 1; passSlots(C, S, 0); travel(C, S, 'reed'); acceptRequest(C, S, 'reed_wolves', rnd()); return S; };
test('의뢰를 받으면 다음 날 아침부터, 하루마다 공격 칸 하나', () => {
  const S = atReed(), a = S.req.active; assert.equal(S.clock.slot, 0); assert.equal(a.attacks.length, 4);
  a.attacks.forEach((t, d) => assert.equal(Math.floor(t / 4), a.start - 1 + d));
});
test('일 넣기: 마법사 슬롯 · 마을 슬롯 · 둘 다 쓰는 일, 예산, 이 의뢰에서 열린 일만', () => {
  const S = atReed(), now = nowOf(C, S.clock);
  assert.deepEqual(assignAction(C, S, now, 'fortify', { gold: 0 }), { gold: 0 }); assert.equal(S.villages.reed.budget, 12);
  assert.deepEqual(assignAction(C, S, now, 'train_folk', { gold: 0 }), { why: 'busy' }, '마을 슬롯이 이미 찼다');
  assert.deepEqual(assignAction(C, S, now, 'scout', { gold: 0 }), { gold: 0 });
  assert.deepEqual(assignAction(C, S, now + 1, 'train_folk', { gold: 0 }), { gold: 0 }); assert.equal(S.villages.reed.budget, 7);
  assert.deepEqual(assignAction(C, S, now + 2, 'fortify', { gold: 0 }), { why: 'budget' });
  assert.deepEqual(assignAction(C, S, now + 2, 'watch', { gold: 0 }), { why: 'cond' }, '파수꾼은 신뢰도 10부터');
  const T = createProgress(C); acceptRequest(C, T, 'tut_oak', rnd()); assert.deepEqual(assignAction(C, T, nowOf(C, T.clock), 'scout', { gold: 0 }), { why: 'closed' });
  assert.deepEqual(assignAction(C, T, nowOf(C, T.clock), 'strike_root', { gold: 0 }), { why: 'closed' });
});
test('둘 다 쓰는 일은 한 번만 적용된다', () => {
  const S = atReed(), now = nowOf(C, S.clock); S.req.active.attacks = []; assignAction(C, S, now, 'train_folk', { gold: 0 }); startSlot(C, S, []); assert.equal(S.villages.reed.grown.folk, 1);
});
test('칸 시작: 마을 일은 마을을 키우고, 마법사 일은 효과로 돌려준다. 탐색을 하면 공격 시각을 안다', () => {
  const S = atReed(), now = nowOf(C, S.clock); S.req.active.attacks = [now + 3, now + 7, now + 11, now + 15];
  assignAction(C, S, now, 'fortify', { gold: 0 }); assignAction(C, S, now, 'scout', { gold: 0 });
  assert.equal(progressView(C, S).attacks, null, '모르는 의뢰(tell 0)');
  const r = startSlot(C, S, []); assert.equal(S.villages.reed.grown.wall, 1); assert.deepEqual(r.effects.map((e) => e.kind), ['scout']); assert.equal(r.attack, null);
  assert.deepEqual(progressView(C, S).attacks, [now + 3, now + 7, now + 11, now + 15]);
});
test('공격 칸: 마법사가 있으면 싸움, 마을 밖이고 소식이 없으면 마을 혼자 싸움', () => {
  const S = atReed(), now = nowOf(C, S.clock); S.req.active.attacks = [now, now + 1];
  assert.equal(startSlot(C, S, []).attack, 'wizard'); assert.equal(endSlot(C, S), null, '싸움이 끝나기 전에는 칸이 안 넘어간다');
  fightOutcome(C, S, 1, 0); assert.equal(endSlot(C, S), null); assert.equal(S.villages.reed.damage.folk, 1);
  assignAction(C, S, now + 1, 'scout', { gold: 0 }); const r = startSlot(C, S, []);
  assert.equal(r.attack, 'alone'); assert.ok(r.alone.attack > r.alone.defense); assert.equal(S.villages.reed.damage.folk, 1 + r.alone.lost);
});
test('파수꾼이 있으면 소식이 닿는다: 돌아가면 마법사가 싸우고 남은 마을 밖 일은 지워진다', () => {
  const S = atReed(), now = nowOf(C, S.clock); S.villages.reed.grown.watch = 1; S.req.active.attacks = [now];
  assignAction(C, S, now, 'strike_root', { gold: 0 }); const r = startSlot(C, S, []); assert.equal(r.attack, 'choice');
  assignAction(C, S, now + 2, 'scout', { gold: 0 });
  assert.deepEqual(chooseReturn(C, S, true), { attack: 'wizard' }); assert.equal(S.plan.cells[now + 1].wiz, null);
  assert.equal(S.plan.cells[now + 2].wiz.id, 'scout', '다음에 잡은 별개 일정은 남는다');
});
test('끝: 기한까지 버티면 survive 결과, 원흉을 없애면 root 결과, 마을 사람이 다 쓰러지면 실패', () => {
  const S = atReed(); S.req.active.attacks = []; let r = null; for (let i = 0; i < 16 && !r; i++) { startSlot(C, S, []); r = endSlot(C, S); }
  assert.deepEqual(r, { result: 'held', gold: 60 }); assert.equal(S.req.active, null); assert.deepEqual(S.villages.reed.damage, {}, '피해 A: 의뢰가 끝나면 지운다');
  const T = atReed(); assert.deepEqual(reachEnd(C, T, 'root'), { result: 'full', gold: 60 });
  const U = atReed(); U.villages.reed.damage.folk = 6; assert.deepEqual(endSlot(C, U), { result: 'failed', gold: 0 });
});

test('계획 취소는 미실행 비용만 한 번 돌려준다. 공동 일과 연속 칸도 한 건이다', () => {
  const S = atReed(), i = nowOf(C, S.clock), v = S.villages.reed;
  const put = (at, id) => assignAction(C, S, at, id, { gold: 100 });
  put(i, 'fortify'); assert.equal(v.budget, 12);
  assert.equal(cancelAction(C, S, i, 'town'), 0); assert.equal(v.budget, 20);
  put(i, 'train_folk'); assert.equal(v.budget, 15);
  cancelAction(C, S, i, 'town'); assert.equal(cancelAction(C, S, i, 'wiz'), null);
  assert.equal(v.budget, 20);
  put(i, 'strike_root'); put(i + 2, 'strike_root');
  cancelAction(C, S, i + 1, 'wiz'); assert.equal(S.plan.cells[i].wiz, null);
  assert.equal(S.plan.cells[i + 2].wiz.id, 'strike_root');
  put(i, 'fortify'); passSlots(C, S, 3);
  assert.equal(cancelAction(C, S, i, 'town'), null); assert.equal(v.budget, 12);
  assert.equal(cancelAction(C, S, i + 3, 'wiz'), null);
  assert.equal(put(S.req.active.deadline * 4 - 1, 'strike_root').why, 'deadline');
});
test('마지막 날 저녁에 수락하면 다음 날 오전 시작. 거절된 요청은 시계를 바꾸지 않는다', () => {
  const S = createProgress(C); S.tut = 1; passSlots(C, S, 0); travel(C, S, 'reed'); passSlots(C, S, 20);
  assert.deepEqual(S.clock, { day: 6, slot: 2 });
  assert.ok(acceptRequest(C, S, 'reed_wolves', rnd()));
  assert.equal(S.req.active.start, 7); assert.deepEqual(S.clock, { day: 7, slot: 0 });
  passSlots(C, S, 1); assert.equal(acceptRequest(C, S, 'reed_wolves', rnd()), false);
  assert.equal(S.clock.slot, 1);
});
