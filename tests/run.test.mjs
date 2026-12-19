// 3-run 단위 시험: 로비(이동 · 의뢰 · 상점 마을 · 학교) · 의뢰 안(계획 · 칸 · 싸움 · 원흉) · 끝 · 영구 성장(PROGRESSION.md)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../engine/3-run/game.js';
import { DATA } from './rig.mjs';
import { driver, WAIT } from './drive.mjs';
import { accept, toFight, finish } from './quest.mjs';
const META = { gold: 300, unl: { zap: true }, load: { spells: { n: null, e: 'zap', s: null, w: 'fire' }, ally: null, equip: { n: null, e: null, s: null, w: 'oakstaff' } } };
const mk = (seed = 3, meta = META) => createGame(DATA, { seed, meta: JSON.parse(JSON.stringify(meta)) });
/** 튜토리얼을 끝낸 엔진 */
function afterTut(seed = 3) { const g = mk(seed); accept(g, 'tut_oak'); assert.equal(finish(g), 'win'); g.command({ cmd: 'to_map' }); return g; }

test('처음 판 밖 값: 장착은 data/meta.json의 start_load, 진행은 시작 마을 · 튜토리얼 의뢰', () => {
  const g = mk(1, {}); const m = g.full().meta;
  assert.deepEqual(m.load.spells, DATA.meta.start_load.spells); assert.deepEqual(m.equip, DATA.meta.start_equip); assert.equal(m.gold, 0);
  assert.equal(m.lobby.at, 'oak'); assert.deepEqual(m.lobby.here, ['tut_oak']);
  assert.equal(g.full().screen.name, 'map');
});
test('의뢰를 받으면 계획: 튜토리얼은 열린 일만 넣는다', () => {
  const g = mk(), G = g.state; accept(g, 'tut_oak');
  assert.equal(G.run.phase, 'plan'); assert.equal(g.full().screen.name, 'plan');
  g.command({ cmd: 'assign', at: 0, id: 'scout' }); assert.ok(g.takeEvents().some((e) => e.t === 'notice' && e.why === 'closed'));
  g.command({ cmd: 'assign', at: 0, id: 'fortify' }); g.command({ cmd: 'assign', at: 0, id: 'train_self' });
  const cell = G.meta.prog.plan.cells[0]; assert.equal(cell.town.id, 'fortify'); assert.equal(cell.wiz.id, 'train_self');
  g.command({ cmd: 'next_slot' }); assert.equal(G.meta.prog.villages.oak.grown.wall, 1);
  assert.equal(G.meta.mastery.fire, 1, '스스로 훈련: 장착한 마법의 숙련 +1'); assert.equal(G.board.levels.fire, 2);
});
test('공격 칸에 마을에 있으면 마법사가 싸운다: 첫 웨이브는 0.9초 뒤, 싸움이 끝나면 다음 칸', () => {
  const g = mk(), d = driver(g), G = g.state; accept(g, 'tut_oak');
  const at = G.meta.prog.req.active.attacks[0];
  assert.equal(toFight(g), 'fight'); assert.equal(G.world.kind, 'village'); assert.equal(G.run.wave, -1);
  assert.equal(G.meta.prog.clock.day * 4 - 4 + G.meta.prog.clock.slot, at, '싸움은 공격 칸에서');
  d.frames(60, { ...WAIT, wait: false }); assert.equal(G.run.wave, 0);
  g.command({ cmd: 'debug', op: 'night_end' }); assert.equal(G.run.phase, 'plan');
  assert.equal(G.meta.prog.clock.day * 4 - 4 + G.meta.prog.clock.slot, at + 1);
});
test('웨이브 사이에는 상점 없이 잠깐 쉬고 다음 웨이브', () => {
  const g = mk(5), d = driver(g), G = g.state; accept(g, 'tut_oak'); toFight(g); d.frames(60, { ...WAIT, wait: false });
  assert.ok(G.run.night.waves.length >= 2);
  g.command({ cmd: 'debug', op: 'kill_enemies' }); G.run.queue = []; d.frames(5); assert.equal(G.run.phase, 'fight');
  d.frames(70); assert.equal(G.run.wave, 1);
});
test('튜토리얼을 끝내면 마을 셋 · 상점 · 학교가 열리고, 보상은 판 밖에 남는다', () => {
  const g = mk(), G = g.state; accept(g, 'tut_oak'); assert.equal(finish(g), 'win');
  assert.equal(G.run.over.result, 'done'); assert.ok(G.meta.gold >= 300 + 30);
  assert.equal(G.meta.prog.tut, 1); for (const p of ['reed', 'bridge', 'mushroom', 'market', 'school']) assert.ok(G.meta.prog.places.open[p], p);
  assert.ok(g.takeSave());
});
test('판(룬 · 젬)은 계획 중 언제든 시간 없이 고치고, 팔 수는 없다', () => {
  const g = mk(), G = g.state; accept(g, 'tut_oak'); const now = { ...G.meta.prog.clock };
  g.command({ cmd: 'board_open' }); assert.equal(G.run.phase, 'shop'); assert.equal(G.run.shopKind, 'prep');
  g.command({ cmd: 'debug', op: 'place', type: 'gem', key: 'power', x: 0, y: 2 }); const uid = G.board.pieces[0].uid;
  g.command({ cmd: 'board_sell', uid }); assert.equal(G.board.pieces.length, 1, '팔리지 않는다');
  g.command({ cmd: 'shop_next' }); assert.equal(G.run.phase, 'plan'); assert.deepEqual(G.meta.prog.clock, now);
  g.command({ cmd: 'give_up' }); assert.equal(G.run.over.result, 'abandoned');
  assert.equal(G.meta.pieces.length, 1, '판의 조각은 영구로 남는다'); assert.equal(G.meta.pieces[0].x, 0);
  g.command({ cmd: 'to_map' }); accept(g, 'tut_oak'); assert.equal(G.board.pieces[0].key, 'power', '다음 의뢰에 같은 자리로');
});
test('상점 마을: 명성에 따라 사고, 산 것은 영구', () => {
  const g = afterTut(), G = g.state; g.command({ cmd: 'travel', to: 'market' }); assert.equal(G.meta.prog.at, 'market');
  g.command({ cmd: 'debug', op: 'gold', v: 500 });
  g.command({ cmd: 'debug', op: 'rep', fame: 0 }); const L = () => g.full().meta.lobby, i = (k) => L().offers.sell.findIndex((s) => s.key === k);
  assert.equal(L().offers.sell[i('stormglove')].ok, false, '명성 40 전에는 못 산다');
  g.command({ cmd: 'buy', i: i('power') }); g.command({ cmd: 'buy', i: i('zap') });
  assert.deepEqual(G.meta.pieces.map((p) => p.key), ['power']); assert.ok(G.meta.books.zap);
  g.command({ cmd: 'debug', op: 'rep', fame: 40 }); g.command({ cmd: 'buy', i: i('stormglove') }); assert.ok(G.meta.equip.includes('stormglove'));
});
test('학교: 배우면 마법이 열리고 숙련이 오르되 한계가 있고, 칸이 흐른다', () => {
  const g = afterTut(), G = g.state; g.command({ cmd: 'travel', to: 'school' }); g.command({ cmd: 'debug', op: 'gold', v: 999 }); g.command({ cmd: 'debug', op: 'rep', fame: 0 });
  const slot0 = G.meta.prog.clock.day * 4 + G.meta.prog.clock.slot, i = g.full().meta.lobby.offers.teach.findIndex((t) => t.spell === 'earth');
  assert.equal(g.full().meta.lobby.offers.teach[i].ok, false, '명성 10 전');
  g.command({ cmd: 'debug', op: 'rep', fame: 10 }); g.command({ cmd: 'learn', i });
  assert.ok(G.meta.unl.earth); assert.equal(G.meta.mastery.earth, 1); assert.equal(G.meta.prog.clock.day * 4 + G.meta.prog.clock.slot, slot0 + 2);
  for (let k = 0; k < 6; k++) g.command({ cmd: 'learn', i }); assert.equal(G.meta.mastery.earth, 4, '학교의 한계(cap)');
});
test('원흉 치기: 굴을 무너뜨리면 의뢰가 끝난다(full)', () => {
  const g = afterTut(5), G = g.state; g.command({ cmd: 'travel', to: 'reed' }); accept(g, 'reed_wolves');
  g.command({ cmd: 'assign', at: G.meta.prog.clock.day * 4 - 4, id: 'strike_root' });
  g.command({ cmd: 'next_slot' }); assert.equal(G.run.phase, 'fight'); assert.equal(G.world.kind, 'den');
  g.command({ cmd: 'debug', op: 'kill_enemies' }); driver(g).frames(5);
  assert.equal(G.run.phase, 'win'); assert.equal(G.run.over.result, 'full'); assert.ok(G.meta.prog.rep.fame >= 12);
});
test('마법사가 쓰러지면 의뢰 실패', () => {
  const g = mk(5), d = driver(g), G = g.state; accept(g, 'tut_oak'); toFight(g); d.frames(60, { ...WAIT, wait: false });
  G.player.hp = 0; G.wizDown = 0.05; d.frames(10);
  assert.equal(G.run.phase, 'lose'); assert.equal(G.run.over.result, 'failed'); assert.equal(G.meta.prog.req.active, null);
});
test('마법은 판 밖 해금으로 사지 않는다(마법서 · 배우기로만)', () => {
  const g = mk(1, { gold: 999 }); g.command({ cmd: 'meta_unlock', id: 'zap' }); assert.ok(!g.state.meta.unl.zap);
});
test('의뢰의 세기 · 기한이 싸움을 정한다: 날마다 웨이브가 늘고 마지막 날은 우두머리, 세기 3부터 멧돼지', () => {
  const g = mk(), C = g.state.C, Q = C.PROG.REQUESTS.bridge_wolves, M = { lv: Q.power, days: Q.days, boar: Q.power >= 3 }, N = C.CHAPTERS[0].night;
  const ws = Array.from({ length: Q.days }, (_, d) => N(M, d + 1, false));
  for (let d = 1; d < ws.length; d++) assert.ok(ws[d].waves.length >= ws[d - 1].waves.length);
  assert.ok(ws.at(-1).boss); assert.ok(!ws[0].boss);
  assert.ok(ws.some((w) => w.waves.some((x) => x.list.some(([t]) => t === 'boar'))), '멧돼지');
});
