import { createLandscape } from './landscape.js';
import { createJourney } from './journey.js';
import { createTraveler, disposeTraveler, animateTraveler } from './travelers.js';
import { createMagic } from './magic.js';
import { createPanels } from './panels.js';
// 방랑 마법사 — 픽셀 캐릭터와 입체 마을(three.js · DOM UI). 엔진 모듈을 모른다: 통로(window.__wwLink)로 메시지만 받고 보낸다.
//   받음: full · changed(세계 · 칸 · 판 · 화면 · 런 · 판 밖) · surface(3D 뷰 조각이 만든 블록 겉면) · tick(움직이는 것 · HUD · 사건)
//   보냄: control(싸움 중 프레임마다 조작 상태) · command(메뉴)
// 메인화면 장면(초원을 걷는 달구지 · 동물 · 바람)과 파티클 · 흔들림 · 소리 · 떠오르는 숫자 · 빌드 판 번쩍임은 뷰의 연출이다.
import { createFrame, clearFrame, createFx, composite } from '../pixelfx/core/index.js';
import * as fxBoom from '../pixelfx/fx/explosions/small-explosion.js';
import * as fxZap from '../pixelfx/fx/lightning/zap-hit.js';
import * as fxPoof from '../pixelfx/fx/spawn/poof.js';
import { applySkin } from './skin.js';
import { catalog } from './look.js';

/* ---------- 통로 ---------- */
const link = await (window.__wwLink || new Promise((res) => { const t = setInterval(() => { if (window.__wwLink) { clearInterval(t); res(window.__wwLink); } }, 10); }));
const look = await (await fetch(new URL('./look.json', import.meta.url))).json();
const inbox = [];
let wake = null;
link.onMessage((m) => { inbox.push(m); if (wake) { const w = wake; wake = null; w(); } });
const cmd = (c) => link.send({ t: 'command', ...c });
cmd({ cmd: 'hello' });
const nextMsg = async () => { while (!inbox.length) await new Promise((r) => { wake = r; }); return inbox.shift(); };
let first; for (;;) { const m = await nextMsg(); if (m.t === 'full') { first = m; break; } }
const CAT = catalog(first.content, look);
const { SPELLS, ENEMIES, ALLIES, CHAPTERS, SKINS, REACTIONS, RELICS, LABELS } = CAT;

// 장의 재질을 입힌다. ?skin=stone 처럼 주소로 다른 재질을 미리 볼 수 있다.
const skinOverride = new URLSearchParams(location.search).get('skin');
let skinNow = '';
function useChapterSkin(ch) { const id = skinOverride && SKINS[skinOverride] ? skinOverride : ch.skin; if (id === skinNow) return; skinNow = id; applySkin(SKINS[id] || SKINS.wood, id); }
useChapterSkin(CHAPTERS[0]);
{
const C = .5, G = 88, WM = 44, TP = 32, PI = Math.PI;
const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const R = Math.random, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const kOf = (x, z) => clamp(Math.floor(x / C), 0, G - 1) + clamp(Math.floor(z / C), 0, G - 1) * G;

/* ---------- 엔진이 알려 준 상태(뷰의 사본 — 읽어서 그리기만 한다) ---------- */
let META_ = null, BOARD = null, SCREEN = { name: 'map' }, RUN = null, HUD = null, TS = 0, lastTick = 0, estTick = 0;
const inRun = () => !!RUN;

/* ---------- renderer ---------- */
const view = $('view'), ov = $('ov'), og = ov.getContext('2d');
const DPR = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2);
let pixelMode = true, pk = 3, rt = null, VW = 1, VH = 1;
const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x26331d);
let W = 1, H = 1, zoom = 1;
const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, .1, 200);
const camOff = new THREE.Vector3(18, 22, 18), camT = new THREE.Vector3(WM / 2, 0, WM / 2);
const blitScene = new THREE.Scene(), blitCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), blitMat = new THREE.MeshBasicMaterial({ toneMapped: false }); blitScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blitMat));
function resize() {
  W = innerWidth; H = innerHeight; renderer.setPixelRatio(DPR); renderer.setSize(W, H, false); ov.width = W * DPR; ov.height = H * DPR;
  const a = W / H, vh = (a < 1 ? 9.5 : 7) / zoom, dw = Math.round(W * DPR), dh = Math.round(H * DPR); let asp = a; VW = W; VH = H;
  if (pixelMode) {
    pk = Math.max(2, Math.round(dh / (2 * vh * 32))); const w = Math.ceil(dw / pk), h = Math.ceil(dh / pk);
    if (!rt) rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); else rt.setSize(w, h);
    const rx = dw / (w * pk), ry = dh / (h * pk); rt.texture.repeat.set(rx, ry); rt.texture.offset.set(0, 1 - ry); blitMat.map = rt.texture; blitMat.needsUpdate = true;
    asp = w / h; VW = w * pk / DPR; VH = h * pk / DPR; pMat.size = 3.2 / DPR;
  } else pMat.size = 5.5 * zoom * (a < 1 ? 1.2 : 1);
  const v = pixelMode ? vh * (VH / H) : vh; cam.left = -v * asp; cam.right = v * asp; cam.top = v; cam.bottom = -v; cam.updateProjectionMatrix();
}
const hemi = new THREE.HemisphereLight(0xe2ebff, 0x4a3b28, .62); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d4, .95); sun.castShadow = true; sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 90 }); sun.shadow.bias = -.0008; sun.shadow.camera.updateProjectionMatrix(); scene.add(sun, sun.target);
const fxLight = new THREE.PointLight(0xff8a3a, 0, 10, 2), ballLight = new THREE.PointLight(0xff9a40, 0, 6, 2); scene.add(fxLight, ballLight);

/* ---------- textures & materials ---------- */
function ctex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; }
const dotTex = ctex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));

/* ---------- 마을의 바닥 · 건물 · 나무 ---------- */
const {paintGround, drawWalls, drawGrove} = createLandscape(scene, { C, G, WM, TP, mulberry });
const DEC = 96, decTex = ctex(16, 16, (g) => { const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8; if (d < 1 && B[(y & 3) * 4 + (x & 3)] / 16 < 1 - d * d * 1.1) { g.fillStyle = `rgba(255,255,255,${d < .5 ? .85 : .6})`; g.fillRect(x, y, 1, 1); } } });
const decMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: decTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), DEC); decMesh.setColorAt(0, new THREE.Color()); decMesh.count = 0; decMesh.renderOrder = -1; decMesh.frustumCulled = false; scene.add(decMesh); let decHead = 0; const ZERO_D = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < DEC; i++) decMesh.setMatrixAt(i, ZERO_D);
function decal(x, z, size, col) { const i = decHead; decHead = (decHead + 1) % DEC; mtx.makeRotationY(R() * PI * 2); mtx.scale(new THREE.Vector3(size, 1, size)); mtx.setPosition(x, .012 + i * .00005, z); decMesh.setMatrixAt(i, mtx); vcol.setHex(col); decMesh.setColorAt(i, vcol); decMesh.count = Math.max(decMesh.count, i + 1); decMesh.instanceMatrix.needsUpdate = true; decMesh.instanceColor.needsUpdate = true; }
function clearDecals() { for (let i = 0; i < DEC; i++) decMesh.setMatrixAt(i, ZERO_D); decMesh.instanceMatrix.needsUpdate = true; decMesh.count = 0; decHead = 0; }
function scorch(x, z, r, a) { decal(x, z, r * 1.7, a > .5 ? 0x2a1a10 : 0x3a2818); }
function rubble(k, type) { if (R() < .5) decal((k % G + .5) * C, (((k / G) | 0) + .5) * C, .5 + R() * .3, type === 1 ? 0x5a3a20 : type === 2 ? 0x55534e : 0x2a4020); }

