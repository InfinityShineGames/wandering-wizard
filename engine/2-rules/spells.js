// 마법 — 시전(화염구 · 번개 · 서리 · 대지), 폭발 · 옮겨 가기 · 범위, 마나.
// 마법사의 마나 · 쿨타임 · 시전 중 상태(G.wiz)는 이 모듈의 함수로만 바꾼다.
// 사건: ball(화염구 날림) · explode · zap · frost · raise(돌 세움) · smash(벽 부숨) · earth(대지 한 번) · cast(마법을 씀 — 빌드 판 번쩍임) · notice(알림)
import { clamp } from '../0-base/math.js';
import { emit } from '../0-base/events.js';
import { C as CELL, G as N, WM, kOf, setCol, dmgCol, dmgTree } from '../1-world/grid.js';
import { alive, dist, occupied } from '../1-world/actors.js';
import { addBall } from '../1-world/missiles.js';
import { isEnemy } from './units.js';
import { hurt } from './hit.js';
import { later } from './status.js';
import { hasFlag, relicsRead } from './relics.js';
import { boardSync, spellP, spellCost } from './board.js';
import { addStone, resetStones } from './score.js';

/** 마법사 자원. stats: {maxMana, regen, power} (판 밖 강화로 정해짐) */
export function createWiz(stats) {
  return { mana: stats.maxMana, maxMana: stats.maxMana, baseMaxMana: stats.maxMana, regen: stats.regen, power: stats.power,
    castCd: 0, actionT: 0, lastHurt: 9, castDone: false, castSeq: 0, pend: null, earthMode: null, earthLast: null, earthDone: new Set() };
}
/** 판을 다시 계산하고 최대 마나를 맞춘다(늘면 그만큼 채움) */
export function syncBoard(G) {
  const gl = boardSync(G.C, G.board), W = G.wiz, was = W.maxMana;
  W.maxMana = W.baseMaxMana + gl.maxManaAdd; if (W.maxMana > was) W.mana += W.maxMana - was; W.mana = Math.min(W.mana, W.maxMana);
}
export function addBaseMana(G, v) { G.wiz.baseMaxMana += v; syncBoard(G); }
export function fillMana(G) { G.wiz.mana = G.wiz.maxMana; }
/** 틱마다: 마나 회복 · 체력 회복(4초 넘게 안 맞았으면) */
export function regen(G, dt) {
  const W = G.wiz; W.mana = Math.min(G.inRun ? W.maxMana : 100, W.mana + 13 * dt * (G.inRun ? W.regen : 1)); W.lastHurt += dt;
  const p = G.player; if (alive(p) && W.lastHurt > 4) p.hp = Math.min(p.maxhp, p.hp + 2 * dt);
}
function spend(G, c) { if (G.wiz.mana < c) { emit(G.E, 'notice', { id: 'no_mana' }); return false; } G.wiz.mana -= c; return true; }

