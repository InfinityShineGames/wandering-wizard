// 판 안 저장 시험(docs/SAVE.md 6절): 저장 자리에서 저장 → 같은 조작으로 계속한 메시지 A / 새 엔진에 저장을 넣고 이어한 뒤 계속한 메시지 B → A와 B가 같다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../engine/3-run/game.js';
import { snapshot } from '../engine/3-run/save.js';
import { useSlot } from '../engine/2-rules/spells.js';
import { DATA } from './rig.mjs';
import { driver, WAIT } from './drive.mjs';
import { accept, toFight, finish } from './quest.mjs';
const META = { gold: 300, unl: { zap: true }, load: { spells: { n: null, e: 'zap', s: null, w: 'fire' }, ally: null, equip: { n: null, e: null, s: null, w: 'oakstaff' } } };
const clone = (v) => JSON.parse(JSON.stringify(v));
const mk = (seed = 3, meta = META, run) => createGame(DATA, { seed, meta: clone(meta), run });
const FLOW = { ...WAIT, wait: true };

/** g에서 script(단계 목록)를 돌리며 나온 메시지를 모은다. 단계: ['f', n, ctl] 프레임 n개 · ['c', 명령] */
function play(g, script) {
  const d = driver(g), out = [];
  const grab = () => { const ch = g.changed(); if (ch) out.push(ch); out.push(g.tickMsg()); };
  for (const s of script) {
    if (s[0] === 'c') { g.command(s[1]); grab(); }
    else for (let i = 0; i < s[1]; i++) { d.frame(s[2] || FLOW); grab(); }
  }
  out.push(g.full()); return JSON.parse(JSON.stringify(out));
}
/** 처음 다른 자리(키 경로와 두 값) — 큰 메시지 전체의 차이를 찍지 않게 */
function firstDiff(a, b, path = '') {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = firstDiff(a[k], b[k], `${path}.${k}`); if (d) return d; } }
  return `${path}: ${JSON.stringify(a)?.slice(0, 200)} / 이어한 판: ${JSON.stringify(b)?.slice(0, 200)}`;
}
/** 저장 save를 새 엔진에 넣어 이어한다 */
function resumed(save, meta) { const g = mk(99, meta, clone(save)); g.command({ cmd: 'resume' }); return g; }
/** 원래 엔진 g에서 저장을 꺼내고, 두 엔진을 같은 자리로 맞춘 뒤(full) script로 비교한다 */
function same(g, save, script, why) {
  const meta = clone(g.state.meta), h = resumed(save, meta);
  g.full(); h.full(); g.takeEvents(); h.takeEvents();
  const A = play(g, script), B = play(h, script);
  for (let i = 0; i < Math.max(A.length, B.length); i++) { const a = JSON.stringify(A[i]), b = JSON.stringify(B[i]); if (a !== b) assert.fail(`${why}: ${i}번째 메시지가 다름\n원래:   ${firstDiff(A[i], B[i])}`); }
}
const lastSave = (g) => { const o = g.takeRunSave(); assert.ok(o && o.save, '저장 자리 뒤에 저장이 나온다'); return o.save; };