/* ---------- 칸 사본과 블록 겉면(3D 뷰 조각이 만든 것) ---------- */
// hgt · trees는 고르기(누른 곳이 벽인가) · 조각 튀기기 · 커서에 쓰고, cols(기둥마다 블록 밝기)로 블록을 그린다.
const hgt = new Uint8Array(G * G), vtype = new Uint8Array(G * G), trees = new Array(G * G).fill(null), treeList = [], rising = new Map(), cols = new Map();
let voxDirty = true, voxPX = -99, voxPZ = -99;
const mtx = new THREE.Matrix4(), vcol = new THREE.Color();
function rebuildVox() {
  voxPX = player ? player.x : WM / 2;
  voxPZ = player ? player.z : WM / 2;
  drawWalls(cols, rising, voxPX, voxPZ);
  voxDirty = false;
}
const TREE_TINT = [0xd8efcd, 0xffffff, 0xd3e4c8];
function addTreeV(k) { if (trees[k]) return trees[k]; const o = { k, s: .8 + R() * .35, cut: 1, wob: 0, tint: TREE_TINT[R() * 3 | 0] }; trees[k] = o; treeList.push(o); return o; }
function removeTreeV(k) { const o = trees[k]; if (!o) return; trees[k] = null; treeList.splice(treeList.indexOf(o), 1); }
function drawTrees(dt, px, pz) { drawGrove(treeList, dt, px, pz); }
/** 엔진의 칸 목록 [[k, 높이, 재질, 맨 위 체력, 나무 체력, 솟음] …] */
function applyCells(list, all) {
  if (all) { hgt.fill(0); vtype.fill(0); for (const o of [...treeList]) removeTreeV(o.k); }
  for (const [k, h, t, , tree] of list) { hgt[k] = h; vtype[k] = t; if (tree > 0) addTreeV(k); else removeTreeV(k); }
  voxDirty = true;
}
/** 3D 뷰 조각의 겉면 */
function applySurface(m) {
  if (!inRun()) return; // 메인화면 장면은 뷰가 혼자 짓는다
  if (m.all) cols.clear();
  for (const c of m.cols) { if (c[2]) cols.set(c[0], c); else cols.delete(c[0]); if (c[3]) rising.set(c[0], 0); }
  voxDirty = true;
}

/* ---------- particles ---------- */
const MAXP = 1800, pPos = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3), pVel = new Float32Array(MAXP * 3), pBase = new Float32Array(MAXP * 3), pLife = new Float32Array(MAXP), pMax = new Float32Array(MAXP), pGrav = new Float32Array(MAXP); let pHead = 0;
for (let i = 0; i < MAXP; i++) pPos[i * 3 + 1] = -100;
const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pMat = new THREE.PointsMaterial({ size: 12, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false });
const pts = new THREE.Points(pGeo, pMat); pts.frustumCulled = false; scene.add(pts);
function emit(x, y, z, vx, vy, vz, life, c, grav) { const i = pHead; pHead = (pHead + 1) % MAXP; const k = i * 3; pPos[k] = x; pPos[k + 1] = y; pPos[k + 2] = z; pVel[k] = vx; pVel[k + 1] = vy; pVel[k + 2] = vz; pBase[k] = c[0]; pBase[k + 1] = c[1]; pBase[k + 2] = c[2]; pLife[i] = pMax[i] = life; pGrav[i] = grav || 0; }
function burst(x, y, z, n, spd, up, life, cols_, grav) { for (let i = 0; i < n; i++) { const a = R() * PI * 2, s = spd * (.3 + R() * .7); emit(x, y, z, Math.cos(a) * s, up * (.3 + R()), Math.sin(a) * s, life * (.6 + R() * .6), cols_[R() * cols_.length | 0], grav); } }
const PC = { fire: [[1, .55, .15], [1, .8, .3], [1, .35, .05], [.9, .2, .05]], zap: [[.6, .95, 1], [.9, 1, 1], [.3, .7, 1]], dustW: [[.35, .25, .15], [.3, .22, .14]], dustS: [[.3, .3, .28], [.25, .25, .24]], leaf: [[.15, .35, .1], [.2, .4, .12]], magic: [[1, .9, .6], [.8, .7, 1], [.6, 1, .8]], blood: [[.55, .05, .03], [.4, .03, .02]] };
function dust(x, z, n, type) { burst(x, .3, z, n, 2, 1.4, 1, type === 1 ? PC.dustW : type === 3 ? PC.leaf : PC.dustS, 1); }
function updParticles(dt) {
  if (dt <= 0) return;
  for (let i = 0; i < MAXP; i++) {
    if (pLife[i] <= 0) continue; const k = i * 3; pLife[i] -= dt; if (pLife[i] <= 0) { pPos[k + 1] = -100; pCol[k] = pCol[k + 1] = pCol[k + 2] = 0; continue; }
    const f = pLife[i] / pMax[i], dr = Math.exp(-2 * dt); pVel[k] *= dr; pVel[k + 2] *= dr; pVel[k + 1] -= pGrav[i] * dt; pPos[k] += pVel[k] * dt; pPos[k + 1] += pVel[k + 1] * dt; pPos[k + 2] += pVel[k + 2] * dt; if (pPos[k + 1] < .02) { pPos[k + 1] = .02; pVel[k + 1] *= -.3; }
    pCol[k] = pBase[k] * f; pCol[k + 1] = pBase[k + 1] * f; pCol[k + 2] = pBase[k + 2] * f;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}

/* ---------- debris ---------- */
const debGeo = new THREE.BoxGeometry(.16, .16, .16), debs = [], DEBC = { 1: [0xb07a46, 0x8a5a30], 2: [0xa8a69e, 0x7e7c76], 3: [0x3d7432, 0x6b4a2b] }; let debHead = 0;
const debMesh = new THREE.InstancedMesh(debGeo, lam(0xffffff), 260), ZERO = new THREE.Matrix4().makeScale(0, 0, 0); debMesh.castShadow = true; debMesh.frustumCulled = false; debMesh.setColorAt(0, new THREE.Color()); scene.add(debMesh);
for (let i = 0; i < 260; i++) { debs.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, life: 0, s: 1, rx: 0, rz: 0, ax: 0, az: 0, on: false }); debMesh.setMatrixAt(i, ZERO); }
function debris(x, z, type, n, y0) {
  for (let i = 0; i < n; i++) {
    const j = debHead, d = debs[j]; debHead = (debHead + 1) % debs.length; const cs = DEBC[type] || DEBC[2]; vcol.setHex(cs[R() < .6 ? 0 : 1]); debMesh.setColorAt(j, vcol);
    d.s = .6 + R() * 1.2; d.x = x + (R() - .5) * .4; d.y = (y0 || 0) + .2 + R() * .5; d.z = z + (R() - .5) * .4; const a = R() * PI * 2, s = 1.2 + R() * 3.5; d.vx = Math.cos(a) * s; d.vz = Math.sin(a) * s; d.vy = 2 + R() * 4.5; d.rx = (R() - .5) * 14; d.rz = (R() - .5) * 14; d.ax = d.az = 0; d.life = 4 + R() * 3; d.on = true;
  }
  debMesh.instanceColor.needsUpdate = true;
}
const dq = new THREE.Quaternion(), de = new THREE.Euler(), dv = new THREE.Vector3(), ds = new THREE.Vector3();
function updDebris(dt) {
  if (dt <= 0) return; let any = false;
  for (let j = 0; j < debs.length; j++) {
    const d = debs[j]; if (!d.on) continue; any = true; d.life -= dt; const h = .08 * d.s; d.vy -= 18 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.ax += d.rx * dt; d.az += d.rz * dt;
    const k = kOf(d.x, d.z), top = d.x > 0 && d.z > 0 && d.x < WM && d.z < WM ? hgt[k] * C : 0, floor = Math.max(h, top + h);
    if (d.y < floor) { if (top > 0 && d.y < top - .15) { d.vx *= -.4; d.vz *= -.4; d.y = Math.max(d.y, h); } else { d.y = floor; d.vy *= -.3; d.vx *= .55; d.vz *= .55; d.rx *= .5; d.rz *= .5; } }
    if (d.life <= 0) { d.on = false; debMesh.setMatrixAt(j, ZERO); continue; }
    const sc = d.s * (d.life < 1 ? Math.max(.01, d.life) : 1); dq.setFromEuler(de.set(d.ax, 0, d.az)); mtx.compose(dv.set(d.x, d.y, d.z), dq, ds.set(sc, sc, sc)); debMesh.setMatrixAt(j, mtx);
  }
  if (any) debMesh.instanceMatrix.needsUpdate = true;
}

