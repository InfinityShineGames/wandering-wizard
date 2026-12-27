// 유적의 모습 — 돌바닥, 무너진 담, 돌문, 마법 발생기, 받침. 규칙은 모른다.
import * as THREE from 'three'; import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './models.js'; import { HALL } from './ruins.js';
export const n3 = (x, y, z) => Math.sin(x * 1.7 + 1.3 * Math.sin(z * 2.1 + y)) * Math.cos(y * 2.3 + Math.sin(x * 1.9)) * Math.sin(z * 1.8 + 1.1 * Math.cos(x + y * 0.7));
export const stoneM = (o = {}) => new THREE.MeshStandardMaterial({ roughness: 0.92, vertexColors: true, ...o });
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.Color();
// 꼭짓점마다 때와 이끼를 입히고 겉을 거칠게 한다
export function weather(g, col = 0x8d8a92, amt = 0.03, seed = 0) {
  g = g.index ? g : g; const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), base = new THREE.Color(col), moss = new THREE.Color(0x5e7340);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = n3(x * 3.1 + seed, y * 3.1, z * 3.1), q = n3(x * 9 + seed, y * 9, z * 9); p.setXYZ(i, x + n.getX(i) * k * amt, y + n.getY(i) * k * amt, z + n.getZ(i) * k * amt); const m = Math.max(0, Math.min(1, (n.getY(i) - 0.35) * 0.9 + k * 0.7 - 0.12)); C.copy(base).multiplyScalar(0.86 + 0.16 * k + 0.1 * q).lerp(moss, m * 0.75); c.set([C.r, C.g, C.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
export const mesh = (g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; return q; };
export const bronze = () => new THREE.MeshStandardMaterial({ color: 0xb07a3c, roughness: 0.38, metalness: 0.85 });

export function buildRuin() {
  const R = rng(29), G = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = stoneM();
  const under = new THREE.Mesh(new THREE.PlaneGeometry(HALL.x * 2 + 0.7, HALL.z1 - HALL.z0 + 3.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3c4030, roughness: 1 })); under.position.set(0, 0.012, (HALL.z1 + HALL.z0) / 2 - 1.2); under.receiveShadow = true; G.add(under);
  // 바닥돌
  const fl = []; for (let z = HALL.z0 - 2.4; z < HALL.z1 + 0.3; z += 0.94) { let x = -HALL.x - 0.05 - R() * 0.4; while (x < HALL.x) { const w = 0.72 + R() * 0.7; if (!(z > HALL.z1 - 1.6 && R() < 0.4) && !(z < HALL.z0 - 0.4 && Math.abs(x + w / 2) > 1.7)) fl.push([Math.max(-HALL.x, x) + w / 2, z + 0.47, w]); x += w; } }
  const fg = new RoundedBoxGeometry(1, 1, 1, 3, 0.07), fm = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ roughness: 0.86 }), fl.length); fl.forEach(([x, z, w], i) => { Q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.018, (R() - 0.5) * 0.02, (R() - 0.5) * 0.018)); M.compose(V3(x, -0.05 + R() * 0.018, z), Q, V3(w - 0.055, 0.2, 0.885)); fm.setMatrixAt(i, M); fm.setColorAt(i, C.setHSL(0.6 + R() * 0.07 - (R() < 0.25 ? 0.42 : 0), 0.06 + R() * 0.05, 0.3 + R() * 0.12)); }); fm.receiveShadow = true; G.add(fm);
  // 담: 돌을 어긋나게 쌓고 앞쪽은 무너져 낮다
  const bl = []; const put = (x, y, z, w, h, d, ry = 0) => bl.push([x, y, z, w, h, d, ry]);
  for (const s of [-1, 1]) for (let z = HALL.z0, i = 0; z < HALL.z1 - 0.4; z += 1.12, i++) { const back = 1 - (z - HALL.z0) / (HALL.z1 - HALL.z0), n = s > 0 ? (back > 0.85 ? 3 : R() < 0.75 ? 1 : 0) : Math.max(R() < 0.8 ? 1 : 0, Math.round(back * 4.4 - 0.9 + R() * 0.9)); for (let k = 0; k < n; k++) put(s * (HALL.x + 0.32) + (R() - 0.5) * 0.06, 0.27 + k * 0.54, z + 0.55 + (k % 2) * 0.25, 0.62 + R() * 0.08, 0.53, 1.09, (R() - 0.5) * 0.05); }
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) for (let i = 0; i < 3; i++) { if (k === 5 && (i === 2 || (s < 0 && i === 1))) continue; put(s * (1.98 + i * 1.12 + (k % 2) * 0.2), 0.27 + k * 0.54, HALL.z0 - 0.3 + (R() - 0.5) * 0.05, 1.1, 0.53, 0.86 + R() * 0.08, (R() - 0.5) * 0.03); }
  for (let i = 0; i < 9; i++) { const a = R() * 6.28; put((R() < 0.5 ? -1 : 1) * (HALL.x + 1 + R() * 1.6), 0.18, HALL.z0 + R() * 13, 0.5 + R() * 0.4, 0.42, 0.55, a); }
  const bg = weather(new RoundedBoxGeometry(1, 1, 1, 4, 0.09), 0xffffff, 0.02), bm = new THREE.InstancedMesh(bg, stoneM(), bl.length); bl.forEach(([x, y, z, w, h, d, ry], i) => { Q.setFromEuler(new THREE.Euler(0, ry, 0)); M.compose(V3(x, y, z), Q, V3(w, h, d)); bm.setMatrixAt(i, M); bm.setColorAt(i, C.setHSL(0.62 + R() * 0.06 - (R() < 0.3 ? 0.45 : 0), 0.05 + R() * 0.05, 0.42 + R() * 0.12)); }); bm.castShadow = bm.receiveShadow = true; G.add(bm);
  // 문틀과 문짝
  const jm = (x, w, h, y) => G.add(mesh(weather(new RoundedBoxGeometry(w, h, 1.05, 5, 0.08), 0x9a959c, 0.035, x), S, x, y, HALL.z0 - 0.25)); jm(-1.5, 0.5, 2.9, 1.45); jm(1.5, 0.5, 2.9, 1.45); jm(0, 3.7, 0.56, 3.1);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.34, 0.16), transparent: true })); dark.position.set(0, 1.4, HALL.z0 - 0.62); G.add(dark);
  const glow = new THREE.MeshBasicMaterial({ color: 0x223 }), leaves = [-1, 1].map((s) => { const h = new THREE.Group(); h.position.set(s * 1.27, 0, HALL.z0 - 0.14); const d = mesh(weather(new RoundedBoxGeometry(1.25, 2.76, 0.26, 5, 0.05), 0x7f8294, 0.02, s * 3), S, -s * 0.635, 1.4, 0); h.add(d); for (const y of [0.55, 1.4, 2.25]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.022, 8, 26, Math.PI), glow); r.rotation.z = s * Math.PI / 2; r.position.set(-s * 1.25, y, 0.145); h.add(r); } G.add(h); return h; });
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), glow); crest.scale.y = 1.3; crest.position.set(0, 3.12, HALL.z0 + 0.32); G.add(crest);
  // 넘어진 기둥과 덩굴
  const col = mesh(shaft(2.6, 7), S, -HALL.x - 1.8, 0.42, 1.6); col.rotation.set(Math.PI / 2, 0, 0.5); G.add(col);
  const ivy = []; for (let i = 0; i < 260; i++) { const s = R() < 0.55 ? -1 : 1, st = Math.floor(R() * 4); const x0 = s * (2.1 + st * 0.75), y = 3.15 - Math.pow(R(), 0.7) * (1.3 + (st % 2) * 0.9); ivy.push([x0 + (R() - 0.5) * 0.42, y, HALL.z0 + 0.17 + R() * 0.06]); } const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 6, 4).scale(1, 0.95, 0.4), new THREE.MeshStandardMaterial({ roughness: 0.9 }), ivy.length); ivy.forEach(([x, y, z], i) => { Q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.9, (R() - 0.5) * 0.9, R() * 3)); M.compose(V3(x, y, z), Q, V3(1, 1, 1).multiplyScalar(0.7 + R() * 0.8)); im.setMatrixAt(i, M); im.setColorAt(i, C.setHSL(0.24 + R() * 0.07, 0.42, 0.15 + R() * 0.13)); }); im.castShadow = true; G.add(im);
  G.visible = false; return { G, leaves, glow, dark, lines: new THREE.Group(), k: 0 };
}
export function shaft(h, seed = 0) { // 홈이 파인 기둥, 위는 부러져 고르지 않다
  const g = new THREE.CylinderGeometry(0.4, 0.45, h, 40, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x), r = Math.hypot(x, z), f = r > 0.3 ? 1 - 0.055 * Math.pow(Math.abs(Math.sin(a * 6)), 0.6) : 1; if (y > h / 2 - 0.35) y += (n3(x * 4 + seed, 1, z * 4) * 0.3 - 0.06) * ((y - h / 2 + 0.35) / 0.35); p.setXYZ(i, x * f, y, z * f); } g.computeVertexNormals(); return weather(g, 0x9b96a0, 0.03, seed);
}
// 틈이 있는 담: 큰 돌을 두 단으로 쌓아 옆과 맞물린다
export function makeWall(h, seed) {
  const g = new THREE.Group(), S = stoneM(), k = Math.sin(seed * 5.3), H = [h * 0.46, h * 0.36, h * 0.2]; let y = 0; H.forEach((q, i) => { const m = mesh(weather(new RoundedBoxGeometry(0.93 + (i === 2 ? 0.05 : 0), q, 0.8 + (i === 2 ? 0.08 : 0) - i * 0.03, 6, 0.06), [0x9b96a0, 0x8c8894, 0xa6a1a8][i], 0.026, seed + i * 3), S, 0, y + q / 2, k * 0.03 * i); g.add(m); y += q; }); return g;
}
export function makePillar(h, seed) {
  if (h < 1.2) { const g = new THREE.Group(), S = stoneM(), k = Math.sin(seed * 5.3); g.add(mesh(weather(new RoundedBoxGeometry(0.93, h * 0.55, 0.74, 6, 0.08), 0x9b96a0, 0.03, seed), S, 0, h * 0.27, 0), mesh(weather(new RoundedBoxGeometry(0.9, h * 0.46, 0.66, 6, 0.08), 0x8c8894, 0.035, seed + 4), S, k * 0.05, h * 0.76, k * 0.03)); return g; }
  const g = new THREE.Group(), S = stoneM(); g.add(mesh(shaft(h - 0.3, seed), S, 0, 0.3 + (h - 0.3) / 2, 0), mesh(weather(new RoundedBoxGeometry(1.06, 0.34, 1.06, 5, 0.07), 0x8f8a95, 0.025, seed), S, 0, 0.17, 0)); g.rotation.y = seed * 1.3; return g; }
