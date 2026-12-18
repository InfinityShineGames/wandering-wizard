// 3-run 단위 시험: 의뢰 시작 · 밤의 웨이브 · 웨이브 상점 · 활동 · 오펜스 · 끝 · 판 밖
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../engine/3-run/game.js';
import { DATA } from './rig.mjs';
import { driver, WAIT } from './drive.mjs';
const META = { gold: 300, unl: { zap: true }, load: { spells: { n: null, e: 'zap', s: null, w: 'fire' }, ally: null, equip: { n: null, e: null, s: null, w: 'oakstaff' } } };
const mk = (seed = 3, meta = META) => createGame(DATA, { seed, meta: JSON.parse(JSON.stringify(meta)) });

test('처음 판 밖 값: 장착은 data/meta.json의 start_load', () => {
  const g = mk(1, {}); const m = g.full().meta;
  assert.deepEqual(m.load.spells, DATA.meta.start_load.spells); assert.deepEqual(m.equip, DATA.meta.start_equip); assert.equal(m.gold, 0);
});
test('의뢰 시작 → 첫날 밤, 0.9초 뒤 첫 웨이브(시간이 멈춰 있어도)', () => {
  const g = mk(), d = driver(g); g.command({ cmd: 'start', mission: 0 });
  const G = g.state; assert.equal(G.run.phase, 'fight'); assert.equal(G.run.wave, -1);
  d.frames(50, { ...WAIT, wait: false }); assert.equal(G.run.wave, -1); d.frames(10, { ...WAIT, wait: false }); assert.equal(G.run.wave, 0);
  assert.equal(G.tick, 0, '대기를 안 누르면 틱이 안 간다');
  assert.deepEqual(G.run.night.waves.map((w) => w.list), [[['wolf', 4]], [['wolf', 6]]]);
});
test('3일째 밤은 웨이브 3, 마지막 날은 우두머리', () => {
  const g = mk(); g.command({ cmd: 'start', mission: 1 }); const N = g.state.C.CHAPTERS[0].night, M = g.state.run.M;
  assert.equal(N(M, 3, false).waves.length, 3); assert.ok(N(M, 5, false).boss); assert.deepEqual(N(M, 5, false).waves.at(-1).list.at(-1), ['alpha', 1]);
});
test('웨이브를 막으면 상점: 같은 조각을 두 번 사면 합쳐진다', () => {
  const g = mk(), G = g.state; g.command({ cmd: 'start', mission: 0 });
  g.command({ cmd: 'debug', op: 'shop', purse: 50, offers: [{ type: 'gem', key: 'power', price: 4 }, { type: 'gem', key: 'power', price: 4 }] });
  assert.equal(G.run.phase, 'shop');
  g.command({ cmd: 'offer', i: 0 }); g.command({ cmd: 'board_place', x: 0, y: 2 });
  g.command({ cmd: 'offer', i: 1 });
  assert.equal(G.board.pieces[0].lv, 2); assert.equal(G.score.purse, 46, '50 + 웨이브 끝 4 - 4 - 4'); assert.ok(g.takeEvents().some((e) => e.t === 'merged'));
});
test('오펜스: 굴이 늑대를 내보내고, 다 쓰러뜨리면 이긴다', () => {
  const g = mk(5), G = g.state, d = driver(g); g.command({ cmd: 'start', mission: 0 });
  g.command({ cmd: 'debug', op: 'night_end' }); assert.equal(G.run.phase, 'dayend');
  g.command({ cmd: 'activity', id: 'offense' }); assert.equal(G.world.kind, 'den');
  const wolves = () => G.A.list.filter((e) => e.kind === 'wolf' && !e.dead).length; const w0 = wolves();
  d.frames(240); assert.ok(wolves() >= w0, `늑대 ${w0} → ${wolves()}`);
  g.command({ cmd: 'debug', op: 'kill_enemies' }); d.frames(5);
  assert.ok(['found', 'shop'].includes(G.run.phase)); assert.equal(G.run.weak, true); assert.equal(G.run.relicBonus, 1);
});
test('마지막 밤을 지키면 의뢰 완료: 보상과 끝낸 의뢰 수가 판 밖에 남는다', () => {
  const g = mk(), G = g.state; g.command({ cmd: 'start', mission: 0 }); g.command({ cmd: 'debug', op: 'final_night' });
  assert.equal(G.run.phase, 'win'); assert.equal(G.meta.done, 1); assert.equal(G.meta.gold, 300 + 60);
  assert.ok(g.takeSave());
});