/* ---------- pixelfx effects: drawn as pixel art by pixelfx, shown as sprites standing in the 3D scene ---------- */
const PPM = 32, pfx = [];
function pixFx(mod, x, z, opts, y) {
  if (pfx.length >= 8) pfx.shift().kill();
  const [w, h] = mod.meta.size, [ox, oy] = mod.meta.origin, frame = createFrame(w, h, -ox, -oy), fx = createFx(mod, Object.assign({ x: 0, y: 0, seed: (R() * 1e6) | 0 }, opts || {}));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'), img = cx.createImageData(w, h), tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }), sp = new THREE.Sprite(mat); sp.center.set(ox / w, 1 - oy / h); sp.scale.set(w / PPM, h / PPM, 1); sp.position.set(x, y || .03, z); sp.renderOrder = 5; scene.add(sp);
  const o = { fx, acc: 1, step(dt) { fx.update(dt); this.acc += dt; if (this.acc < 1 / 30) return; this.acc = 0; clearFrame(frame); fx.draw(frame); composite(frame, img.data, null); cx.putImageData(img, 0, 0); tex.needsUpdate = true; }, kill() { scene.remove(sp); tex.dispose(); mat.dispose(); } };
  o.step(1 / 60); pfx.push(o); return o;
}
function updPfx(dt) { if (dt <= 0) return; for (let i = pfx.length - 1; i >= 0; i--) { const o = pfx[i]; o.step(dt); if (o.fx.done()) { o.kill(); pfx.splice(i, 1); } } }
const scrX = (o) => o.x - o.z;
const POOF_H = ['#3a2408', '#8a5a18', '#d8a838', '#f2d26a', '#fff2b0', '#ffffff'];

/* ---------- 개체 그림(엔진의 개체 하나 = 뷰의 그림 하나, id로 잇는다) ---------- */
const AV = new Map(); let player = null;
function makeAV(kind, x, z, face) {
  const e = { kind, x, z, face, ang: face, anim: R() * 6, mv: 0, flash: 0, swing: 0, lunge: 0, castT: 0, grow: 1, dead: false, deadT: 0, hp: 1, maxhp: 1, label: '', p0: null, p1: null };
  createTraveler(e, ENEMIES[kind] || ALLIES[kind] || {}, !!ENEMIES[kind]);
  scene.add(e.m);
  return e;
}
function dropAV(e) { scene.remove(e.m); disposeTraveler(e); }

const { syncMissiles, clearMissilesV, ballV, bolt, ring, bolts, rings } = createMagic(scene, ctex);

/* ---------- spells (그림) ---------- */
let armed = -1, locked = false;
const floats = [];
const curId = () => (BOARD && armed >= 0 ? BOARD.order[armed] : null);

/* ---------- input → control(조작 상태) ---------- */
const keys = {}, aim = { sx: 0, sy: 0, ok: false, mouse: false, until: 0 }, touches = new Map();
let press = false, pressMode = null, curP = null, waitHeld = false, pinch = null, firstPending = false, downP = null, castSeqAtDown = 0;
const fighting = () => SCREEN.name === 'fight' && !viewPause;
function sendControl() {
  const sx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), sy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  link.send({ t: 'control', aim: curP, mouse: aim.mouse, press: press !== false, first: firstPending, down: firstPending ? downP : null, mode: pressMode, armed, move: [sx, sy], wait: waitHeld });
  firstPending = false;
}
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { waitHeld = true; $('wait').classList.add('on'); e.preventDefault(); return; } if (e.repeat) return; keys[e.code] = true;
  const n = '12345'.indexOf(e.key); if (n >= 0 && e.key.length === 1) tapSlot(n); if (e.code === 'Escape') { if (armed >= 0) { armed = -1; locked = false; updBar(); } else openHelp(); } if (/Arrow/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'Space') { waitHeld = false; $('wait').classList.remove('on'); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; press = false; waitHeld = false; $('wait').classList.remove('on'); });
