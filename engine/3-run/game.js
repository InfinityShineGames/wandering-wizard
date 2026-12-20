// 단계 — 엔진의 입구. 지금 어느 화면 단계인가(메인 · 밤 · 웨이브 상점 · 결과 · 훈련 · 장비 · 끝)와 단계 사이 옮김,
// 뷰가 보내는 command(메뉴) · control(싸움 중 조작 상태)을 받고, full · changed · tick 메시지를 만든다(docs/ARCHITECTURE.md 4절).
// 엔진은 OS 시계 · 난수 · 파일 · DOM을 쓰지 않는다. 시간은 host가 미는 틱(1/60초)과 현실 시간 dt로만 들어온다.
import { Rand } from '../0-base/rand.js';
import { DT } from '../0-base/clock.js';
import { round } from '../0-base/math.js';
import { createEvents, emit, setTick, take } from '../0-base/events.js';
import { createGrid, takeCells, houseOf, dmgCol } from '../1-world/grid.js';
import { createActors, resetIntent, separate, integrate, sweepDead, collide } from '../1-world/actors.js';
import { createPath, buildFlee } from '../1-world/path.js';
import { createMissiles, stepBalls, stepArrows } from '../1-world/missiles.js';
import { build, ENGINE_ONLY } from '../2-rules/content.js';
import { foe, hostile, spawnUnit } from '../2-rules/units.js';
import { hurt } from '../2-rules/hit.js';
import { stepStatus } from '../2-rules/status.js';
import { createRelics } from '../2-rules/relics.js';
import { createScore, setPurse } from '../2-rules/score.js';
import { applyWeave } from './weave.js';
import { createWiz, regen, impact, syncBoard } from '../2-rules/spells.js';
import { stepAI, arrowHit } from '../2-rules/ai.js';
import { createControl, control as controlStep, stepPlayer, timeScale } from '../2-rules/control.js';
import { boardView, handToBag, holdNew, place, MOD0 } from '../2-rules/board.js';
import { normalizeMeta, metaView, buyUpgrade, unlock, cycleLoadSpell, cycleLoadAlly, cycleLoadEquip } from './meta.js';
import { toMap } from './mission.js';
import { journeyCommand, busy } from './world.js';
import { advanceStory } from './story.js';
import { outing } from './outing.js';
import { retreat } from './encounter.js';
import { confirmDeployment, stepWave, nightEnd, newWorld, firstWave, nextWave, loseRun } from './night.js';
import { ensureProgress, lobbyView, toggleRelic, travelCmd, acceptCmd, buyCmd, learnCmd, assignCmd, unassignCmd, boardOpen, nextSlot, chooseCmd, abandonCmd } from './quest.js';
import { progressView, refresh } from './progress.js';
import { blameBlock } from '../2-rules/blame.js';
import { previewVillage, snapshot, restore, summaryOf, validSave } from './save.js';
import { startOffense } from './day.js';
import { offerList, reroll, takeOffer, boardPlace, boardRotate, boardLift, boardSell, shopNext } from './shop.js';

/** data: data/*.json(파일 이름 → JSON), opts: {seed, meta(저장된 판 밖 값), run(저장된 판 — docs/SAVE.md)} */
export function createGame(data, opts = {}) {
  return makeApi(initialState(data, build(data), opts));
}

