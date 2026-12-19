// 판단 — 마을 사람(싸울까 도망칠까) · 늑대(누구를 물까 · 물러날까) · 멧돼지(돌진) · 궁수 · 기사 · 굴(늑대를 내보냄).
// 판단 종류는 내용 데이터의 ai 값(코드의 틀)으로 고른다.
// 사건: attack(누가 누구를 어떻게: swing 휘두름 · bite 물기 · gore 들이받기 · shoot 쏘기) · ram(돌진이 벽에 부딪힘) · arrow
import { PI } from '../0-base/math.js';
import { emit } from '../0-base/events.js';
import { G as N, C as CELL, kOf, solidAt, dmgCol, dmgTree } from '../1-world/grid.js';
import { alive, dist, los, collide } from '../1-world/actors.js';
import { bestFlee, go, moveTo, wander } from '../1-world/path.js';
import { addArrow } from '../1-world/missiles.js';
import { hostile, spawnUnit } from './units.js';
import { hurt } from './hit.js';
import { roll } from './content.js';

// 수치는 data/rules.json의 ai(판단 종류마다 · wander · flee · hunt) · status.slow_k.
const spd = (G, e) => (e.slow > 0 ? G.C.RULES.status.slow_k : 1);
function thinkHuman(G, e) {
  const V = G.C.RULES.ai.villager, S = V.score;
  let th = 0, near = null, nd = 1e9; // 틀: 1e9는 「아직 없음」
  for (const w of G.A.list) if (hostile(G, e, w) && !w.dead) { const d = dist(w, e); if (d < V.sight && (d < V.near || los(G.grid, e.x, e.z, w.x, w.z, 0))) { th++; if (d < nd) { nd = d; near = w; } } }
  if (!th) { if (e.state === 'flee' || e.state === 'fight') { e.state = 'wary'; e.calm = V.calm; } return; }
  let al = 0; for (const h of G.A.list) if (h !== e && h.team === e.team && !h.dead && dist(h, e) < V.ally_r) al += h.ai === 'villager' ? V.ally_w : V.fighter_w; if (alive(G.player) && !hostile(G, e, G.player) && dist(G.player, e) < V.wiz_r) al += V.wiz_w;
  const sc = e.courage + (G.C.PROG.ORDERS.get(e.directive)?.bias ?? 0) + S.ally * al - S.threat * (th - 1) + S.hp * (e.hp / e.maxhp - S.hp0), thr = e.state === 'fight' ? V.bar.fight : e.state === 'flee' ? V.bar.flee : V.bar.idle;
  e.tgt = near; if (e.cornered > 0) { e.state = 'fight'; return; } e.state = sc > thr ? 'fight' : 'flee';
}
function strike(G, e, t, dmg, k, style) { const d = Math.max(1e-6, dist(t, e)); emit(G.E, 'attack', { id: e.id, tgt: t.id, x: t.x, z: t.z, style }); hurt(G, t, dmg, e, (t.x - e.x) / d * k, (t.z - e.z) / d * k); }
function updHuman(G, e, dt) {
  const R = G.rand, g = G.grid, P = G.path, V = G.C.RULES.ai.villager, W = G.C.RULES.ai.wander;
  e.think -= dt; if (e.think <= 0) { e.think = roll(R, V.think); thinkHuman(G, e); } if (e.cornered > 0) e.cornered -= dt;
  const t = alive(e.tgt) ? e.tgt : null; e.label = '';
  // 같은 지시의 첫 생존자가 집결점이다. 바로 옆의 위협에는 반격한다.
  const radius = G.C.PROG.ORDERS.get(e.directive)?.radius;
  if (radius > 0 && e.state !== 'flee' && !(e.state === 'fight' && t && dist(t,e) < e.r + t.r + V.reach)) {
    const lead = G.A.list.find(a => !a.dead && a.directive === e.directive);
    if (dist(lead,e) > radius) go(P,g,e,lead.x,lead.z,V.fight_speed,dt);
    else if (lead !== e && e.state === 'fight' && t && dist(lead,t) <= radius) go(P,g,e,t.x,t.z,V.fight_speed,dt);
    return;
  }
  if (e.state === 'fight' && t) {
    const d = dist(t, e), reach = e.r + t.r + V.reach; if (d > reach - V.reach_in) go(P, g, e, t.x, t.z, V.fight_speed, dt); else e.face = Math.atan2(t.x - e.x, t.z - e.z);
    if (d < reach && e.atkCd <= 0) { e.atkCd = roll(R, V.atk_cd); strike(G, e, t, e.atk * roll(R, V.dmg), V.knock, 'swing'); }
    e.label = e.cornered > 0 ? 'cornered' : 'fight';
  } else if (e.state === 'flee') {
    let n = kOf(e.x, e.z); const n1 = bestFlee(P, g, n); e.label = 'flee';
    if (n1 >= 0) { n = n1; for (let s = 0; s < V.flee_look; s++) { const m = bestFlee(P, g, n); if (m < 0) break; n = m; } go(P, g, e, (n % N + 0.5) * CELL, (((n / N) | 0) + 0.5) * CELL, V.flee_speed, dt); }
    else if (t && dist(t, e) < V.corner_d) { e.cornered = V.cornered; e.state = 'fight'; e.think = V.corner_think; }
    else if (t) { const d = dist(t, e); moveTo(e, e.x + (e.x - t.x) / d, e.z + (e.z - t.z) / d, V.flee_speed, dt); }
  } else if (e.state === 'wary') { e.calm -= dt; if (e.calm <= 0) e.state = 'idle'; wander(g, R, e, dt, e.walk * V.wary_walk, V.wary_r, W); }
  else { e.state = 'idle'; wander(g, R, e, dt, e.walk, V.idle_r, W); }
}
/** 늑대 · 멧돼지가 대상을 고른다(data/rules.json ai.hunt) */
function thinkWolf(G, e) {
  const H = G.C.RULES.ai.hunt;
  if (e.state === 'retreat') return;
  if (!e.boss && e.hp < e.maxhp * H.retreat_hp && !e.retreated) { e.state = 'retreat'; e.rT = H.retreat_t; e.retreated = true; return; }
  let best = null, bs = 1e9;
  for (const t of G.A.list) {
    if (t.dead || !hostile(G, e, t) || (t.grow < 1 && t !== G.player)) continue; const d = dist(t, e); if (d > H.sight) continue; if (d > H.blind && !los(G.grid, e.x, e.z, t.x, t.z, 0)) continue;
    const s = d - (1 - t.hp / t.maxhp) * H.w_hurt - (t === e.tgt ? H.w_keep : 0) - (t.ai === 'knight' && d < H.knight_d ? H.w_knight : 0); if (s < bs) { bs = s; best = t; }
  }
  if (!best) { let nd = 1e9; for (const t of G.A.list) if (!t.dead && hostile(G, e, t)) { const d = dist(t, e); if (d < nd) { nd = d; best = t; } } }
  e.tgt = best; e.state = best ? 'hunt' : 'idle';
}
function updWolf(G, e, dt) {
  const R = G.rand, g = G.grid, Q = G.C.RULES.ai.melee;
  e.think -= dt; if (e.think <= 0) { e.think = roll(R, Q.think); thinkWolf(G, e); } e.label = '';
  if (e.state === 'retreat') {
    e.rT -= dt; e.label = 'retreat'; let th = null, nd = 1e9; for (const t of G.A.list) if (!t.dead && hostile(G, e, t)) { const d = dist(t, e); if (d < nd) { nd = d; th = t; } }
    if (th && nd < Q.retreat_r) moveTo(e, e.x + (e.x - th.x) / nd * Q.retreat_step, e.z + (e.z - th.z) / nd * Q.retreat_step, Q.retreat_speed * spd(G, e), dt); if (e.rT <= 0) { e.state = 'idle'; e.think = 0; } return;
  }
  const t = alive(e.tgt) ? e.tgt : null;
  if (t) {
    const d = dist(t, e), reach = e.r + t.r + Q.reach; if (d > reach - Q.reach_in) go(G.path, g, e, t.x, t.z, e.speed * spd(G, e), dt); else e.face = Math.atan2(t.x - e.x, t.z - e.z);
    if (d < reach && e.atkCd <= 0) { e.atkCd = roll(R, Q.atk_cd) / spd(G, e); strike(G, e, t, e.atk * roll(R, Q.dmg), Q.knock, 'bite'); }
  } else wander(g, R, e, dt, Q.wander_speed, Q.wander_r, G.C.RULES.ai.wander);
}
function updBoar(G, e, dt) {
  const g = G.grid, B = G.C.RULES.ai.charge;
  e.think -= dt; if (e.think <= 0) { e.think = B.think; thinkWolf(G, e); } e.label = ''; if (e.cool > 0) e.cool -= dt;
  if (e.stun > 0) { e.stun -= dt; e.label = 'stun'; return; }
  if (e.chg > 0) {
    e.chg -= dt; const v = B.charge_speed * spd(G, e), fx = e.x + e.cx * (e.r + B.probe), fz = e.z + e.cz * (e.r + B.probe);
    if (solidAt(g, fx, fz)) { const k = kOf(fx, fz); if (g.tree[k] > 0) dmgTree(g, G.E, k, B.ram.tree); else if (g.hgt[k]) { dmgCol(g, G.E, k, B.ram.col); const s = kOf(fx - e.cz * CELL, fz + e.cx * CELL); if (g.hgt[s]) dmgCol(g, G.E, s, B.ram.side); } emit(G.E, 'ram', { id: e.id, x: fx, z: fz }); e.chg = 0; e.stun = B.stun; return; }
    e.dvx = e.cx * v; e.dvz = e.cz * v; e.mv = v; e.face = Math.atan2(e.cx, e.cz);
    for (const t of G.A.list) if (!t.dead && hostile(G, e, t) && dist(t, e) < t.r + e.r + B.gore_r && !e.hitSet.has(t.id)) { e.hitSet.add(t.id); emit(G.E, 'attack', { id: e.id, tgt: t.id, x: t.x, z: t.z, style: 'gore' }); hurt(G, t, e.atk * B.gore_k, e, e.cx * B.gore_knock, e.cz * B.gore_knock); }
    return;
  }
  const t = alive(e.tgt) ? e.tgt : null; if (!t) { wander(g, G.rand, e, dt, B.wander_speed, B.wander_r, G.C.RULES.ai.wander); return; }
  const d = dist(t, e);
  if (d < B.charge_d[1] && d > B.charge_d[0] && e.cool <= 0 && los(g, e.x, e.z, t.x, t.z, e.r * B.los)) { e.wind += dt; e.face = Math.atan2(t.x - e.x, t.z - e.z); e.label = 'windup'; if (e.wind > B.windup) { e.wind = 0; e.cx = (t.x - e.x) / d; e.cz = (t.z - e.z) / d; e.chg = B.charge_t; e.cool = B.cool; e.hitSet = new Set(); } return; }
  e.wind = 0; go(G.path, g, e, t.x, t.z, e.speed * spd(G, e), dt);
  if (d < e.r + t.r + B.reach && e.atkCd <= 0) { e.atkCd = B.atk_cd; strike(G, e, t, e.atk, B.knock, 'gore'); }
}
function nearestEnemy(G, e, maxd) { let b = null, bd = maxd; for (const w of G.A.list) if (!w.dead && hostile(G, e, w)) { const d = dist(w, e); if (d < bd) { bd = d; b = w; } } return b; }
function shootArrow(G, e, t) {
  const AR = G.C.RULES.missiles.arrow, d = Math.max(0.1, dist(t, e)), a = addArrow(G.M, { x: e.x, z: e.z, y: AR.y, ux: (t.x - e.x) / d, uz: (t.z - e.z) / d, left: e.range + AR.extra, atk: e.atk, src: e }); // 틀: 0.1 m는 0으로 나누지 않게
  emit(G.E, 'attack', { id: e.id, tgt: t.id, x: t.x, z: t.z, style: 'shoot', arrow: a.id });
}
function updArcher(G, e, dt) {
  const R = G.rand, g = G.grid, pl = G.player, A = G.C.RULES.ai.archer;
  e.think -= dt; if (e.think <= 0) { e.think = A.think; e.tgt = nearestEnemy(G, e, e.range + A.sight_add); } e.label = ''; const t = alive(e.tgt) ? e.tgt : null;
  if (!t) { if (pl && !hostile(G, e, pl) && dist(pl, e) > A.follow) go(G.path, g, e, pl.x, pl.z, e.speed, dt); else wander(g, R, e, dt, A.wander_speed, A.wander_r, G.C.RULES.ai.wander); return; }
  const d = dist(t, e);
  if (d < A.kite) { moveTo(e, e.x + (e.x - t.x) / d, e.z + (e.z - t.z) / d, e.speed, dt); return; }
  if (d > e.range || !los(g, e.x, e.z, t.x, t.z, 0)) { go(G.path, g, e, t.x, t.z, e.speed, dt); return; }
  e.face = Math.atan2(t.x - e.x, t.z - e.z); if (e.atkCd <= 0) { e.atkCd = roll(R, A.atk_cd); shootArrow(G, e, t); }
}
/** 화살이 맞았다(game.js의 날아가는 것 밀기가 부른다) */
export function arrowHit(G, a, e) { const A = G.C.RULES.ai.archer; hurt(G, e, a.atk * roll(G.rand, A.dmg), a.src, a.ux * A.knock, a.uz * A.knock); }
function updKnight(G, e, dt) {
  const R = G.rand, g = G.grid, pl = G.player, K = G.C.RULES.ai.knight;
  e.think -= dt; if (e.think <= 0) { e.think = K.think; e.tgt = nearestEnemy(G, e, K.sight); } e.label = ''; const t = alive(e.tgt) ? e.tgt : null;
  if (!t) { if (pl && !hostile(G, e, pl) && dist(pl, e) > K.follow) go(G.path, g, e, pl.x, pl.z, e.speed, dt); else wander(g, R, e, dt, K.wander_speed, K.wander_r, G.C.RULES.ai.wander); return; }
  const d = dist(t, e), reach = e.r + t.r + K.reach; if (d > reach - K.reach_in) go(G.path, g, e, t.x, t.z, e.speed, dt); else e.face = Math.atan2(t.x - e.x, t.z - e.z);
  if (d < reach && e.atkCd <= 0) { e.atkCd = K.atk_cd; strike(G, e, t, e.atk * roll(R, K.dmg), K.knock, 'swing'); }
}
/** 굴: 움직이지 않고, 둘레의 제 새끼(spawn 종류)가 모자라면 새로 내보낸다 */
function updDen(G, e, dt) {
  const D = G.C.ENEMIES[e.kind]; e.label = ''; e.spT -= dt; if (e.spT > 0) return; e.spT = D.spawn_every;
  let n = 0; for (const w of G.A.list) if (!w.dead && w.kind === D.spawn) n++; if (n >= D.spawnCap({ lv: G.unit.lv })) return;
  const r = G.C.RULES.ai.den.spawn_r, a = G.rand.next() * PI * 2, w = spawnUnit(G, D.spawn, e.x + Math.sin(a) * r, e.z + Math.cos(a) * r); collide(G.grid, w);
}
const AI = { villager: updHuman, melee: updWolf, charge: updBoar, archer: updArcher, knight: updKnight, den: updDen };
/** 틱마다: 판단과 움직임 의도 */
export function stepAI(G, dt) { for (const e of G.A.list) { if (e.dead || e.grow < 1) continue; const f = AI[e.ai]; if (f) f(G, e, dt); } }