view.addEventListener('contextmenu', (e) => e.preventDefault());
const pdist = () => { const a = [...touches.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
view.addEventListener('pointerdown', (e) => {
  audioOn(); if (e.pointerType === 'touch') { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touches.size >= 2) { press = false; pinch = { d: pdist(), z: zoom }; return; } }
  view.setPointerCapture(e.pointerId); press = e.pointerId; aim.sx = e.clientX; aim.sy = e.clientY; aim.ok = true; aim.mouse = e.pointerType === 'mouse';
  pressMode = (e.pointerType === 'mouse' && e.button === 2) || armed < 0 ? 'move' : 'cast'; castSeqAtDown = HUD ? HUD.castSeq : 0;
  if (fighting()) { curP = pick(aim.sx, aim.sy); downP = curP; firstPending = true; sendControl(); }
});
view.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pinch && touches.size >= 2) { setZoom(pinch.z * pdist() / pinch.d); return; } }
  if (e.pointerType === 'mouse') { aim.mouse = true; aim.ok = true; aim.sx = e.clientX; aim.sy = e.clientY; } else if (press === e.pointerId) { aim.sx = e.clientX; aim.sy = e.clientY; }
});
const endPress = (e) => {
  touches.delete(e.pointerId); if (touches.size < 2) pinch = null;
  if (press === e.pointerId) { press = false; earthBreak = false; if (pressMode === 'cast' && !locked && HUD && HUD.castSeq > castSeqAtDown) { armed = -1; updBar(); } pressMode = null; if (e.pointerType !== 'mouse') aim.until = performance.now() + 400; if (fighting()) sendControl(); }
};
view.addEventListener('pointerup', endPress); view.addEventListener('pointercancel', endPress);
view.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && press === false) aim.ok = false; });
view.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
const wEl = $('wait');
wEl.addEventListener('pointerdown', (e) => { e.preventDefault(); audioOn(); wEl.setPointerCapture(e.pointerId); waitHeld = true; wEl.classList.add('on'); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) wEl.addEventListener(ev, () => { waitHeld = false; wEl.classList.remove('on'); });
wEl.addEventListener('contextmenu', (e) => e.preventDefault());
function setZoom(z) { zoom = clamp(z, .55, 1.9); resize(); }
$('zin').onclick = () => setZoom(zoom * 1.15); $('zout').onclick = () => setZoom(zoom / 1.15);

/* ---------- picking: 화면 좌표 → 세계 좌표(카메라는 뷰의 것) ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function visH(k) { const o = trees[k]; if (o) return 2 * o.s * o.cut; const h = hgt[k]; if (!h) return 0; const cx = (k % G + .5) * C, cz = (((k / G) | 0) + .5) * C, a = (cx + cz) - (voxPX + voxPZ), b = (cx - cz) - (voxPX - voxPZ); return ((a > .3 && a < 5.5 && Math.abs(b) < 2.6) ? Math.min(h, 1) : h) * C; }
function pick(sx, sy) {
  ndc.set(sx / VW * 2 - 1, -(sy / VH) * 2 + 1); ray.setFromCamera(ndc, cam); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -1e-4) return null;
  const t0 = Math.max(0, (2.4 - o.y) / d.y), t1 = -o.y / d.y, st = .05 / (Math.hypot(d.x, d.z) || 1e-6);
  for (let t = t0; t < t1; t += st) { const x = o.x + d.x * t, z = o.z + d.z * t; if (x < 0 || z < 0 || x >= WM || z >= WM) continue; const k = kOf(x, z), h = visH(k); if (h > 0 && o.y + d.y * t <= h) { const ax = (k % G) * C, az = ((k / G) | 0) * C; return { x: clamp(x, ax + .01, ax + C - .01), z: clamp(z, az + .01, az + C - .01), k, wall: true }; } }
  const x = o.x + d.x * t1, z = o.z + d.z * t1; return { x, z, k: kOf(x, z), wall: false };
}
const flatMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .75, depthWrite: false });
const curRing = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48), flatMat(0xffffff)); curRing.rotation.x = -PI / 2;
const destMark = new THREE.Mesh(new THREE.RingGeometry(.16, .24, 28), flatMat(0xffffff)); destMark.rotation.x = -PI / 2;
const bxg = new THREE.BoxGeometry(C + .03, 1, C + .03); bxg.translate(0, .5, 0);
const curBox = new THREE.LineSegments(new THREE.EdgesGeometry(bxg), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 }));
const curTile = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(C - .03, C - .03).rotateX(-PI / 2)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 }));
scene.add(curRing, curBox, curTile, destMark);
function updCursor() {
  curRing.visible = curBox.visible = curTile.visible = false; destMark.visible = !!(player && player.dest && inRun()); if (destMark.visible) { destMark.position.set(player.dest[0], .04, player.dest[1]); destMark.rotation.z += .03; }
  const p = curP; if (!p || !player || player.dead || !inRun()) return; const ci = p.k % G, cj = (p.k / G) | 0, id = curId();
  if (!id) { if (aim.mouse && !press) { curRing.visible = true; curRing.position.set(p.x, .04, p.z); curRing.scale.setScalar(.22); curRing.material.color.setHex(0xffffff); } return; }
  const s = SPELLS[id], P = BOARD.stats ? BOARD.stats[id] : null;
  if (s.kind === 'fire' || s.kind === 'frost') { curRing.visible = true; curRing.position.set(p.x, .04, p.z); curRing.scale.setScalar(P ? P.r : 1); curRing.material.color.setHex(s.hex); }
  else if (s.kind === 'zap') { curRing.visible = true; curRing.position.set(p.x, .04, p.z); curRing.scale.setScalar(.7); curRing.material.color.setHex(s.hex); }
  else if (p.wall || earthBreak) { curRing.visible = true; curRing.position.set(p.x, .04, p.z); curRing.scale.setScalar(P ? P.breakR : .55); curRing.material.color.setHex(0xff8a6a); if (p.wall) { curBox.visible = true; curBox.position.set((ci + .5) * C, 0, (cj + .5) * C); curBox.scale.y = Math.max(.05, trees[p.k] ? 2 : hgt[p.k] * C); curBox.material.color.setHex(0xff8a6a); } }
  else { curTile.visible = true; curTile.position.set((ci + .5) * C, .04, (cj + .5) * C); curTile.material.color.setHex(s.hex); }
}
let earthBreak = false;

/* ---------- HUD ---------- */
const barEl = $('bar');
function renderBar() { if (!RUN || !BOARD) { barEl.innerHTML = ''; return; } barEl.innerHTML = BOARD.order.map((id, i) => { const s = SPELLS[id], l = BOARD.levels[id]; return `<button data-i="${i}" style="color:${s.col}" aria-label="${s.name}"><em></em><b>${i + 1}</b><small>${BOARD.costs[id]}</small><svg viewBox="0 0 24 24">${s.icon}</svg><span>${s.name}${l > 1 ? ' ' + l : ''}</span></button>`; }).join(''); hudCache = ''; updBar(); }
barEl.addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b) { e.preventDefault(); audioOn(); tapSlot(+b.dataset.i); } });
function tapSlot(i) { if (!RUN || !BOARD || i >= BOARD.order.length) return; if (armed !== i) { armed = i; locked = false; } else if (!locked) locked = true; else { armed = -1; locked = false; } updBar(); }
function updBar() { [...barEl.children].forEach((b, k) => { b.classList.toggle('sel', k === armed); b.classList.toggle('lock', k === armed && locked); }); if (player && player.orb) player.orb.color.setHex(armed >= 0 && BOARD && inRun() ? SPELLS[BOARD.order[armed]].hex : 0xffffff); }
let toastT = 0, toastTxt = ''; const tEl = $('toast');
function toast(t) { if (t === toastTxt && toastT > 0) return; toastTxt = t; tEl.textContent = t; tEl.classList.add('show'); toastT = 1.6; }
let hudCache = '';
function updHud(dt) {
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) tEl.classList.remove('show'); }
  const paused = !fighting();
  $('tint').style.opacity = paused || !inRun() ? 0 : (1 - TS) * .6; $('frz').classList.toggle('show', !paused && inRun() && TS < .08); $('hud').classList.toggle('off', !inRun()); if (!inRun() || !HUD || !player) return;
  const hp = Math.max(0, HUD.hp); $('hpb').style.width = hp / HUD.maxhp * 100 + '%'; $('mpb').style.width = HUD.mana / HUD.maxMana * 100 + '%';
  const nv = HUD.nv, ne = HUD.ne, mi = CHAPTERS[0].missions[HUD.mi];
  const key = `${Math.ceil(hp)}|${HUD.mana | 0}|${nv}|${ne}|${HUD.purse}|${HUD.wave}|${HUD.mode}|${RUN.relics.join()}`;
  if (key !== hudCache) {
    hudCache = key; $('hpt').textContent = '체력 ' + Math.ceil(hp); $('mpt').textContent = '마나 ' + (HUD.mana | 0);
    $('cnt').innerHTML = HUD.mode === 'offense' ? `늑대 굴 · 남은 적 <b>${ne}</b> · 금화 <b>${HUD.purse}</b>` : `${mi.name} · <b>${HUD.day}/${HUD.days}</b>일 밤 · 웨이브 <b>${Math.max(1, Math.min(HUD.wave + 1, HUD.waves))}/${HUD.waves}</b> · 마을 <b>${nv}</b> · 남은 적 <b>${ne}</b> · 금화 <b>${HUD.purse}</b>`;
    [...barEl.children].forEach((b, k) => b.classList.toggle('poor', HUD.mana < BOARD.costs[BOARD.order[k]]));
  }
}

