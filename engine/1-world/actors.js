// 개체 — 마법사 · 마을 사람 · 늑대 · 멧돼지 · 우두머리 · 굴 · 동료. 자리 · 속도 · 밀림 · 반지름 · 죽음.
// 목록과 몸(자리 · 움직임 · 충돌)은 이 모듈이 맡는다. 판단 · 체력 규칙은 2-rules가 이 모듈의 함수와 개체의 제 칸으로 다룬다.
import { clamp } from '../0-base/math.js';
import { encFields, dec } from '../0-base/save.js';
import { emit } from '../0-base/events.js';
import { C, G, WM, solidAt } from './grid.js';

export function createActors() { return { list: [], nextId: 1 }; }
export function clearActors(A) { A.list.length = 0; }
/** 새 개체. base는 종류마다 다른 값(2-rules가 정함 — 몸 반지름 r은 늘 준다). 틀: hp · maxhp 1은 세우는 쪽이 덮어쓸 자리, grow 1은 다 자람 */
export function addActor(A, kind, x, z, base) {
  const e = { id: A.nextId++, kind, x, z, dvx: 0, dvz: 0, kvx: 0, kvz: 0, face: 0, mv: 0, dead: false, deadT: 0, grow: 1,
    hp: 1, maxhp: 1, fixed: false, ...base };
  A.list.push(e); return e;
}
export const alive = (e) => !!e && !e.dead;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** 개체를 블록 밖으로 밀어내고 세계 안에 둔다 */
export function collide(g, e) {
  const blk = g.blk, i0 = Math.floor((e.x - e.r) / C), i1 = Math.floor((e.x + e.r) / C), j0 = Math.floor((e.z - e.r) / C), j1 = Math.floor((e.z + e.r) / C);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (i < 0 || j < 0 || i >= G || j >= G || !blk[i + j * G]) continue;
    const ax = i * C, az = j * C, qx = clamp(e.x, ax, ax + C), qz = clamp(e.z, az, az + C), dx = e.x - qx, dz = e.z - qz, d2 = dx * dx + dz * dz;
    if (d2 < e.r * e.r) {
      // 틀: 1e-8(거의 0) 거리는 방향을 못 정해 가장 가까운 면으로 민다
      if (d2 > 1e-8) { const d = Math.sqrt(d2); e.x += dx / d * (e.r - d); e.z += dz / d * (e.r - d); }
      else { const l = e.x - ax, r = ax + C - e.x, t = e.z - az, b = az + C - e.z, m = Math.min(l, r, t, b); if (m === l) e.x = ax - e.r; else if (m === r) e.x = ax + C + e.r; else if (m === t) e.z = az - e.r; else e.z = az + C + e.r; }
    }
  }
  e.x = clamp(e.x, e.r, WM - e.r); e.z = clamp(e.z, e.r, WM - e.r);
}
/** 두 점 사이가 블록에 막히지 않았나(r: 옆 폭). 틀: 0.15 m 간격으로 막힘을 본다(검사의 촘촘함), 1e-3 m 안은 같은 점 */
export function los(g, x0, z0, x1, z1, r) {
  const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz); if (d < 1e-3) return true;
  const n = Math.ceil(d / 0.15), px = -dz / d * r, pz = dx / d * r;
  for (let k = 1; k <= n; k++) { const t = k / n, x = x0 + dx * t, z = z0 + dz * t; if (solidAt(g, x, z) || (r > 0 && (solidAt(g, x + px, z + pz) || solidAt(g, x - px, z - pz)))) return false; }
  return true;
}
/** 칸 k에 살아 있는 개체가 걸쳐 있나 */
export function occupied(A, k) {
  const ax = (k % G) * C, az = ((k / G) | 0) * C;
  for (const e of A.list) { if (e.dead) continue; const qx = clamp(e.x, ax, ax + C), qz = clamp(e.z, az, az + C); if (Math.hypot(e.x - qx, e.z - qz) < e.r) return true; }
  return false;
}
/** 틱 처음: 이번 틱의 움직임 의도를 지운다 */
export function resetIntent(A, dt) { for (const e of A.list) { e.dvx = e.dvz = 0; e.mv = 0; if (e.atkCd > 0) e.atkCd -= dt; if (e.pathT > 0) e.pathT -= dt; if (e.slow > 0) e.slow -= dt; } }
/** 겹친 개체를 서로 밀어낸다. 고정된 것은 안 밀리고, 마법사(player)는 give만큼만 밀린다. 틀: 1e-4 m 안(같은 자리)은 방향을 못 정해 그대로 둔다 */
export function separate(A, player, give) {
  const live = A.list.filter((e) => !e.dead);
  for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
    const p = live[a], q = live[b], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), m = p.r + q.r;
    if (d < m && d > 1e-4) { const o = (m - d) / 2, ux = dx / d, uz = dz / d, wp = p.fixed ? 0 : p === player ? give : 1, wq = q.fixed ? 0 : q === player ? give : 1; p.x -= ux * o * wp; p.z -= uz * o * wp; q.x += ux * o * wq; q.z += uz * o * wq; }
  }
}
/** 움직임을 적용한다: 의도 + 밀림, 밀림은 줄어들고, 블록에 부딪히고, 나타나는 중이면 자란다. RA: data/rules.json의 actors */
export function integrate(A, g, dt, RA) {
  const kd = Math.exp(-RA.knock_decay * dt);
  for (const e of A.list) {
    if (e.dead) { e.deadT += dt; continue; }
    e.x += (e.dvx + e.kvx) * dt; e.z += (e.dvz + e.kvz) * dt; e.kvx *= kd; e.kvz *= kd; collide(g, e);
    if (e.grow < 1) e.grow = Math.min(1, e.grow + dt * RA.grow_rate);
  }
}
/** 쓰러진 지 after초 넘은 개체를 치운다(사라짐 사건). keep은 남길 개체(마법사) */
export function sweepDead(A, E, keep, after) {
  for (let i = A.list.length - 1; i >= 0; i--) { const e = A.list[i]; if (e.dead && e.deadT > after && e !== keep) { emit(E, 'vanish', { id: e.id, x: e.x, z: e.z }); A.list.splice(i, 1); } }
}
/** 저장: 개체 목록. 다른 개체를 가리키는 칸(쫓는 상대 등)은 id로 */
export const actorRef = (A) => { const s = new Set(A.list); return (o) => (s.has(o) ? o.id : null); };
export function saveActors(A) { const ref = actorRef(A); return { nextId: A.nextId, list: A.list.map((e) => encFields(e, ref)) }; }
/** 복원: 먼저 개체를 모두 만들고 가리킴을 잇는다 */
export function loadActors(A, s) {
  const byId = new Map(), objs = s.list.map((raw) => { const o = {}; byId.set(raw.id, o); return o; }), deref = (id) => byId.get(id) || null;
  s.list.forEach((raw, i) => { for (const k of Object.keys(raw)) objs[i][k] = dec(raw[k], deref); });
  A.list.length = 0; A.list.push(...objs); A.nextId = s.nextId; return deref;
}
