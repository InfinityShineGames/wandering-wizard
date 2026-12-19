// 진행(PROGRESSION.md) 단위 시험: 세계 시계 · 평판 · 장소 열림 · 의뢰 들어옴과 기한 · 받기 · 끝내기 · 마을 신뢰도와 예산
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from '../engine/2-rules/content.js';
import { createProgress, travel, acceptRequest, finishRequest, passSlots, worldEvent, progressView } from '../engine/3-run/progress.js';
import { advance, createClock } from '../engine/3-run/worldclock.js';
import { travelSlots } from '../engine/3-run/places.js';
import { DATA } from './rig.mjs';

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
  const S = createProgress(C); assert.ok(acceptRequest(C, S, 'tut_oak'));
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
  assert.equal(acceptRequest(C, S, 'reed_wolves'), false); travel(C, S, 'reed'); assert.ok(acceptRequest(C, S, 'reed_wolves'));
  assert.equal(S.req.active.deadline, S.req.active.start + 3); assert.equal(travel(C, S, 'oak'), -1);
});
test('결과마다 명성 · 신뢰도가 다르고, 버리면 떨어진다. 예산은 신뢰도의 식', () => {
  const S = createProgress(C); S.tut = 1; passSlots(C, S, 0); travel(C, S, 'reed');
  acceptRequest(C, S, 'reed_wolves'); assert.equal(S.villages.reed.budget, 20); finishRequest(C, S, 'held'); assert.equal(S.rep.fame, 6); assert.equal(S.villages.reed.trust, 6);
  passSlots(C, S, 0); acceptRequest(C, S, 'reed_wolves'); assert.equal(S.villages.reed.budget, 20 + 6 * 2); finishRequest(C, S, 'abandoned');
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
