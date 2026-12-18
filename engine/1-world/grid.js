// 칸 세계 — 88×88칸(한 칸 0.5 m). 칸마다 높이 · 재질 · 맨 위 블록 체력(손상) · 나무 체력.
// 이 모듈의 데이터(g)는 이 모듈의 함수로만 바꾼다. 바뀐 칸은 g.changed에 모아 메시지(changed.cells)로 나간다.
import { clamp } from '../0-base/math.js';
import { emit } from '../0-base/events.js';

export const C = 0.5, G = 88, WM = 44;

/** mats: data/world.json의 materials(재질 번호 → {hp}) */
export function createGrid(mats) {
  return { hgt: new Uint8Array(G * G), vtype: new Uint8Array(G * G), topHp: new Uint8Array(G * G), blk: new Uint8Array(G * G),
    tree: new Int8Array(G * G), mats, changed: new Set(), rise: new Set(), all: true };
}
const hpOf = (g, t) => (g.mats[t] ? g.mats[t].hp : 0);
export const kOf = (x, z) => clamp(Math.floor(x / C), 0, G - 1) + clamp(Math.floor(z / C), 0, G - 1) * G;
export const cx = (k) => (k % G + 0.5) * C;
export const cz = (k) => (((k / G) | 0) + 0.5) * C;
const touch = (g, k) => { g.changed.add(k); };
function setBlk(g, k) { g.blk[k] = (g.hgt[k] > 0 || g.tree[k] > 0) ? 1 : 0; }
/** 모두 비운다(새 세계) */
export function clearGrid(g) { g.hgt.fill(0); g.vtype.fill(0); g.topHp.fill(0); g.blk.fill(0); g.tree.fill(0); g.changed.clear(); g.rise.clear(); g.all = true; }
/** 칸 k를 재질 t, 높이 h 기둥으로 */
export function setCol(g, k, t, h, rise) { g.vtype[k] = t; g.hgt[k] = h; g.topHp[k] = hpOf(g, t); setBlk(g, k); touch(g, k); if (rise) g.rise.add(k); }
export const solidAt = (g, x, z) => { const i = Math.floor(x / C), j = Math.floor(z / C); if (i < 0 || j < 0 || i >= G || j >= G) return 9; return g.blk[i + j * G]; };
export const blocked = (g, k) => g.blk[k];
export const height = (g, k) => g.hgt[k];
export const material = (g, k) => g.vtype[k];
export const treeAt = (g, k) => g.tree[k] > 0;
/** 기둥 k에 피해 n. 맨 위 블록부터 체력을 깎고, 부서진 블록 수를 돌려준다 */
export function dmgCol(g, E, k, n) {
  let rem = 0; const t = g.vtype[k], full = hpOf(g, t);
  while (n > 0 && g.hgt[k] > 0) { if (g.topHp[k] <= n) { n -= g.topHp[k]; g.hgt[k]--; g.topHp[k] = full; rem++; } else { g.topHp[k] -= n; n = 0; } }
  if (rem || n === 0) touch(g, k);
  if (!g.hgt[k]) setBlk(g, k);
  if (rem) emit(E, 'break', { k, mat: t, n: rem, h: g.hgt[k] });
  return rem;
}
export function addTree(g, k, hp) { if (g.blk[k]) return; g.tree[k] = hp || 2; setBlk(g, k); touch(g, k); }
/** 나무 k에 피해 d. 쓰러지면 tree_fall, 아니면 tree_hit */
export function dmgTree(g, E, k, d) {
  if (g.tree[k] <= 0) return;
  g.tree[k] = Math.max(-100, g.tree[k] - d); touch(g, k);
  if (g.tree[k] <= 0) { g.tree[k] = 0; setBlk(g, k); emit(E, 'tree_fall', { k }); } else emit(E, 'tree_hit', { k });
}
/** 바뀐 칸 목록(뷰로 감). all이면 전체 */
export function takeCells(g) {
  const keys = g.all ? null : [...g.changed];
  const out = [];
  const one = (k) => out.push([k, g.hgt[k], g.vtype[k], g.topHp[k], Math.max(0, g.tree[k]), g.rise.has(k) ? 1 : 0]);
  if (keys) keys.forEach(one); else for (let k = 0; k < G * G; k++) if (g.hgt[k] || g.tree[k] > 0) one(k);
  const all = g.all; g.all = false; g.changed.clear(); g.rise.clear();
  return { all, cells: out };
}

