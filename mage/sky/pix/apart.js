// 한 점에 두 물건이 있을 수 없다. 겹친 것은 땅 위라면 옆으로 비켜 놓고, 선반이나 제단 위라면 무거운 것 위에 얹는다. 크기는 모델을 재서 안다
import { STUFF } from '../land.js';
const SIZE = new Map();
export function size(E, m) { let q = SIZE.get(m); if (q) return q; const M = E.models[m]; q = { r: 0.09, lo: 0, hi: 0.09, cx: 0, cz: 0 }; if (M?.raw) { const a = M.raw, k = M.k; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < a.length; i += 8) { const x = a[i] * k, y = a[i + 1] * k, z = a[i + 2] * k; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } q = { r: Math.sqrt((x1 - x0) * (z1 - z0)) / 2, lo: y0, hi: y1, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 }; } SIZE.set(m, q); return q; }
// L: [물건, 자리, 모델]. 자리의 x y z 를 고친다
export function apart(E, L, landH) {
  const cell = new Map(), key = (i, j) => i * 4096 + j, near = (x, z) => { const o = [], i = Math.floor(x * 2), j = Math.floor(z * 2); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const c = cell.get(key(i + a, j + b)); if (c) o.push(...c); } return o; };
  const T = L.map(([x, e, m], i) => ({ x, e, i, q: size(E, m), w: STUFF[x]?.w ?? 0.3, soft: !!STUFF[x]?.trash })).sort((a, b) => b.w - a.w || a.i - b.i);
  const hits = (t, x, y, z) => { const s = t.e.s ?? 1, lo = y + t.q.lo * s, hi = y + t.q.hi * s, r = t.q.r * s; let top = null; for (const o of near(x, z)) { if (o.x === t.x || (o.soft && t.soft)) continue; const S = o.e.s ?? 1, R = (r + o.q.r * S) * 0.82; if ((o.e.x - x) ** 2 + (o.e.z - z) ** 2 > R * R) continue; const a = o.e.y + o.q.lo * S, b = o.e.y + o.q.hi * S; if (lo < b - 0.012 && hi > a + 0.012) top = Math.max(top ?? -1e9, b); } return top; };
  for (const t of T) {
    const e = t.e, s = e.s ?? 1; let top = hits(t, e.x, e.y, e.z);
    if (top !== null) { const g = landH(e.x, e.z); let done = false; if (e.y + t.q.lo * s < g + 0.16 && !e.home) for (let k = 1; k <= 3 && !done; k++) for (let n = 0; n < 8 && !done; n++) { const a = n * 2.4 + t.i, d = (t.q.r * s + 0.09) * k * 0.95, x = e.x + Math.cos(a) * d, z = e.z + Math.sin(a) * d; if (hits(t, x, e.y + landH(x, z) - g, z) === null) { e.y += landH(x, z) - g; e.x = x; e.z = z; done = true; } } for (let k = 0; !done && k < 8; k++) { e.y = top - t.q.lo * s - 0.004; top = hits(t, e.x, e.y, e.z); if (top === null) done = true; } }
    const c = key(Math.floor(e.x * 2), Math.floor(e.z * 2)); if (!cell.has(c)) cell.set(c, []); cell.get(c).push(t);
  }
}
