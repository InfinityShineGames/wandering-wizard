// 마법 — 시전(화염구 · 번개 · 서리 · 대지), 폭발 · 옮겨 가기 · 범위, 마나.
// 마법사의 마나 · 쿨타임 · 시전 중 상태(G.wiz)는 이 모듈의 함수로만 바꾼다.
// 수치는 data/rules.json의 spells(마법 종류마다) · wizard(마나 · 체력 회복) · missiles.ball(화염구의 날기).
// 사건: ball(화염구 날림) · explode · zap · frost · raise(돌 세움) · smash(벽 부숨) · earth(대지 한 번) · cast(마법을 씀 — 빌드 판 번쩍임) · notice(알림)
import { atDistance } from '../../shared/weave.js';
import { clamp } from '../0-base/math.js';
import { emit } from '../0-base/events.js';
import { C as CELL, G as N, WM, kOf, setCol, dmgCol, dmgTree } from '../1-world/grid.js';
import { alive, dist, occupied } from '../1-world/actors.js';
import { addBall } from '../1-world/missiles.js';
import { foe } from './units.js';
import { blameBlock } from './blame.js';
import { hurt } from './hit.js';
import { later, laterJob } from './status.js';
import { enc, dec } from '../0-base/save.js';
import { hasFlag, relicsRead } from './relics.js';
import { boardSync, spellP, spellCost } from './board.js';
import { addStone, resetStones } from './score.js';

/** 마법사 자원. stats: {maxMana, regen, power} (판 밖 강화로 정해짐) */
export function createWiz(stats) {
  return { mana: stats.maxMana, maxMana: stats.maxMana, baseMaxMana: stats.maxMana, regen: stats.regen, power: stats.power,
    castCd: 0, actionT: 0, lastHurt: Infinity /* 틀: 처음에는 맞은 적이 없다 */, castDone: false, castSeq: 0, pend: null, earthMode: null, earthLast: null, earthDone: new Set() };
}
/** 판을 다시 계산하고 최대 마나를 맞춘다(늘면 그만큼 채움) */
export function syncBoard(G) {
  const gl = boardSync(G.C, G.board), W = G.wiz, was = W.maxMana;
  W.maxMana = W.baseMaxMana + gl.maxManaAdd; if (W.maxMana > was) W.mana += W.maxMana - was; W.mana = Math.min(W.mana, W.maxMana);
}
export function addBaseMana(G, v) { G.wiz.baseMaxMana += v; syncBoard(G); }
export function fillMana(G) { G.wiz.mana = G.wiz.maxMana; }
/** 틱마다: 마나 회복 · 체력 회복(heal_after초 넘게 안 맞았으면). 판 밖이면 판 밖의 마법사 값(C.START) */
export function regen(G, dt) {
  const W = G.wiz, RW = G.C.RULES.wizard, S = G.C.START;
  W.mana = Math.min(G.inRun ? W.maxMana : S.maxMana, W.mana + RW.mana_per_s * dt * (G.inRun ? W.regen : S.regen)); W.lastHurt += dt;
  const p = G.player; if (alive(p) && W.lastHurt > RW.heal_after) p.hp = Math.min(p.maxhp, p.hp + RW.heal_per_s * dt);
}
function spend(G, c) { if (G.wiz.mana < c) { emit(G.E, 'notice', { id: 'no_mana' }); return false; } G.wiz.mana -= c; return true; }

