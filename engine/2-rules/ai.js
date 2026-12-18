// 판단 — 마을 사람(싸울까 도망칠까) · 늑대(누구를 물까 · 물러날까) · 멧돼지(돌진) · 궁수 · 기사 · 굴(늑대를 내보냄).
// 판단 종류는 내용 데이터의 ai 값(코드의 틀)으로 고른다.
// 사건: attack(누가 누구를 어떻게: swing 휘두름 · bite 물기 · gore 들이받기 · shoot 쏘기) · ram(돌진이 벽에 부딪힘) · arrow
import { PI } from '../0-base/math.js';
import { emit } from '../0-base/events.js';
import { G as N, C as CELL, kOf, solidAt, dmgCol, dmgTree } from '../1-world/grid.js';
import { alive, dist, los, collide } from '../1-world/actors.js';
import { bestFlee, go, moveTo, wander } from '../1-world/path.js';
import { addArrow } from '../1-world/missiles.js';
import { isEnemy, spawnUnit } from './units.js';
import { hurt } from './hit.js';

const spd = (e) => (e.slow > 0 ? 0.45 : 1);
function thinkHuman(G, e) {
  let th = 0, near = null, nd = 1e9;
  for (const w of G.A.list) if (isEnemy(w) && !w.dead) { const d = dist(w, e); if (d < 7.5 && (d < 2.5 || los(G.grid, e.x, e.z, w.x, w.z, 0))) { th++; if (d < nd) { nd = d; near = w; } } }
  if (!th) { if (e.state === 'flee' || e.state === 'fight') { e.state = 'wary'; e.calm = 2.5; } return; }
  let al = 0; for (const h of G.A.list) if (h !== e && h.team === 'ally' && !h.dead && dist(h, e) < 5) al += h.ai === 'villager' ? 1 : 1.5; if (alive(G.player) && dist(G.player, e) < 6) al += 1.5;
  const sc = e.courage + 0.12 * al - 0.2 * (th - 1) + 0.55 * (e.hp / e.maxhp - 0.8), thr = e.state === 'fight' ? 0.42 : e.state === 'flee' ? 0.6 : 0.5;
  e.tgt = near; if (e.cornered > 0) { e.state = 'fight'; return; } e.state = sc > thr ? 'fight' : 'flee';
}
function strike(G, e, t, dmg, k, style) { const d = Math.max(1e-6, dist(t, e)); emit(G.E, 'attack', { id: e.id, tgt: t.id, x: t.x, z: t.z, style }); hurt(G, t, dmg, e, (t.x - e.x) / d * k, (t.z - e.z) / d * k); }
function updHuman(G, e, dt) {
  const R = G.rand, g = G.grid, P = G.path;
  e.think -= dt; if (e.think <= 0) { e.think = 0.3 + R.next() * 0.2; thinkHuman(G, e); } if (e.cornered > 0) e.cornered -= dt;
  const t = alive(e.tgt) ? e.tgt : null; e.label = '';
  if (e.state === 'fight' && t) {
    const d = dist(t, e), reach = e.r + t.r + 0.45; if (d > reach - 0.1) go(P, g, e, t.x, t.z, 2.7, dt); else e.face = Math.atan2(t.x - e.x, t.z - e.z);
    if (d < reach && e.atkCd <= 0) { e.atkCd = 1 + R.next() * 0.3; strike(G, e, t, e.atk * (0.8 + R.next() * 0.4), 2.5, 'swing'); }
    e.label = e.cornered > 0 ? 'cornered' : 'fight';
  } else if (e.state === 'flee') {
    let n = kOf(e.x, e.z); const n1 = bestFlee(P, g, n); e.label = 'flee';
    if (n1 >= 0) { n = n1; for (let s = 0; s < 3; s++) { const m = bestFlee(P, g, n); if (m < 0) break; n = m; } go(P, g, e, (n % N + 0.5) * CELL, (((n / N) | 0) + 0.5) * CELL, 3, dt); }
    else if (t && dist(t, e) < 1.5) { e.cornered = 2.2; e.state = 'fight'; e.think = 0.9; }
    else if (t) { const d = dist(t, e); moveTo(e, e.x + (e.x - t.x) / d, e.z + (e.z - t.z) / d, 3, dt); }
  } else if (e.state === 'wary') { e.calm -= dt; if (e.calm <= 0) e.state = 'idle'; wander(g, R, e, dt, e.walk * 0.6, 2); }
  else { e.state = 'idle'; wander(g, R, e, dt, e.walk, 4); }
}
function thinkWolf(G, e) {
  if (e.state === 'retreat') return;
  if (!e.boss && e.hp < e.maxhp * 0.3 && !e.retreated) { e.state = 'retreat'; e.rT = 3.5; e.retreated = true; return; }
  let best = null, bs = 1e9;
  for (const t of G.A.list) {
    if (t.dead || isEnemy(t) || (t.grow < 1 && t !== G.player)) continue; const d = dist(t, e); if (d > 16) continue; if (d > 6 && !los(G.grid, e.x, e.z, t.x, t.z, 0)) continue;
    const s = d - (1 - t.hp / t.maxhp) * 3 - (t === e.tgt ? 1.5 : 0) - (t.ai === 'knight' && d < 4 ? 3 : 0); if (s < bs) { bs = s; best = t; }
  }
  if (!best) { let nd = 1e9; for (const t of G.A.list) if (!t.dead && !isEnemy(t)) { const d = dist(t, e); if (d < nd) { nd = d; best = t; } } }
  e.tgt = best; e.state = best ? 'hunt' : 'idle';
}
function updWolf(G, e, dt) {
  const R = G.rand, g = G.grid;
  e.think -= dt; if (e.think <= 0) { e.think = 0.28 + R.next() * 0.2; thinkWolf(G, e); } e.label = '';
  if (e.state === 'retreat') {
    e.rT -= dt; e.label = 'retreat'; let th = null, nd = 1e9; for (const t of G.A.list) if (!t.dead && !isEnemy(t)) { const d = dist(t, e); if (d < nd) { nd = d; th = t; } }
    if (th && nd < 9) moveTo(e, e.x + (e.x - th.x) / nd * 2, e.z + (e.z - th.z) / nd * 2, 3.1 * spd(e), dt); if (e.rT <= 0) { e.state = 'idle'; e.think = 0; } return;
  }
  const t = alive(e.tgt) ? e.tgt : null;
  if (t) {
    const d = dist(t, e), reach = e.r + t.r + 0.35; if (d > reach - 0.05) go(G.path, g, e, t.x, t.z, e.speed * spd(e), dt); else e.face = Math.atan2(t.x - e.x, t.z - e.z);
    if (d < reach && e.atkCd <= 0) { e.atkCd = (0.85 + R.next() * 0.35) / spd(e); strike(G, e, t, e.atk * (0.8 + R.next() * 0.4), 1.5, 'bite'); }
  } else wander(g, R, e, dt, 1.5, 4);
}
function updBoar(G, e, dt) {
  const g = G.grid;
  e.think -= dt; if (e.think <= 0) { e.think = 0.35; thinkWolf(G, e); } e.label = ''; if (e.cool > 0) e.cool -= dt;
  if (e.stun > 0) { e.stun -= dt; e.label = 'stun'; return; }
  if (e.chg > 0) {
    e.chg -= dt; const v = 6.5 * spd(e), fx = e.x + e.cx * (e.r + 0.08), fz = e.z + e.cz * (e.r + 0.08);
    if (solidAt(g, fx, fz)) { const k = kOf(fx, fz); if (g.tree[k] > 0) dmgTree(g, G.E, k, 1); else if (g.hgt[k]) { dmgCol(g, G.E, k, 3); const s = kOf(fx - e.cz * CELL, fz + e.cx * CELL); if (g.hgt[s]) dmgCol(g, G.E, s, 2); } emit(G.E, 'ram', { id: e.id, x: fx, z: fz }); e.chg = 0; e.stun = 0.9; return; }
    e.dvx = e.cx * v; e.dvz = e.cz * v; e.mv = v; e.face = Math.atan2(e.cx, e.cz);
    for (const t of G.A.list) if (!t.dead && !isEnemy(t) && dist(t, e) < t.r + e.r + 0.15 && !e.hitSet.has(t.id)) { e.hitSet.add(t.id); emit(G.E, 'attack', { id: e.id, tgt: t.id, x: t.x, z: t.z, style: 'gore' }); hurt(G, t, e.atk * 1.6, e, e.cx * 5, e.cz * 5); }
    return;
  }
  const t = alive(e.tgt) ? e.tgt : null; if (!t) { wander(g, G.rand, e, dt, 1.2, 4); return; }
  const d = dist(t, e);
  if (d < 6 && d > 1.3 && e.cool <= 0 && los(g, e.x, e.z, t.x, t.z, e.r * 0.8)) { e.wind += dt; e.face = Math.atan2(t.x - e.x, t.z - e.z); e.label = 'windup'; if (e.wind > 0.6) { e.wind = 0; e.cx = (t.x - e.x) / d; e.cz = (t.z - e.z) / d; e.chg = 1.1; e.cool = 3; e.hitSet = new Set(); } return; }
  e.wind = 0; go(G.path, g, e, t.x, t.z, e.speed * spd(e), dt);
  if (d < e.r + t.r + 0.35 && e.atkCd <= 0) { e.atkCd = 1.1; strike(G, e, t, e.atk, 2, 'gore'); }
}
function nearestEnemy(G, e, maxd) { let b = null, bd = maxd; for (const w of G.A.list) if (!w.dead && isEnemy(w)) { const d = dist(w, e); if (d < bd) { bd = d; b = w; } } return b; }
function shootArrow(G, e, t) {
  const d = Math.max(0.1, dist(t, e)), a = addArrow(G.M, { x: e.x, z: e.z, y: 1, ux: (t.x - e.x) / d, uz: (t.z - e.z) / d, left: e.range + 2, atk: e.atk, src: e });
  emit(G.E, 'attack', { id: e.id, tgt: t.id, x: t.x, z: t.z, style: 'shoot', arrow: a.id });
}
function updArcher(G, e, dt) {
  const R = G.rand, g = G.grid, pl = G.player;
  e.think -= dt; if (e.think <= 0) { e.think = 0.3; e.tgt = nearestEnemy(G, e, e.range + 3); } e.label = ''; const t = alive(e.tgt) ? e.tgt : null;
  if (!t) { if (pl && dist(pl, e) > 3.5) go(G.path, g, e, pl.x, pl.z, e.speed, dt); else wander(g, R, e, dt, 1, 2); return; }
  const d = dist(t, e);
  if (d < 2.5) { moveTo(e, e.x + (e.x - t.x) / d, e.z + (e.z - t.z) / d, e.speed, dt); return; }
  if (d > e.range || !los(g, e.x, e.z, t.x, t.z, 0)) { go(G.path, g, e, t.x, t.z, e.speed, dt); return; }
  e.face = Math.atan2(t.x - e.x, t.z - e.z); if (e.atkCd <= 0) { e.atkCd = 1.2 + R.next() * 0.3; shootArrow(G, e, t); }
}
function updKnight(G, e, dt) {
  const R = G.rand, g = G.grid, pl = G.player;
  e.think -= dt; if (e.think <= 0) { e.think = 0.3; e.tgt = nearestEnemy(G, e, 10); } e.label = ''; const t = alive(e.tgt) ? e.tgt : null;
  if (!t) { if (pl && dist(pl, e) > 3) go(G.path, g, e, pl.x, pl.z, e.speed, dt); else wander(g, R, e, dt, 1, 2); return; }
  const d = dist(t, e), reach = e.r + t.r + 0.5; if (d > reach - 0.1) go(G.path, g, e, t.x, t.z, e.speed, dt); else e.face = Math.atan2(t.x - e.x, t.z - e.z);
  if (d < reach && e.atkCd <= 0) { e.atkCd = 0.9; strike(G, e, t, e.atk * (0.8 + R.next() * 0.4), 2.5, 'swing'); }
}
/** 굴: 움직이지 않고, 둘레의 제 새끼(spawn 종류)가 모자라면 새로 내보낸다 */
function updDen(G, e, dt) {
  const D = G.C.ENEMIES[e.kind]; e.label = ''; e.spT -= dt; if (e.spT > 0) return; e.spT = D.spawn_every;
  let n = 0; for (const w of G.A.list) if (!w.dead && w.kind === D.spawn) n++; if (n >= D.spawnCap({ lv: G.unit.lv })) return;
  const a = G.rand.next() * PI * 2, w = spawnUnit(G, D.spawn, e.x + Math.sin(a) * 1.4, e.z + Math.cos(a) * 1.4); collide(G.grid, w);
}
const AI = { villager: updHuman, melee: updWolf, charge: updBoar, archer: updArcher, knight: updKnight, den: updDen };
/** 틱마다: 판단과 움직임 의도 */
export function stepAI(G, dt) { for (const e of G.A.list) { if (e.dead || e.grow < 1) continue; const f = AI[e.ai]; if (f) f(G, e, dt); } }