function initialState(data, C, opts) {
  const G = {
    C, data, seed: opts.seed, rand: new Rand(opts.seed ?? 1), E: createEvents(), grid: createGrid(C.WORLD.materials), A: createActors(), M: createMissiles(), path: createPath(),
    player: null, ctl: createControl(), meta: normalizeMeta(C, opts.meta), run: null, inRun: false, board: null, relics: createRelics(), score: createScore(),
    wiz: createWiz(C.START), later: [], unit: { wizMaxHp: C.START.maxHp, townMul: C.START.townMul, enemyHpMul: 1, lv: 1 }, world: { kind: 'none', seq: 0 }, // 판 밖: 강화 0의 값, 배율 1, 단계 1(틀)
    dirty: { world: true, screen: true, board: true, meta: true }, timers: [], userPause: false, wizDown: 0, saveDirty: false, tick: 0, departing: null,
    // 판 안 저장: runDirty(저장 자리를 지남) → 그 걸음 끝에 saved(마지막 저장)를 새로 찍고 savedOut('save' | 'clear')으로 진입점에 알린다
    runSerial: 0, runDirty: false, saved: validSave(opts.run) ? opts.run : null, savedOut: opts.run && !validSave(opts.run) ? 'clear' : null,
  };
  ensureProgress(G);
  advanceStory(G);
  return G;
}

function step(G, dt) {
  const R = G.C.RULES;
  regen(G, dt);
  resetIntent(G.A, dt);
  stepStatus(G, dt);
  stepPlayer(G, dt);
  G.path.fleeT -= dt;
  if (G.path.fleeT <= 0) { G.path.fleeT = R.ai.flee.every; if (G.A.list.some((e) => !e.dead && e.state === 'flee')) buildFlee(G.path, G.grid, G.A.list.filter((w) => hostile(G, { team: G.world.sides === 'raze' ? 'town' : 'ally' }, w) && !w.dead), R.ai.flee); }
  stepAI(G, dt);
  separate(G.A, G.player, R.wizard.push_give);
  integrate(G.A, G.grid, dt, R.actors);
  sweepDead(G.A, G.E, G.player, R.actors.vanish_after);
  stepBalls(G.M, G.grid, G.A, G.player, dt, R.missiles.ball, R.world.trees.height, (b, x, z, y, target) => impact(G, b, x, z, y, target));
  stepArrows(G.M, G.grid, G.A, dt, R.missiles.arrow, (e, a) => hostile(G, a.src, e), (a, e) => arrowHit(G, a, e));
  stepWave(G, dt);
}

const r3 = (v) => round(v, 3); // 틀: 메시지에 싣는 수의 소수 자리(메시지를 짧게)
function actorView(e, G) {
  const st = e.st || {};
  const o = { id: e.id, kind: e.kind, team: e.team, x: r3(e.x), z: r3(e.z), face: r3(e.face), mv: r3(e.mv), hp: r3(e.hp), maxhp: r3(e.maxhp), grow: r3(e.grow) };
  if (e.dead) { o.dead = 1; o.deadT = r3(e.deadT); }
  if (e.label) o.label = e.label;
  if (e.boss) o.boss = 1;
  if (st.burn > 0) o.burn = 1;
  if (e.slow > 0) o.slow = 1;
  if (e === G.player) { o.wiz = 1; if (e.dest) o.dest = [r3(e.dest.x), r3(e.dest.z)]; if (e.castT > 0) o.castT = r3(e.castT); }
  return o;
}
function hudView(G) {
  const run = G.run; if (!run) return null;
  let nv = 0, ne = 0; for (const e of G.A.list) if (!e.dead) { if (e.ai === 'villager') nv++; else if (foe(G, e)) ne++; } ne += run.queue.length;
  const p = G.player;
  return { hp: p ? r3(p.hp) : 0, maxhp: p ? r3(p.maxhp) : 1, mana: r3(G.wiz.mana), maxMana: G.wiz.maxMana, nv, ne, purse: G.score.purse, wave: run.wave, waves: run.night ? run.night.waves.length : 0,
    mode: run.mode, day: run.day, days: run.M.days, mi: run.mi, castSeq: G.wiz.castSeq };
}
function runView(G) {
  const run = G.run; if (!run) return null;
  return { mi: run.mi, day: run.day, days: run.M.days, mode: run.mode, wave: run.wave, relics: [...G.relics.list], ally: run.ally ? { ...run.ally } : null, purse: G.score.purse };
}
function screenView(G) {
  const run = G.run;
  if (!run) return { name: 'map', lobby: lobbyView(G) };
  const ph = run.phase;
  if (ph === 'fight' || ph === 'deploy') return { name: ph };
  if (ph === 'shop') return { name: 'shop', kind: run.shopKind, wave: run.wave + 1, day: run.day, purse: G.score.purse, rerollCost: run.rerollCost, freeLeft: run.freeLeft,
    offers: offerList(G).map((o) => (o.type === 'bagged' ? { type: 'bagged', uid: o.pc.uid } : { type: o.type, key: o.key, price: o.price, sold: !!o.sold })) };
  if (ph === 'plan' || ph === 'choice') return { name: ph, req: run.M, gold: G.meta.gold, prog: progressView(G.C, G.meta.prog, G.meta.relics || []) };
  if (ph === 'win' || ph === 'lose') return { name: 'over', ...run.over };
  return { name: ph };
}
function worldView(G) { const k = G.world.kind, v = { kind: k, seq: G.world.seq, houses: k === 'village' || k === 'raze' ? G.C.WORLD.houses : [] }; if (k === 'raze' && G.run) v.targets = [...(G.run.M.targets || [])]; return v; }

