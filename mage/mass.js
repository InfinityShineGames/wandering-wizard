// 부서지는 덩이가 세계에서 겪는 일 — 맞고, 달고, 식고, 무너진다. 쪼개고 따지는 계산은 fracture.js에 있다.
import { STONE as K, HEFT, AMBIENT, bruise } from './laws.js'; import { build, shatter, settle, touching, depth, heft, jar, holdOf } from './fracture.js'; import { make, spin, wake, dim, freeUp, knock } from './thing.js';
export function raise(sim, b) { let q = 7919 * b.id + 13; b.rnd = () => (q = (q * 48271) % 2147483647) / 2147483647; b.pieces = build(b.build, b.x, b.z, b.rnd); b.lumps = []; b.rev = 1; b.rad ??= Math.max(...b.pieces.map((p) => Math.hypot(Math.max(Math.abs(p.b[0][0] - b.x), Math.abs(p.b[1][0] - b.x)), Math.max(Math.abs(p.b[0][2] - b.z), Math.abs(p.b[1][2] - b.z))))) + 0.1; judge(sim, b); if (b.free) freeUp(b); }
export const reach = (o, b) => touching(o.pieces, [b.x, b.y, b.z], b.r * 0.6);
const closest = (o, at, R) => { let best = null, d = R; for (const p of o.pieces) { const x = [0, 1, 2].map((k) => Math.max(p.b[0][k], Math.min(p.b[1][k], at[k]))), e = Math.hypot(x[0] - at[0], x[1] - at[1], x[2] - at[2]); if (e < d) { d = e; best = x; } } return best; };