/* ---------- audio ---------- */
let AC = null, muted = false, nbuf = null; const lastS = {};
function audioOn() { try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; } if (AC.state === 'suspended') AC.resume(); } catch { /* 소리를 못 쓰는 곳 */ } }
function env(g, t, a, dur) { g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); }
function noise(t, dur, type, f, a, f2) { const s = AC.createBufferSource(); s.buffer = nbuf; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); const g = AC.createGain(); env(g, t, a, dur); s.connect(fl).connect(g).connect(AC.destination); s.start(t); s.stop(t + dur); }
function tone(t, dur, type, f, f2, a) { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); const g = AC.createGain(); env(g, t, a, dur); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur); }
function sfx(k) {
  if (!AC || muted || AC.state !== 'running') return; const t = AC.currentTime; if (lastS[k] && t - lastS[k] < .05) return; lastS[k] = t;
  switch (k) {
    case 'boom': noise(t, .8, 'lowpass', 900, .9, 90); tone(t, .4, 'sine', 110, 40, .5); break; case 'zap': noise(t, .3, 'highpass', 1800, .45); tone(t, .22, 'square', 1100, 90, .12); break;
    case 'thud': tone(t, .2, 'sine', 140, 45, .4); noise(t, .15, 'lowpass', 500, .2); break; case 'crack': noise(t, .22, 'bandpass', 700, .45, 200); break; case 'cast': tone(t, .18, 'sine', 380, 900, .12); break;
    case 'bite': noise(t, .09, 'bandpass', 1400, .35); break; case 'hit': noise(t, .07, 'bandpass', 600, .3); break; case 'hurt': tone(t, .18, 'square', 220, 90, .12); break;
    case 'die': tone(t, .35, 'triangle', 300, 80, .15); break; case 'summon': tone(t, .25, 'sine', 660, 0, .12); tone(t + .1, .35, 'sine', 990, 0, .1); break;
  }
}
$('pixb').onclick = () => { pixelMode = !pixelMode; $('pixb').classList.toggle('on', pixelMode); renderer.shadowMap.type = pixelMode ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap; scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); resize(); };
$('snd').onclick = () => { audioOn(); muted = !muted; $('snd').classList.toggle('on', !muted); $('snd').textContent = muted ? '소리 끔' : '소리'; };

/* ---------- fullscreen, overlays ---------- */
function fullscreen() { const d = document, el = d.documentElement; try { if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } else { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (!f) throw 0; const r = f.call(el); if (r && r.catch) r.catch(() => toast('여기서는 전체 화면을 쓸 수 없어요')); } } catch { toast('여기서는 전체 화면을 쓸 수 없어요'); } }
$('fs').onclick = fullscreen; $('fs2').onclick = fullscreen;
/* ---------- screens ---------- */
let viewPause = false; // 뷰가 연 멈춤 창(하는 법 · 설정) — 엔진에 pause 명령으로 알린다
const setViewPause = (on) => { viewPause = on; cmd({ cmd: 'pause', on }); };
const show = (id, on) => $(id).classList.toggle('hide', !on);
const OVLS = ['pick', 'shopw', 'over', 'shop', 'sett', 'dayend', 'load', 'found'];
const hideAll = () => { for (const o of OVLS) show(o, false); };
function openHelp() { setViewPause(true); show('intro', true); }
$('help').onclick = openHelp; $('help2').onclick = openHelp;
$('go').onclick = () => { audioOn(); show('intro', false); setViewPause(false); };
$('rebuild').onclick = () => { show('intro', false); viewPause = false; cmd({ cmd: 'to_map' }); };
const MISSIONS = () => CHAPTERS[0].missions;
let selM = 0;
function enterMap() { armed = -1; locked = false; renderBar(); renderBuildHud(); hideAll(); selM = Math.min(META_.done || 0, MISSIONS().length - 1); lobbyWorld(); show('map', true); renderMap(); }
const lobby = await createJourney($('journey'));
let departure = null;
function lobbyWorld() {
  clearWorldV();
  $('map').classList.remove('rush');
  $('map').inert = false;
  $('playb').disabled = false;
  lobby.reset();
}
function updLobby(dt) {
  const arrived = lobby.update(dt, !$('load').classList.contains('hide'));
  if (arrived && departure !== null) {
    const mission = departure;
    departure = null;
    cmd({ cmd: 'start', mission });
  }
}
$('journey').addEventListener('pointerup', e => {
  if (!inRun() && !lobby.running && lobby.hit(e.clientX, e.clientY)) {
    audioOn(); sfx('cast'); renderLoad(); show('load', true);
  }
});
const PI_ = (v) => `<i class="pi" style="--i:var(--i-${v})"></i>`;
function renderMap() {
  const ch = CHAPTERS[0], MS = MISSIONS(); useChapterSkin(ch); const top = Math.min(MS.length - 1, META_.done || 0); if (selM > top) selM = top;
  $('mgold').textContent = META_.gold; $('chap').innerHTML = `1장 · ${ch.name}<small>의뢰 ${Math.min(META_.done || 0, MS.length)}/${MS.length}</small>`; $('shopdot').classList.toggle('on', META_.canBuy);
  $('stages').innerHTML = MS.map((M, i) => { const ok = i <= top, done = i < (META_.done || 0); return `<button data-n="${i}" ${ok ? '' : 'disabled'} class="mis${done ? ' done' : ''}${i === selM ? ' sel' : ''}" aria-label="의뢰 ${M.name}${done ? ' 끝냄' : ok ? '' : ' 잠김'}">${ok ? `<b>${M.name}</b><small>${M.days}일 · 보상 ${M.reward}</small>` : PI_('lock')}${done ? PI_('check') : ''}</button>`; }).join('');
  updPlay(); centerSel(false);
}
function updPlay() { const M = MISSIONS()[selM]; $('playn').textContent = `${M.name} · ${M.days}일`; }
function centerSel(smooth) { const b = $('stages').querySelector('.sel'); if (b) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: smooth ? 'smooth' : 'auto' }); }
$('stages').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; audioOn(); selM = +b.dataset.n; for (const x of $('stages').children) x.classList.toggle('sel', x === b); updPlay(); centerSel(true); sfx('cast'); });
// 의뢰 수락: 엔진에 출발을 알리고, 달구지가 마을 쪽으로 달려 나간 뒤 시작을 보낸다
$('playb').onclick = () => {
  if (inRun() || lobby.running) return;
  audioOn(); sfx('summon');
  departure = selM;
  $('playb').disabled = true;
  $('map').classList.add('rush');
  $('map').inert = true;
  cmd({ cmd: 'depart', mission: departure });
  lobby.depart();
};
// 설정 창: 판 안에서 열면 세계를 멈추고, 닫으면 다시 흐르게 한다(엔진이 싸우던 중일 때만 흐른다)
function openSett() { updSett(); $('s-runrow').hidden = !inRun(); if (inRun()) setViewPause(true); show('sett', true); }
function closeSett() { show('sett', false); setViewPause(false); }
$('setb').onclick = openSett; $('setb2').onclick = openSett; $('settx').onclick = closeSett;
$('s-help').onclick = () => { show('sett', false); openHelp(); }; $('s-home').onclick = () => { show('sett', false); viewPause = false; cmd({ cmd: 'to_map' }); };
function updSett() { $('s-snd').textContent = muted ? '소리 끔' : '소리 켬'; $('s-snd').classList.toggle('on', !muted); $('s-pix').textContent = pixelMode ? '픽셀 켬' : '픽셀 끔'; $('s-pix').classList.toggle('on', pixelMode); }
$('s-snd').onclick = () => { $('snd').click(); updSett(); }; $('s-pix').onclick = () => { $('pixb').click(); updSett(); }; $('s-fs').onclick = () => fullscreen();
const panels = createPanels(CAT, {
  get board() { return BOARD; }, get screen() { return SCREEN; },
  get meta() { return META_; }, get run() { return RUN; },
}, { cmd, show, toast, audioOn, sfx, clamp, renderMap, resetHud() { hudCache = ''; } });
const { renderShop, renderLoad, renderShopW, renderDayEnd, renderOver, renderPick, renderFound,
  renderBuildHud, pulse, castPulse, MSG } = panels;