export function makeGen(core) {
  const g = new THREE.Group(), S = stoneM(), B = bronze(), col = { ice: [0.7, 2, 3.2], spark: [2, 1.8, 4.6], ember: [4, 1.5, 0.4], none: [1.5, 1.35, 1.9] }[core];
  g.add(mesh(weather(new RoundedBoxGeometry(1.25, 0.3, 1.25, 5, 0.08), 0x8f8a95, 0.03, 2), S, 0, 0.15, 0), mesh(weather(new THREE.CylinderGeometry(0.36, 0.5, 0.72, 8, 6), 0xa39ea6, 0.02, 5), S, 0, 0.64, 0), mesh(new THREE.CylinderGeometry(0.47, 0.4, 0.13, 32), B, 0, 1.03, 0));
  const ring = mesh(new THREE.TorusGeometry(0.5, 0.05, 12, 48), B, 0, 1.58, 0); g.add(ring); const r2 = mesh(new THREE.TorusGeometry(0.37, 0.026, 10, 40), B, 0, 1.58, 0); g.add(r2);
  for (const s of [-1, 1]) { const f = mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.6, 10), B, s * 0.43, 1.3, 0); f.rotation.z = -s * 0.15; g.add(f); }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(...col) })); gem.scale.y = 1.35; gem.position.set(0, 1.58, 0); g.add(gem);
  const nib = mesh(new THREE.ConeGeometry(0.09, 0.3, 12), B, 0, 1.13, -0.52); nib.rotation.x = -Math.PI / 2; g.add(nib); return { g, ring, r2, gem, col };
}
export function makePad(basin) {
  const g = new THREE.Group(), S = stoneM(), B = bronze(); B.emissive = new THREE.Color(0, 0, 0);
  g.add(mesh(weather(new THREE.CylinderGeometry(0.6, 0.68, 0.2, 28, 2), 0x8f8a95, 0.02, 3), S, 0, 0.1, 0)); const rim = mesh(new THREE.TorusGeometry(0.43, 0.055, 10, 44).rotateX(Math.PI / 2), B, 0, 0.23, 0); g.add(rim);
  const U = { k: { value: 0 }, top: { value: 0 }, on: { value: 0 }, w: { value: basin ? 1 : 0 }, t: { value: 0 } };
  const d = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 p;void main(){p=position.xz/.42;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float k,top,on,w,t;varying vec2 p;void main(){float r=length(p),a=atan(p.x,-p.y)/6.2832+.5;vec3 c=mix(vec3(.2,.13,.07),vec3(.05,.17,.24)+.1*sin(p.x*9.+t*2.)*sin(p.y*8.-t*1.6),w);
    float g=smoothstep(.6,.64,r)*(1.-smoothstep(.86,.9,r));c=mix(c,vec3(.03,.025,.05),g*.85);c+=g*step(a,top)*vec3(.24,.2,.6);c+=g*step(a,k)*vec3(.9,.8,2.6);float s=1.-smoothstep(0.,.05,abs(abs(p.x)*.9+abs(p.y)*.6-.24));c+=s*mix(vec3(.25,.17,.08),vec3(1.6,1.4,4.),max(k,on));gl_FragColor=vec4(c,1.);}` })); d.position.y = 0.226; g.add(d); return { g, U, B };
}
// 화로: 돌 받침 위 청동 그릇. 불은 view가 그린다.
export function makeBrazier() {
  const g = new THREE.Group(), S = stoneM(), B = bronze(), pr = [[0.14, 0], [0.34, 0.05], [0.46, 0.16], [0.5, 0.26], [0.46, 0.27], [0.4, 0.17], [0, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)); B.side = THREE.DoubleSide;
  g.add(mesh(weather(new THREE.CylinderGeometry(0.3, 0.42, 0.3, 10, 3), 0x8f8a95, 0.025, 4), S, 0, 0.15, 0), mesh(new THREE.LatheGeometry(pr, 36), B, 0, 0.28, 0));
  const coal = new THREE.MeshStandardMaterial({ color: 0x241d1b, roughness: 1, flatShading: true }); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.09 * Math.sqrt(i); const q = mesh(new THREE.IcosahedronGeometry(0.085 + (i % 3) * 0.018, 0), coal, Math.cos(a) * r, 0.46 + 0.03 * (i % 2), Math.sin(a) * r); q.rotation.set(i, i * 2, 0); g.add(q); } return { g, coal };
}
// 연못 둘레의 돌
export function makePond(r) {
  const R = rng(17), n = Math.round(r * 9), g = new RoundedBoxGeometry(1, 1, 1, 4, 0.12), im = new THREE.InstancedMesh(weather(g, 0xffffff, 0.03, 2), stoneM(), n), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), G = new THREE.Group();
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, q = r + 0.08 + (R() - 0.5) * 0.08; Q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.1, -a + (R() - 0.5) * 0.14, (R() - 0.5) * 0.1)); M.compose(V3(Math.cos(a) * q, 0.07, Math.sin(a) * q), Q, V3(0.36 + R() * 0.1, 0.2 + R() * 0.08, ((6.2832 * r) / n) * 0.93)); im.setMatrixAt(i, M); im.setColorAt(i, C.setHSL(0.62 + R() * 0.06 - (R() < 0.3 ? 0.42 : 0), 0.05 + R() * 0.05, 0.42 + R() * 0.12)); } im.castShadow = im.receiveShadow = true; G.add(im);
  const bed = new THREE.Mesh(new THREE.CircleGeometry(r + 0.05, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x142a33, roughness: 1 })); bed.position.y = 0.062; G.add(bed); return G;
}
// 받침에서 문까지 이어진 홈
export function makeLines(pads) { const g = new THREE.Group(); const mats = pads.map((b) => { const m = new THREE.MeshBasicMaterial({ color: 0x1b1a26 }), seg = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), q = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.02, L + 0.07), m); q.position.set((x0 + x1) / 2, 0.075, (z0 + z1) / 2); q.rotation.y = Math.atan2(x1 - x0, z1 - z0); g.add(q); }; const zt = HALL.z0 + 0.95 + (Math.abs(b.x) > 2 ? 0.18 : 0), xd = Math.sign(b.x || 1) * (Math.abs(b.x) > 2 ? 0.8 : b.x === 0 ? 0 : 0.45); if (b.z - 0.62 > zt) seg(b.x, b.z - 0.62, b.x, zt); if (xd !== b.x) seg(b.x, zt, xd, zt); seg(xd, zt, xd, HALL.z0 + 0.2); return { id: b.id, m, goal: b.goal }; }); return { g, mats }; }
