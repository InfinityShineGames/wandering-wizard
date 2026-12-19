// 밤 — 세계 짓기(마을 · 굴), 웨이브 · 출현 · 밤의 끝(이김 · 짐).
import { Rand } from '../0-base/rand.js';
import { emit } from '../0-base/events.js';
import { WM, clearGrid, buildWorld, solidAt, houseStanding } from '../1-world/grid.js';
import { clearActors, collide } from '../1-world/actors.js';
import { clearMissiles } from '../1-world/missiles.js';
import { spawnUnit, spawnAlly, isEnemy, PLAYER } from '../2-rules/units.js';
import { createBlame } from '../2-rules/blame.js';
import { fillMana } from '../2-rules/spells.js';
import { startWaveCount } from '../2-rules/score.js';
import { afterFight, failRequest, razeWon } from './quest.js';
import { endRun } from './mission.js';
import { roll } from '../2-rules/content.js';
import { offenseWon } from './day.js';

/** 새 세계: village(지키는 마을) | den(집 없는 숲에 늑대 굴) | raze(부수러 간 마을 — 마을 사람 · 경비가 마법사를 위협으로 본다). 마법사 체력은 런 동안 이어진다 */
export function newWorld(G, kind) {
  const run = G.run, C = G.C, R = G.rand, den = kind === 'den', raze = kind === 'raze';
  clearGrid(G.grid); clearActors(G.A); clearMissiles(G.M); G.player = null; G.blame = createBlame();
  const RN = C.RULES.night, RO = C.RULES.offense;
  buildWorld(G.grid, new Rand(C.RULES.world.seed), C.WORLD, C.RULES.world, !den);
  G.world = { kind, seq: (G.world ? G.world.seq : 0) + 1, sides: raze ? 'raze' : 'wild' };
  const at = den || raze ? RO.player : RN.player, p = spawnUnit(G, PLAYER, at[0], at[1], null, true); G.player = p;
  p.maxhp = Math.round(p.maxhp * (run.hpK || 1)); p.hp = Math.min(run.hp ?? p.maxhp, p.maxhp);
  if (den) {
    const O = C.OFFENSE, GD = RO.guards, d = spawnUnit(G, O.lair, RO.lair[0], RO.lair[1], null, true); d.spT = RO.lair_first;
    for (let k = 0; k < O.guard_count; k++) { const w = spawnUnit(G, O.guards, GD.at[0] + R.next() * GD.span[0], GD.at[1] + R.next() * GD.span[1]); collide(G.grid, w); }
  } else {
    // 틀: 빈 자리를 400번까지 찾아본다
    const side = raze ? 'town' : undefined;
    let c = 0; for (let t = 0; t < 400 && c < run.villagers; t++) { const x = roll(R, RN.villagers), z = roll(R, RN.villagers); if (solidAt(G.grid, x, z)) continue; const e = spawnUnit(G, C.TOWNSFOLK, x, z, null, true, side); collide(G.grid, e); c++; }
    if (raze && run.M.targets && run.M.targets.length) { // 경비(기사) · 궁수가 목표물 둘레에 선다(틀: 집 가운데에서 문 쪽 2 m 안팎, 400번까지)
      const Z = C.PROG.RAZE, env = { power: run.M.lv }, H = C.WORLD.houses[run.M.targets[0]], hx = H.x + H.w / 2, hz = H.y + H.h / 2;
      const want = [...Array(Math.max(0, Math.floor(Z.guards(env)))).fill('knight'), ...Array(Math.max(0, Math.floor(Z.archers(env)))).fill('archer')];
      for (let t = 0, n = 0; t < 400 && n < want.length; t++) { const x = hx + (R.next() - 0.5) * (H.w + 4), z = hz + (R.next() - 0.5) * (H.h + 4); if (solidAt(G.grid, x, z)) continue; const e = spawnUnit(G, want[n], x, z, null, true, 'town'); collide(G.grid, e); n++; }
    }
  }
  if (run.ally) { const a = spawnAlly(G, run.ally.kind), k = 1 + C.RULES.units.ally_step_pct / 100 * (run.ally.lv - 1); a.maxhp *= k; a.hp = a.maxhp; a.atk *= k; }
  G.dirty.world = true;
}
export function startNight(G) {
  const run = G.run;
  run.night = G.C.CHAPTERS[0].night(run.M, run.day, run.weak); run.nightSeq++; run.weak = false; run.mode = 'defense'; run.wave = -1; run.queue = []; G.unit.enemyHpMul = run.night.hpMul;
  newWorld(G, 'village'); fillMana(G); setPhase(G, 'fight');
  emit(G.E, 'notice', { id: 'night', day: run.day, boss: run.night.boss });
  G.timers.push({ t: G.C.RULES.night.first_wave, kind: 'first_wave', serial: run.serial, night: run.nightSeq });
}
export function startWave(G, i) {
  const run = G.run, R = G.rand; run.wave = i; setPhase(G, 'fight'); startWaveCount(G.score);
  const w = run.night.waves[i], q = []; for (const [type, cnt] of w.list) for (let k = 0; k < cnt; k++) q.push(type);
  for (let k = q.length - 1; k > 0; k--) { const j = R.next() * (k + 1) | 0; [q[k], q[j]] = [q[j], q[k]]; }
  run.queue = q.map((t) => [t, w.from]); run.spawnT = G.C.RULES.night.spawn_first;
  emit(G.E, 'notice', { id: 'wave', n: i + 1, from: w.from });
}
/** 가장자리 side에서 빈 자리(틀: 60번까지 찾고, 없으면 북쪽 가운데) */
function edgeSpot(G, side) { const R = G.rand, E = G.C.RULES.night.edge; for (let t = 0; t < 60; t++) { const u = E.along + R.next() * (WM - 2 * E.along), v = roll(R, E.in), [x, z] = side === 'n' ? [u, v] : side === 's' ? [u, WM - v] : side === 'w' ? [v, u] : [WM - v, u]; if (!solidAt(G.grid, x, z)) return [x, z]; } return [WM / 2, 1]; }
/** 틱마다: 출현 · 웨이브 끝 · 밤 끝 · 마을이 다 쓰러짐 */
export function stepWave(G, dt) {
  const run = G.run; if (!run || run.phase !== 'fight') return;
  const anyEnemy = () => G.A.list.some((e) => !e.dead && isEnemy(e));
  if (run.mode === 'offense') { if (!anyEnemy()) offenseWon(G); return; }
  if (run.mode === 'raze') { if (targetsLeft(G) === 0) razeWon(G); return; }
  if (run.wave < 0) return;
  if (run.queue.length) {
    run.spawnT -= dt;
    if (run.spawnT <= 0) { run.spawnT = roll(G.rand, G.C.RULES.night.spawn_every); const [type, side] = run.queue.shift(), [x, z] = edgeSpot(G, side), e = spawnUnit(G, type, x, z); collide(G.grid, e); if (e.boss) emit(G.E, 'notice', { id: 'boss', kind: type }); }
  } else if (!anyEnemy()) { if (run.wave + 1 >= run.night.waves.length) nightEnd(G); else if (!run.nextWaveT) { run.nextWaveT = 1; G.timers.push({ t: G.C.RULES.night.first_wave, kind: 'next_wave', serial: run.serial, night: run.nightSeq, wave: run.wave }); } return; }
  if (!G.A.list.some((e) => !e.dead && e.ai === 'villager')) loseRun(G);
}
/** 부수기: 아직 서 있는 목표물 집 수(벽 블록이 progress.raze.broken 몫 넘게 부서지면 부서진 것) */
export function targetsLeft(G) {
  const C = G.C; let n = 0;
  for (const t of G.run.M.targets) { const s = houseStanding(G.grid, C.WORLD.houses[t], C.RULES.world); if (s.now > s.full * (1 - C.PROG.RAZE.broken)) n++; }
  return n;
}
/** 부수기 싸움을 시작한다 */
export function startRaze(G) {
  const run = G.run; run.mode = 'raze'; run.wave = -1; run.queue = []; G.unit.enemyHpMul = 1;
  newWorld(G, 'raze'); fillMana(G); setPhase(G, 'fight'); emit(G.E, 'notice', { id: 'raze' });
}
/** 싸움을 지켜냄 → 의뢰의 다음 칸(quest.afterFight) */
export function nightEnd(G) { const run = G.run; run.hp = G.player.hp; run.nextWaveT = 0; afterFight(G); }
/** 싸움에서 짐(마법사가 쓰러짐 · 마을 사람이 다 쓰러짐) → 의뢰 실패 */
export function loseRun(G) { const gold = failRequest(G); endRun(G, false, { result: 'failed', gold }); }
/** 늦은 일 「다음 웨이브」(웨이브 상점이 없어진 자리 — 웨이브 사이 잠깐 쉰다) */
export function nextWave(G, t) { const run = G.run; if (run && run.serial === t.serial && run.nightSeq === t.night && run.wave === t.wave && run.phase === 'fight') { run.nextWaveT = 0; startWave(G, t.wave + 1); } }
/** 화면 단계를 바꾼다. 싸움으로 들어올 때만 멈춤 창 상태를 푼다(이미 싸우는 중이면 그대로 — 하는 법 창을 연 채 첫 웨이브가 열려도 멈춰 있게) */
export function setPhase(G, ph) { if (ph === 'fight' && G.run.phase !== 'fight') G.userPause = false; G.run.phase = ph; G.dirty.screen = true; G.runDirty = true; }
/** 늦은 일 「첫 웨이브」: 같은 판 · 같은 밤 계획이고 아직 웨이브 전이면(데이터 꼴 — 판 안 저장에 담긴다) */
export function firstWave(G, t) { const run = G.run; if (run && run.serial === t.serial && run.nightSeq === t.night && run.mode === 'defense' && run.wave < 0) startWave(G, 0); }
