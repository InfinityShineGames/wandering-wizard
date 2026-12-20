// 날아가는 것 — 화염구(ball) · 화살(arrow). 자리 · 속도 · 맞음 검사. 맞았을 때의 일은 부른 쪽(2-rules)이 넘긴 함수가 한다.
import { C, WM, kOf } from './grid.js';
import { encFields, dec } from '../0-base/save.js';

export function createMissiles() { return { balls: [], arrows: [], nextId: 1 }; }
export function clearMissiles(M) { M.balls.length = 0; M.arrows.length = 0; }
export function addBall(M, b) { b.id = M.nextId++; M.balls.push(b); return b; }
export function addArrow(M, a) { a.id = M.nextId++; M.arrows.push(a); return a; }
/** B: data/rules.json의 missiles.ball, treeTop: 나무가 화염구를 막는 높이 */
function ballHit(g, b, B, treeTop) { const k = kOf(b.x, b.z); if (b.x < 0 || b.z < 0 || b.x > WM || b.z > WM) return true; if (g.tree[k] > 0 && b.y < treeTop) return true; return g.hgt[k] * C > b.y - B.clear; }
/** 화염구를 민다. 땅 · 블록 · 개체에 닿거나 다 날면 onHit(b, x, z, y, target)(벽에 닿았으면 조금 물러난 자리). B: data/rules.json의 missiles.ball */
export function stepBalls(M, g, A, skip, dt, B, treeTop, onHit) {
  if (dt <= 0) return;
  for (let i = M.balls.length - 1; i >= 0; i--) {
    const b = M.balls[i], delay = Math.min(dt,b.wait || 0);
    if (delay>0) b.wait -= delay;
    if (dt <= delay) continue;
    const st = B.speed * (b.pace ?? 1) * (dt-delay); let hit = false, target = null;
    // 틀: 한 걸음을 0.2 m 이하로 쪼개 맞음을 본다(빠른 화염구가 얇은 벽을 건너뛰지 않게)
    for (let s = 0, n = Math.max(1, Math.ceil(st / 0.2)); s < n && !hit; s++) {
      const q = st / n; b.x += b.ux * q; b.z += b.uz * q; b.trav += q; b.y = B.y0 - B.drop * Math.min(1, b.trav / b.len);
      hit = b.trav >= b.len || ballHit(g, b, B, treeTop);
      if (!hit) for (const e of A.list) if (e !== skip && !e.dead && e.grow >= 1 && Math.hypot(e.x - b.x, e.z - b.z) < e.r + B.r) { target = e; hit = true; break; }
    }
    if (hit) { M.balls.splice(i, 1); const back = ballHit(g, b, B, treeTop) ? B.back : 0; onHit(b, b.x - b.ux * back, b.z - b.uz * back, b.y, target); }
  }
}
/** 화살을 민다. 다 날거나 블록 · 나무에 박히면 사라지고, target(e, a)가 참인 개체에 닿으면 onHit(a, e). AR: data/rules.json의 missiles.arrow */
export function stepArrows(M, g, A, dt, AR, target, onHit) {
  for (let i = M.arrows.length - 1; i >= 0; i--) {
    const a = M.arrows[i], st = AR.speed * dt; a.x += a.ux * st; a.z += a.uz * st; a.left -= st; const k = kOf(a.x, a.z);
    let done = a.left <= 0 || a.x < 0 || a.z < 0 || a.x > WM || a.z > WM || g.hgt[k] * C > a.y || g.tree[k] > 0;
    if (!done) for (const e of A.list) if (!e.dead && target(e, a) && Math.hypot(e.x - a.x, e.z - a.z) < e.r + AR.r) { onHit(a, e); done = true; break; }
    if (done) { const j = M.arrows.indexOf(a); if (j >= 0) M.arrows.splice(j, 1); }
  }
}
/** 저장: 날고 있는 화염구 · 화살(쏜 개체는 id로 — refOf는 개체 목록의 가리킴) */
export function saveMissiles(M, refOf) { return { nextId: M.nextId, balls: M.balls.map((b) => encFields(b, refOf)), arrows: M.arrows.map((a) => encFields(a, refOf)) }; }
export function loadMissiles(M, s, deref) { M.nextId = s.nextId; M.balls = s.balls.map((b) => dec(b, deref)); M.arrows = s.arrows.map((a) => dec(a, deref)); }