const slotAt = (G) => G.meta.prog.clock.day * 4 - 4 + G.meta.prog.clock.slot;
test('싸움 시작에서 저장: 이어하면 첫 웨이브가 같은 때 열리고 같은 싸움이 된다', () => {
  const g = mk(); accept(g, 'tut_oak'); toFight(g); const s = lastSave(g);
  assert.equal(s.summary.phase, 'fight'); assert.equal(s.summary.wave, -1); assert.ok(s.state.prog.req.active, '의뢰의 진행이 저장에 있다');
  same(g, s, [['f', 70], ['f', 900]], '싸움 시작');
});
test('계획에서 일을 넣은 뒤 저장: 넣은 일 · 예산 · 세계 시계가 이어진다', () => {
  const g = mk(); accept(g, 'tut_oak'); g.command({ cmd: 'assign', at: slotAt(g.state), id: 'fortify' }); const s = lastSave(g);
  assert.equal(s.summary.phase, 'plan'); assert.equal(s.state.prog.plan.cells[slotAt(g.state)].town.id, 'fortify');
  same(g, s, [['c', { cmd: 'next_slot' }], ['c', { cmd: 'next_slot' }], ['c', { cmd: 'next_slot' }], ['c', { cmd: 'next_slot' }], ['f', 300]], '계획');
});
test('웨이브 시작에서 저장: 앞 웨이브의 흔적(개체 · 칸)이 그대로 이어진다', () => {
  const g = mk(5), d = driver(g); accept(g, 'tut_oak'); toFight(g); d.frames(700);
  g.command({ cmd: 'debug', op: 'kill_enemies' }); g.state.run.queue = []; g.takeRunSave();
  for (let i = 0; i < 200 && g.state.run.wave < 1; i++) d.frame(WAIT); const s = lastSave(g);
  assert.equal(s.summary.phase, 'fight'); assert.equal(s.summary.wave, 1, '웨이브 시작이 저장 자리');
  same(g, snapshot(g.state), [['f', 900]], '웨이브 시작'); // 웨이브는 늦은 일로 열려 같은 프레임에 틱이 이어지므로, 그 프레임 끝의 엔진 데이터로 비교
});
test('원흉 치기 시작에서 저장', () => {
  const g = mk(5); accept(g, 'tut_oak'); finish(g); g.command({ cmd: 'to_map' }); g.command({ cmd: 'travel', to: 'reed' }); accept(g, 'reed_wolves');
  g.command({ cmd: 'assign', at: slotAt(g.state), id: 'strike_root' }); g.command({ cmd: 'next_slot' }); const s = lastSave(g);
  assert.equal(s.summary.mode, 'offense');
  same(g, s, [['f', 600]], '원흉 치기 시작');
});
test('싸움 도중의 엔진 데이터 전부(날고 있는 화염구 · 늦은 일 · 쫓는 상대)도 되살아난다', () => {
  const g = mk(7), d = driver(g), G = g.state; accept(g, 'tut_oak'); toFight(g); d.frames(400);
  useSlot(G, { x: G.player.x + 6, z: G.player.z + 1, k: 0, wall: false }, true, G.board.order.indexOf('fire')); d.frames(2);
  assert.ok(G.M.balls.length > 0, '화염구가 날고 있다');
  assert.ok(G.A.list.some((e) => e.tgt), '쫓는 상대가 있다');
  same(g, snapshot(G), [['f', 600]], '싸움 도중');
});
test('의뢰가 끝나면 저장을 지운다', () => {
  const g = mk(); accept(g, 'tut_oak'); lastSave(g); finish(g);
  assert.deepEqual(g.takeRunSave(), { clear: true }); assert.equal(g.state.saved, null);
});
test('메인으로 가면 마지막 저장이 남고, 로비의 meta에 요약이 뜬다', () => {
  const g = mk(5), d = driver(g); accept(g, 'tut_oak'); toFight(g); const s = lastSave(g); d.frames(700);
  const mid = g.takeRunSave(); assert.ok(mid && mid.save && mid.save.summary.wave === 0, '싸움 중 저장 자리는 웨이브 시작');
  g.command({ cmd: 'to_map' }); const m = g.changed().meta;
  assert.deepEqual(m.saved, { mi: 'tut_oak', name: s.summary.name, day: s.summary.day, days: s.summary.days, mode: 'defense', phase: 'fight', wave: 0 }, '마지막 저장 자리는 첫 웨이브 시작');
});
test('포기: 이어하지 않고 의뢰를 버린다(이번 판 금화는 받고, 저장은 지움)', () => {
  const g = mk(5), d = driver(g); accept(g, 'tut_oak'); toFight(g); d.frames(400); g.command({ cmd: 'debug', op: 'kill_enemies' }); d.frames(5);
  g.command({ cmd: 'debug', op: 'night_end' }); g.takeRunSave(); const gold = g.state.score.gold; assert.ok(gold > 0, `이번 판 금화 ${gold}`);
  g.command({ cmd: 'to_map' }); const h = mk(1, g.state.meta, clone(g.state.saved)); const before = h.state.meta.gold;
  h.command({ cmd: 'abandon' }); assert.equal(h.state.run, null); assert.equal(h.state.meta.gold, before + gold); assert.deepEqual(h.takeRunSave(), { clear: true });
  assert.equal(h.state.meta.prog.req.active, null); assert.equal(h.full().meta.saved, undefined);
});
test('다른 엔진 · 다른 판의 저장은 없는 것으로 보고 지우게 한다', () => {
  const g = mk(); accept(g, 'tut_oak'); const s = lastSave(g);
  for (const bad of [{ ...s, v: 0 }, { ...s, engine: 'rust' }, { v: 1 }]) { const h = mk(1, META, clone(bad)); assert.equal(h.state.saved, null); assert.deepEqual(h.takeRunSave(), { clear: true }); }
});
