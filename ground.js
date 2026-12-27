// 땅: 어디가 풀이고 어디가 길인가. 그리는 쪽과 규칙이 같은 것을 쓴다
import { COURT } from './scenes.js'; import { GRASS as K } from './laws.js';
export const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9), (((s ^= s >>> 13) >>> 0) % 1e6) / 1e6);
const lerp = (a, b, k) => a + (b - a) * k;
export function field(R) {
  const perm = Array.from({ length: 4096 }, () => R()), h2 = (i, j) => perm[(i * 73 + j * 151) & 4095];
  const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
  const fb = (x, y) => ns(x, y) * 0.5 + ns(x * 2.1, y * 2.1) * 0.28 + ns(x * 4.3, y * 4.3) * 0.22;
  const paths = [[[3, 24], [2.2, 6], [0.6, 0.5], [-1.5, -3.5], [-6, -6]], [[24, -3], [8, 0], [1, 0]], [[-7, -7], [-24, -5]], [[-0.5, -3], [3.5, -9], [6, -24]]];
  const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const mask = (x, z) => { let d = Math.hypot(x, z + 0.8) - 2.7; for (const p of paths) for (let i = 1; i < p.length; i++) d = Math.min(d, seg(x, z, p[i - 1], p[i]) - 1.05); d = Math.min(d, Math.hypot(x - COURT.x, z - COURT.z) - COURT.r); return d + (fb(x * 0.9 + 20, z * 0.9 + 20) - 0.5) * 1.5; };
  return { ns, fb, mask };
}
export const LAND = field(rng(11));
export const CELL = 0.5, SIDE = 72, HALF = (SIDE * CELL) / 2; // 가로세로 36m
export const cellOf = (x, z) => { const i = Math.floor((x + HALF) / CELL), j = Math.floor((z + HALF) / CELL); return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? -1 : j * SIDE + i; };
export const spotOf = (c) => [((c % SIDE) + 0.5) * CELL - HALF, (Math.floor(c / SIDE) + 0.5) * CELL - HALF];
// 풀 한 칸: fuel 남은 풀 · W 물기(이슬은 자리마다 다르게 맺힌다) · T 온도 · on 타는 칸
export function meadow() { const n = SIDE * SIDE, g = { fuel: new Float32Array(n), W: new Float32Array(n), T: new Float32Array(n).fill(12), f0: null, on: new Set(), warm: new Set(), rev: 0 }; for (let c = 0; c < n; c++) { const [x, z] = spotOf(c), m = LAND.mask(x, z); g.fuel[c] = m > 0.12 ? Math.min(1, 0.55 + m * 0.5) : 0; g.W[c] = Math.max(0, Math.min(0.9, (LAND.fb(x * 0.32 + 7, z * 0.32 + 3) - 0.25) * 2)); } g.f0 = g.fuel.slice(); return g; }
export function around(x, z, r, f) { const n = Math.ceil(r / CELL) + 1, i0 = Math.floor((x + HALF) / CELL), j0 = Math.floor((z + HALF) / CELL); for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) { if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) continue; const c = j * SIDE + i, [X, Z] = spotOf(c), d = Math.hypot(X - x, Z - z); if (d <= r) f(c, d); } }
export const soak = (g, x, z, r) => { let out = 0; around(x, z, r, (c) => { if (g.on.delete(c)) out++; if (g.fuel[c] > 0) { g.W[c] = 1; g.T[c] = 12; } }); if (r > 0) g.rev++; return out; };
void K;
