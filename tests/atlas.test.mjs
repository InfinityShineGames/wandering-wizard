import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectPlaces, itinerary, atlas } from '../view/atlas.js';
import { DATA } from './rig.mjs';
import { build } from '../engine/2-rules/content.js';
import { createProgress, passSlots, progressView, travel, acceptRequest } from '../engine/3-run/progress.js';
import { Rand } from '../engine/0-base/rand.js';

const C = build(DATA), places = C.PROG.PLACES, points = projectPlaces(places);
const preview = (L, to) => itinerary(L, to, C.PROG.REQUESTS, C.PROG.SLOTS.length);

test('지도에서 현재 위치와 미개방 지역에는 이동 버튼이 없다', () => {
  const S = createProgress(C), L = progressView(C, S);
  assert.equal(preview(L, 'reed'), null);
  assert.equal(preview(L, L.at), null);
  assert.doesNotMatch(atlas(places, points, L), /data-go=/);
  S.tut = 1; passSlots(C, S, 0);
  const svg = atlas(places, points, progressView(C, S), 'reed');
  assert.match(svg, /data-go="reed"/);
  assert.doesNotMatch(svg, /data-go="(frost|oak|fog)"|NaN/);
});

test('모든 출발지·시간대에서 지도와 실제 도착 시각, 수락 후 시작 시각이 같다', () => {
  const state = createProgress(C);
  state.tut = 1; state.rep.fame = 99; passSlots(C, state, 0);
  const n = C.PROG.SLOTS.length;
  for (const from of progressView(C, state).open) {
    for (let slot = 0; slot < n; slot++) {
      const S = structuredClone(state); S.at = from; passSlots(C, S, slot);
      const L = progressView(C, S);
      for (const to of L.open.filter(id => id !== from)) {
        const r = preview(L, to), copy = structuredClone(S);
        assert.equal(travel(C, copy, to), r.cost);
        assert.equal((copy.clock.day - 1) * n + copy.clock.slot, r.arrival);
        if (r.offers.length) {
          assert.ok(acceptRequest(C, copy, r.offers[0].id, new Rand(1)));
          assert.equal((copy.clock.day - 1) * n + copy.clock.slot, r.start);
        }
      }
    }
  }
});

test('이동 도중 마감되는 의뢰는 시작할 수 있다고 안내하지 않는다', () => {
  const S = createProgress(C);
  S.tut = 1; passSlots(C, S, 0); passSlots(C, S, 23);
  const r = preview(progressView(C, S), 'reed');
  assert.equal(r.expired, true); assert.deepEqual(r.offers, []);
});