/* ---------- 엔진 메시지 적용 ---------- */
const SIDE = { n: '북', e: '동', s: '남', w: '서' };
const NOTICE = {
  no_mana: () => '마나가 모자라요', too_far: () => '너무 멀어요', cant_go: () => '거기로는 못 가요', no_fit: () => '그 자리에는 안 들어가요', no_room: () => '돌리면 자리가 모자라요',
  night: (e) => `${e.day}일째 밤${e.boss ? ' · 우두머리가 온다' : ''}`, wave: (e) => `웨이브 ${e.n} · ${SIDE[e.from]}쪽 숲에서 온다`, boss: (e) => `우두머리 등장: ${ENEMIES[e.kind].name}`,
  offense: () => '늑대 굴을 쳐라', rested: () => '체력을 모두 회복했고 마을 사람이 돌아왔어요', den_cleared: (e) => '늑대 굴을 무너뜨렸다 · ' + e.msg.map((m) => MSG[m] || m).join(' · '), to_bag: () => '빠진 조각은 가방에 들어갔어요',
};
let worldSeqShown = -1, needCamSnap = false;
// 세계를 비운다(그림만): 개체 · 날아가는 것 · 파티클 · 조각 · 데칼 · 메인화면 장면
function clearWorldV() {
  departure = null; clearMissilesV(); for (const o of pfx) o.kill(); pfx.length = 0; hgt.fill(0); vtype.fill(0); for (const o of [...treeList]) removeTreeV(o.k); rising.clear(); cols.clear(); voxDirty = true;
  for (const e of AV.values()) dropAV(e); AV.clear(); player = null;
  for (const b of bolts) { scene.remove(b.g); b.core.dispose(); b.glow.dispose(); } bolts.length = 0; for (const r of rings) { scene.remove(r.m); r.mat.dispose(); } rings.length = 0; floats.length = 0;
  for (let j = 0; j < debs.length; j++) { debs[j].on = false; debMesh.setMatrixAt(j, ZERO); } debMesh.instanceMatrix.needsUpdate = true; clearDecals(); pLife.fill(0); for (let i = 0; i < MAXP; i++) { pPos[i * 3 + 1] = -100; pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0; }
  armed = -1; locked = false;
}
function applyWorld(w) {
  if (w.seq === worldSeqShown) return; worldSeqShown = w.seq;
  if (w.kind === 'none') return; // 메인화면은 screen 'map'에서 짓는다
  clearWorldV(); paintGround(w.houses || []); needCamSnap = true;
}
let screenKey = '';
function applyScreen() {
  const S = SCREEN, key = S.name + '|' + (S.kind || '') + '|' + (S.day || '') + '|' + (S.wave || '');
  const entered = key !== screenKey; screenKey = key;
  if (S.name === 'map') { if (entered) enterMap(); else if (!$('shop').classList.contains('hide')) renderShop(); return; }
  if (S.name === 'fight') { if (entered) { hideAll(); show('map', false); show('intro', false); show('sett', false); viewPause = false; renderBar(); renderBuildHud(); } return; }
  if (S.name === 'shop') { if (entered) { hideAll(); show('map', false); panels.resetBoard(); } renderShopW(); if (entered) show('shopw', true); return; }
  if (S.name === 'dayend') { if (entered) { hideAll(); panels.resetRelics(); $('dayh').textContent = `${S.day}일째 밤을 지켜냈다`; } renderDayEnd(); if (entered) show('dayend', true); return; }
  if (S.name === 'pick') { if (entered) { hideAll(); renderPick(); show('pick', true); } return; }
  if (S.name === 'found') { if (entered) { hideAll(); renderFound(); show('found', true); } return; }
  if (S.name === 'over') { if (entered) { hideAll(); renderOver(); show('over', true); sfx(S.win ? 'summon' : 'die'); } }
}
function applyMeta(m) { META_ = m; if (SCREEN.name === 'map') { if (!$('load').classList.contains('hide')) renderLoad(); if (!$('shop').classList.contains('hide')) renderShop(); } }
function applyChanged(m) {
  if ('run' in m) RUN = m.run;
  if (m.world) applyWorld(m.world);
  if (m.cells && inRun()) applyCells(m.cells, m.cellsAll);
  if ('board' in m) BOARD = m.board;
  if (m.meta) applyMeta(m.meta);
  if (m.board !== undefined && SCREEN.name === 'fight') { renderBar(); renderBuildHud(); }
  if (m.screen) { SCREEN = m.screen; applyScreen(); }
}
function applyFull(m) {
  META_ = m.meta; BOARD = m.board; RUN = m.run; SCREEN = m.screen; worldSeqShown = -1;
  applyWorld(m.world); if (inRun()) applyCells(m.world.cells, true); screenKey = ''; applyScreen(); applyTick(m);
}
function avOf(id) { return AV.get(id) || (player && player.id === id ? player : null); }
function applyTick(m) {
  TS = m.ts; if (m.hud) HUD = m.hud; if (m.tick !== lastTick) { lastTick = m.tick; estTick = Math.max(estTick, m.tick); if (estTick > m.tick + 2) estTick = m.tick + 2; }
  if (inRun()) {
    const seen = new Set();
    for (const a of m.actors) {
      seen.add(a.id); let e = AV.get(a.id);
      if (!e) { e = makeAV(a.wiz ? 'wizard' : a.kind, a.x, a.z, a.face); e.id = a.id; AV.set(a.id, e); if (a.wiz) { player = e; updBar(); } e.p1 = { x: a.x, z: a.z, t: m.tick }; }
      if (e.p1 && e.p1.t !== m.tick) e.p0 = e.p1; e.p1 = { x: a.x, z: a.z, t: m.tick };
      e.face = a.face; e.mv = a.mv; e.hp = a.hp; e.maxhp = a.maxhp; e.grow = a.grow; e.label = a.label || ''; e.boss = !!a.boss; e.burn = !!a.burn; e.dest = a.dest || null;
      if (a.dead && !e.dead) { e.dead = true; e.deadT = a.deadT; } else if (!a.dead) e.dead = false;
    }
    for (const [id, e] of AV) if (!seen.has(id)) { dropAV(e); AV.delete(id); if (e === player) player = null; }
    syncMissiles(m.balls || [], m.arrows || []);
    if (needCamSnap && player) { needCamSnap = false; player.x = player.p1.x; player.z = player.p1.z; updBar(); rebuildVox(); cam.position.copy(camT.set(player.x, 0, player.z)).add(camOff); cam.lookAt(camT); }
  }
  for (const ev of m.events || []) onEvent(ev);
}
const at = (k) => [(k % G + .5) * C, (((k / G) | 0) + .5) * C];
const flt = (x, z, y, txt, col, big) => floats.push({ x, y, z, t: 0, txt, col, big });
function onEvent(ev) {
  switch (ev.t) {
    case 'dmg': { const e = avOf(ev.id); if (e) e.flash = .15; if (!ev.quiet) flt(ev.x, ev.z, 1.5, Math.round(ev.v), ev.who === 'wiz' ? '#ff6a5c' : ev.who === 'enemy' ? (ev.mul >= 2 ? '#ff9a4a' : '#ffd27a') : '#ff9b8a', ev.mul); if (ev.who === 'wiz') { shake(.18); sfx('hurt'); } break; }
    case 'reaction': { const X = REACTIONS[ev.id]; flt(ev.x, ev.z, 2.1, X.name + '!', X.col, 1.8); break; }
    case 'relic': pulse('r' + ev.id, ev.add ? `+${Math.round(ev.add)}` : `×${+ev.mul.toFixed(2)}`, RELICS[ev.id].col); break;
    case 'blast': { const X = REACTIONS[ev.id]; ring(ev.x, ev.z, parseInt(X.col.slice(1), 16), .2, ev.r, .35); burst(ev.x, .8, ev.z, 34, 5, 3.5, .5, PC.zap, 4); burst(ev.x, .8, ev.z, 20, 5, 3.5, .5, PC.fire, 3); shake(.25); sfx('boom'); break; }
    case 'explode': fxLight.color.setHex(0xff8a3a); fxLight.position.set(ev.x, 1.4, ev.z); fxLight.intensity = 4; pixFx(fxBoom, ev.x, ev.z, { size: 1, stone: '#6b5a44' }); burst(ev.x, Math.max(.4, ev.y || .6), ev.z, 24, 6, 4, .6, PC.fire, 3); scorch(ev.x, ev.z, 1.6, .55); shake(.38); sfx('boom'); break;
    case 'crack': sfx('crack'); break;
    case 'ball': sfx('cast'); break;
    case 'zap': {
      const V = (x, y, z) => new THREE.Vector3(x, y, z); fxLight.color.setHex(0x8fe6ff); flashT = .18; sfx('zap');
      if (ev.hits.length) {
        const [, px, pz] = ev.hits[0]; bolt(V(px + (R() - .5) * 2, 14, pz + (R() - .5) * 2), V(px, .8, pz), 9, .55, .05);
        ev.hits.forEach(([, hx, hz], i) => { const src = i ? { x: ev.hits[i - 1][1], z: ev.hits[i - 1][2] } : { x: ev.from[0], z: ev.from[1] }; if (i > 0) bolt(V(src.x, .8, src.z), V(hx, .8, hz), 6, .3, .035); pixFx(fxZap, hx, hz, { flip: scrX(src) > scrX({ x: hx, z: hz }) }, .7); burst(hx, .8, hz, 22, 4, 3, .5, PC.zap, 4); });
        fxLight.position.set(px, 1.6, pz);
      } else { bolt(V(ev.x + (R() - .5) * 2, 14, ev.z + (R() - .5) * 2), V(ev.x, (ev.h || 0) * C, ev.z), 9, .55, .05); burst(ev.x, .2, ev.z, 30, 4, 3, .5, PC.zap, 4); scorch(ev.x, ev.z, .7, .5); pixFx(fxZap, ev.x, ev.z, {}, .15); fxLight.position.set(ev.x, 1.2, ev.z); }
      fxLight.intensity = 4.5; break;
    }
    case 'frost': ring(ev.x, ev.z, 0x9be8ff, .2, ev.r, .45); ring(ev.x, ev.z, 0xe8fbff, .1, ev.r * .7, .3); burst(ev.x, .4, ev.z, 60, 5, 2.5, .9, [[.6, .9, 1], [.85, .97, 1], [.4, .7, 1]], 2); fxLight.color.setHex(0x9be8ff); fxLight.position.set(ev.x, 1, ev.z); fxLight.intensity = 3; sfx('zap'); break;
    case 'break': { const [x, z] = at(ev.k); debris(x, z, ev.mat, Math.min(6, ev.n * 2), ev.h * C); if (!ev.h) rubble(ev.k, ev.mat); break; }
    case 'tree_fall': { const [x, z] = at(ev.k); debris(x, z, 3, 10, 1); dust(x, z, 16, 3); rubble(ev.k, 3); sfx('crack'); break; }
    case 'tree_hit': { const [x, z] = at(ev.k), o = trees[ev.k]; if (o) o.wob = .25; debris(x, z, 3, 3, 1); break; }
    case 'raise': { const [x, z] = at(ev.k); dust(x, z, 6, 2); break; }
    case 'smash': { const [x, z] = at(ev.k); burst(x, .2, z, 5, 2, 4, .6, [[.9, .7, .4]], 5); break; }
    case 'earth': sfx(ev.mode === 'raise' ? 'thud' : 'crack'); if (player) player.castT = .2; earthBreak = ev.mode === 'break'; noteCast(); break;
    case 'cast': castPulse(ev.spell); if (player) player.castT = .25; noteCast(); break;
    case 'attack': { const e = avOf(ev.id); if (ev.style === 'swing' || ev.style === 'shoot') { if (e) e.swing = .3; sfx('hit'); } else { sfx('bite'); if (ev.style === 'bite') { if (e) e.lunge = .25; burst(ev.x, .7, ev.z, 5, 1.5, 1.5, .5, PC.blood, 6); } } break; }
    case 'ram': shake(.12); sfx('crack'); break;
    case 'die': sfx('die'); break;
    case 'summon': pixFx(fxPoof, ev.x, ev.z, { palette: POOF_H }); sfx('summon'); break;
    case 'vanish': pixFx(fxPoof, ev.x, ev.z); break;
    case 'notice': if (NOTICE[ev.id]) toast(NOTICE[ev.id](ev)); break;
    case 'merged': if (player) flt(player.x, player.z, 2, '합치기!', '#ffd27a', 1.5); break;
    case 'interest': if (player) flt(player.x, player.z, 2, `+${ev.v} 이자`, '#f2d26a', 1.4); break;
    case 'bought': case 'open_board': case 'day_end': case 'found': case 'relic_taken': sfx('summon'); break;
    case 'placed': panels.selectPiece(ev.uid); sfx('thud'); if (SCREEN.name === 'shop') renderShopW(); break;
  }
}
// 마법을 썼다: 누르지 않을 때(쿨타임 대기 뒤 시전) 고정이 아니면 고른 마법을 놓는다
function noteCast() { if (press === false && !locked && armed >= 0) { armed = -1; updBar(); } }