function makeApi(G) {
  const R = () => G.run;
  const inPhase = (ph) => G.run && G.run.phase === ph;
  const COMMANDS = {
    pause: (c) => { G.userPause = !!c.on; },
    new_game: (c) => {
      if (c.confirm !== true) return;
      const seq = G.world.seq;
      Object.assign(G, initialState(G.data, G.C, { seed: G.seed }));
      if (c.training === true) G.meta.lesson = { stage: 'tower' };
      G.world.seq = seq;
      G.savedOut = 'clear';
      G.saveDirty = true;
      newWorld(G, 'village');
    },
    weave: c => { G.dirty.meta=true; applyWeave(G,c); },
    inscribe: ({ circuit }) => {
      if (G.meta.lesson?.stage !== 'tower') return;
      const { spell, side, runes, rows } = G.data.spells.lesson;
      // 교재는 룬의 순서와 판의 모양만 지정한다. 고른 열을 따라 연결을 확인한다.
      const col = rows[0].indexOf(circuit?.sources);
      if (col < 0 || !G.C.SPELLS[spell]) return;
      const board = [...'............'], links = {};
      rows.forEach((row, i) => {
        const cell = row[col];
        board[cell.charCodeAt(0) - 97] = runes[i];
        links[cell] = rows[i + 1]?.[col] ?? '*';
      });
      if (circuit.sources !== rows[0][col] || circuit.board !== board.join('') || !circuit.links ||
          Object.keys(circuit).length !== 3 || Object.keys(circuit.links).length !== rows.length ||
          Object.entries(links).some(([k,v]) => circuit.links[k] !== v)) return;
      G.meta.lesson = { stage: 'learned', circuit: {board:circuit.board, sources:circuit.sources, links} };
      G.meta.books[spell] = true;
      G.meta.unl[spell] = true;
      G.meta.weave = {board:circuit.board,routes:{[spell]:{sources:circuit.sources,links}}};
      for (const s of Object.keys(G.meta.load.spells)) G.meta.load.spells[s] = s===side?spell:null;
      G.saveDirty = G.dirty.meta = true;
    },
    visit: () => {
      if (G.run || G.world.kind !== 'none') return;
      previewVillage(G);
      newWorld(G, 'village');
    },
    roam: c => journeyCommand(G,c),
    outing: c => outing(G,c),
    retreat: () => retreat(G),
    travel: (c) => travelCmd(G, c.to, c.stop),
    toggle_relic: (c) => toggleRelic(G, c.key),
    accept: (c) => acceptCmd(G, c.id),
    buy: (c) => buyCmd(G, c.i),
    learn: (c) => learnCmd(G, c.i),
    assign: (c) => assignCmd(G, c.at, c.id),
    unassign: (c) => unassignCmd(G, c.at, c.who),
    board_open: () => boardOpen(G),
    next_slot: c => nextSlot(G,c),
    deploy: c => confirmDeployment(G,c.moves,c.orders),
    choose: (c) => chooseCmd(G, c.back, c.prepare === true),
    give_up: () => G.meta.prog.roam?.battle ? retreat(G) : abandonCmd(G),
    to_map: () => { toMap(G); },
    meta_upgrade: (c) => { if (buyUpgrade(G.C, G.meta, c.id)) { G.saveDirty = true; emit(G.E, 'meta_bought', { id: c.id }); } G.dirty.meta = true; },
    meta_unlock: (c) => { if (unlock(G.C, G.meta, c.id)) { G.saveDirty = true; emit(G.E, 'meta_bought', { id: c.id }); } G.dirty.meta = true; },
    load_spell: (c) => { cycleLoadSpell(G.C, G.meta, c.side); G.saveDirty = true; G.dirty.meta = true; },
    load_ally: () => { cycleLoadAlly(G.C, G.meta); G.saveDirty = true; G.dirty.meta = true; },
    load_equip: (c) => { cycleLoadEquip(G.C, G.meta, c.side); G.saveDirty = true; G.dirty.meta = true; },
    reroll: () => { if (inPhase('shop')) reroll(G); },
    offer: (c) => { if (inPhase('shop')) takeOffer(G, c.i); },
    board_place: (c) => { if (inPhase('shop')) boardPlace(G, c.x, c.y); },
    board_rotate: (c) => { if (inPhase('shop')) boardRotate(G, c.uid); },
    board_lift: (c) => { if (inPhase('shop')) boardLift(G, c.uid); },
    board_sell: (c) => { if (inPhase('shop')) boardSell(G, c.uid); },
    shop_next: () => { if (inPhase('shop')) shopNext(G); },
    resume: () => { if (!G.run && G.saved) restore(G, G.saved.state); },
    abandon: () => { if (!G.run && G.saved) { restore(G, G.saved.state); if (G.meta.prog.roam?.battle) retreat(G); else { abandonCmd(G); toMap(G); } } },
    debug: (c) => debug(G, c),
  };
  return {
    /** 메뉴 명령 하나 */
    command(c) {
      const f = COMMANDS[c && c.cmd]; if (!f) return false;
      if (G.meta.lesson?.stage === 'tower' && !['new_game', 'pause', 'visit', 'inscribe'].includes(c.cmd)) return true;
      if (G.meta.weave && ['load_spell','load_equip','board_open','board_place','board_lift','board_sell','board_rotate'].includes(c.cmd)) return true;
      if (G.meta.prog.roam && (c.cmd==='accept' || (busy(G.meta.prog) && ['travel','learn','buy'].includes(c.cmd)))) return true;
      f(c);
      if (c.cmd==='roam' || c.cmd==='outing') G.saveDirty = G.dirty.meta = G.dirty.screen = true;
      if (G.run && c.cmd !== 'visit' && c.cmd !== 'pause' && c.cmd !== 'resume') G.runDirty = true; // 싸움 밖 명령은 모두 저장 자리(사기 · 팔기 · 고르기는 되돌릴 수 없게)
      saveIfDirty(G); return true;
    },
    /** 싸움 중 현실 시간 dt마다 조작 상태를 적용한다(running일 때만 부른다) */
    control(ctl, dt) { if (G.run && G.player) controlStep(G, ctl, dt); },
    /** 현실 시간 dt마다(멈춰도) — 늦게 일어날 일(첫 웨이브 · 쓰러진 뒤 끝) */
    realTime(dt) {
      for (let i = G.timers.length - 1; i >= 0; i--) { const t = G.timers[i]; t.t -= dt; if (t.t <= 0) { G.timers.splice(i, 1); TIMERS[t.kind](G, t); } }
      if (G.wizDown > 0) { G.wizDown -= dt; if (G.wizDown <= 0) { G.wizDown = 0; loseRun(G); } }
      saveIfDirty(G);
    },
    /** 세계가 흐르는가(싸움 중이고 멈춤 창이 없음) */
    running() { return !!(G.run && G.run.phase === 'fight' && !G.userPause); },
    timeScale() { return timeScale(G.ctl); },
    /** 틱 하나(게임 시간 1/60초) */
    tick() { G.tick++; setTick(G.E, G.tick); step(G, DT); saveIfDirty(G); },
    full() {
      const cells = takeCells(G.grid); G.grid.all = false;
      G.dirty = { world: false, screen: false, board: false, meta: false };
      return { t: 'full', tick: G.tick, content: viewContent(G.data), meta: metaMsg(G), world: { ...worldView(G), cells: cellsAll(G) }, board: G.board ? boardView(G.C, G.board) : null,
        screen: screenView(G), run: runView(G), ...snap(G) };
    },
    /** 바뀐 것만(없으면 null) */
    changed() {
      const D = G.dirty, out = { t: 'changed' }; let any = false;
      if (D.world) { out.world = worldView(G); any = true; }
      if (G.grid.all || G.grid.changed.size) { const c = takeCells(G.grid); out.cells = c.cells; out.cellsAll = c.all; any = true; }
      if (D.board) { out.board = G.board ? boardView(G.C, G.board) : null; any = true; }
      if (D.screen || D.board) { out.screen = screenView(G); out.run = runView(G); any = true; }
      if (D.meta) { out.meta = metaMsg(G); any = true; }
      G.dirty = { world: false, screen: false, board: false, meta: false };
      return any ? out : null;
    },
    tickMsg() { return { t: 'tick', tick: G.tick, ...snap(G), events: take(G.E) }; },
    hasEvents() { return G.E.list.length > 0; },
    takeEvents() { return take(G.E); },
    /** 판 안 저장: 저장 자리 뒤면 {save}, 판이 끝났으면 {clear: true}, 아니면 null */
    takeRunSave() { if (!G.savedOut) return null; const o = G.savedOut === 'save' ? { save: G.saved } : { clear: true }; G.savedOut = null; return o; },
    /** 저장할 판 밖 값(바뀌었을 때만, 아니면 null) */
    takeSave() { if (!G.saveDirty) return null; G.saveDirty = false; G.dirty.meta = true; return JSON.parse(JSON.stringify(G.meta)); },
    /** 시험 · 장면 도구용: 엔진 상태(읽기만) */
    state: G,
  };
}
/** 늦은 일(현실 시간): 종류 → 일 */
const TIMERS = { first_wave: firstWave, next_wave: nextWave };
/** 저장 자리를 지났으면 그 걸음 끝의 엔진 데이터를 마지막 저장으로 찍는다(판이 끝난 뒤는 찍지 않는다 — endRun이 지움) */
function saveIfDirty(G) {
  if (!G.runDirty) return; G.runDirty = false;
  if (G.run && G.run.phase !== 'win' && G.run.phase !== 'lose') { G.saved = snapshot(G); G.savedOut = 'save'; }
}
/** meta 메시지: 판 밖 요약, 로비(판 없음)에서 저장된 판이 있으면 그 요약(saved) */
function metaMsg(G) { const m = metaView(G.C, G.meta); m.lobby = lobbyView(G); if (!G.run && G.saved) m.saved = { ...G.saved.summary }; return m; }
/** full 메시지의 content: 읽은 데이터 그대로, 엔진만 읽는 파일(규칙 수치)은 뺀다 */
function viewContent(data) { return Object.fromEntries(Object.entries(data).filter(([f]) => !ENGINE_ONLY.includes(f))); }
function cellsAll(G) { G.grid.all = true; return takeCells(G.grid).cells; }
function snap(G) {
  const M = G.M, direct = M.balls.filter(b => b.P.direct).map(b => b.id);
  return { ...(direct.length && { direct }), ts: r3(timeScale(G.ctl)), actors: G.A.list.map((e) => actorView(e, G)), balls: M.balls.map((b) => [b.id, r3(b.x), r3(b.y), r3(b.z)]),
    arrows: M.arrows.map((a) => [a.id, r3(a.x), r3(a.y), r3(a.z), r3(a.ux), r3(a.uz)]), hud: hudView(G) };
}

