// 천과 그 위의 물건, 그리고 떨어진 물건을 그린다. 무엇이 어디로 떨어졌는지는 마을이 이미 정했고, 여기서는 같은 법칙(phys.js)을 같은 처음부터 다시 흘려 보일 뿐이다
import { CLOTH, bodyOf, posts, start } from '../rest.js'; import { rot, makeBody } from '../phys.js'; import { size } from './apart.js'; import { cl } from './kit.js'; import { STUFF } from '../land.js'; void bodyOf;
const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
// 모서리를 깎은 돌: 고르지 않은 스무 면을 한 번 더 쪼갠다
export function stones(E) {
  const f = (1 + Math.sqrt(5)) / 2, V = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]], F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], U = (v) => { const l = Math.hypot(...v); return v.map((k) => k / l); };
  const make = (name, h, seed, mat) => { const bump = (v) => { const k = 1 + 0.10 * Math.sin(v[0] * 5.1 + seed) * Math.sin(v[1] * 4.3 + seed * 2) + 0.07 * Math.sin(v[2] * 7.7 + seed * 3); return [cl(v[0] * k, -0.86, 0.9) * h[0] * 1.12, cl(v[1] * k, -0.72, 0.8) * h[1] * 1.2 + h[1], cl(v[2] * k, -0.9, 0.86) * h[2] * 1.12]; }, T = []; for (const [a, b, c] of F) { const A = U(V[a]), B = U(V[b]), C = U(V[c]), m = (p, q) => U([p[0] + q[0], p[1] + q[1], p[2] + q[2]]), ab = m(A, B), bc = m(B, C), ca = m(C, A); for (const t of [[A, ab, ca], [ab, B, bc], [ca, bc, C], [ab, bc, ca]]) { const P = t.map(bump), u = P[1].map((v, i) => v - P[0][i]), w = P[2].map((v, i) => v - P[0][i]), n = U([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]), s = U(t[0].map((v, i) => v + t[1][i] + t[2][i])), g = n[0] * s[0] + n[1] * s[1] + n[2] * s[2] < 0 ? -1 : 1, d = ((Math.sin(P[0][0] * 91 + P[0][2] * 57 + seed) + 1) % 1) * 0.9 - 0.45; T.push([P, n.map((v) => v * g), mat, [d, d, d], [0, 0, 0]]); } } E.mesh(name, T); };
  make('stoneb', [0.095, 0.066, 0.08], 1.7, 3); make('pebb', [0.052, 0.036, 0.045], 4.1, 4); make('clod', [0.16, 0.075, 0.145], 2.3, 2); make('shard', [0.045, 0.011, 0.032], 7.3, 4); if (E.models.herb) E.recolor('herb', 'herbd', -0.4, { 1: 2 }, 1);
}
const mat = (q, c) => { const x = rot(q, [1, 0, 0]), y = rot(q, [0, 1, 0]), z = rot(q, [0, 0, 1]), t = rot(q, c); return [...x, 0, ...y, 0, ...z, 0, -t[0], -t[1], -t[2], 1]; };
export class Soft {
  // M: 물건 → [모델, 크기]
  constructor(E, M, batch) {
    this.E = E; this.M = M; this.pool = {}; this.C = {}; this.items = []; this.t = 0; this.M['조각'] = ['shard', 1];
    for (const ref in CLOTH) { const C = CLOTH[ref], cx = C.at[0], cz = C.at[2]; if (batch) batch(C, posts(C)); const f = E.flex('널천 ' + ref, C.nx, C.nz, (i) => (i === 1 || i === C.nx - 3 ? 35 : 33), (i, j) => (i === 1 || i === C.nx - 3 ? 0.3 : j === 0 || j === C.nz - 1 ? 0.7 : 1.5 + ((i * 5 + j * 3) % 4) * 0.12)); this.C[ref] = { C, f, o: E.prop({ model: '널천 ' + ref, x: cx, y: C.at[1], z: cz, r: 1.6, tall: 1 }), ph: null, sig: '', N: new Float32Array(C.nx * C.nz * 3), Q: new Float32Array(C.nx * C.nz * 3), cords: [0, 1, 2, 3].map(() => E.prop({ model: 'cordk', x: 0, y: 0, z: 0, r: 0.3, tall: 0.3, off: 1 })) }; }
  }
  prop(x) { const L = (this.pool[x] ??= []), [m, k] = this.M[x] ?? ['junk', 1]; let o = L.find((q) => q.off); if (!o) { o = this.E.prop({ model: m, scale: k, x: 0, y: 0, z: 0, r: 0.6, tall: 0.6, off: 1 }); L.push(o); } o.off = 0; o.abs = 0; return o; }
  put(x, p, q, more) { const o = this.prop(x), s = size(this.E, o.model), c = [s.cx ?? 0, (s.lo + s.hi) / 2, s.cz ?? 0], B = mat(q, c); o.x = p[0]; o.y = p[1]; o.z = p[2]; o.d = 0; o.B = Array(40).fill(B); this.items.push({ x: p[0], y: p[1], z: p[2], ...more }); return o; }
  draw(W, dt, speed, near) {
    this.t += dt; for (const x in this.pool) for (const o of this.pool[x]) o.off = 1; this.items.length = 0; const hide = new Set();
    for (const ref in this.C) {
      const S = this.C[ref], { C } = S; if (S.try) { this.trial(S, dt); continue; } const bed = W.linen?.[ref], S0 = W.store[ref] ?? {}, now = W.moves?.find((m) => m.ref === ref && m.t === W.t);
      if (now && now !== S.m && dt > 0) { S.m = now; if (speed > 0 && speed <= 4 && near(C)) { S.ph = start(now); S.live = 1; S.end = now.end + 0.05; S.names = Object.fromEntries(now.B.map((b) => [b[0], b[1]])); } }
      if (S.live && (S.ph.t >= S.end || speed > 4)) S.live = 0;
      const wind = W.sky === '바람' ? 5.5 : 0; if (!S.live) { const L = []; for (const x in S0) for (const l of S0[x]) for (let k = 0; k < Math.ceil(l.n - 1e-6); k++) { const o = bed?.b[l.k + '.' + k]; if (o) L.push([l.k + '.' + k, x, o[0], o[1], [0, 0, 0]]); } const sig = L.map((b) => b[0] + b[1]).join() + (bed ? bed.on.join('') : '') + wind + (S.m?.t ?? ''); if (sig !== S.sig || !S.ph) { S.sig = sig; const old = S.ph?.cloth; S.ph = start({ ref, P: bed?.P ?? null, on: bed?.on ?? [1, 1, 1, 1], B: L, wind: wind ? { v: wind, d: W.windway(), seed: 5 } : null }); if (old) S.ph.cloth.P.set(old.P); S.names = Object.fromEntries(L.map((b) => [b[0], b[1]])); S.home = L; S.calm = 0; } }
      const f = S.ph, go = near(C); if (go && speed > 0 && (S.live || wind || S.calm < 1.6)) { S.acc = Math.min(0.05, (S.acc ?? 0) + dt); S.calm = (S.calm ?? 0) + dt; while (S.acc >= 1 / 60) { S.acc -= 1 / 60; f.frame(); } if (!S.live && S.home) for (const b of f.B) { const h = S.home.find((q) => q[0] === b.id); if (h && (Math.abs(b.p[0] - h[2][0]) + Math.abs(b.p[2] - h[2][2]) > 0.05)) { b.p[0] += (h[2][0] - b.p[0]) * 0.2; b.p[2] += (h[2][2] - b.p[2]) * 0.2; b.v[0] *= 0.5; b.v[2] *= 0.5; } } }
      // 방금 떨어진 것은 다 떨어질 때까지 물리의 자리에 그린다
      if (S.live) for (const x in S0) for (const l of S0[x]) if (l.q && l.day === S.m.t) hide.add(l);
      for (const b of f.B) this.put(S.names[b.id], b.p, b.q, { k: +b.id.split('.')[0] }); this.weave(S);
    }
    for (const r in this.C) for (const x in W.store[r] ?? {}) for (const l of W.store[r][x]) if (l.q && !l.P && !hide.has(l)) this.put(x, [l.at[0], Math.max(l.at[1], 0.02), l.at[2]], l.q, { k: l.k });
  }
  // 놓아 보기: 지금 천의 모습에서 시작해, 손으로 놓은 것만 그 위에 더한다. 마을의 것은 건드리지 않는다
  open(W, ref) { const S = this.C[ref], L = []; const bed = W.linen?.[ref]; for (const x in W.store[ref] ?? {}) for (const l of W.store[ref][x]) for (let k = 0; k < Math.ceil(l.n - 1e-6); k++) { const o = bed?.b[l.k + '.' + k]; if (o) L.push([l.k + '.' + k, x, o[0], o[1], [0, 0, 0]]); } S.ph = start({ ref, P: bed?.P ?? null, on: bed?.on ?? [1, 1, 1, 1], B: L, wind: null }); S.names = Object.fromEntries(L.map((b) => [b[0], b[1]])); S.try = 1; S.n = 0; S.live = 0; S.said = 0; return S; }
  drop(ref, x, p) { const S = this.C[ref], id = 't' + ++S.n, b = makeBody(id, bodyOf(x), p, [0.02, 0.3 * ((S.n % 5) - 2) * 0.3, 0.02, 1]); const l = Math.hypot(...b.q); b.q = b.q.map((v) => v / l); S.names[id] = x; S.ph.add(b); if (S.ph.B.length > 26) S.ph.B.shift(); }
  shut(ref) { const S = this.C[ref]; S.try = 0; S.ph = null; S.sig = ''; }
  trial(S, dt) {
    const f = S.ph; S.acc = Math.min(0.05, (S.acc ?? 0) + dt); while (S.acc >= 1 / 60) { S.acc -= 1 / 60; if (f.B.every((b) => b.still > 40) && !f.wind && f.t > 3 && f.cloth.ties.every((T) => !T.on || T.f < f.cloth.tie * 0.95)) { S.acc = 0; break; } f.frame(); }
    for (const e of f.ev.splice(0)) { if (e.s === '깨짐') { const i = f.B.indexOf(e.b); if (i < 0) continue; f.B.splice(i, 1); for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4, id = 't' + ++S.n, b = makeBody(id, bodyOf('조각'), [e.b.p[0] + Math.cos(a) * 0.04, e.b.p[1] + 0.02 + k * 0.004, e.b.p[2] + Math.sin(a) * 0.04], [0, Math.sin(a / 2), 0, Math.cos(a / 2)], [Math.cos(a) * 0.7, 0.5, Math.sin(a) * 0.7]); S.names[id] = '조각'; f.add(b); } } S.told?.(e, S.names[e.id]); }
    for (let i = f.B.length - 1; i >= 0; i--) { const b = f.B[i]; if (b.p[1] < -0.28 && !b.wet) { b.wet = 1; this.E.motes?.(b.p[0], b.p[2], 0.4, 10, [0.55, 0.75, 0.9], 1.1, 0.7); this.E.ring?.(b.p[0], -0.13, b.p[2], 0.8, [0.5, 0.7, 0.85], 0.8, 0.5); S.told?.({ s: '빠짐' }, S.names[b.id]); } if (b.p[1] < -1.2) f.B.splice(i, 1); }
    for (const b of f.B) this.put(S.names[b.id], b.p, b.q, {}); this.weave(S);
  }
  weave(S) {
    const { C, f, ph } = S, { nx, nz, P, ties } = ph.cloth, N = S.N, Q = S.Q, g = (i, j, q) => P[(cl(j, 0, nz - 1) * nx + cl(i, 0, nx - 1)) * 3 + q]; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3, a = [0, 1, 2].map((q) => g(i + 1, j, q) - g(i - 1, j, q)), b = [0, 1, 2].map((q) => g(i, j + 1, q) - g(i, j - 1, q)); let n = [b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]]; const l = Math.hypot(...n) || 1; for (let q = 0; q < 3; q++) { N[k + q] = n[q] / l; Q[k + q] = P[k + q] - C.at[q]; } } f.set(Q, N);
    ties.forEach((T, i) => { const o = S.cords[i], k = T.k * 3, d = [P[k] - T.a[0], P[k + 1] - T.a[1], P[k + 2] - T.a[2]], q = posts(C)[i]; o.off = T.on ? 0 : 1; if (!T.on) return; const A = [q[0], C.at[1], q[1]], v = [P[k] - A[0], P[k + 1] - A[1], P[k + 2] - A[2]], l = Math.hypot(...v) || 0.01, u = v.map((e) => e / l), s = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], w = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]], wl = Math.hypot(...w); const W1 = w.map((e) => e / wl), H = [W1[1] * u[2] - W1[2] * u[1], W1[2] * u[0] - W1[0] * u[2], W1[0] * u[1] - W1[1] * u[0]]; o.x = A[0]; o.y = A[1]; o.z = A[2]; o.d = 0; o.B = Array(40).fill([...W1, 0, ...H, 0, ...v, 0, 0, 0, 0, 1]); void d; });
  }
}
export { makeBody, STUFF, ID };