function castFire(G, tx, tz, P) {
  const p = G.player, dx = tx - p.x, dz = tz - p.z, d = Math.max(0.5, Math.hypot(dx, dz)), ux = dx / d, uz = dz / d;
  const b = addBall(G.M, { x: p.x + ux * 0.35, z: p.z + uz * 0.35, y: 1.3, ux, uz, len: Math.min(d, 17), trav: 0, P });
  emit(G.E, 'ball', { id: b.id });
}
/** 화염구가 터진다: 둘레를 다치게 하고(마법사는 35%), 블록 · 나무를 부순다 */
export function explode(G, x, z, y, P) {
  const RR = P.r, g = G.grid; let broke = false;
  emit(G.E, 'explode', { x, z, y: y || 0.6, r: RR });
  for (const e of G.A.list) {
    if (e.dead) continue; const d = Math.hypot(e.x - x, e.z - z);
    if (d < RR + e.r) { const f = 1 - Math.min(1, d / RR) * 0.6, ux = d > 0.01 ? (e.x - x) / d : G.rand.next() - 0.5, uz = d > 0.01 ? (e.z - z) / d : G.rand.next() - 0.5; hurt(G, e, P.dmg * f * (e === G.player ? 0.35 : 1), G.player, ux * 6 * f, uz * 6 * f, e === G.player ? null : { kind: P.echo ? 'echo' : 'fire', status: 'fire', add: P.add }); }
  }
  if (G.inRun && !P.echo) { resetStones(G.score); if ((P.echoP || 0) > 0 && G.rand.next() < P.echoP) later(G, 0.3, () => explode(G, x, z, y, { ...P, dmg: P.dmg * 0.5, echo: true })); }
  const i0 = Math.floor((x - RR) / CELL), i1 = Math.floor((x + RR) / CELL), j0 = Math.floor((z - RR) / CELL), j1 = Math.floor((z + RR) / CELL);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue; const k = i + j * N; if (!g.blk[k]) continue;
    const qx = clamp(x, i * CELL, i * CELL + CELL), qz = clamp(z, j * CELL, j * CELL + CELL), d = Math.hypot(qx - x, qz - z); if (d >= RR) continue;
    if (g.tree[k] > 0) dmgTree(g, G.E, k, d < RR * 0.55 ? 2 : 1); else { dmgCol(g, G.E, k, Math.round((1 - d / RR) * 6.5)); broke = true; }
  }
  if (broke) emit(G.E, 'crack', { x, z });
}
function castZap(G, x, z, P) {
  const p = G.player; let pri = null, pd = 1.6;
  for (const e of G.A.list) if (e !== p && !e.dead && e.grow >= 1) { const d = Math.hypot(e.x - x, e.z - z); if (d < pd) { pd = d; pri = e; } }
  if (pri) {
    const hits = [pri]; let lastE = pri;
    for (let k = 0; k < P.chain; k++) { let nx = null, nd = 4.5; for (const w of G.A.list) if (isEnemy(w) && !w.dead && !hits.includes(w)) { const d = dist(w, lastE); if (d < nd) { nd = d; nx = w; } } if (!nx) break; hits.push(nx); lastE = nx; }
    emit(G.E, 'zap', { x, z, from: [p.x, p.z], hits: hits.map((h) => [h.id, h.x, h.z]) });
    const noFall = hasFlag(G.C, G.relics, 'noFalloff');
    hits.forEach((h, i) => { const d = Math.max(0.01, dist(h, p)); hurt(G, h, P.dmg * (noFall ? 1 : Math.pow(0.75, i)), p, (h.x - p.x) / d * 1.5, (h.z - p.z) / d * 1.5, { kind: 'zap', add: P.add }); });
  } else {
    emit(G.E, 'zap', { x, z, from: [p.x, p.z], hits: [], h: G.grid.hgt[kOf(x, z)] });
    for (const e of G.A.list) if (!e.dead && Math.hypot(e.x - x, e.z - z) < 0.8 + e.r) hurt(G, e, e === p ? 12 : 30, p, 0, 0, e === p ? null : { kind: 'zap' });
  }
}
function castFrost(G, x, z, P) {
  emit(G.E, 'frost', { x, z, r: P.r });
  for (const e of G.A.list) if (!e.dead && isEnemy(e) && Math.hypot(e.x - x, e.z - z) < P.r + e.r) { hurt(G, e, P.dmg, G.player, 0, 0, { kind: 'frost', add: P.add }); if (alive(e)) e.slow = Math.max(e.slow, P.slow); }
}
/** 대지: 빈 땅이면 돌 기둥을 세우고, 벽이면 부순다. 1 했음 · 0 안 함 · -1 마나 모자람 */
function earthAt(G, x, z, P, mat) {
  const W = G.wiz, g = G.grid, k = kOf(x, z); if (x < 0 || z < 0 || x >= WM || z >= WM || W.earthDone.has(k)) return 0;
  if (W.earthMode === 'raise') {
    if (g.blk[k] || occupied(G.A, k)) return 0; if (W.mana < 3) { emit(G.E, 'notice', { id: 'no_mana' }); return -1; }
    W.mana -= 3; W.earthDone.add(k); setCol(g, k, mat, P.height, true); emit(G.E, 'raise', { k });
    if (G.inRun && relicsRead(G.C, G.relics, 'mason')) addStone(G.score);
    return 1;
  }
  let did = 0; W.earthDone.add(k); const Bk = P.breakR, i0 = Math.floor((x - Bk) / CELL), i1 = Math.floor((x + Bk) / CELL), j0 = Math.floor((z - Bk) / CELL), j1 = Math.floor((z + Bk) / CELL);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (i < 0 || j < 0 || i >= N || j >= N) continue; const n = i + j * N, qx = (i + 0.5) * CELL, qz = (j + 0.5) * CELL; if (Math.hypot(qx - x, qz - z) > Bk + 0.05 || !g.blk[n]) continue;
    if (W.mana < 2) { emit(G.E, 'notice', { id: 'no_mana' }); return -1; }
    W.mana -= 2; did = 1; if (g.tree[n] > 0) dmgTree(g, G.E, n, 9); else { dmgCol(g, G.E, n, 99); emit(G.E, 'smash', { k: n }); }
  }
  return did;
}
/** 고른 마법(order의 armed번)을 가리킨 지점 p에 쓴다. first: 이번 누름의 첫 번 */
export function useSlot(G, p, first, armed) {
  const B = G.board, W = G.wiz, pl = G.player;
  if (!p || !alive(pl) || armed < 0 || !G.inRun || armed >= B.order.length) return;
  const id = B.order[armed], s = G.C.SPELLS[id], P = spellP(G.C, B, id), cost = spellCost(G.C, B, id);
  const d = Math.hypot(p.x - pl.x, p.z - pl.z);
  if (s.kind === 'earth') {
    if (first) { W.earthMode = p.wall ? 'break' : 'raise'; W.earthLast = null; W.earthDone.clear(); }
    if (d > 12) { if (first) emit(G.E, 'notice', { id: 'too_far' }); return; }
    const from = W.earthLast || p, L = Math.hypot(p.x - from.x, p.z - from.z), n = Math.max(1, Math.ceil(L / 0.2)); let any = 0;
    for (let t = 1; t <= n; t++) { const r = earthAt(G, from.x + (p.x - from.x) * t / n, from.z + (p.z - from.z) * t / n, P, s.mat); if (r < 0) break; any |= r; }
    W.earthLast = { x: p.x, z: p.z };
    if (any) { W.castDone = true; W.castSeq++; W.actionT = Math.max(W.actionT, 0.35); pl.castT = 0.2; emit(G.E, 'earth', { mode: W.earthMode }); }
    return;
  }
  if (W.castCd > 0) { if (first) W.pend = { ...p, armed }; return; }
  if (s.kind === 'fire') {
    if (!spend(G, cost)) return; const n = P.split || 1;
    if (n > 1) { const a0 = Math.atan2(p.x - pl.x, p.z - pl.z), L = Math.max(2, d); for (let k = 0; k < n; k++) { const a = a0 + (k - (n - 1) / 2) * 0.28; castFire(G, pl.x + Math.sin(a) * L, pl.z + Math.cos(a) * L, { ...P, dmg: P.dmg * 0.7 }); } }
    else castFire(G, p.x, p.z, P);
  } else {
    if (d > 14) { if (first) emit(G.E, 'notice', { id: 'too_far' }); return; }
    if (!spend(G, cost)) return; if (s.kind === 'zap') castZap(G, p.x, p.z, P); else castFrost(G, p.x, p.z, P);
  }
  W.castCd = s.cd; W.actionT = 0.6; W.castDone = true; W.castSeq++; emit(G.E, 'cast', { spell: id }); pl.face = Math.atan2(p.x - pl.x, p.z - pl.z); pl.castT = 0.25;
}
/** 누름이 끝났다(대지 이어 쌓기 끝) */
export function endPress(G) { G.wiz.earthMode = null; }
