// 골짜기의 모습 — 벼랑, 물, 기운 기둥, 버팀목, 부서진 조각. 규칙은 모른다.
import * as THREE from 'three'; import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './models.js'; import { CANYON } from './scenes.js'; import { weather, mesh, stoneM, shaft, n3 } from './ruinview.js';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.Color(), g0 = CANYON.gorge, HX = 23, DOOR = -8.6;
export const GORGE = g0;
const NX = 11, NZ = 4, X0 = -5.5 - 0.55, X1 = 5.5 + 0.55;
const NOISE = 'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}';
const bark = (g, a, b, seed = 0) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(a), B = new THREE.Color(b); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), an = Math.atan2(z, x), k = 0.5 + 0.5 * Math.sin(an * 9 + 1.6 * Math.sin(y * 3 + seed)) * Math.cos(y * 1.7 + an * 2), r = 1 + 0.07 * (k - 0.5) + 0.05 * n3(x * 3, y * 1.5 + seed, z * 3); p.setXYZ(i, x * r, y, z * r); C.copy(A).lerp(B, k); c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
const woodM = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });

export function buildCanyon(time) {
  const R = rng(41), G = new THREE.Group(), S = stoneM(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  // 벼랑: 큰 바위를 두 줄로 물린다
  const rocks = []; for (const [z, s] of [[g0.z1, 1], [g0.z0, -1]]) for (let x = -HX; x < HX; ) { const w = 0.8 + R() * 0.75; rocks.push([x + w / 2, -0.17 + R() * 0.08, z + s * (0.16 + R() * 0.12), w * 1.04, 0.42 + R() * 0.1, 0.62 + R() * 0.22, (R() - 0.5) * 0.12, 1]); rocks.push([x + w / 2 + 0.3, -0.66, z + s * (0.05 + R() * 0.1), w * 1.12, 0.7, 0.62, (R() - 0.5) * 0.16, 0.72]); x += w; }
  for (let i = 0; i < 22; i++) { const s = R() < 0.5 ? 1 : -1, z = s > 0 ? g0.z1 + 0.6 + R() * 0.4 : g0.z0 - 0.6 - R() * 0.4, k = 0.18 + R() * 0.24; const x = (R() - 0.5) * 24; if (s > 0 && Math.abs(x + 1.9) < 1.1) continue; rocks.push([x, k * 0.28, z, k * 1.4, k, k * 1.2, R() * 6, 1]); }
  const rg = weather(new RoundedBoxGeometry(1, 1, 1, 6, 0.16), 0xffffff, 0.055, 9), rm = new THREE.InstancedMesh(rg, stoneM(), rocks.length); rocks.forEach(([x, y, z, w, h, d, ry, l], i) => { Q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.08, ry, (R() - 0.5) * 0.08)); M.compose(V3(x, y, z), Q, V3(w, h, d)); rm.setMatrixAt(i, M); rm.setColorAt(i, C.setHSL(0.6 + R() * 0.08 - (R() < 0.35 ? 0.48 : 0), 0.06 + R() * 0.06, (0.38 + R() * 0.12) * l)); }); rm.castShadow = rm.receiveShadow = true; G.add(rm);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, g0.z1 - g0.z0 + 1.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0c1a22, roughness: 1 })); bed.position.set(0, -1.05, (g0.z0 + g0.z1) / 2); G.add(bed);
  // 물: 세계의 물 칸마다 얼마나 얼었는지를 그림 한 장으로 받는다
  const data = new Uint8Array(NX * NZ * 4), tx = new THREE.DataTexture(data, NX, NZ, THREE.RGBAFormat); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
  const U = { t: time, F: { value: tx }, q: { value: 0 } }, H = g0.z1 - g0.z0, wg = new THREE.PlaneGeometry(HX * 2, H + 0.5).rotateX(-Math.PI / 2), water = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 w;void main(){vec4 m=modelMatrix*vec4(position,1.);w=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}', fragmentShader: NOISE + `uniform float t,q;uniform sampler2D F;varying vec3 w;
    float H(vec2 x){vec2 f=vec2(x.x*.85-t*1.5,x.y*2.);return fbm(f)+.5*fbm(f*2.3+vec2(-t*.9,3.));}
    void main(){vec2 x=w.xz;float z0=${g0.z0.toFixed(2)},z1=${g0.z1.toFixed(2)};vec2 uv=vec2((x.x-(${X0.toFixed(2)}))/${(X1 - X0).toFixed(2)},(x.y-z0)/(z1-z0));vec4 fr=texture2D(F,clamp(uv,0.,1.));float inside=step(0.,uv.x)*step(uv.x,1.);
    float e=.07;float edge=min(x.y-z0,z1-x.y);float ice=smoothstep(.36,.56,fr.r*inside+(fbm(x*2.4)-.5)*.42);float cold=fr.g*inside;
    vec3 n=normalize(vec3((H(x)-H(x+vec2(e,0.)))*.95*(1.-ice),1.,(H(x)-H(x+vec2(0.,e)))*.95*(1.-ice)));vec3 V=normalize(cameraPosition-w);vec3 r=reflect(-V,n);float f=.1+.9*pow(clamp(1.-dot(V,n),0.,1.),3.);
    vec3 sky=mix(vec3(.66,.45,.42),vec3(.2,.3,.62),clamp(r.y*1.2,0.,1.));float s=pow(max(dot(r,normalize(vec3(-.58,.79,.16))),0.),130.);float h=H(x);float foam=smoothstep(.93,1.12,h+.4*(1.-smoothstep(0.,.55,edge)));
    vec3 c=mix(mix(vec3(.012,.06,.09),vec3(.04,.19,.24),h*.8),sky,f*.8+.04)+s*2.+foam*vec3(.4,.5,.56);c=mix(c,vec3(.5,.72,.85),cold*.35*(1.-ice));
    float cr=abs(fbm(x*2.3+3.)-.5),c2=abs(fbm(x*5.1+9.)-.5);vec3 ic=mix(vec3(.4,.66,.83),vec3(.86,.96,1.),(1.-smoothstep(0.,.035,cr))*.9+(1.-smoothstep(0.,.03,c2))*.35)*(.6+.42*fbm(x*4.))+s*.6;ic+=smoothstep(.5,.62,fbm(x*7.))*.12;float rim=ice*(1.-ice)*4.;
    c=mix(c,ic,ice)+rim*vec3(.25,.4,.5);float v=pow(clamp(1.-abs(fbm(x*2.6+vec2(t*5.,-t*4.))-.5)*2.,0.,1.),15.);c+=vec3(1.1,1.05,3.6)*v*q*1.5;gl_FragColor=vec4(c,1.);}` })); water.position.set(0, g0.bed + 0.05, (g0.z0 + g0.z1) / 2); G.add(water);
  // 건너편 돌문과 디딤돌
  const D = new THREE.Group(); D.position.z = DOOR; G.add(D); const jm = (x, w, h, y, d = 1) => D.add(mesh(weather(new RoundedBoxGeometry(w, h, d, 6, 0.09), 0x9a959c, 0.04, x + y), S, x, y, 0)); jm(-1.35, 0.72, 2.7, 1.3); jm(1.35, 0.72, 2.7, 1.3); jm(0, 3.6, 0.62, 2.95, 1.12); jm(-2.25, 1.05, 1.5, 0.7, 0.9); jm(2.3, 1.05, 1.05, 0.5, 0.9); jm(-3.2, 0.9, 0.7, 0.3, 0.8);
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.7), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.02, 0.02, 0.05) })); dark.position.set(0, 1.3, -0.3); D.add(dark);
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.3, 0.9) }), leaves = [-1, 1].map((s) => { const h = new THREE.Group(); h.position.set(s * 1.0, 0, 0.12); h.add(mesh(weather(new RoundedBoxGeometry(0.98, 2.58, 0.24, 6, 0.05), 0x7f8294, 0.025, s * 3), S, -s * 0.5, 1.3, 0)); for (const y of [1.35]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 8, 26, Math.PI), glow); r.rotation.z = s * Math.PI / 2; r.position.set(-s * 0.99, y, 0.14); h.add(r); } D.add(h); return h; });
  const slab = []; for (const [z0, z1, a] of [[DOOR + 0.9, g0.z0 - 0.7, 0], [g0.z1 + 0.75, 5.4, 1]]) for (let z = z0; z < z1; z += 0.86) slab.push([(a ? 0.75 : 0.1) + Math.sin(z * 0.9) * 0.3 + (R() - 0.5) * 0.14, z, 1.05 + R() * 0.45, 0.7 + R() * 0.08, (R() - 0.5) * 0.12]);
  const fm = new THREE.InstancedMesh(weather(new RoundedBoxGeometry(1, 1, 1, 4, 0.12), 0xffffff, 0.02, 4), stoneM({ roughness: 0.84 }), slab.length); slab.forEach(([x, z, w, d, ry], i) => { Q.setFromEuler(new THREE.Euler(0, ry, 0)); M.compose(V3(x, -0.03, z), Q, V3(w, 0.18, d)); fm.setMatrixAt(i, M); fm.setColorAt(i, C.setHSL(0.62, 0.05, 0.36 + R() * 0.12)); }); fm.receiveShadow = true; G.add(fm);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 0.34, 9, 2), new THREE.MeshStandardMaterial({ color: 0x544a3e, roughness: 1 })); hole.position.set(-2.1, 0.0, 1.35); hole.receiveShadow = true; G.add(hole);
  return { G, leaves, glow, dark, U, data, tx, k: 0, ice: new Float32Array(NX * NZ), cold: new Float32Array(NX * NZ) };
}
export function freeze(q, sim, dt) {
  let ch = 0; for (const b of sim.bodies) if (b.kind === 'river') { const i = Math.round(b.x / 1.1) + 5, j = Math.round((b.z - g0.z0 - 0.55) / 1.1), k = j * NX + i, a = b.state === 'ice' ? 1 : 0, c = Math.max(0, Math.min(1, (6 - b.T) / 14)); q.ice[k] += (a - q.ice[k]) * Math.min(1, dt * 7); q.cold[k] += (c - q.cold[k]) * Math.min(1, dt * 6); q.data[k * 4] = q.ice[k] * 255; q.data[k * 4 + 1] = q.cold[k] * 255; ch = Math.max(ch, b.Q); } q.tx.needsUpdate = true; q.U.q.value = Math.min(1, ch / 40);
}
// 기운 기둥: 원점이 발이다
export function makeColumn(h) {
  const g = new THREE.Group(), S = stoneM(), L = h - 0.75; g.add(mesh(shaft(L, 5).clone(), S, 0, L / 2, 0)); const cap = weather(new RoundedBoxGeometry(1.02, 0.34, 1.02, 6, 0.07), 0xa39ea6, 0.03, 8), nk = weather(new THREE.CylinderGeometry(0.52, 0.38, 0.42, 26, 4), 0x9b96a0, 0.02, 3); g.add(mesh(nk, S, 0, L + 0.12, 0), mesh(cap, S, 0, L + 0.48, 0));
  for (const y of [1.55, 3.4]) { const r = mesh(weather(new THREE.TorusGeometry(0.43, 0.05, 10, 40).rotateX(Math.PI / 2), 0xb0aab2, 0.01, y), S, 0, y, 0); g.add(r); } return { g, m: S };
}
// 버팀목: 물가 땅에서 기둥 허리로 비스듬히
export function makeProp() {
  const g = new THREE.Group(), m = woodM(), a = V3(0.46, 0.02, -0.22), b = V3(-0.44, 2.6, 0.27), L = a.distanceTo(b), geo = bark(new THREE.CylinderGeometry(0.17, 0.22, L, 18, 16), 0x5a3c26, 0xb98a58, 2), q = mesh(geo, m); q.position.copy(a).lerp(b, 0.5); q.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); g.add(q);
  const rope = new THREE.MeshStandardMaterial({ color: 0xc9ac74, roughness: 1 }), d = b.clone().sub(a).normalize(); for (let i = 0; i < 4; i++) { const t = mesh(new THREE.TorusGeometry(0.2, 0.034, 6, 20), rope); t.position.copy(b).addScaledVector(d, -0.2 - i * 0.075); t.quaternion.setFromUnitVectors(V3(0, 0, 1), d); g.add(t); }
  const foot = mesh(weather(new RoundedBoxGeometry(0.62, 0.26, 0.4, 5, 0.09), 0x8c8894, 0.03, 1), stoneM(), 0.55, 0.09, -0.27); foot.rotation.y = 0.5; g.add(foot); return { g, m, log: q };
}
export function makeBlock() { const g = new THREE.Group(), S = stoneM(); g.add(mesh(weather(new RoundedBoxGeometry(0.86, 0.7, 0.8, 7, 0.1), 0x9b96a0, 0.05, 12), S, 0, 0.35, 0)); return { g, m: S }; }

// 부서진 조각: 튀어 나가 땅에 멎었다가 사라진다
export class Bits {
  constructor(scene) {
    const wood = bark(new THREE.CylinderGeometry(0.07, 0.1, 1, 8, 3), 0x3a281c, 0xa77d50, 3), rock = weather(new THREE.IcosahedronGeometry(0.5, 1), 0x9b96a0, 0.12, 3); this.scene = scene; this.a = [];
    this.pool = { wood: Array.from({ length: 16 }, () => new THREE.Mesh(wood, woodM())), stone: Array.from({ length: 26 }, () => new THREE.Mesh(rock, stoneM())) }; for (const k in this.pool) for (const m of this.pool[k]) { m.visible = false; m.castShadow = true; scene.add(m); } this.i = { wood: 0, stone: 0 };
  }
  put(kind, x, y, z, s, v, floor) { const P = this.pool[kind], m = P[this.i[kind]++ % P.length]; this.a = this.a.filter((q) => q.m !== m); m.visible = true; m.position.set(x, y, z); m.scale.set(...s); m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); this.a.push({ m, v, w: [(Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 12], t: 0, floor, r: Math.min(...s) * (kind === 'wood' ? 0.12 : 0.4) }); }
  step(dt) { for (const q of this.a) { q.t += dt; const p = q.m.position; if (!q.rest) { q.v[1] -= 13 * dt; p.x += q.v[0] * dt; p.y += q.v[1] * dt; p.z += q.v[2] * dt; q.m.rotation.x += q.w[0] * dt; q.m.rotation.y += q.w[1] * dt; q.m.rotation.z += q.w[2] * dt; const f = q.floor(p.x, p.z) + q.r; if (p.y < f && q.v[1] < 0) { if (f < 0) { q.m.visible = false; q.dead = true; continue; } p.y = f; q.v = [q.v[0] * 0.45, -q.v[1] * 0.28, q.v[2] * 0.45]; q.w = q.w.map((k) => k * 0.4); if (Math.abs(q.v[1]) < 0.6) q.rest = true; } } if (q.t > 5) { q.m.scale.multiplyScalar(1 - dt * 2.4); if (q.t > 6.4) { q.m.visible = false; q.dead = true; } } } this.a = this.a.filter((q) => !q.dead); }
  clear() { for (const q of this.a) q.m.visible = false; this.a = []; }
}
