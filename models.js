// 모양 — 거리장(여러 덩어리를 부드럽게 이어 붙인 것)에서 매끈한 표면을 뽑는다. 뼈마다 무게를 나눠 움직인다.
import * as THREE from 'three';
const V = (x, y, z) => [x, y, z];
import { rng } from './ground.js'; export { rng };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function primDist(p, x, y, z) {
  if (p.t === 'cap') { // 굵기가 변하는 막대
    const [a, b] = [p.a, p.b]; const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2]; const px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (p.ra + (p.rb - p.ra) * h);
  }
  if (p.t === 'ell') { const c = p.a, r = p.r, qx = (x - c[0]) / r[0], qy = (y - c[1]) / r[1], qz = (z - c[2]) / r[2]; const k0 = Math.hypot(qx, qy, qz), k1 = Math.hypot(qx / r[0], qy / r[1], qz / r[2]); return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; }
  if (p.t === 'tor') { const c = p.a, q = Math.hypot(x - c[0], z - c[2]) - p.R; return Math.hypot(q, (y - c[1]) * (p.fy ?? 1)) - p.r; }
  if (p.t === 'box') { const c = p.a, h = p.h, rr = p.rr ?? 0.04; let dx = x - c[0], dz = z - c[2]; if (p.ry) { const cs = Math.cos(p.ry), sn = Math.sin(p.ry); [dx, dz] = [dx * cs - dz * sn, dx * sn + dz * cs]; } const qx = Math.abs(dx) - h[0] + rr, qy = Math.abs(y - c[1]) - h[1] + rr, qz = Math.abs(dz) - h[2] + rr; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - rr; }
  if (p.t === 'roof') { const c = p.a, u = Math.abs(x - c[0]), v = y - c[1]; const sag = 0.1 * Math.cos((z - c[2]) * 1.1); const d1 = u * p.nx + (v - p.top + sag) * p.ny, d2 = -(u * p.nx + (v - p.top + p.th + sag) * p.ny); return Math.max(d1, d2, Math.abs(z - c[2]) - p.len, u - p.w); }
  return 1e3;
}
const col = new THREE.Color();
const lin = (h) => { col.set(h); return [col.r, col.g, col.b]; };
export function sculpt(prims, { cell, warp, tint, floor = -1e3, pad = 0.12, bones }) {
  for (const p of prims) p.c = lin(p.col);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of prims) {
    const pts = p.t === 'cap' ? [[p.a, p.ra], [p.b, p.rb]] : p.t === 'ell' ? [[p.a, Math.max(...p.r)]] : p.t === 'tor' ? [[p.a, p.R + p.r]] : p.t === 'box' ? [[p.a, Math.hypot(...p.h)]] : [[p.a, Math.max(p.w, p.len, p.top + 0.2)]];
    p.bb = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]];
    for (const [q, r] of pts) for (let i = 0; i < 3; i++) { p.bb[0][i] = Math.min(p.bb[0][i], q[i] - r); p.bb[1][i] = Math.max(p.bb[1][i], q[i] + r); }
    for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p.bb[0][i] - pad); hi[i] = Math.max(hi[i], p.bb[1][i] + pad); }
  }
  lo[1] = Math.max(lo[1], floor - cell * 2);
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / cell) + 1), N = n[0] * n[1] * n[2];
  const field = (x, y, z) => {
    let d = 1e3; for (const p of prims) { if (p.eye) continue; const b = p.bb, m = 0.22; if (x < b[0][0] - m || x > b[1][0] + m || y < b[0][1] - m || y > b[1][1] + m || z < b[0][2] - m || z > b[1][2] + m) continue; const e = primDist(p, x, y, z); d = p.cut ? Math.max(d, -e) : p.k ? smin(d, e, p.k) : Math.min(d, e); }
    if (warp && d < 0.2) d += warp(x, y, z); return Math.max(d, floor - y);
  };
  const g = new Float32Array(N); let i = 0;
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) g[i++] = field(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell);
  // 표면 그물
  const at = (x, y, z) => x + n[0] * (y + n[1] * z), vid = new Int32Array(N).fill(-1), pos = [], idx = [];
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    let mask = 0, cnt = 0, sx = 0, sy = 0, sz = 0; const c = []; for (let k = 0; k < 8; k++) { const v = g[at(x + (k & 1), y + ((k >> 1) & 1), z + (k >> 2))]; c.push(v); if (v < 0) mask |= 1 << k; }
    if (mask === 0 || mask === 255) continue;
    for (let a = 0; a < 8; a++) for (let b = 1; b < 8; b <<= 1) { const e = a | b; if (e === a || c[a] < 0 === c[e] < 0) continue; const t = c[a] / (c[a] - c[e]); sx += (a & 1) + (b === 1 ? t : 0); sy += ((a >> 1) & 1) + (b === 2 ? t : 0); sz += (a >> 2) + (b === 4 ? t : 0); cnt++; }
    vid[at(x, y, z)] = pos.length / 3; pos.push(lo[0] + (x + sx / cnt) * cell, lo[1] + (y + sy / cnt) * cell, lo[2] + (z + sz / cnt) * cell);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) {
    const s = g[at(x, y, z)] < 0;
    if (s !== g[at(x + 1, y, z)] < 0) quad(vid[at(x, y - 1, z - 1)], vid[at(x, y, z - 1)], vid[at(x, y, z)], vid[at(x, y - 1, z)], s);
    if (s !== g[at(x, y + 1, z)] < 0) quad(vid[at(x - 1, y, z - 1)], vid[at(x - 1, y, z)], vid[at(x, y, z)], vid[at(x, y, z - 1)], s);
    if (s !== g[at(x, y, z + 1)] < 0) quad(vid[at(x - 1, y - 1, z)], vid[at(x, y - 1, z)], vid[at(x, y, z)], vid[at(x - 1, y, z)], s);
  }
  const nV = pos.length / 3, nor = new Float32Array(nV * 3), cols = new Float32Array(nV * 3), si = new Uint16Array(nV * 4), sw = new Float32Array(nV * 4), e = cell * 0.6;
  for (let v = 0; v < nV; v++) {
    const [x, y, z] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
    let nx = field(x + e, y, z) - field(x - e, y, z), ny = field(x, y + e, z) - field(x, y - e, z), nz = field(x, y, z + e) - field(x, y, z - e); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; nor.set([nx, ny, nz], v * 3);
    let R = 0, G = 0, B = 0, W = 0; const bw = {};
    for (const p of prims) { if (p.cut || p.eye) continue; const d = Math.max(primDist(p, x, y, z), 0), w = Math.exp(-d * (p.sharp ?? 55)); R += p.c[0] * w; G += p.c[1] * w; B += p.c[2] * w; W += w; if (bones) { const u = Math.exp(-d * 26); bw[p.bone ?? 0] = Math.max(bw[p.bone ?? 0] ?? 0, u); } }
    let c = [R / W, G / W, B / W]; if (tint) c = tint(c, x, y, z, nx, ny, nz); cols.set(c, v * 3);
    if (bones) { const top = Object.entries(bw).sort((a, b) => b[1] - a[1]).slice(0, 4), S = top.reduce((m, q) => m + q[1], 0) || 1; top.forEach(([b, w], j) => { si[v * 4 + j] = +b; sw[v * 4 + j] = w / S; }); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.setIndex(idx);
  if (bones) { geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
  return geo;
}
// 가장자리에 하늘빛이 도는 재질
export function clay(o = {}) {
  const { rim = 0.34, ...q } = o, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, ...q });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n float rimv = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0); totalEmissiveRadiance += vec3(0.42,0.5,0.78) * rimv * ${rim.toFixed(2)} * (0.35 + 0.65*clamp(normal.y,0.0,1.0));`); };
  return m;
}
const noise3 = (x, y, z) => Math.sin(x * 1.7 + 1.3 * Math.sin(z * 2.1 + y)) * Math.cos(y * 2.3 + Math.sin(x * 1.9)) * Math.sin(z * 1.8 + 1.1 * Math.cos(x + y * 0.7));
const mix = (a, b, t) => a + (b - a) * t;

function rig(list) { const bones = list.map((b) => { const o = new THREE.Bone(); o.name = b.n; return o; }); list.forEach((b, i) => { const p = b.p == null ? null : list.findIndex((q) => q.n === b.p); const o = b.at, q = p == null ? [0, 0, 0] : list[p].at; bones[i].position.set(o[0] - q[0], o[1] - q[1], o[2] - q[2]); if (p != null) bones[p].add(bones[i]); }); return bones; }
function skinned(geo, mat, list) { const bones = rig(list), m = new THREE.SkinnedMesh(geo, mat); m.add(bones[0]); m.bind(new THREE.Skeleton(bones)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const b = {}; list.forEach((q, i) => (b[q.n] = bones[i])); return { mesh: m, b }; }

let wolfGeo = null;
const WB = [{ n: 'hips', at: V(0, 0.66, -0.34) }, { n: 'chest', p: 'hips', at: V(0, 0.68, 0.12) }, { n: 'head', p: 'chest', at: V(0, 0.86, 0.52) }, { n: 'tail', p: 'hips', at: V(0, 0.72, -0.56) },
  ...[['fl', 1, 1], ['fr', -1, 1], ['hl', 1, 0], ['hr', -1, 0]].flatMap(([k, s, f]) => [{ n: k + 'u', p: f ? 'chest' : 'hips', at: V(0.12 * s, 0.58, f ? 0.27 : -0.4) }, { n: k + 'l', p: k + 'u', at: V(0.135 * s, 0.33, f ? 0.25 : -0.35) }])];
const wi = (n) => WB.findIndex((b) => b.n === n);
export function makeWolf(seed = 1) {
  if (!wolfGeo) {
    const A = '#59606f', D = '#3f4553', L = '#c3bdb4', P = [];
    const cap = (a, b, ra, rb, c, bone, k = 0.1) => P.push({ t: 'cap', a, b, ra, rb, col: c, bone: wi(bone), k }), ell = (a, r, c, bone, k = 0.1) => P.push({ t: 'ell', a, r, col: c, bone: wi(bone), k });
    ell(V(0, 0.67, 0.2), [0.19, 0.245, 0.29], A, 'chest'); cap(V(0, 0.68, 0.15), V(0, 0.7, -0.36), 0.19, 0.145, A, 'hips', 0.14); ell(V(0, 0.67, -0.42), [0.165, 0.19, 0.21], A, 'hips');
    cap(V(0, 0.78, 0.36), V(0, 0.98, 0.62), 0.17, 0.125, D, 'chest', 0.12); ell(V(0, 0.82, 0.43), [0.195, 0.215, 0.18], A, 'chest'); ell(V(0, 0.62, 0.42), [0.12, 0.17, 0.12], L, 'chest');
    ell(V(0, 1.03, 0.72), [0.125, 0.112, 0.145], A, 'head', 0.06); cap(V(0, 0.985, 0.8), V(0, 0.955, 1.02), 0.074, 0.046, L, 'head', 0.07); cap(V(0, 1.02, 0.82), V(0, 0.99, 1.0), 0.045, 0.03, D, 'head', 0.03); ell(V(0, 0.985, 1.055), [0.03, 0.024, 0.026], '#15151a', 'head', 0.01);
    for (const s of [1, -1]) {
      ell(V(0.085 * s, 0.97, 0.7), [0.06, 0.075, 0.08], L, 'head', 0.06); cap(V(0.072 * s, 1.1, 0.68), V(0.1 * s, 1.29, 0.65), 0.05, 0.01, D, 'head', 0.03);
      const f = s > 0 ? 'fl' : 'fr', h = s > 0 ? 'hl' : 'hr';
      cap(V(0.115 * s, 0.58, 0.27), V(0.135 * s, 0.33, 0.25), 0.092, 0.055, A, f + 'u', 0.08); cap(V(0.135 * s, 0.33, 0.25), V(0.135 * s, 0.06, 0.28), 0.05, 0.038, L, f + 'l', 0.03); ell(V(0.135 * s, 0.042, 0.325), [0.055, 0.042, 0.082], L, f + 'l', 0.03);
      cap(V(0.105 * s, 0.6, -0.41), V(0.14 * s, 0.37, -0.35), 0.135, 0.066, A, h + 'u', 0.1); cap(V(0.14 * s, 0.37, -0.35), V(0.14 * s, 0.22, -0.52), 0.056, 0.038, D, h + 'l', 0.04); cap(V(0.14 * s, 0.22, -0.52), V(0.14 * s, 0.05, -0.47), 0.037, 0.034, L, h + 'l', 0.02); ell(V(0.14 * s, 0.04, -0.42), [0.052, 0.04, 0.08], L, h + 'l', 0.03);
    }
    cap(V(0, 0.74, -0.58), V(0, 0.54, -0.86), 0.066, 0.1, D, 'tail', 0.06); cap(V(0, 0.54, -0.86), V(0, 0.3, -0.98), 0.1, 0.018, L, 'tail', 0.06);
    wolfGeo = sculpt(P, { cell: 0.027, bones: WB, warp: (x, y, z) => 0.0085 * Math.sin(x * 46 + y * 21) * Math.sin(z * 34 - y * 39) * (y > 0.3 ? 1 : 0.2),
      tint: (c, x, y, z, nx, ny) => { const back = Math.max(0, ny) * (y > 0.55 && z < 0.62 ? 1 : 0), bel = Math.max(0, -ny) * (y > 0.35 && y < 0.75 ? 1 : 0), n = 1 + 0.16 * noise3(x * 19, y * 15, z * 13); return c.map((v, i) => mix(mix(v, v * 0.52, back), [0.56, 0.52, 0.47][i], bel * 0.75) * n); } });
  }
  const { mesh, b } = skinned(wolfGeo, clay({ roughness: 0.9 }), WB); const eyeM = new THREE.MeshStandardMaterial({ color: 0x241a0c, emissive: 0xffb02e, emissiveIntensity: 2.2 });
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0185, 10, 8), eyeM); e.position.set(0.066 * s, 0.195, 0.315); b.head.add(e); }
  const g = new THREE.Group(); g.add(mesh); return { g, mesh, b, eyeM, ph: seed * 1.7 };
}

const ZB = [{ n: 'root', at: V(0, 0, 0) }, { n: 'chest', p: 'root', at: V(0, 0.95, 0) }, { n: 'head', p: 'chest', at: V(0, 1.3, 0) }, { n: 'hat', p: 'head', at: V(0, 1.62, 0) }, { n: 'armR', p: 'chest', at: V(-0.22, 1.18, 0) }, { n: 'armL', p: 'chest', at: V(0.22, 1.18, 0) }];
const zi = (n) => ZB.findIndex((b) => b.n === n);
export function makeWizard() {
  const robe = '#2f4f9a', trim = '#d9a441', hat = '#5b3377', skin = '#e9b48e', white = '#efece4', P = [];
  const cap = (a, b, ra, rb, c, bone, k = 0.08, o) => P.push({ t: 'cap', a, b, ra, rb, col: c, bone: zi(bone), k, ...o }), ell = (a, r, c, bone, k = 0.05, o) => P.push({ t: 'ell', a, r, col: c, bone: zi(bone), k, ...o }), tor = (a, R, r, c, bone, o) => P.push({ t: 'tor', a, R, r, col: c, bone: zi(bone), k: 0.012, sharp: 120, ...o });
  cap(V(0, 0.02, 0), V(0, 0.98, 0), 0.4, 0.2, robe, 'root', 0.1); ell(V(0, 1.12, 0), [0.25, 0.18, 0.165], robe, 'chest', 0.1);
  cap(V(0, 1.0, -0.04), V(0, 1.26, -0.01), 0.27, 0.13, '#24387a', 'chest', 0.05, { sharp: 90 }); tor(V(0, 0.86, 0), 0.232, 0.026, trim, 'root'); tor(V(0, 0.06, 0), 0.4, 0.03, trim, 'root');
  ell(V(0, 1.43, 0.015), [0.145, 0.15, 0.145], skin, 'head', 0.03, { sharp: 90 }); ell(V(0, 1.415, 0.16), [0.032, 0.034, 0.036], '#df9c78', 'head', 0.02, { sharp: 100 });
  cap(V(0, 1.33, 0.1), V(0, 1.0, 0.2), 0.115, 0.022, white, 'head', 0.04, { sharp: 100 }); for (const s of [1, -1]) { cap(V(0.03 * s, 1.375, 0.155), V(0.13 * s, 1.33, 0.11), 0.03, 0.012, white, 'head', 0.02, { sharp: 120 }); cap(V(0.035 * s, 1.49, 0.135), V(0.1 * s, 1.5, 0.105), 0.018, 0.01, white, 'head', 0.01, { sharp: 140 }); ell(V(0.12 * s, 1.4, -0.03), [0.055, 0.12, 0.09], white, 'head', 0.04, { sharp: 80 }); }
  ell(V(0, 1.55, 0), [0.37, 0.03, 0.36], hat, 'hat', 0.05, { sharp: 80 }); cap(V(0, 1.56, 0), V(0, 1.86, -0.05), 0.165, 0.085, hat, 'hat', 0.05, { sharp: 80 }); cap(V(0, 1.86, -0.05), V(0.1, 2.08, -0.17), 0.085, 0.02, hat, 'hat', 0.05); tor(V(0, 1.6, -0.005), 0.163, 0.02, trim, 'hat');
  for (const [s, a] of [[-1, 'armR'], [1, 'armL']]) { cap(V(0.23 * s, 1.17, 0), V(0.34 * s, 0.98, 0.12), 0.085, 0.075, robe, a, 0.06); cap(V(0.34 * s, 0.98, 0.12), V(0.3 * s, 0.92, 0.33), 0.075, 0.105, robe, a, 0.05); tor(V(0.3 * s, 0.92, 0.345), 0.0, 0.0, trim, a); ell(V(0.3 * s, 0.925, 0.43), [0.052, 0.05, 0.06], skin, a, 0.015, { sharp: 120 }); }
  const geo = sculpt(P, { cell: 0.027, bones: ZB, floor: 0.015, warp: (x, y, z) => { const a = Math.atan2(x, z), r = Math.hypot(x, z); return y < 0.95 ? 0.02 * (1 - y) * Math.sin(a * 11 + Math.sin(y * 4)) * (r > 0.12 ? 1 : 0) : 0; },
    tint: (c, x, y, z, nx, ny) => { const a = Math.atan2(x, z), f = y < 0.95 ? 1 + 0.2 * Math.sin(a * 11 + Math.sin(y * 4)) * -1 * (1 - y) : 1, n = f * (1 + 0.08 * noise3(x * 12, y * 12, z * 12)) * (0.86 + 0.14 * ny); return c.map((v) => v * n); } });
  const { mesh, b } = skinned(geo, clay(), ZB), g = new THREE.Group(); g.add(mesh);
  for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1b1a22, roughness: 0.2 })); e.position.set(0.052 * s, 0.145, 0.146); b.head.add(e); }
  // 지팡이
  const st = new THREE.Group(), curve = new THREE.CatmullRomCurve3([[0, -0.95, 0], [0.02, -0.3, 0.01], [-0.015, 0.3, 0], [0.02, 0.72, 0], [0.1, 0.9, 0], [0.06, 1.03, 0], [-0.05, 0.98, 0]].map((p) => new THREE.Vector3(...p))); const wood = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.026, 8), new THREE.MeshStandardMaterial({ color: 0x6b4527, roughness: 0.8 })); wood.castShadow = true; st.add(wood);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.066, 0), new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x4bc6ff, emissiveIntensity: 1.6, roughness: 0.15, flatShading: true })); gem.position.set(0.03, 0.9, 0); st.add(gem); st.position.set(-0.08, -0.25, 0.44); b.armR.add(st);
  return { g, mesh, b, gem };
}

const VB = [{ n: 'root', at: V(0, 0, 0) }, { n: 'chest', p: 'root', at: V(0, 0.9, 0) }, { n: 'head', p: 'chest', at: V(0, 1.24, 0) }, { n: 'armR', p: 'chest', at: V(-0.19, 1.14, 0) }, { n: 'armL', p: 'chest', at: V(0.19, 1.14, 0) }];
export function makeVillager(look = 'maid') {
  const Lk = { maid: {}, chief: { dress: '#5a4a6b', apron: '#8b7a5a', vest: '#3f3550', sleeve: '#6b5a80', scarf: '#d9d5cc', hair: '#e8e4da', beard: '#e8e4da', w: 1.08, long: true }, smith: { dress: '#4a4038', apron: '#6b3f24', vest: '#6b3f24', sleeve: '#c9a37a', scarf: '#2b211b', hair: '#2b211b', beard: '#2b211b', w: 1.28 }, farmer: { dress: '#4f6b45', apron: '#55713f', vest: '#7a6a3a', sleeve: '#cfc09a', scarf: '#d8b25a', hair: '#7a4a28', w: 0.94, hat: true } }[look] ?? look, W = Lk.w ?? 1;
  const vi = (n) => VB.findIndex((b) => b.n === n), dress = Lk.dress ?? '#6f7d3f', apron = Lk.apron ?? '#e4d8bd', skin = Lk.skin ?? '#e8b08a', scarf = Lk.scarf ?? '#c4452f', hair = Lk.hair ?? '#5a3520', P = [];
  const cap = (a, b, ra, rb, c, bone, k = 0.07, o) => P.push({ t: 'cap', a, b, ra, rb, col: c, bone: vi(bone), k, ...o }), ell = (a, r, c, bone, k = 0.04, o) => P.push({ t: 'ell', a, r, col: c, bone: vi(bone), k, ...o });
  cap(V(0, 0.02, 0), V(0, 0.86, 0), look === 'maid' || Lk.long || Lk.skirt ? 0.33 : 0.23, 0.15 * W, dress, 'root', 0.1); ell(V(0, 1.04, 0), [0.19 * W, 0.19, 0.13 * W], Lk.sleeve ?? '#d9cdb2', 'chest', 0.06, { sharp: 80 }); ell(V(0, 1.0, 0.012), [0.165 * W, 0.16, 0.135 * W], Lk.vest ?? '#8a4a2c', 'chest', 0.03, { sharp: 100 });
  cap(V(0, 0.2, 0.17), V(0, 0.84, 0.06), 0.17, 0.1, apron, 'root', 0.03, { sharp: 110 }); P.push({ t: 'tor', a: V(0, 0.87, 0), R: 0.155, r: 0.022, col: apron, bone: vi('root'), k: 0.01, sharp: 120 });
  cap(V(0, 1.16, 0), V(0, 1.27, 0.01), 0.055, 0.05, skin, 'chest', 0.03, { sharp: 90 }); ell(V(0, 1.37, 0.02), [0.12, 0.13, 0.12], skin, 'head', 0.02, { sharp: 110 }); ell(V(0, 1.36, 0.14), [0.022, 0.022, 0.022], '#dc9672', 'head', 0.015, { sharp: 120 });
  ell(V(0, 1.42, -0.01), [0.138, 0.125, 0.132], scarf, 'head', 0.01, { sharp: 130 }); ell(V(0, 1.3, -0.12), [0.075, 0.07, 0.06], scarf, 'head', 0.03, { sharp: 100 }); cap(V(0.03, 1.28, -0.14), V(0.06, 1.12, -0.17), 0.035, 0.012, scarf, 'head', 0.02, { sharp: 120 }); for (const s of [1, -1]) cap(V(0.07 * s, 1.47, 0.085), V(0.115 * s, 1.36, 0.06), 0.028, 0.02, hair, 'head', 0.01, { sharp: 150 });
  for (const [s, a] of [[-1, 'armR'], [1, 'armL']]) { cap(V(0.19 * s, 1.13, 0), V(0.27 * s, 0.94, 0.06), 0.066 * W, 0.05 * W, Lk.sleeve ?? '#d9cdb2', a, 0.04, { sharp: 90 }); cap(V(0.27 * s, 0.94, 0.06), V(0.2 * s, 0.86, 0.26), 0.04 * W, 0.032 * W, skin, a, 0.02, { sharp: 110 }); ell(V(0.19 * s, 0.86, 0.3), [0.04, 0.038, 0.045], skin, a, 0.015); }
  if (Lk.beard) { cap(V(0, 1.31, 0.1), V(0, look === 'chief' || Lk.old ? 1.05 : 1.18, 0.14), 0.085, look === 'chief' || Lk.old ? 0.02 : 0.05, Lk.beard, 'head', 0.03, { sharp: 100 }); for (const s of [1, -1]) cap(V(0.03 * s, 1.345, 0.13), V(0.09 * s, 1.31, 0.09), 0.026, 0.012, Lk.beard, 'head', 0.02, { sharp: 120 }); }
  if (Lk.hat) { ell(V(0, 1.46, 0), [0.3, 0.025, 0.3], '#d8b25a', 'head', 0.03, { sharp: 90 }); cap(V(0, 1.46, 0), V(0, 1.58, -0.01), 0.14, 0.09, '#d8b25a', 'head', 0.03, { sharp: 90 }); P.push({ t: 'tor', a: V(0, 1.49, 0), R: 0.135, r: 0.018, col: '#8a4a2c', bone: vi('head'), k: 0.01, sharp: 120 }); }
  const geo = sculpt(P, { cell: Lk.cell ?? 0.024, bones: VB, floor: 0.015, warp: (x, y, z) => (y < 0.85 ? 0.018 * (1 - y) * Math.sin(Math.atan2(x, z) * 10 + Math.sin(y * 5)) : 0), tint: (c, x, y, z, nx, ny) => { const f = y < 0.85 ? 1 - 0.2 * (1 - y) * Math.sin(Math.atan2(x, z) * 10 + Math.sin(y * 5)) : 1; return c.map((v) => v * f * (0.9 + 0.1 * ny) * (1 + 0.07 * noise3(x * 14, y * 14, z * 14))); } });
  const { mesh, b } = skinned(geo, clay(), VB), g = new THREE.Group(); g.add(mesh); for (const s of [1, -1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 8, 6), new THREE.MeshStandardMaterial({ color: 0x1f1712, roughness: 0.2 })); e.position.set(0.043 * s, 0.145, 0.134); b.head.add(e); }
  return { g, mesh, b };
}

export function makeHouse(o = {}) {
  const w = o.w ?? 1.9, d = o.d ?? 2.3, h = 1.75, T = o.thatch ?? '#b88d4a', P = [];
  P.push({ t: 'box', a: V(0, h / 2, 0), h: [w, h / 2, d], rr: 0.12, col: '#d9c7a3', k: 0 }); P.push({ t: 'box', a: V(0, 0.16, 0), h: [w + 0.07, 0.2, d + 0.07], rr: 0.08, col: '#7f7c78', k: 0.04 });
  P.push({ t: 'box', a: V(0, h + 0.32, 0), h: [w * 0.62, 0.62, d - 0.05], rr: 0.1, col: '#d9c7a3', k: 0.1 });
  const top = 1.95, wd = w + 0.55, L = Math.hypot(top, wd); P.push({ t: 'roof', a: V(0, h - 0.32, 0), top, th: 0.34, w: wd, len: d + 0.42, nx: top / L, ny: wd / L, col: T, k: 0.06, sharp: 40 });
  P.push({ t: 'cap', a: V(0, h + 1.62, -d - 0.36), b: V(0, h + 1.62, d + 0.36), ra: 0.13, rb: 0.13, col: '#93692f', k: 0.08 }); P.push({ t: 'box', a: V(w * 0.45, h + 1.35, -d * 0.45), h: [0.27, 0.8, 0.27], rr: 0.06, col: '#8a8078', k: 0.03, sharp: 60 });
  const geo = sculpt(P, { cell: 0.095, floor: 0, pad: 0.25, warp: (x, y, z) => (y > h - 0.4 ? 0.022 * Math.sin(z * 17 + Math.sin(y * 5) * 1.4) + 0.02 * Math.sin((y + Math.abs(x) * 0.2) * 14) : 0.012 * noise3(x * 5, y * 5, z * 5)),
    tint: (c, x, y, z) => { const n = 1 + 0.2 * noise3(x * 4.4, y * 7, z * 15) + (y > h ? 0.12 * Math.sin(z * 23 + y * 6) : 0.05 * noise3(x * 9, y * 9, z * 9)); const dirt = y < 0.7 ? 0.72 + 0.4 * y : 1; return c.map((v) => v * n * dirt); } });
  const g = new THREE.Group(), m = new THREE.Mesh(geo, clay({ roughness: 1, rim: 0.06 })); m.castShadow = m.receiveShadow = true; g.add(m);
  const beam = new THREE.MeshStandardMaterial({ color: 0x4c3423, roughness: 0.9 }), bx = (sx, sy, sz, x, y, z, r = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), beam); b.position.set(x, y, z); b.rotation.z = r; b.castShadow = true; g.add(b); };
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.25, 0.45) });
  for (const s of [1, -1]) { const z = s * (d + 0.02); for (const x of [-w + 0.1, w - 0.1]) bx(0.15, h, 0.1, x, h / 2, z); bx(w * 2, 0.14, 0.1, 0, h - 0.06, z); bx(0.12, 1.25, 0.1, 0, h + 0.6, z); bx(0.1, 1.0, 0.08, w - 0.62, 1.12, z, -0.55 * s);
    const wn = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), glow); wn.position.set(-w * 0.45, 1.08, z + 0.045 * s); if (s < 0) wn.rotation.y = Math.PI; g.add(wn); bx(0.62, 0.07, 0.12, -w * 0.45, 0.8, z); bx(0.62, 0.07, 0.12, -w * 0.45, 1.36, z); bx(0.045, 0.52, 0.12, -w * 0.45, 1.08, z); for (const q of [-0.29, 0.29]) bx(0.07, 0.6, 0.12, -w * 0.45 + q, 1.08, z); }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.22, 0.1), new THREE.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.85 })); door.position.set(0.42, 0.72, d + 0.05); g.add(door); return g;
}
export function makeWell() {
  const P = []; const N = 13; for (let l = 0; l < 3; l++) for (let i = 0; i < N; i++) { const a = ((i + (l % 2) * 0.5) / N) * Math.PI * 2; P.push({ t: 'ell', a: V(Math.cos(a) * 0.8, 0.17 + l * 0.27, Math.sin(a) * 0.8), r: [0.21, 0.155, 0.21], col: ['#8d8a86', '#7b7a7c', '#9b948a'][(i * 7 + l * 3) % 3], k: 0.035 }); }
  const geo = sculpt(P, { cell: 0.06, floor: 0, tint: (c, x, y, z) => { const m = Math.max(0, noise3(x * 6, y * 4, z * 6)) * 0.5; return [mix(c[0], 0.13, m), mix(c[1], 0.2, m), mix(c[2], 0.06, m)]; } }), g = new THREE.Group(), m = new THREE.Mesh(geo, clay()); m.castShadow = m.receiveShadow = true; g.add(m);
  const wd = new THREE.MeshStandardMaterial({ color: 0x5b3d26, roughness: 0.9 }), add = (geo, x, y, z, rx = 0, rz = 0) => { const q = new THREE.Mesh(geo, wd); q.position.set(x, y, z); q.rotation.set(rx, 0, rz); q.castShadow = true; g.add(q); }; for (const s of [1, -1]) add(new THREE.CylinderGeometry(0.06, 0.07, 1.5, 8), s * 0.82, 1.3, 0); add(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 8), 0, 1.72, 0, 0, Math.PI / 2);
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(2.05, 0.05, 0.3), 0, 2.35 - i * 0.17, s * (0.14 + i * 0.24), s * 0.62); const wt = new THREE.Mesh(new THREE.CircleGeometry(0.68, 24), new THREE.MeshStandardMaterial({ color: 0x0c2230, roughness: 0.08, metalness: 0.4 })); wt.rotation.x = -Math.PI / 2; wt.position.y = 0.5; g.add(wt); return g;
}
export function makeCrate() {
  const g = new THREE.Group(), r = rng(5), mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }), cs = ['#9a6a3c', '#8a5c33', '#a67644', '#7f532e']; const plank = (sx, sy, sz, x, y, z, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz, 1, 1, 1), mat.clone()); m.material.color.set(c ?? cs[(r() * 4) | 0]); m.position.set(x + (r() - 0.5) * 0.012, y, z + (r() - 0.5) * 0.012); m.castShadow = m.receiveShadow = true; g.add(m); };
  for (let i = 0; i < 4; i++) { const y = 0.12 + i * 0.185; plank(0.76, 0.17, 0.05, 0, y, 0.39); plank(0.76, 0.17, 0.05, 0, y, -0.39); plank(0.05, 0.17, 0.76, 0.39, y, 0); plank(0.05, 0.17, 0.76, -0.39, y, 0); } for (let i = 0; i < 4; i++) plank(0.185, 0.05, 0.8, -0.3 + i * 0.2, 0.75, 0);
  for (const x of [1, -1]) for (const z of [1, -1]) plank(0.1, 0.8, 0.1, x * 0.38, 0.4, z * 0.38, '#6b4526'); return g;
}
export function makeTree(seed, kind) {
  const r = rng(seed), g = new THREE.Group(), trunk = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, -0.1, 0], [0.08, 0.7, 0.04], [-0.05, 1.5, 0.02], [0.06, 2.3, 0]].map((p) => new THREE.Vector3(...p))), 14, 0.17, 8), new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 1 })); trunk.castShadow = true; g.add(trunk);
  const cA = lin(kind ? '#7a8f35' : '#41683a'), cB = lin(kind ? '#d9a63f' : '#8fb04c'); const n = 6 + (r() * 3 | 0), geos = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + r(), R = i ? 0.62 + r() * 0.3 : 0, y = i ? 2.05 + r() * 0.8 : 2.95, s = 0.62 + r() * 0.35; const q = new THREE.SphereGeometry(s, 26, 18); const p = q.attributes.position, c = new Float32Array(p.count * 3); for (let j = 0; j < p.count; j++) { const x = p.getX(j), Y = p.getY(j), z = p.getZ(j), k = 1 + 0.2 * noise3(x * 6 + i, Y * 6, z * 6) + 0.08 * noise3(x * 17, Y * 17 + i, z * 17); p.setXYZ(j, x * k + Math.cos(a) * R, Y * k * 0.85 + y, z * k + Math.sin(a) * R); const t = Math.max(0, Math.min(1, (Y / s) * 0.5 + 0.45 + (k - 1) * 1.6)); c.set([0, 1, 2].map((m) => mix(cA[m], cB[m], t)), j * 3); } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.computeVertexNormals(); geos.push(q); }
  for (const q of geos) { const m = new THREE.Mesh(q, foliage()); m.castShadow = m.receiveShadow = true; g.add(m); }
  const LN = 95 * n, lf = new THREE.InstancedMesh(leafGeo(), leafMat(), LN), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), nv = new THREE.Vector3(), pv = new THREE.Vector3(), c = new THREE.Color(), tw = new THREE.Quaternion();
  for (let i = 0; i < LN; i++) { const q = geos[i % n], j = (r() * q.attributes.position.count) | 0; pv.fromBufferAttribute(q.attributes.position, j); nv.fromBufferAttribute(q.attributes.normal, j); pv.addScaledVector(nv, 0.02 + r() * 0.05); nv.x += (r() - 0.5) * 0.9; nv.y += (r() - 0.3) * 0.7; nv.z += (r() - 0.5) * 0.9; nv.normalize(); Q.setFromUnitVectors(up, nv); tw.setFromAxisAngle(up, r() * 6.28); Q.multiply(tw); const s = 0.75 + r() * 0.65; M.compose(pv, Q, new THREE.Vector3(s, s, s)); lf.setMatrixAt(i, M); c.fromBufferAttribute(q.attributes.color, j).multiplyScalar(0.85 + r() * 0.5); lf.setColorAt(i, c); } lf.receiveShadow = true; g.add(lf); return g;
}
// 잎덩이 하나: 울퉁불퉁한 공과 잎 아흔 장. 나무마다 이것을 여러 번 놓는다(자리는 fracture.js의 crown)
export function makeTuft(kind) {
  const r = rng(kind * 31 + 5), cA = lin(kind ? '#7a8f35' : '#41683a'), cB = lin(kind ? '#d9a63f' : '#8fb04c'), g = new THREE.SphereGeometry(1, 30, 20), p = g.attributes.position, C = new Float32Array(p.count * 3); for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), k = 1 + 0.2 * noise3(x * 4.6, y * 4.6, z * 4.6) + 0.08 * noise3(x * 13, y * 13, z * 13); p.setXYZ(j, x * k, y * k * 0.85, z * k); const t = Math.max(0, Math.min(1, y * 0.5 + 0.45 + (k - 1) * 1.6)); C.set([0, 1, 2].map((m) => mix(cA[m], cB[m], t)), j * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals();
  const P = [], N = [], K = [], I = [], L = leafGeo().attributes.position, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), nv = new THREE.Vector3(), pv = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Color(); for (let i = 0; i < 230; i++) { const j = (r() * p.count) | 0; pv.fromBufferAttribute(p, j); nv.fromBufferAttribute(g.attributes.normal, j); pv.addScaledVector(nv, 0.03 + r() * 0.06); nv.x += (r() - 0.5) * 0.9; nv.y += (r() - 0.3) * 0.7; nv.z += (r() - 0.5) * 0.9; nv.normalize(); Q.setFromUnitVectors(up, nv); T.setFromAxisAngle(up, r() * 6.28); Q.multiply(T); const s = (0.75 + r() * 0.65) * 1.02; M.compose(pv, Q, new THREE.Vector3(s, s, s)); c.fromBufferAttribute(g.attributes.color, j).multiplyScalar(0.85 + r() * 0.5); const o = P.length / 3; for (let q = 0; q < 4; q++) { v.fromBufferAttribute(L, q).applyMatrix4(M); P.push(v.x, v.y, v.z); N.push(nv.x, nv.y, nv.z); K.push(c.r, c.g, c.b); } I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); l.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); l.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); l.setIndex(I); const veil = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'if(vColor.g>3.){ if(mod(floor(gl_FragCoord.x)+2.*floor(gl_FragCoord.y),4.)>.5)discard; diffuseColor.rgb*=vColor.rgb/400.; } else diffuseColor.rgb*=vColor.rgb;'); }; return m; }; // 사람을 가리는 나무는 성기게 그린다
  return { ball: g, leaf: l, ballM: veil(new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true })), leafM: veil(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.95, vertexColors: true })) };
}
let fol; const foliage = () => (fol ??= clay({ roughness: 1 }));

let lg, lm; const leafGeo = () => (lg ??= (() => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.13, 0.07, 0.02, 0, 0, 0, 0.13, -0.07, 0.02, 0], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); q.setIndex([0, 2, 1, 0, 3, 2]); return q; })()); const leafMat = () => (lm ??= new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.95 }));