/** 시험 · 장면용 명령(뷰의 메뉴에는 없다) */
function debug(G, c) {
  const run = G.run, killAll = () => { for (const e of G.A.list) if (foe(G, e)) e.dead = true; if (run) run.queue = []; };
  switch (c.op) {
    case 'shop': killAll(); if (c.purse != null) setPurse(G.score, c.purse); run.shopKind = 'prep'; run.freeLeft = -1; run.offers = c.offers ? c.offers.map((o) => ({ ...o })) : []; run.phase = 'shop'; G.dirty.screen = true; break;
    case 'gold': G.meta.gold = c.v; G.dirty.meta = true; G.dirty.screen = true; break;
    case 'rep': G.meta.prog.rep.fame = c.fame ?? G.meta.prog.rep.fame; G.meta.prog.rep.infamy = c.infamy ?? G.meta.prog.rep.infamy; refresh(G.C, G.meta.prog); G.dirty.meta = true; G.dirty.screen = true; break;
    case 'break_house': { const H = G.C.WORLD.houses[c.n]; for (let k = 0; k < G.grid.hgt.length; k++) if (houseOf(G.C.WORLD.houses, k) === c.n && G.grid.vtype[k] === H.mat && G.grid.hgt[k]) { dmgCol(G.grid, G.E, k, 99); if (c.blame) blameBlock(G, k, H.mat); } break; }
    case 'purse': setPurse(G.score, c.v); G.dirty.screen = true; break;
    // 틀: 시험 명령의 자리(마법사 옆 2 m, 0.6 m 간격, 1.5 m 앞) — 뷰의 메뉴에 없는 장면용 값
    case 'spawn_near': { const p = G.player; for (let i = 0; i < (c.n || 1); i++) { const a = spawnUnit(G, c.kind, p.x + 2 + i * 0.6, p.z + 1.5, null, true); if (c.hp) a.maxhp = a.hp = c.hp; } break; }
    case 'spawn': { const a = spawnUnit(G, c.kind, c.x, c.z, null, true); if (c.hp) a.maxhp = a.hp = c.hp; if (c.burn) a.st = { burn: c.burn, dps: c.dps || G.C.BURN.dps }; if (c.slow) a.slow = c.slow; if (c.collide) collide(G.grid, a); break; }
    case 'night_end': if (run.phase !== 'fight') break; killAll(); run.wave = (run.night?.waves.length || 0) - 1; nightEnd(G); break;
    case 'hand_to_bag': handToBag(G.board); G.dirty.board = true; break;
    case 'kill_enemies': for (const e of G.A.list) if (foe(G, e)) { e.grow = 1; hurt(G, e, 9999, G.player, 0, 0, { kind: 'fire' }); } break;
    case 'place': { const B = G.board, h = holdNew(B, c.type, c.key); h.lv = c.lv || 1; h.rot = c.rot || 0; if (!place(G.C, B, c.x, c.y)) { B.hand = null; emit(G.E, 'notice', { id: 'no_fit' }); } syncBoard(G); G.dirty.board = true; break; }
    case 'world': newWorld(G, c.kind); break;
    case 'offense': killAll(); startOffense(G); break;
    default: emit(G.E, 'notice', { id: 'debug_unknown', op: c.op });
  }
}
export { MOD0 };
