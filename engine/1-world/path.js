// 길찾기 — A*(8방향), 도망 지도(적에게서 먼 쪽으로 흐르는 값), 개체를 목표로 움직이는 걸음.
// 쓰는 칸 데이터는 grid의 막힘(blk)을 읽기만 한다.
import { G, C, kOf, solidAt } from './grid.js';
import { los } from './actors.js';

class Heap {
  constructor() { this.k = []; this.v = []; this.lk = 0; }
  clear() { this.k.length = 0; this.v.length = 0; }
  get size() { return this.k.length; }
  push(k, v) { const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v); while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  pop() { const K = this.k, V = this.v, top = V[0]; this.lk = K[0]; const k = K.pop(), v = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let l = 2 * i + 1; if (l >= n) break; const r = l + 1; if (r < n && K[r] < K[l]) l = r; if (K[l] >= k) break; K[i] = K[l]; V[i] = V[l]; i = l; } K[i] = k; V[i] = v; } return top; }
}
// 틀: 8방향 걸음과 거리(대각 1.414 ≈ √2). 아래 A*의 0.414(= 1.414 - 1), 꺼내 보는 수 3500, 1e9 · 1e8(닿지 않음 표시), 작은 여유 1e-4 · 0.001도 길찾기 장치의 값이다.
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
export function createPath() {
  return { hA: new Heap(), hD: new Heap(), gS: new Float32Array(G * G), came: new Int32Array(G * G), seen: new Uint32Array(G * G), stamp: 0,
    dW: new Float32Array(G * G), flee: new Float32Array(G * G), fleeT: 0 };
}
function nb(blk, c, f) { const i = c % G, j = (c / G) | 0; for (const [di, dj, w] of DIRS) { const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= G || nj >= G) continue; const n = ni + nj * G; if (blk[n]) continue; if (di && dj && (blk[ni + j * G] || blk[i + nj * G])) continue; f(n, w); } }
/** A*: (sx,sz) → (tx,tz). 칸 가운데 점 목록, 못 가면 null */
export function astar(P, g, sx, sz, tx, tz) {
  const blk = g.blk, s = kOf(sx, sz), t = kOf(tx, tz); if (s === t) return []; if (blk[t]) return null;
  const { hA, gS, came, seen } = P; P.stamp++; const stamp = P.stamp; hA.clear(); gS[s] = 0; seen[s] = stamp; came[s] = -1; const ti = t % G, tj = (t / G) | 0;
  const h = (c) => { const dx = Math.abs(c % G - ti), dy = Math.abs(((c / G) | 0) - tj); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  hA.push(h(s), s); let it = 0;
  while (hA.size && it++ < 3500) { const c = hA.pop(); if (c === t) break; if (hA.lk > gS[c] + h(c) + 1e-4) continue; nb(blk, c, (n, w) => { const ng = gS[c] + w; if (seen[n] !== stamp || ng < gS[n]) { seen[n] = stamp; gS[n] = ng; came[n] = c; hA.push(ng + h(n), n); } }); }
  if (seen[t] !== stamp) return null; const out = []; for (let c = t; c !== s && c >= 0; c = came[c]) out.push([(c % G + 0.5) * C, (((c / G) | 0) + 0.5) * C]); return out.reverse();
}
// 같은 거리가 f32로 올림되면 같은 열쇠가 여러 경로에서 들어온다.
// 양의 간선만 있으므로 처음 유효하게 꺼낸 칸의 이웃은 한 번만 갱신한다.
function relax(P, blk, a) { const done = new Uint8Array(G*G), hD = P.hD; hD.clear(); for (let k = 0; k < G * G; k++) if (a[k] < 1e8 && !blk[k]) hD.push(a[k], k); while (hD.size) { const c = hD.pop(), kc = hD.lk; if (kc > a[c] || done[c]) continue; done[c] = 1; nb(blk, c, (n, w) => { const v = kc + w; if (v < a[n]) { a[n] = v; hD.push(v, n); } }); } }
/** 도망 지도를 다시 만든다. threats: 위협 개체 목록. F: data/rules.json의 ai.flee(위협에서 먼 값의 배율 k · 천장 cap) */
export function buildFlee(P, g, threats, F) {
  const blk = g.blk, dW = P.dW, flee = P.flee; dW.fill(1e9); let any = false;
  for (const w of threats) { dW[kOf(w.x, w.z)] = 0; any = true; } if (!any) return; relax(P, blk, dW);
  for (let k = 0; k < G * G; k++) flee[k] = blk[k] ? 1e9 : -F.k * Math.min(dW[k], F.cap); relax(P, blk, flee);
}
/** 칸 k 옆에서 도망 값이 가장 낮은 칸(없으면 -1) */
export function bestFlee(P, g, k) { let b = P.flee[k], bi = -1; nb(g.blk, k, (n) => { if (P.flee[n] < b - 0.001) { b = P.flee[n]; bi = n; } }); return bi; }
/** 다음에 갈 점: 보이면 곧장, 아니면 A* 길의 다음 점.
 *  틀(길 따라가기 장치): 몸 × 0.9 폭으로 보임 검사, 0.7초마다 · 목표가 1 m 넘게 움직이면 길을 다시 찾음, 0.18 m 안의 점은 지난 것으로 봄 */
export function getWay(P, g, e, tx, tz) {
  if (los(g, e.x, e.z, tx, tz, e.r * 0.9)) return [tx, tz];
  if (!e.path || e.pathT <= 0 || Math.abs(e.pgx - tx) + Math.abs(e.pgz - tz) > 1) { e.path = astar(P, g, e.x, e.z, tx, tz) || []; e.pathT = 0.7; e.pgx = tx; e.pgz = tz; }
  const p = e.path; while (p.length && (Math.hypot(p[0][0] - e.x, p[0][1] - e.z) < 0.18 || (p.length > 1 && los(g, e.x, e.z, p[1][0], p[1][1], e.r * 0.9)))) p.shift();
  return p.length ? p[0] : [tx, tz];
}
/** 이번 틱에 (tx,tz)로 spd만큼 가려는 의도를 둔다. 남은 거리를 돌려준다(틀: 0.03 m 안이면 닿음) */
export function moveTo(e, tx, tz, spd, dt) { const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz); if (d < 0.03 || dt <= 0) return d; const s = Math.min(spd, d / dt); e.dvx = dx / d * s; e.dvz = dz / d * s; e.face = Math.atan2(dx, dz); e.mv = s; return d; }
export function go(P, g, e, tx, tz, spd, dt) { const w = getWay(P, g, e, tx, tz); moveTo(e, w[0], w[1], spd, dt); }
/** 어슬렁: 가끔 둘레의 보이는 빈 점을 골라 걷는다. W: data/rules.json의 ai.wander. 틀: 점을 6번까지 골라 보고, 0.15 m 안이면 닿음 */
export function wander(g, rnd, e, dt, spd, rad, W) {
  e.wT -= dt;
  if (!e.wp || e.wT <= 0) { e.wp = null; e.wT = W.idle[0] + rnd.next() * W.idle[1]; if (rnd.next() < W.p) for (let t = 0; t < 6; t++) { const tx = e.x + (rnd.next() * 2 - 1) * rad, tz = e.z + (rnd.next() * 2 - 1) * rad; if (!solidAt(g, tx, tz) && los(g, e.x, e.z, tx, tz, e.r)) { e.wp = [tx, tz]; e.wT = W.walk[0] + rnd.next() * W.walk[1]; break; } } }
  if (e.wp && moveTo(e, e.wp[0], e.wp[1], spd, dt) < 0.15) e.wp = null;
}
/** 저장: 도망 지도와 다음 계산까지 남은 시간(A* 작업 공간은 부를 때마다 처음부터 쓰므로 뺀다) */
export function savePath(P) { return { flee: Array.from(P.flee), fleeT: P.fleeT }; }
export function loadPath(P, s) { P.flee.set(s.flee); P.fleeT = s.fleeT; }