/* ---------- loop ---------- */
let shakeT = 0, shakeA = 0, flashT = 0, last = performance.now(), hold = false;
function shake(a) { if (reduced) return; shakeA = Math.max(shakeA, a); shakeT = .3; }
function input() { const showAim = aim.ok && (aim.mouse || press !== false || performance.now() < aim.until); curP = showAim ? pick(aim.sx, aim.sy) : null; sendControl(); }
function animate(dt) {
  const rtk = estTick - 2;
  for (const e of AV.values()) {
    if (e.p1) { if (e.p0 && rtk < e.p1.t) { const a = clamp((rtk - e.p0.t) / Math.max(1, e.p1.t - e.p0.t), 0, 1); e.x = e.p0.x + (e.p1.x - e.p0.x) * a; e.z = e.p0.z + (e.p1.z - e.p0.z) * a; } else { e.x = e.p1.x; e.z = e.p1.z; } }
    animateTraveler(e, dt, cam);
    if (e.dead) continue;
    if (e.burn && dt > 0 && R() < .35) emit(e.x + (R() - .5) * .3, .5 + R() * .6, e.z + (R() - .5) * .3, (R() - .5) * .3, .8 + R(), (R() - .5) * .3, .3 + R() * .3, PC.fire[R() * 4 | 0], -1);
  }
  for (const b of ballV.values()) if (dt > 0) for (let k = 0; k < 3; k++) emit(b.x + (R() - .5) * .15, b.y + (R() - .5) * .15, b.z + (R() - .5) * .15, (R() - .5) * .6, .5 + R(), (R() - .5) * .6, .35 + R() * .3, PC.fire[R() * 4 | 0], -1);
  let lb = null; for (const b of ballV.values()) lb = b; if (lb) { ballLight.position.set(lb.x, lb.y, lb.z); ballLight.intensity = 1.6; } else ballLight.intensity = 0;
  const px = player ? player.x : WM / 2, pz = player ? player.z : WM / 2;
  drawTrees(dt, px, pz);
  if (rising.size && dt > 0) { for (const [k, p] of rising) { const np = p + dt * 5; if (np >= 1) rising.delete(k); else rising.set(k, np); } voxDirty = true; }
  if (voxDirty || Math.abs(px - voxPX) + Math.abs(pz - voxPZ) > .5) rebuildVox();
  for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t += dt; const f = 1 - b.t / b.life; b.core.opacity = f * (dt > 0 && R() < .25 ? .3 : 1); b.glow.opacity = .5 * f; if (b.t >= b.life) { scene.remove(b.g); b.core.dispose(); b.glow.dispose(); bolts.splice(i, 1); } }
  for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; const f = r.t / r.life; r.m.scale.setScalar(r.r0 + (r.r1 - r.r0) * Math.sqrt(f)); r.mat.opacity = 1 - f; if (f >= 1) { scene.remove(r.m); r.mat.dispose(); rings.splice(i, 1); } }
  for (let i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > .9) floats.splice(i, 1); }
  fxLight.intensity *= Math.exp(-7 * dt); if (flashT > 0) { flashT -= dt; hemi.intensity = .62 + flashT * 6; } else hemi.intensity = .62;
  updDebris(dt); if (inRun()) updParticles(dt); updPfx(dt); updCursor();
}
const pv = new THREE.Vector3();
function drawOverlay() {
  og.setTransform(DPR, 0, 0, DPR, 0, 0); og.clearRect(0, 0, W, H); og.textAlign = 'center'; og.lineJoin = 'round';
  if (inRun()) for (const e of AV.values()) {
    if (e.dead || e === player || e.grow < 1) continue; pv.set(e.x, e.oh, e.z).project(cam); const sx = (pv.x + 1) / 2 * VW, sy = (1 - pv.y) / 2 * VH; if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) continue;
    if (e.hp < e.maxhp) { og.fillStyle = 'rgba(0,0,0,.6)'; og.fillRect(sx - 15, sy - 3, 30, 5); og.fillStyle = e.enemy ? (e.boss ? '#ff6a4d' : '#e2d9cc') : '#79e06a'; og.fillRect(sx - 14, sy - 2, 28 * Math.max(0, e.hp / e.maxhp), 3); }
    const L = e.label && LABELS[e.label]; if (L) { og.font = '15px "Do Hyeon",sans-serif'; og.strokeStyle = 'rgba(0,0,0,.75)'; og.lineWidth = 3; og.strokeText(L.text, sx, sy - 8); og.fillStyle = L.col; og.fillText(L.text, sx, sy - 8); }
  }
  for (const f of floats) { const bs = f.big > 1.2 ? Math.min(2.2, 1 + (f.big - 1) * .45) : 1; og.font = `700 ${Math.round(16 * bs)}px Galmuri11,"Do Hyeon",sans-serif`; pv.set(f.x, f.y + f.t * 1.2, f.z).project(cam); const sx = (pv.x + 1) / 2 * VW, sy = (1 - pv.y) / 2 * VH; og.globalAlpha = Math.max(0, 1 - f.t / .9); og.strokeStyle = 'rgba(0,0,0,.8)'; og.lineWidth = 3; og.strokeText(f.txt, sx, sy); og.fillStyle = f.col; og.fillText(f.txt, sx, sy); }
  og.globalAlpha = 1;
}
function drain() {
  while (inbox.length) {
    const m = inbox.shift();
    if (m.t === 'full') applyFull(m); else if (m.t === 'changed') applyChanged(m); else if (m.t === 'surface') applySurface(m); else if (m.t === 'tick') applyTick(m);
  }
}
function frame(now) {
  if (!hold) requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  drain();
  let sdt = 0; if (fighting() && inRun()) { input(); sdt = dt * TS; estTick += dt * 60 * TS; if (estTick > lastTick + 2) estTick = lastTick + 2; }
  if (!inRun()) { updLobby(dt); updHud(dt); return; }
  animate(sdt); updHud(dt);
  if (player) { camT.x += (player.x - camT.x) * Math.min(1, dt * 6); camT.z += (player.z - camT.z) * Math.min(1, dt * 6); }
  cam.position.copy(camT).add(camOff); if (shakeT > 0 && sdt > 0) { shakeT -= sdt; const a = shakeA * shakeT / .3; cam.position.x += (R() - .5) * a; cam.position.y += (R() - .5) * a; cam.position.z += (R() - .5) * a; } else if (shakeT <= 0) shakeA = 0; cam.lookAt(camT);
  sun.position.set(camT.x - 12, 24, camT.z + 5); sun.target.position.copy(camT);
  if (pixelMode && rt) { renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(blitScene, blitCam); } else renderer.render(scene, cam); drawOverlay();
}
addEventListener('resize', () => { resize(); if (!inRun()) centerSel(false); if (SCREEN.name === 'shop' && !$('shopw').classList.contains('hide')) renderShopW(); }); resize();
applyFull(first);
// 시험용: 그리기 루프를 멈추고 볼 프레임만 그린다(CPU를 아낀다)
if (location.search.includes('debug')) window.__view = { hold(on) { hold = on; if (!on) requestAnimationFrame((t) => { last = t; frame(t); }); }, frame() { frame(performance.now()); }, get screen() { return SCREEN; },
  screenOf(x, z, y = 0) { pv.set(x, y, z).project(cam); return [(pv.x + 1) / 2 * VW, (1 - pv.y) / 2 * VH]; }, get armed() { return armed; } };
requestAnimationFrame((t) => { last = t; frame(t); });
}
