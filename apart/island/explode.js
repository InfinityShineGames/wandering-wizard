// 벌리기의 셈. 그리는 것은 모르고, 조각(X.all)과 부위(X.groups)의 숫자만 본다. 다른 그리는 도구에 붙일 때는 이 파일과 pieces.js 의 build 만 가져간다
import { ext } from './pieces.js';
const sm = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// 조각마다 미리 정해 두는 것: D1 부위가 나가는 길, D2 부위 안에서 조각이 벌어지는 길, U1 U2 층층이 볼 때의 길, t0 t1 짓는 때
export function prepare(X) {
  const B = X.big; for (const g of X.groups) { const L = [1e9, 1e9, 1e9], H = [-1e9, -1e9, -1e9]; for (const a of g.S) { const e = ext(a); a.e = e; for (let i = 0; i < 3; i++) { L[i] = Math.min(L[i], a.c[i] - e[i]); H[i] = Math.max(H[i], a.c[i] + e[i]); } } g.L = L; g.H = H; g.big = Math.hypot(...H.map((q, i) => q - L[i])); const s = H.map((q, i) => q - L[i]), m = Math.max(...s); g.x = s.map((q) => Math.max(0.55, Math.min(5, (0.30 * m) / (q + 1e-3)))); if (g.S.length === 1) g.x = [0, 0, 0]; }
  // 층층이: 낮은 것부터 한 층씩 띄운다. 같은 lv 는 같은 층
  const T = [...new Set(X.groups.map((g) => g.lv))].sort((a, b) => a - b); let y = 0; const top = new Map(); T.forEach((l, i) => { const S = X.groups.filter((g) => g.lv === l), lo = Math.min(...S.map((g) => g.L[1])), hi = Math.max(...S.map((g) => g.H[1])); top.set(l, i ? y - lo : 0); y = (i ? y : lo) + (hi - lo) + B * (X.flat ? 0.2 : 0.09); });
  const R = X.groups.map((g) => g).sort((a, b) => a.seq - b.seq); const O = []; for (const g of R) O.push(...[...g.S].sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0) || a.c[1] - a.e[1] - (b.c[1] - b.e[1]) || a.c[0] - b.c[0])); let w = 0; const W = new Map(); for (const g of R) { const q = Math.sqrt(g.S.length) + 2; W.set(g, [w, q]); w += q; } const N = new Map(); for (const a of O) { const n = N.get(a.g) ?? 0, [s, q] = W.get(a.g); a.t0 = (s + (q * 0.75 * n) / a.g.S.length) / w; a.t1 = a.t0 + (q * 0.25) / w; N.set(a.g, n + 1); } X.order = R;
  for (const g of X.groups) { g.up = top.get(g.lv); for (const a of g.S) { const f = X.flat || !g.dir.some(Boolean); a.D1 = f ? [0, 0, 0] : g.dir.map((q) => q * B * 0.5); a.D2 = [0, 0, 0]; if (g.each) a.D2 = a.own.map((q) => q * B * (a.kind === 'mesh' ? 0.62 : 0.72)); else if (a.kind === 'mesh') a.D2 = a.dir.map((q, i) => q * a.I.big * 0.8 + (a.I.c[i] - g.c[i]) * 0.5 + g.dir[i] * B * 0.22); else a.D2 = a.c.map((q, i) => (q - g.c[i]) * g.x[i] + g.dir[i] * B * 0.26); a.U1 = [0, g.up, 0]; a.U2 = [a.c[0] * 0.75, 0, a.c[2] * 0.75]; if (X.flat) { a.U1 = [0, 0, 0]; a.U2 = [a.D2[0] * 0.25, g.up, a.D2[2] * 0.25]; } } }
  X.end = X.all.length < 2;
}
// 막대 v(0~1)를 두 단계로 나눈다. 앞 절반은 부위끼리, 뒤 절반은 조각끼리 벌어진다. 조각이 적은 것은 한 단계다
export const stages = (X, v) => (X.flat ? [0, sm(v)] : [sm(v * 2), sm(v * 2 - 1)]);
// 조각마다 옮길 거리 a.d3 와 안 보임 a.off 를 적는다. tall 은 화면이 길쭉한 만큼 위로 더 벌리는 배율
export function place(X, mode, v, { shown = () => true, tall = 1 } = {}) {
  const [e1, e2] = mode === 'make' ? [0, 0] : stages(X, v), A = mode === 'up' ? ['U1', 'U2'] : ['D1', 'D2'], ky = mode === 'out' ? tall : 1; let lo = 1e9;
  for (const a of X.all) {
    const p = a[A[0]], q = a[A[1]], d = (a.d3 ??= [0, 0, 0]); a.off = !shown(a); for (let i = 0; i < 3; i++) d[i] = (p[i] * e1 + q[i] * e2) * (i === 1 ? ky : 1);
    if (mode !== 'make') { lo = Math.min(lo, a.c[1] - a.e[1] + d[1]); continue; }
    const t = Math.max(0, Math.min(1, (v * 1.001 - a.t0) / (a.t1 - a.t0))), u = 1 - sm(t), g = a.g.dir, side = (w) => Math.sign(w) * u * X.big * 0.28 * Math.min(1, Math.abs(w) * 2); if (t <= 0) a.off = true; d[0] = side(g[0]); d[1] = u * X.big * 0.3; d[2] = side(g[2]);
  }
  // 바닥 밑으로 내려간 만큼 통째로 올린다
  X.lift = mode === 'make' ? 0 : Math.max(0, -lo); if (X.lift) for (const a of X.all) a.d3[1] += X.lift;
  for (const g of X.groups) { let n = 0, t = -1e9; const c = [0, 0, 0]; for (const a of g.S) if (!a.off) { n++; for (let i = 0; i < 3; i++) c[i] += a.c[i] + a.d3[i]; t = Math.max(t, a.c[1] + a.d3[1] + a.e[1]); } g.now = n ? [c[0] / n, c[1] / n, c[2] / n, t] : null; }
}