/** 집 벽 하나의 칸들을 f(k)로 돌린다(문 자리는 뺌). 1 m 격자 집을 0.5 m 칸으로 */
function houseWalls(H, f) {
  const { x, y, w, h, door } = H, x0 = 2 * x, x1 = 2 * (x + w) - 1, y0 = 2 * y, y1 = 2 * (y + h) - 1, ccx = x0 + w, ccy = y0 + h;
  const gap = (i, j, side) => (side === 'e' && i === x1 || side === 'w' && i === x0) && (j === ccy - 1 || j === ccy) || (side === 's' && j === y1 || side === 'n' && j === y0) && (i === ccx - 1 || i === ccx);
  const back = { e: 'w', w: 'e', n: 's', s: 'n' }[door];
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { if (i > x0 && i < x1 && j > y0 && j < y1) continue; if (gap(i, j, door) || (w >= 7 && gap(i, j, back))) continue; f(i + j * G); }
}
/** 세계 짓기: 집 · 폐허 · 나무. rnd는 늘 같은 씨앗(마을 모양이 매번 같게). village가 거짓이면 집이 없다 */
export function buildWorld(g, rnd, W, village) {
  const res = new Uint8Array(G * G);
  for (const H of village ? W.houses : []) {
    const x0 = 2 * H.x, x1 = 2 * (H.x + H.w) - 1, y0 = 2 * H.y, y1 = 2 * (H.y + H.h) - 1;
    for (let j = y0 - 2; j <= y1 + 2; j++) for (let i = x0 - 2; i <= x1 + 2; i++) if (i >= 0 && j >= 0 && i < G && j < G) res[i + j * G] = 1;
    houseWalls(H, (k) => setCol(g, k, H.mat, H.height));
  }
  for (const R of W.ruins) for (let j = 2 * R.b0; j <= 2 * R.b1 + 1; j++) for (let i = 2 * R.a0; i <= 2 * R.a1 + 1; i++) { res[i + j * G] = 1; const r = rnd.next(); if (r > 0.12) setCol(g, i + j * G, R.mat, 1 + (rnd.next() * 3 | 0)); }
  let n = 0;
  for (let t = 0; t < 1200 && n < 74; t++) {
    const i = 1 + (rnd.next() * (WM - 2) | 0), j = 1 + (rnd.next() * (WM - 2) | 0); if (Math.abs(i - 22) <= 2 || Math.abs(j - 22) <= 2) continue;
    const k = (2 * i + (rnd.next() < 0.5 ? 0 : 1)) + (2 * j + (rnd.next() < 0.5 ? 0 : 1)) * G; if (res[k] || g.blk[k]) continue;
    const e = Math.max(Math.abs(i - 22), Math.abs(j - 22)) / 22; if (e < 0.3) continue; if (rnd.next() < 0.12 + e * e * 0.9) { addTree(g, k); n++; }
  }
}
/** 무너진 집 벽을 다시 세운다. busy(k)가 참인 칸(개체가 있음)은 건너뛴다 */
export function rebuildHouses(g, W, busy) {
  for (const H of W.houses) houseWalls(H, (k) => { if (g.tree[k] > 0 || busy(k)) return; if (g.hgt[k] < H.height || g.vtype[k] !== H.mat) setCol(g, k, H.mat, H.height, true); });
}