function castBall(G, tx, tz, P) {
  const F = G.C.RULES.spells.fire, p = G.player, dx = tx - p.x, dz = tz - p.z, d = Math.max(F.min_d, Math.hypot(dx, dz)), ux = dx / d, uz = dz / d;
  const b = addBall(G.M, { x: p.x + ux * F.out, z: p.z + uz * F.out, y: G.C.RULES.missiles.ball.y0, ux, uz, len: Math.min(d, F.max_d), trav: 0, pace: P.pulse.p.v*2, wait: P.pulse.time / 60, P });
  emit(G.E, 'ball', { id: b.id });
}
export function impact(G, b, x, z, y, target) {
  if (b.P.pulse) {
    const out=atDistance(b.P.pulse.p,b.trav);
    b.P.direct=!out.hot;
    b.P.dmg=out.dmg*(b.P.dmg/b.P.pulse.dmg);
    b.P.r=out.r;
  }
  if (!b.P.direct) return explode(G, x, z, y, b.P);
  if (target) hurt(G, target, b.P.dmg, G.player, 0, 0, { kind: 'projectile', add: b.P.add });
}
/** 화염구가 터진다: 둘레를 다치게 하고(마법사는 fire.self 몫), 블록 · 나무를 부순다. y는 터진 높이(화염구의 높이) */
export function explode(G, x, z, y, P) {
  const F = G.C.RULES.spells.fire, RR = P.r, g = G.grid; let broke = false;
  emit(G.E, 'explode', { x, z, y, r: RR });
  for (const e of G.A.list) {
    if (e.dead) continue; const d = Math.hypot(e.x - x, e.z - z);
    // 틀: 0.01 m 안(한가운데)은 방향을 못 정해 난수 방향(-0.5 ~ 0.5)으로 민다
    if (d < RR + e.r) { const f = 1 - Math.min(1, d / RR) * F.falloff, ux = d > 0.01 ? (e.x - x) / d : G.rand.next() - 0.5, uz = d > 0.01 ? (e.z - z) / d : G.rand.next() - 0.5; hurt(G, e, P.dmg * f * (e === G.player ? F.self : 1), G.player, ux * F.push * f, uz * F.push * f, e === G.player ? null : { kind: P.echo ? 'echo' : 'fire', status: 'fire', add: P.add }); }
  }
  if (G.inRun && !P.echo) { resetStones(G.score); if (P.echoP > 0 && G.rand.next() < P.echoP) later(G, F.echo_t, 'echo', { x, z, y, P: { ...P, dmg: P.dmg * F.echo_k, echo: true } }); }
  const i0 = Math.floor((x - RR) / CELL), i1 = Math.floor((x + RR) / CELL), j0 = Math.floor((z - RR) / CELL), j1 = Math.floor((z + RR) / CELL);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue; const k = i + j * N; if (!g.blk[k]) continue;
    const qx = clamp(x, i * CELL, i * CELL + CELL), qz = clamp(z, j * CELL, j * CELL + CELL), d = Math.hypot(qx - x, qz - z); if (d >= RR) continue;
    if (g.tree[k] > 0) dmgTree(g, G.E, k, d < RR * F.tree_core ? F.tree_dmg[0] : F.tree_dmg[1]); else { const mat = g.vtype[k]; if (dmgCol(g, G.E, k, Math.round((1 - d / RR) * F.block_dmg))) blameBlock(G, k, mat); broke = true; }
  }
  if (broke) emit(G.E, 'crack', { x, z });
}
function castZap(G, x, z, P) {
  const Z = G.C.RULES.spells.zap, p = G.player; let pri = null, pd = Z.pick;
  for (const e of G.A.list) if (e !== p && !e.dead && e.grow >= 1) { const d = Math.hypot(e.x - x, e.z - z); if (d < pd) { pd = d; pri = e; } }
  if (pri) {
    const hits = [pri]; let lastE = pri;
    for (let k = 0; k < P.chain; k++) { let nx = null, nd = Z.hop; for (const w of G.A.list) if (foe(G, w) && !w.dead && !hits.includes(w)) { const d = dist(w, lastE); if (d < nd) { nd = d; nx = w; } } if (!nx) break; hits.push(nx); lastE = nx; }
    emit(G.E, 'zap', { x, z, from: [p.x, p.z], hits: hits.map((h) => [h.id, h.x, h.z]) });
    const noFall = hasFlag(G.C, G.relics, 'noFalloff');
    hits.forEach((h, i) => { const d = Math.max(0.01, dist(h, p)); hurt(G, h, P.dmg * (noFall ? 1 : Math.pow(Z.fall, i)), p, (h.x - p.x) / d * Z.push, (h.z - p.z) / d * Z.push, { kind: 'zap', add: P.add }); });
  } else {
    emit(G.E, 'zap', { x, z, from: [p.x, p.z], hits: [], h: G.grid.hgt[kOf(x, z)] });
    for (const e of G.A.list) if (!e.dead && Math.hypot(e.x - x, e.z - z) < Z.miss_r + e.r) hurt(G, e, e === p ? Z.miss_self : Z.miss_dmg, p, 0, 0, e === p ? null : { kind: 'zap' });
  }
}
function castFrost(G, x, z, P) {
  emit(G.E, 'frost', { x, z, r: P.r });
  for (const e of G.A.list) if (!e.dead && foe(G, e) && Math.hypot(e.x - x, e.z - z) < P.r + e.r) { hurt(G, e, P.dmg, G.player, 0, 0, { kind: 'frost', add: P.add }); if (alive(e)) e.slow = Math.max(e.slow, P.slow); }
}
/** 대지: 빈 땅이면 돌 기둥을 세우고, 벽이면 부순다. cost: { raise: 세우기(spells.earth.cost), brk: 부수기(rules.spells.earth.break_cost) } — 둘 다 흐름의 마나 줄임을 받는다. 1 했음 · 0 안 함 · -1 마나 모자람 */
function earthAt(G, x, z, P, mat, cost) {
  const EA = G.C.RULES.spells.earth, W = G.wiz, g = G.grid, k = kOf(x, z); if (x < 0 || z < 0 || x >= WM || z >= WM || W.earthDone.has(k)) return 0;
  if (W.earthMode === 'raise') {
    if (g.blk[k] || occupied(G.A, k)) return 0; if (W.mana < cost.raise) { emit(G.E, 'notice', { id: 'no_mana' }); return -1; }
    W.mana -= cost.raise; W.earthDone.add(k); setCol(g, k, mat, P.height, true); emit(G.E, 'raise', { k });
    if (G.inRun && relicsRead(G.C, G.relics, 'mason')) addStone(G.score);
    return 1;
  }
  let did = 0; W.earthDone.add(k); const Bk = P.breakR, i0 = Math.floor((x - Bk) / CELL), i1 = Math.floor((x + Bk) / CELL), j0 = Math.floor((z - Bk) / CELL), j1 = Math.floor((z + Bk) / CELL);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue; const n = i + j * N, qx = (i + 0.5) * CELL, qz = (j + 0.5) * CELL; if (Math.hypot(qx - x, qz - z) > Bk + EA.pad || !g.blk[n]) continue;
    if (W.mana < cost.brk) { emit(G.E, 'notice', { id: 'no_mana' }); return -1; }
    W.mana -= cost.brk; did = 1; if (g.tree[n] > 0) dmgTree(g, G.E, n, EA.tree); else { const mat = g.vtype[n]; if (dmgCol(g, G.E, n, EA.smash)) blameBlock(G, n, mat); emit(G.E, 'smash', { k: n }); }
  }
  return did;
}
/** 고른 마법(order의 armed번)을 가리킨 지점 p에 쓴다. first: 이번 누름의 첫 번 */
export function useSlot(G, p, first, armed) {
  const B = G.board, W = G.wiz, pl = G.player;
  if (!p || !alive(pl) || armed < 0 || !G.inRun || armed >= B.order.length) return;
  const id = B.order[armed], s = G.C.SPELLS[id], P = spellP(G.C, B, id), cost = spellCost(G.C, B, id), RS = G.C.RULES.spells;
  const d = Math.hypot(p.x - pl.x, p.z - pl.z);
  if (s.kind === 'earth') {
    if (first) { W.earthMode = p.wall ? 'break' : 'raise'; W.earthLast = null; W.earthDone.clear(); }
    if (d > RS.earth.reach) { if (first) emit(G.E, 'notice', { id: 'too_far' }); return; }
    // 틀: 끈 길을 0.2 m 간격으로 이어 칸을 고른다(이어 쌓기의 촘촘함)
    const ecost = { raise: cost, brk: spellCost(G.C, B, id, RS.earth.break_cost) };
    const from = W.earthLast || p, L = Math.hypot(p.x - from.x, p.z - from.z), n = Math.max(1, Math.ceil(L / 0.2)); let any = 0;
    for (let t = 1; t <= n; t++) { const r = earthAt(G, from.x + (p.x - from.x) * t / n, from.z + (p.z - from.z) * t / n, P, s.mat, ecost); if (r < 0) break; any |= r; }
    W.earthLast = { x: p.x, z: p.z };
    if (any) { W.castDone = true; W.castSeq++; W.actionT = Math.max(W.actionT, RS.earth.action); pl.castT = RS.earth.cast_t; emit(G.E, 'earth', { mode: W.earthMode }); }
    return;
  }
  if (W.castCd > 0) { if (first) W.pend = { ...p, armed }; return; }
  if (!P) return;
  if (P.pulse) {
    if (!spend(G, cost)) return; const n = P.split, F = RS.fire; // split: 나뉘는 수(0 · 1이면 나뉘지 않음)
    if (n > 1) { const a0 = Math.atan2(p.x - pl.x, p.z - pl.z), L = Math.max(F.split_min, d); for (let k = 0; k < n; k++) { const a = a0 + (k - (n - 1) / 2) * F.split_a; castBall(G, pl.x + Math.sin(a) * L, pl.z + Math.cos(a) * L, { ...P, dmg: P.dmg * F.split_k }); } }
    else castBall(G, p.x, p.z, P);
  } else {
    if (d > RS.reach) { if (first) emit(G.E, 'notice', { id: 'too_far' }); return; }
    if (!spend(G, cost)) return; if (s.kind === 'zap') castZap(G, p.x, p.z, P); else castFrost(G, p.x, p.z, P);
  }
  W.castCd = s.cd; W.actionT = RS.action; W.castDone = true; W.castSeq++; emit(G.E, 'cast', { spell: id }); pl.face = Math.atan2(p.x - pl.x, p.z - pl.z); pl.castT = RS.cast_t;
}
/** 누름이 끝났다(대지 이어 쌓기 끝) */
export function endPress(G) { G.wiz.earthMode = null; }
/** 메아리 폭발(늦은 일) */
laterJob('echo', (G, a) => explode(G, a.x, a.z, a.y, a.P));
/** 저장: 마법사 자원(마나 · 쿨타임 · 대기 중인 시전 · 대지 이어 쌓기) */
export const saveWiz = (W) => enc(W);
export const loadWiz = (s) => dec(s);