function judge(sim, b, push) {
  whole(b);
  const was = b.strain ?? 0, r = settle(b.pieces, { W: K.w * (1 + K.dense * b.D), push, grip: b.grip ?? 0 }); b.pieces = r.list; b.strain = r.strain; b.lean = null; b.tilt = r.lean; b.rev++; b.heavy = Math.floor(b.D * 4);
  if (r.strain > 0.8 && was <= 0.8 || r.cracks) sim.emit('creak', { id: b.id, x: b.x, z: b.z, h: 2 });
  for (const f of r.falls) { // 큰 것은 통째로 넘어가고, 작은 것은 부스러기다
    const tall = Math.max(...f.list.map((p) => p.b[1][1])) - Math.min(...f.list.map((p) => p.b[0][1])); if (f.v < 1.5 && tall < 1.6) { const ox = f.c[0] - b.x, oz = f.c[2] - b.z, on = Math.hypot(ox, oz) || 1, n = push ? Math.hypot(push.x, push.z) || 1 : 1, side = push && ox * push.x + oz * push.z < 0 ? -1 : 1, q = push ? side * Math.min(4, 2.6 + push.q * 0.1) : 2.6, D = push ? push : { x: ox / on, z: oz / on }; make(sim, b, f.list, { v: () => [(D.x / n) * q, push ? 0.8 + b.rnd() : 0.3, (D.z / n) * q] }); continue; }
    let { ux, uz } = f; if (push && (Math.hypot(ux, uz) < 0.1 || (f.loose && push.q > 0.02 * f.v * K.w))) { ux = push.x; uz = push.z; } if (Math.hypot(ux, uz) < 1e-5) { const a = b.rnd() * 6.283; ux = Math.cos(a); uz = Math.sin(a); } const n = Math.hypot(ux, uz); ux /= n; uz /= n; const low = Math.min(...f.list.map((p) => p.b[0][1]));
    const P = f.pivot ?? [f.c[0], low, f.c[2]], up = Math.max(0.2, f.c[1] - P[1]), out = (f.c[0] - P[0]) * ux + (f.c[2] - P[2]) * uz;
    b.lumps.push({ id: sim.next++, list: f.list, P, ux, uz, th: 0, w: 0.12 + (push ? Math.min(1.1, (push.q / Math.max(0.05, f.v * K.w)) * 0.7) : 0), R: Math.hypot(up, out), a0: Math.atan2(Math.max(0.03, out), up), v: f.v, tall: tall >= 1.6, loose: !!f.loose, y: 0, vy: 0 }); if (f.v > Math.max(1.5, (b.v1 ?? 0) * 0.25) && (b.kind === 'tower' || !b.key)) { sim.emit('fall', { id: b.id, x: b.x, z: b.z, big: true }); sim.fell = { ux, uz, v: f.v }; for (const w of sim.foes) w.alert = true; }
  }
  if (b.key) ruined(sim, b);
}
// 집은 셋에 하나를 잃으면 못 쓰고, 굴은 입구가 무너지면 막힌다
function ruined(sim, b) {
  const v = b.pieces.reduce((n, p) => n + p.v, 0); b.v0 ??= v; if (b.kind === 'house') { b.broken = 1 - v / b.v0; if (!b.was && b.broken > 0.3) { b.was = true; sim.infamy += 40; sim.emit('wreck', { id: b.id, x: b.x, z: b.z, home: b.key, by: b.by1 ?? 'hit' }); sim.freed(b.key, 14); } }
  if (b.kind === 'den' && !b.closed && (v < b.v0 * 0.8 || b.lumps.some((L) => L.v > 0.35))) { b.closed = true; const inn = sim.bodies.filter((o) => o.hid === 'den'); for (const o of inn) o.sealed = true; sim.emit('shut', { id: b.id, x: b.x, z: b.z, keys: inn.map((o) => o.key) }); }
}
// 세기 P로 at을 친다
const whole = (b) => (b.v1 ??= b.pieces.reduce((n, p) => n + heft(p), 0));
export const recheck = (sim, b, by) => { b.by1 = by; judge(sim, b); b.by1 = null; };
export function strike(sim, b, at, P, dir, by) {
  if (!b.pieces?.length || !b.alive) return; void by; if (P * 310 > 15) dimAt(sim, b, at, 0.35 + Math.min(1, P * 0.02));
  // 이음매에 맞으면 힘은 거의 이음매로 가고, 돌 가운데에 맞으면 겉을 깨는 데 먼저 쓰인다
  const hit = touching(b.pieces, at, 0.5) ?? b.pieces[0], on = [0, 1, 2].map((k) => Math.max(hit.b[0][k], Math.min(hit.b[1][k], at[k]))), edge = b.pieces.filter((p) => p.sort !== 'leaf' && depth(p, on) < 0.07).length > 1, Pc = P * (edge ? 0.3 : 0.75), Pj = P * (edge ? 0.7 : 0.25), rOf = (p) => { const q = Math.min(K.deep, K.bite * Math.sqrt(Pc / (p.k * (p.crack ?? 1)))); return q < K.min ? 0 : q; }, r = Math.max(...near3(b.pieces, at).map(rOf), rOf(hit));
  if (b.F) return chip(sim, b, at, r, P, dir, rOf); const q = K.kick * (P / K.tip) ** 2, push = dir && { x: dir.x, z: dir.z, q, y: at[1] + 0.2 };
  if (r >= K.min) { const c = shatter(b.pieces, at, r, b.rnd, false, rOf); b.pieces = c.list; sim.emit('chips', { at, list: c.chips, v: c.chips.reduce((n, p) => n + p.v, 0), r, dir, sort: hit.sort }); crumbs(sim, b, c.chips, at, dir, P); } else if (P > 4) sim.emit('chips', { at, list: [], v: 0.01, sort: hit.sort });
  const cut = jar(b.pieces, on, Pj); if (dir && P > 3) shoot(sim, b, at, Pj + Pc * 0.4, dir); if (r < K.min && !cut && q < 0.05) return; if (cut && !hit.sort) sim.emit('creak', { id: b.id, x: at[0], z: at[2], h: at[1], small: true });
  judge(sim, b, push); if (dir && q > 0.5) judge(sim, b); // 민 힘은 그 순간뿐이다
}
// 붙든 이음매와 눌러 주는 무게보다 세게 맞은 조각은 통째로 빠져 날아간다. 뒤에 받치는 것이 있으면 함께 밀어야 한다
function shoot(sim, b, at, P, dir) {
  const first = b.pieces.filter((p) => depth(p, at) < 0.12).sort((p, q) => depth(p, at) - depth(q, at)).slice(0, 2); for (const p of first) { if (!b.pieces.includes(p)) continue; const G = [p]; let x = p; for (let i = 0; i < 3; i++) { const l = Math.abs(dir.x) * (x.b[1][0] - x.b[0][0]) * 0.5 + Math.abs(dir.z) * (x.b[1][2] - x.b[0][2]) * 0.5 + 0.08, y = touching(b.pieces.filter((o) => !G.includes(o)), [x.c[0] + dir.x * l, x.c[1], x.c[2] + dir.z * l], 0.05); if (!y) break; G.push(y); x = y; }
    if (G.length > 3) continue; const need = G.reduce((n, o) => n + holdOf(o), 0), left = P / first.length - need; if (left <= 0.5) continue; const kg = G.reduce((n, o) => n + heft(o), 0) * K.w * 1000, v = Math.min(9, Math.sqrt((2 * left * 310 * 0.35) / kg)); if (v < 0.9) continue; const S = new Set(G); b.pieces = b.pieces.filter((o) => !S.has(o)); for (const o of G) for (const w of [...o.l.keys()]) if (!S.has(w)) { o.l.delete(w); w.l.delete(o); } make(sim, b, G, { v: () => [dir.x * v, Math.min(2.5, v * 0.35), dir.z * v] }); }
}
const near3 = (list, at) => list.filter((p) => depth(p, at) < 0.12);
export const blast = (sim, b, at, P, R) => { const x = closest(b, at, R); if (!x) return; const d = Math.hypot(b.x - at[0], b.z - at[2]) || 1; if (b.F && b.kg < 80) { const f = Math.max(0.2, 1 - d / (R + 0.5)), v = Math.min(8, Math.sqrt((2 * P * 310 * 0.25 * f) / b.kg)); return v > 0.4 && knock(sim, b, [((b.x - at[0]) / d) * v, Math.min(3, v * 0.5), ((b.z - at[2]) / d) * v]); } strike(sim, b, x, P, b.F ? { x: (b.x - at[0]) / d, z: (b.z - at[2]) / d } : undefined); };
// 온도: 겉에서 가까운 조각부터. 달군 돌이 갑자기 식으면 금이 간다.
export function warm(sim, b, at, r, T, k) {
  const near = (p) => Math.max(0, depth(p, at)); let crack = false; for (const p of b.pieces) { const d = near(p); if (d > r) continue; const f = k * (1 - 0.6 * d / r), was = p.T; if (T < 60 && was > K.hot && f > 0.05) { p.T = 40; if (!p.crack && (p.sort ?? 'stone') === 'stone') { crack = true; p.mark = true; } } else p.T += (T - was) * Math.min(1, f); }
  b.glow = true; b.rev++; if (!crack || b.F || b.pieces.every((p) => (p.sort ?? 'stone') !== 'stone')) return; const hot = b.pieces.filter((p) => p.mark); // 금은 달았던 자리에만 간다
  const c = [0, 1, 2].map((i) => at[i]); b.pieces = shatter(b.pieces, c, Math.min(0.55, r * 0.8), b.rnd, true).list; for (const p of b.pieces) { const e = Math.hypot(...[0, 1, 2].map((i) => p.c[i] - c[i])); if (e < 0.75 && (p.sort ?? 'stone') === 'stone') p.crack = K.frail; delete p.mark; } void hot; sim.emit('crack', { id: b.id, at: c, x: c[0], y: c[1], z: c[2] }); judge(sim, b);
}
export function massStep(sim, b, dt) {
  if (b.glow) { let on = false; for (const p of b.pieces) if (p.T > AMBIENT + 3) { p.T += (AMBIENT - p.T) * 0.05 * dt; on = true; } b.glow = on; if (!on) b.rev++; }
  if (b.F) return; if (Math.floor(b.D * 4) !== b.heavy) judge(sim, b);
  for (const L of [...b.lumps]) {
    if (L.loose && L.v < 1.5 && !L.tall) { L.vy += HEFT.g * dt; L.y += L.vy * dt; L.th += 0.5 * dt; if (Math.min(...L.list.map((p) => p.b[0][1])) - L.y <= 0) down(sim, b, L); continue; }
    L.w += K.spin * (HEFT.g / L.R) * Math.sin(Math.min(1.57, L.a0 + L.th)) * dt; L.th += L.w * dt; if (L.th > 0.5 && (L.th > 1.62 || lowest(L) < 0.02)) down(sim, b, L);
  }
}
// 넘어가는 덩이 위의 점이 지금 어디 있나
export function turn(L, x) { const c = Math.cos(L.th), s = Math.sin(L.th), dx = x[0] - L.P[0], dy = x[1] - L.P[1], dz = x[2] - L.P[2], a = dx * L.ux + dz * L.uz, a2 = a * c + dy * s; return [x[0] + (a2 - a) * L.ux, L.P[1] + dy * c - a * s - L.y, x[2] + (a2 - a) * L.uz]; }
const lowest = (L) => { let m = 9; for (const p of L.list) { if (p.c[1] < L.P[1] + 0.9) continue; const q = turn(L, p.c); m = Math.min(m, q[1] - 0.25); } return m; };
function down(sim, b, L) {
  b.lumps = b.lumps.filter((o) => o !== L); const big = L.v > 1.5, at = L.list.map((p) => ({ p, c: turn(L, p.c) })), mid = [0, 2].map((k) => at.reduce((n, q) => n + q.c[k], 0) / at.length); sim.emit('collapse', { id: b.id, lump: L, big, v: L.v, x: mid[0], z: mid[1], sort: L.list[0].sort }); const dmg = new Map(), hitM = new Map(), kg = L.v * K.w * 1000;
  for (const { p, c } of at) for (const o of sim.bodies) { if (o === b || !o.alive || o.flying || o.hid || o.mat === 'water' || o.dead != null) continue; if (o.pieces) { if (touching(o.pieces, c, 0.7)) { const q = hitM.get(o) ?? { v: 0, c }; q.v += heft(p); hitM.set(o, q); } continue; } if (Math.hypot(o.x - c[0], o.z - c[2]) < o.r + 0.55 && c[1] < (o.h ?? 1) + 1.2) dmg.set(o, (dmg.get(o) ?? 0) + p.v); }
  for (const [o, v] of dmg) if (o.hp > 0) sim.hurt(o, big ? v * K.w * K.crush * 9 : bruise(kg * 9.8 * Math.max(0.6, L.R) * 0.7), 'crush', { x: b.x, z: b.z }, 2);
  // 돌은 부딪혀 낱낱이 흩어지고, 나무는 이어진 채 눕는다
  const M = spin([L.uz, 0, -L.ux], L.th), wood = L.list.every((p) => p.sort === 'wood' || p.sort === 'leaf' || p.sort === 'metal' || p.sort === 'glass'); for (const { p, c } of at) bakeAt(p, M, L); if (!wood) for (const p of L.list) for (const o of [...p.l.keys()]) if (!(p.sort === 'wood' && o.sort === 'wood')) { p.l.delete(o); o.l.delete(p); }
  const w = L.w * 0.35, made = make(sim, b, L.list, { R: M, v: wood ? undefined : (c) => { const h = Math.max(0, c[1] - L.P[1]), s = b.rnd; return [L.ux * w * h + (s() - 0.5) * 1.6, 0.3 + s() * 1.3, L.uz * w * h + (s() - 0.5) * 1.6]; }, w: wood ? [0, 0, 0] : undefined }); if (wood) for (const q of made) dim(sim, q);
  for (const [o, q] of hitM) strike(sim, o, q.c, Math.min(260, big ? 40 + q.v * 70 : q.v * K.w * 60), { x: L.ux, z: L.uz });
  if (big) sim.crushed = { wolves: [...dmg.keys()].filter((o) => o.kind === 'wolf').length }; sim.ways = null;
}
function bakeAt(p, M, L) { const o = L.P, m = (v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]], t = (v) => { const q = m([v[0] - o[0], v[1] - o[1], v[2] - o[2]]); return [q[0] + o[0], q[1] + o[1] - L.y, q[2] + o[2]]; }; p.P = p.P.map((f) => { const n = m(f.n), q = f.p.map(t); return { p: q, id: f.id, n, d: n[0] * q[0][0] + n[1] * q[0][1] + n[2] * q[0][2] }; }); p.c = t(p.c); p.b = [0, 1].map((s) => [0, 1, 2].map((k) => Math[s ? 'max' : 'min'](...p.P.flatMap((f) => f.p.map((v) => v[k]))))); for (const j of p.l.values()) if (j.moved !== L) { j.moved = L; j.c = t(j.c); } }
// 떨어져 나간 것 가운데 부스러기보다 큰 것은 날아가 땅에 남는다
function crumbs(sim, b, chips, at, dir, P) { const s = b.rnd, k = Math.min(4.8, 2.4 + Math.sqrt(P) * 0.17); for (const p of chips) { p.l.clear(); if (p.v < 0.0011 || s() > (heft(p) > 0.02 ? 0.7 : 0.9)) continue; make(sim, b, [p], { v: (c) => { const n = Math.hypot(c[0] - at[0], c[2] - at[2]) || 1, w = 0.55 + 0.45 * s(), q = (s() - 0.5) * 0.9; return [((c[0] - at[0]) / n) * k * 0.3 - ((dir?.x ?? 0) + (dir?.z ?? 0) * q) * k * w, 1.6 + 2 * s(), ((c[2] - at[2]) / n) * k * 0.3 - ((dir?.z ?? 0) - (dir?.x ?? 0) * q) * k * w]; } }); } }
// 놓여 있던 것이 맞으면 쪼개지고 밀려난다
function chip(sim, b, at, r, P, dir, rOf) {
  // 맞은 돌이 뒤의 것에 기대어 있으면 힘이 건너간다
  if (dir && P > 3) { const l = Math.min(0.75, b.R0 + 0.12), q = [at[0] + dir.x * l, Math.max(0.15, at[1]), at[2] + dir.z * l]; for (const o of sim.bodies) if (!o.F && o.alive && o.pieces?.length && Math.abs(o.x - q[0]) + Math.abs(o.z - q[2]) < (o.rad ?? 3) * 1.42 + 0.3 && touching(o.pieces, q, 0.22)) { strike(sim, o, q, P * 0.65, dir); break; } }
  b.rnd ??= (() => { let q = 7919 * b.id + 13; return () => (q = (q * 48271) % 2147483647) / 2147483647; })(); const u = dir ?? { x: 0, z: 0 }, x = b.x, z = b.z, v = Math.min(9, Math.sqrt((2 * P * 310 * 0.25) / b.kg)); let list = b.pieces; if (r >= K.min) { const q = shatter(list, at, r, b.rnd, false, (p) => Math.min(rOf(p), b.R0 * 0.7)); list = q.list; sim.emit('chips', { at, list: q.chips, v: q.chips.reduce((n, p) => n + p.v, 0), r, dir, sort: b.sort }); crumbs(sim, b, q.chips, at, dir, P); } else if (P > 4) sim.emit('chips', { at, list: [], v: 0.005, sort: b.sort });
  const same = list === b.pieces && clusterCount(list) === 1; if (same) { if (v >= 0.3) knock(sim, b, [u.x * v, Math.min(2.5, v * 0.4), u.z * v]); return; } b.alive = false; const by = b.by0; for (const q of make(sim, b, list, { R: b.R, v: (c) => [u.x * v + (b.rnd() - 0.5) * v * 0.4, Math.min(2.5, v * 0.4), u.z * v + (b.rnd() - 0.5) * v * 0.4] })) q.by0 = by; wake(sim, x, z);
}
const clusterCount = (list) => { const s = new Set(list); let n = 0; for (const p of list) if (s.delete(p)) { n++; const q = [p]; for (let i = 0; i < q.length; i++) for (const o of q[i].l.keys()) if (s.delete(o)) q.push(o); } return n; };
const dimAt = (sim, b, at, R) => { if (b.pieces.some((p) => p.lamp && Math.hypot(p.c[0] - at[0], p.c[1] - at[1], p.c[2] - at[2]) < R)) dim(sim, b); };
// 걷는 것은 서 있는 조각을 지나지 못한다. 뚫린 데로는 지나간다.
// 무릎 아래의 돌은 넘어 다닌다
export const STEP_UP = 0.32, inWay = (p) => p.b[0][1] <= 1.1 && p.b[1][1] > STEP_UP;
export function block(b, o) { for (const p of o.pieces) { if (!inWay(p)) continue; const x = Math.max(p.b[0][0], Math.min(p.b[1][0], b.x)), z = Math.max(p.b[0][2], Math.min(p.b[1][2], b.z)), dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz); if (d >= b.r) continue; if (d > 1e-4) { b.x = x + (dx / d) * b.r; b.z = z + (dz / d) * b.r; } else { const e = [[b.x - p.b[0][0], -1, 0], [p.b[1][0] - b.x, 1, 0], [b.z - p.b[0][2], 0, -1], [p.b[1][2] - b.z, 0, 1]].sort((u, v) => u[0] - v[0])[0]; b.x += e[1] * (e[0] + b.r); b.z += e[2] * (e[0] + b.r); } } }
