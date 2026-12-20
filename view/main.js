// 늑대 마을의 마법사 — 3D 블록 뷰(three.js · DOM UI). 엔진 모듈을 모른다: 통로(window.__wwLink)로 메시지만 받고 보낸다.
//   받음: full · changed(세계 · 칸 · 판 · 화면 · 런 · 판 밖) · surface(3D 뷰 조각이 만든 블록 겉면) · tick(움직이는 것 · HUD · 사건)
//   보냄: control(싸움 중 프레임마다 조작 상태) · command(메뉴)
// 이동 장면(초원을 걷는 달구지 · 동물 · 바람)과 파티클 · 흔들림 · 소리 · 떠오르는 숫자 · 빌드 판 번쩍임은 뷰의 연출이다.
import { createFrame, clearFrame, createFx, composite } from '../pixelfx/core/index.js';
import * as fxBoom from '../pixelfx/fx/explosions/small-explosion.js';
import * as fxZap from '../pixelfx/fx/lightning/zap-hit.js';
import * as fxPoof from '../pixelfx/fx/spawn/poof.js';
import { applySkin, icon } from './skin.js';
import { atlas, itinerary, projectPlaces, trackRoute } from './atlas.js';
import { villageTargets, resolveTarget, villageShot, roofLayer } from './village.js';
import { openWorkshop } from './lesson/workshop.js';
import { ownsRune } from '../shared/rack.js';
import { openLesson } from './lesson/tower.js';
import { journal, aftermath } from './story.js';
import { roamBook } from './roam.js';
import { trailFloor } from './landscape.js';
import { fieldPanel } from './field.js';
import { catalog } from './look.js';

/* ---------- 통로 ---------- */
const link = await (window.__wwLink || new Promise((res) => { const t = setInterval(() => { if (window.__wwLink) { clearInterval(t); res(window.__wwLink); } }, 10); }));
const look = await (await fetch(new URL('./look.json', import.meta.url))).json();
const story = await (await fetch(new URL('../data/story.json', import.meta.url))).json();
const inbox = [];
let wake = null;
link.onMessage((m) => { inbox.push(m); if (wake) { const w = wake; wake = null; w(); } });
const cmd = (c) => link.send({ t: 'command', ...c });
cmd({ cmd: 'hello' });
const nextMsg = async () => { while (!inbox.length) await new Promise((r) => { wake = r; }); return inbox.shift(); };
let first; for (;;) { const m = await nextMsg(); if (m.t === 'full') { first = m; break; } }
const CAT = catalog(first.content, look);
const { ICON, SPELLS, ENEMIES, ALLIES, META, CHAPTERS, SKINS, REACTIONS, RELIC_SLOTS, RELICS, SHOP, RUNES, GEMS, SIDE_NAME, SPECIAL, EQUIPS, ACTIVITIES, SPELL_MAX, LABELS } = CAT;

// 장의 재질을 입힌다. ?skin=stone 처럼 주소로 다른 재질을 미리 볼 수 있다.
const skinOverride = new URLSearchParams(location.search).get('skin');
let skinNow = '';
function useChapterSkin(ch) { const id = skinOverride && SKINS[skinOverride] ? skinOverride : ch.skin; if (id === skinNow) return; skinNow = id; applySkin(SKINS[id] || SKINS.wood, id); }
useChapterSkin(CHAPTERS[0]);
{
const C = .5, G = 88, WM = 44, TP = 32, PI = Math.PI, UP = new THREE.Vector3(0, 1, 0);
const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
let R = Math.random; const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const kOf = (x, z) => clamp(Math.floor(x / C), 0, G - 1) + clamp(Math.floor(z / C), 0, G - 1) * G;
const SIDE_KEYS = ['n', 'e', 's', 'w'];

/* ---------- 엔진이 알려 준 상태(뷰의 사본 — 읽어서 그리기만 한다) ---------- */
let META_ = null, WORLD = { kind: 'none', seq: 0, houses: [] }, BOARD = null, SCREEN = { name: 'map' }, RUN = null, HUD = null, TS = 0, lastTick = 0, estTick = 0;
const inRun = () => !!RUN;

/* ---------- renderer ---------- */
const view = $('view'), ov = $('ov'), og = ov.getContext('2d');
const DPR = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2);
/* 화질: 'hi' = 화면 해상도로 그리고 텍셀 모델은 2배 밀도(텍셀 하나가 화면 약 2px), 'lo' = 작게 그려 키우는 픽셀 모드와 1배 밀도. ?q=lo 로 시작할 수 있다 */
let quality = new URLSearchParams(location.search).get('q') === 'lo' ? 'lo' : 'hi', pixelMode = quality === 'lo', MD = pixelMode ? 1 : 2, pk = 3, rt = null, VW = 1, VH = 1;
const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.BasicShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x26331d);
let W = 1, H = 1, zoom = 1;
const cam = new THREE.OrthographicCamera(-10, 10, 10, -10, .1, 200);
const camOff = new THREE.Vector3(18, 22, 18), camT = new THREE.Vector3(WM / 2, 0, WM / 2), camBias = new THREE.Vector3();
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
const woodTex = ctex(16, 16, (g) => { const P = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; P('#5e3e22', 0, 0, 16, 16); P('#b98550', 1, 1, 14, 6); P('#9a6838', 1, 9, 14, 6); P('#c99560', 1, 1, 14, 1); P('#a8743f', 1, 9, 14, 1); P('#7d5430', 9, 2, 1, 4); P('#7d5430', 4, 10, 1, 4); P('#d8a66c', 3, 3, 1, 1); P('#b07a46', 11, 12, 1, 1); });
const stoneTex = ctex(16, 16, (g) => { const P = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; P('#3e3d3a', 0, 0, 16, 16); P('#8e8c85', 1, 1, 14, 14); P('#a8a69e', 1, 1, 14, 2); P('#b8b6ae', 1, 1, 13, 1); P('#74726c', 1, 12, 14, 3); P('#6a6863', 13, 3, 2, 9); P('#9c9a92', 4, 6, 2, 1); P('#7e7c76', 9, 9, 1, 1); });
const dotTex = ctex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));

/* ---------- ground ---------- */
const gcv = document.createElement('canvas'); gcv.width = gcv.height = WM * TP; const gg = gcv.getContext('2d');
const gtex = new THREE.CanvasTexture(gcv); gtex.magFilter = THREE.NearestFilter; gtex.minFilter = THREE.NearestMipmapNearestFilter;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(WM, WM), lam(0xffffff, { map: gtex })); ground.rotation.x = -PI / 2; ground.position.set(WM / 2, 0, WM / 2); ground.receiveShadow = true; ground.material.depthWrite = false; ground.renderOrder = -2; scene.add(ground);
const outer = new THREE.Mesh(new THREE.PlaneGeometry(WM * 5, WM * 5), lam(0x2a3a20)); outer.rotation.x = -PI / 2; outer.position.set(WM / 2, -.02, WM / 2); outer.receiveShadow = true; outer.material.depthWrite = false; outer.renderOrder = -3; scene.add(outer);
const road = (x, z) => Math.abs(x - 22.5) < 1.5 || Math.abs(z - 22.5) < 1.5;
// 땅 칠하기: 길 · 풀 · 집 바닥(집 배치는 엔진이 world 메시지로 알려 준다)
function paintGround(houses, targets = [], biome) {
  const rnd = mulberry(11), s = TP * C;
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = (i + .5) * C, z = (j + .5) * C; gg.fillStyle = biome ? trailFloor(biome,x,z,rnd) : road(x, z) ? `hsl(36,${18 + rnd() * 6}%,${31 + rnd() * 5}%)` : `hsl(${88 + rnd() * 14},${30 + rnd() * 10}%,${27 + rnd() * 6}%)`; gg.fillRect(i * s, j * s, s, s); }
  houses.forEach(({ x, y, w, h }, n) => { const s2 = TP * C, tg = targets.includes(n); for (let j = 2 * y + 1; j < 2 * (y + h) - 1; j++) for (let i = 2 * x + 1; i < 2 * (x + w) - 1; i++) { gg.fillStyle = tg ? `hsl(4,${55 + rnd() * 10}%,${32 + rnd() * 5}%)` : `hsl(30,${30 + rnd() * 8}%,${30 + rnd() * 5}%)`; gg.fillRect(i * s2, j * s2, s2, s2); gg.fillStyle = 'rgba(0,0,0,.25)'; gg.fillRect(i * s2, j * s2, s2, 1); } });
  for (let k = 0; k < 300; k++) { const x = rnd() * WM * TP, y = rnd() * WM * TP; if (road(x / TP, y / TP)) continue; gg.fillStyle = rnd() < .5 ? 'rgba(190,220,120,.35)' : 'rgba(240,230,160,.5)'; gg.fillRect(x, y, 2, 2); }
  gg.strokeStyle = 'rgba(0,0,0,.06)'; gg.lineWidth = 1; gg.beginPath(); for (let k = 0; k <= G; k++) { const p = k * TP * C + .5; gg.moveTo(p, 0); gg.lineTo(p, WM * TP); gg.moveTo(0, p); gg.lineTo(WM * TP, p); } gg.stroke(); gtex.needsUpdate = true;
}
const DEC = 96, decTex = ctex(16, 16, (g) => { const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8; if (d < 1 && B[(y & 3) * 4 + (x & 3)] / 16 < 1 - d * d * 1.1) { g.fillStyle = `rgba(255,255,255,${d < .5 ? .85 : .6})`; g.fillRect(x, y, 1, 1); } } });
const decMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: decTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), DEC); decMesh.setColorAt(0, new THREE.Color()); decMesh.count = 0; decMesh.renderOrder = -1; decMesh.frustumCulled = false; scene.add(decMesh); let decHead = 0; const ZERO_D = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < DEC; i++) decMesh.setMatrixAt(i, ZERO_D);
function decal(x, z, size, col) { const i = decHead; decHead = (decHead + 1) % DEC; mtx.makeRotationY(R() * PI * 2); mtx.scale(new THREE.Vector3(size, 1, size)); mtx.setPosition(x, .012 + i * .00005, z); decMesh.setMatrixAt(i, mtx); vcol.setHex(col); decMesh.setColorAt(i, vcol); decMesh.count = Math.max(decMesh.count, i + 1); decMesh.instanceMatrix.needsUpdate = true; decMesh.instanceColor.needsUpdate = true; }
function clearDecals() { for (let i = 0; i < DEC; i++) decMesh.setMatrixAt(i, ZERO_D); decMesh.instanceMatrix.needsUpdate = true; decMesh.count = 0; decHead = 0; }
function scorch(x, z, r, a) { decal(x, z, r * 1.7, a > .5 ? 0x2a1a10 : 0x3a2818); }
function rubble(k, type) { if (R() < .5) decal((k % G + .5) * C, (((k / G) | 0) + .5) * C, .5 + R() * .3, type === 1 ? 0x5a3a20 : type === 2 ? 0x55534e : 0x2a4020); }

/* ---------- 칸 사본과 블록 겉면(3D 뷰 조각이 만든 것) ---------- */
// hgt · trees는 고르기(누른 곳이 벽인가) · 조각 튀기기 · 커서에 쓰고, cols(기둥마다 블록 밝기)로 블록을 그린다.
const hgt = new Uint8Array(G * G), vtype = new Uint8Array(G * G), trees = new Array(G * G).fill(null), treeList = [], rising = new Map(), cols = new Map();
const MAXV = 9000, vGeo = new THREE.BoxGeometry(C, C, C), vMesh = {}; let voxDirty = true, voxPX = -99, voxPZ = -99;
for (const t of [1, 2]) { const m = new THREE.InstancedMesh(vGeo, lam(0xffffff, { map: t === 1 ? woodTex : stoneTex }), MAXV); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.setColorAt(0, new THREE.Color(1, 1, 1)); m.count = 0; m.userData.vt = t; scene.add(m); vMesh[t] = m; }
const mtx = new THREE.Matrix4(), vcol = new THREE.Color();
function rebuildVox() {
  const n = { 1: 0, 2: 0 }, px = player ? player.x : WM / 2, pz = player ? player.z : WM / 2; voxPX = px; voxPZ = pz;
  for (const [k, c] of cols) {
    const h = c[2]; if (!h) continue; const t = c[1], m = vMesh[t]; if (!m) continue; const cx = (k % G + .5) * C, cz = (((k / G) | 0) + .5) * C, a = (cx + cz) - (px + pz), b = (cx - cz) - (px - pz);
    const hh = (a > .3 && a < 5.5 && Math.abs(b) < 2.6) ? Math.min(h, 1) : h, rp = rising.get(k), yo = rp === undefined ? 0 : -(1 - rp) * h * C;
    for (let l = 0; l < hh; l++) { const ci = n[t]; if (ci >= MAXV) break; n[t]++; mtx.makeTranslation(cx, (l + .5) * C + yo, cz); m.setMatrixAt(ci, mtx); const sh = c[4 + l]; vcol.setRGB(sh, sh, sh); m.setColorAt(ci, vcol); }
  }
  for (const t of [1, 2]) { const m = vMesh[t]; m.count = n[t]; m.instanceMatrix.updateRange.count = n[t] * 16; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) { m.instanceColor.updateRange.count = n[t] * 3; m.instanceColor.needsUpdate = true; } }
  voxDirty = false;
}
/* 나무: 줄기 + 잎 네 단 — 텍셀 상자(1단위에 텍셀 32개, 블록과 같은 밀도). 상자마다 InstancedMesh 하나, 잎에만 나무마다 다른 빛깔.
   칠하기 도구(rampOf · pbox)가 아래에 있어서 처음 그릴 때 짓는다 */
let treeMeshes = null;
function buildTrees() {
  const BARK = rampOf(0x6b4a2b, 6), LEAF = rampOf(0x4f9440, 7);
  const leafPaint = (seed) => (f, x, y, fw, fh) => {
    if (f === 'ny') return LEAF[1];
    const c = hsh((x >> 1) + seed * 13, (y >> 1) + seed * 7); /* 2×2 잎 뭉치: 한 단계 밝거나 어둡다 */
    let i = (f === 'py' ? 4 : 3 - Math.floor(y / fh * 2)) + (c < .22 ? -1 : c > .84 ? 1 : 0); if (f !== 'py' && y === fh - 1) i--;
    return LEAF[clamp(i, 0, 6)];
  };
  const barkPaint = (f, x, y, fw, fh) => BARK[clamp((f === 'py' ? 3 : 2 - Math.floor(y / fh * 1.5)) + (x % 3 === 0 ? -1 : 0), 0, 5)];
  const PARTS = [['tk', .16, .7, .16, 0, barkPaint, false], ['t1', .9, .44, .9, .56, leafPaint(1), true], ['t2', .64, .4, .64, .98, leafPaint(2), true], ['t3', .38, .34, .38, 1.36, leafPaint(3), true], ['t4', .14, .16, .14, 1.68, leafPaint(4), true]];
  return PARTS.map(([key, w, h, d, y0, paint, tint]) => {
    const b = pbox('tree' + key, w, h, d, paint, y0 + h / 2), m = new THREE.InstancedMesh(b.geo, b.mat, Math.max(200, ...first.content.places.places.map(p => p.terrain?.trees || 0)));
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (tint) m.setColorAt(0, new THREE.Color()); m.userData.tint = tint; m.count = 0; scene.add(m); return m;
  });
}
const TREE_TINT = [0xd8f0d0, 0xffffff, 0xb0d0a8], tv = new THREE.Vector3();
function addTreeV(k) { if (trees[k]) return trees[k]; const o = { k, s: .8 + R() * .35, cut: 1, wob: 0, rot: R() * 6, tint: TREE_TINT[R() * 3 | 0] }; trees[k] = o; treeList.push(o); return o; }
function removeTreeV(k) { const o = trees[k]; if (!o) return; trees[k] = null; treeList.splice(treeList.indexOf(o), 1); }
function drawTrees(dt, px, pz) {
  if (!treeMeshes) treeMeshes = buildTrees(); let i = 0;
  for (const o of treeList) {
    const cx = (o.k % G + .5) * C, cz = (((o.k / G) | 0) + .5) * C, a = (cx + cz) - (px + pz), b = (cx - cz) - (px - pz), want = (a > .3 && a < 5.5 && Math.abs(b) < 2.6) ? .3 : 1; o.cut += (want - o.cut) * .2; let wx = cx; if (o.wob > 0 && dt > 0) { o.wob -= dt; wx = cx + (R() - .5) * .3 * o.wob; }
    mtx.makeRotationY(o.rot); mtx.scale(tv.set(o.s, o.s * o.cut, o.s)); mtx.setPosition(wx, 0, cz); vcol.setHex(o.tint); for (const tm of treeMeshes) { tm.setMatrixAt(i, mtx); if (tm.userData.tint) tm.setColorAt(i, vcol); } i++;
  }
  for (const tm of treeMeshes) { tm.count = i; tm.instanceMatrix.needsUpdate = true; if (tm.instanceColor) tm.instanceColor.needsUpdate = true; }
}
/** 엔진의 칸 목록 [[k, 높이, 재질, 맨 위 체력, 나무 체력, 솟음] …] */
function applyCells(list, all) {
  if (all) { hgt.fill(0); vtype.fill(0); for (const o of [...treeList]) removeTreeV(o.k); }
  for (const [k, h, t, , tree] of list) { hgt[k] = h; vtype[k] = t; if (tree > 0) addTreeV(k); else removeTreeV(k); }
  voxDirty = true;
}
/** 3D 뷰 조각의 겉면 */
function applySurface(m) {
  if (trip || WORLD.kind === 'none') return;
  if (m.all) cols.clear();
  for (const c of m.cols) { if (c[2]) cols.set(c[0], c); else cols.delete(c[0]); if (c[3] && fighting()) rising.set(c[0], 0); else rising.delete(c[0]); }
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
const AV = new Map(); let player = null, wizSex = new URLSearchParams(location.search).get('wizard') === 'f' ? 'f' : 'm';
function mesh(geo, mat, x, y, z) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; }
const TD = 32, boxCache = new Map(), GOLD = ['#3a2408', '#6e4610', '#a8741c', '#d8a838', '#f2d26a', '#fff2b0'];
const hueTo = (h, t, a) => { const d = ((t - h + 1.5) % 1) - .5; return (h + d * a + 1) % 1; };
function rampOf(hex, n = 6) { const c = new THREE.Color(hex), o = {}; c.getHSL(o); const r = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), h = t < .5 ? hueTo(o.h, .68, (.5 - t) * .3) : hueTo(o.h, .1, (t - .5) * .2); r.push('#' + new THREE.Color().setHSL(h, clamp(o.s * (.85 + .3 * t), 0, 1), clamp(o.l * (.45 + 1.1 * t), .03, .93)).getHexString()); } return r; }
const FACES = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
/* light from the left (-x) and the front: shadows step down the ramp toward the bottom, the far faces a step darker */
function bnd(f, y, fh, n) { if (f === 'py') return n - 2; if (f === 'ny') return 1; let i = n - 2 - Math.floor(y / fh * 2.6); if (f === 'px' || f === 'nz') i--; return clamp(i, 1, n - 1); }
const fzOf = (f, x, fw) => (f === 'px' ? x : fw - 1 - x); /* side faces: 0 is the front column */
function pbox(key, w, h, d, paint, oy, td = TD) {
  let b = boxCache.get(key);
  if (!b) {
    const dims = { px: [d, h], nx: [d, h], py: [w, d], ny: [w, d], pz: [w, h], nz: [w, h] };
    const sz = FACES.map((f) => [Math.max(1, Math.round(dims[f][0] * td)), Math.max(1, Math.round(dims[f][1] * td))]); let AW = 0, AH = 0; const ofs = sz.map(([fw, fh]) => { const o = AW; AW += fw + 1; AH = Math.max(AH, fh); return o; });
    const c = document.createElement('canvas'); c.width = AW; c.height = AH; const g2 = c.getContext('2d');
    FACES.forEach((f, i) => { const [fw, fh] = sz[i]; for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const col = paint(f, x, y, fw, fh); if (col) { g2.fillStyle = col; g2.fillRect(ofs[i] + x, y, 1, 1); } } });
    const tex = new THREE.CanvasTexture(c); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv; for (let i = 0; i < 6; i++) { const [fw, fh] = sz[i]; for (let v = 0; v < 4; v++) { const q = i * 4 + v; uv.setXY(q, (ofs[i] + uv.getX(q) * fw) / AW, 1 - ((1 - uv.getY(q)) * fh) / AH); } } uv.needsUpdate = true; geo.clearGroups(); if (oy) geo.translate(0, oy, 0);
    b = { geo, mat: lam(0xffffff, { map: tex }) }; boxCache.set(key, b);
  }
  return b;
}
function part(e, b, x, y, z) { const m = b.mat.clone(); e.mats.push(m); const mesh_ = new THREE.Mesh(b.geo, m); mesh_.position.set(x, y, z); return mesh_; }
function setFlash(e, v) { if (e.fl === v) return; e.fl = v; for (const m of e.mats) m.emissive.setRGB(v, v * .15, v * .1); }

/* ---------- 텍셀 단위 모델(3dixel 규칙): 텍셀 하나 = 모델 1단위, 상자 · 카드 · 마디 ----------
   크기는 모두 정수 단위라 면마다 텍셀 크기가 같다. 모델 전체를 한 번 줄여 월드에 놓는다. */
/* 칠하는 함수는 (면, 설계 x, 설계 y, 설계 폭, 설계 높이, 고운 x, 고운 y, 고운 폭, 고운 높이)를 받는다. 설계 좌표는 1배 격자라 눈 · 코 같은 자리는 밀도와 상관없이 같은 곳에 오고,
   고운 좌표(밀도 MD배)로는 털결 · 주름 · 판 줄 같은 재질과 명암을 칠한다 */
const fineArgs = (paint, D) => (f, x, y, fw, fh) => paint(f, Math.floor(x / D), Math.floor(y / D), Math.round(fw / D), Math.round(fh / D), x, y, fw, fh);
const ubx = (key, w, h, d, paint) => pbox(key + '@' + MD, w, h, d, fineArgs(paint, MD), 0, MD);
/* 상자 면의 텍셀 하나가 상자 안 어디인지(0~1): 무늬를 면이 아니라 몸 위의 자리로 칠한다 */
function at3(f, x, y, fw, fh) {
  const u = (x + .5) / fw, v = 1 - (y + .5) / fh;
  switch (f) {
    case 'px': return [1, v, 1 - u]; case 'nx': return [0, v, u];
    case 'py': return [u, 1, (y + .5) / fh]; case 'ny': return [u, 0, 1 - (y + .5) / fh];
    case 'pz': return [u, v, 1]; default: return [1 - u, v, 0];
  }
}
const hsh = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
/* 빛: 윗면이 밝고 옆면은 아래로 갈수록 어둡다(면 테두리는 그리지 않는다 — 면 사이 명암은 조명이 준다) */
const ltone = (f, Y) => (f === 'py' ? 1 : f === 'ny' ? -2 : Math.round((Y - .5) * 2));
/* 털: 털이 난 방향으로 3텍셀짜리 짧은 결. 결마다 한 단계 밝거나 어둡다(점 노이즈 · 격자 반복 대신) */
function furOff(f, x, y, dir, seed) {
  const top = f === 'py' || f === 'ny', a = dir === 'y' || top ? y : x, p = dir === 'y' || top ? x : y;
  const ph = Math.floor(hsh(p, seed) * 3), r = hsh(p * 31 + Math.floor((a + ph) / 3), seed + 7);
  return r < .22 ? -1 : r > .86 ? 1 : 0;
}
/* 재질 결(고운 격자에서만, 2배 이상일 때): 천은 세로 주름, 쇠는 가로 판 줄, 머리카락 · 털은 결, 나무는 나뭇결 */
function grain(kind, f, fx, fy, seed) {
  if (MD < 2 || f === 'ny') return 0;
  if (kind === 'cloth') { const c = (fx + seed) % 5; return c === 0 ? -1 : c === 1 ? 1 : 0; }
  if (kind === 'metal') { if (f === 'py') return 0; const r = fy % 3; return r === 2 ? -1 : r === 0 && fy > 0 ? 1 : 0; }
  if (kind === 'hair' || kind === 'fur') return furOff(f, fx, fy, 'y', seed);
  if (kind === 'wood') return (fx * 3 + (fy >> 2)) % 7 === 0 ? -1 : 0;
  if (kind === 'leather') return fy % 4 === 3 ? -1 : 0;
  return 0;
}
/* 눈: 2배 이상에서는 2×2가 되므로 한 텍셀에 빛(사람)이나 동공(짐승)을 넣는다 */
const eyeAt = (col, fx, fy, beast) => (MD < 2 ? col : beast ? (fx % 2 === 1 && fy % 2 === 1 ? '#2a1a08' : col) : (fx % 2 === 0 && fy % 2 === 0 ? '#d8d4e0' : col));
/* 영역 칠하기: region이 [팔레트, 단계] 또는 색 문자열을 돌려주면, 고운 격자의 빛과 재질 결(kinds: 팔레트 → 재질)을 더해 고른다 */
const texOf = (kinds, region, eyes = [], beast = false) => (f, x, y, fw, fh, fx = x, fy = y, ffw = fw, ffh = fh) => {
  const P = at3(f, fx, fy, ffw, ffh), r = region(f, P[0], P[1], P[2], x, y, fw, fh);
  if (typeof r === 'string') return eyes.includes(r) ? eyeAt(r, fx, fy, beast) : r;
  return r[0][clamp(r[1] + ltone(f, P[1]) + grain(kinds.get(r[0]), f, fx, fy, 3), 0, r[0].length - 1)];
};
function pcard(key, w, h, paint) {
  const D = MD; key += '@' + D; let b = boxCache.get(key);
  if (!b) {
    const c = document.createElement('canvas'); c.width = w * D; c.height = h * D; const g2 = c.getContext('2d');
    for (let y = 0; y < h * D; y++) for (let x = 0; x < w * D; x++) { const col = paint(Math.floor(x / D), Math.floor(y / D), w, h, x, y); if (col) { g2.fillStyle = col; g2.fillRect(x, y, 1, 1); } }
    const tex = new THREE.CanvasTexture(c); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    b = { geo: new THREE.PlaneGeometry(w, h), mat: lam(0xffffff, { map: tex, side: THREE.DoubleSide, alphaTest: .5 }), depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5 }) };
    boxCache.set(key, b);
  }
  return b;
}
/* 카드(얇은 판): 그림자도 그린 모양대로 진다 */
function cardPart(e, b, x, y, z) { const m = part(e, b, x, y, z); m.customDepthMaterial = b.depth; return m; }
/* 마디 사슬: [너비, 길이, 깊이, 앞 마디에 대한 굽힘] — 마디마다 관절에서 아래로 매달린다. 끝 관절(굽힘을 되돌려 수평)을 돌려준다.
   이웃 마디는 너비를 0.02 달리해 겹친 면이 깜빡이지 않게 한다 */
function limb(e, parent, key, segs, paint) {
  let j = parent, net = 0;
  segs.forEach(([w, h, d, rx], i) => {
    const g = new THREE.Group(); g.rotation.x = rx; net += rx; if (i) g.position.y = -(segs[i - 1][1] - 1); j.add(g);
    const ep = (i & 1) * .02; g.add(part(e, ubx(key + i, w + ep, h, d + ep, (...a) => paint(i, ...a)), 0, .5 - h / 2, 0)); j = g;
  });
  const end = new THREE.Group(); end.position.y = -(segs[segs.length - 1][1] - 1); end.rotation.x = -net; j.add(end); return end;
}
/* 텍셀 단위 모델을 짓는 도구: 관절(at) · 모서리 두 점으로 놓는 상자(box) · 카드(card). 키는 모델 키 k로 묶여 같은 모양끼리 텍스처를 나눈다 */
function modelKit(e, k) {
  const at = (par, x, y, z, rx = 0, ry = 0, rz = 0) => { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.set(rx, ry, rz); par.add(p); return p; };
  const box = (par, key, f0, t0, paint) => { const m = part(e, ubx(k + key, t0[0] - f0[0], t0[1] - f0[1], t0[2] - f0[2], paint), (f0[0] + t0[0]) / 2, (f0[1] + t0[1]) / 2, (f0[2] + t0[2]) / 2); par.add(m); return m; };
  const card = (par, key, w, h, paint, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = cardPart(e, pcard(k + key, w, h, paint), x, y, z); m.rotation.set(rx, ry, rz); par.add(m); return m; };
  return { at, box, card };
}
/* 모델의 가장 낮은 점이 땅(y=0)에 닿게 줄인 묶음들을 함께 올린다 */
function toGround(root, ...Ws) { root.updateMatrixWorld(true); const y = new THREE.Box3().setFromObject(root).min.y; for (const W of Ws) W.position.y -= y / W.parent.getWorldScale(new THREE.Vector3()).y; }
const SHIRTS = [0xc0392b, 0x2e86c1, 0xd4ac0d, 0x27ae60, 0x8e44ad, 0xd35400, 0x7f8c8d, 0xd8d0bc], SKINS_ = [0xf1c9a5, 0xd9a47c, 0xa8754f], HAIRS = [0x2b1d14, 0x6b4423, 0xc9a35a, 0x1a1a1a], WOLFC = [0x6f6a66, 0x5d5853, 0x8a847c, 0x4e4a47, 0x9a948b];
/* 사람(3dixel 규칙): 텍셀 하나 = 1단위, 1/15로 줄여 놓는다(bs 0.85에서 텍셀 하나가 렌더 픽셀 약 1.8개). 키 17단위.
   다리(장화 · 발) · 몸통(허리띠) · 팔(손) · 머리 5×5×5. 역할마다 다르다 — 마을 사람: 머리 모양 넷(짧은 머리 · 긴 머리 · 밀짚모자 · 두건과 앞치마)과 쇠스랑,
   궁수: 두건 · 망토 · 등 화살통 · 활(카드), 기사: 투구(눈 틈 · 볏) · 갑옷과 겉옷 · 어깨받이 · 방패 · 칼(날은 엇갈린 카드 두 장).
   게임이 흔드는 관절(L · R · AL · AR)과 휘두르는 오른팔은 그대로 */
function humanMesh(e, D) {
  const role = D && D.ai || 'villager', knight = role === 'knight', archer = role === 'archer';
  const sh = D && D.shirt || SHIRTS[R() * SHIRTS.length | 0], sk = SKINS_[R() * 3 | 0], hr = D && D.hair || HAIRS[R() * 4 | 0], style = role === 'villager' ? R() * 4 | 0 : 0;
  const k = `h${role}${sh}${sk}${hr}${style}`, S = 1 / 15;
  const Sh = rampOf(sh), K = rampOf(sk), Hh = rampOf(hr), Pn = rampOf(knight ? 0x5a616e : 0x3b3a4a), Bt = rampOf(knight ? 0x3e434c : 0x4a2e1c), Wd = rampOf(0x8a6a44), ST = rampOf(0x8a929e), TB = rampOf(0x8a2a34);
  const HD = rampOf(new THREE.Color(sh).multiplyScalar(.72).getHex()), AP = rampOf(0xd8cfb8), STRAW = rampOf(0xd8b060), KER = rampOf(0xb8483a), EYE = '#1a1420';
  const kinds = new Map([[Sh, 'cloth'], [Pn, 'cloth'], [HD, 'cloth'], [AP, 'cloth'], [KER, 'cloth'], [TB, 'cloth'], [ST, 'metal'], [Hh, 'hair'], [Bt, 'leather'], [Wd, 'wood'], [STRAW, 'wood']]);
  const tex = (region) => texOf(kinds, region, [EYE]);
  const mid = (X) => Math.abs(X - .5) < .3;
  /* 머리 앞면 5×5: 0줄 머리카락(두건 · 투구), 1줄 이마와 눈썹(1 · 3열), 2줄 눈, 3줄 코 그늘, 4줄 입 */
  const headR = (f, X, Y, Z, x, y, fw) => {
    if (knight) {
      if (f === 'pz') { if (y === 2 && x >= 1 && x <= 3) return EYE; if (y === 3 && (x === 1 || x === 3)) return [ST, 1]; if (x === 2 && y <= 1) return [ST, 4]; }
      return [ST, f === 'py' ? 1 : 2];
    }
    if (f === 'ny') return [K, 2];
    if (f === 'py') return archer ? [HD, 3] : [Hh, 2];
    if (f === 'nz') return archer ? [HD, 3] : Y < .25 && style !== 1 ? [K, 2] : [Hh, 3];
    if (f === 'pz') {
      if (y === 0) return archer ? [HD, 4] : [Hh, 4];
      if (archer && (x === 0 || x === fw - 1)) return [HD, 3];
      if (y === 1) return x === 0 || x === fw - 1 ? [Hh, 3] : x === 1 || x === 3 ? [Hh, 2] : [K, 4];
      if (y === 2 && (x === 1 || x === 3)) return EYE;
      if ((y === 3 && x === 2) || (y === 4 && x === 2)) return [K, y === 4 ? 2 : 3];
      return [K, 4];
    }
    const fz = fzOf(f, x, fw); /* 옆면: 0열이 앞 */
    if (archer) return fz === 0 && y >= 1 ? [K, 3] : [HD, 3];
    if (y <= 1 || fz >= fw - 2 || (style === 1 && fz >= 2)) return [Hh, 3];
    return fz === 2 && y === 2 ? [K, 2] : [K, 3];
  };
  const torsoR = (f, X, Y, Z, x, y, fw, fh) => {
    if (knight) {
      if ((f === 'pz' || f === 'nz') && mid(X)) return f === 'pz' && y === 1 ? GOLD[4] : [TB, y === 0 ? 4 : 3];
      return y === fh - 2 ? [Bt, 3] : [ST, 2];
    }
    if (y === fh - 2) return f === 'pz' && mid(X) && x === fw >> 1 ? GOLD[3] : [Bt, 3];
    if (f === 'py') return mid(X) && Math.abs(Z - .5) < .4 ? [K, 3] : [Sh, 3];
    if (f === 'pz' && y === 0 && mid(X)) return [K, 3];
    if (style === 3 && f === 'pz' && y >= 1) return [AP, 3];
    if ((f === 'pz' || f === 'nz') && (x === 0 || x === fw - 1)) return [Sh, 2];
    return [Sh, 3];
  };
  const legR = (f, X, Y, Z, x, y, fw, fh) => (y >= fh - 2 ? [Bt, y === fh - 2 ? 3 : 2] : knight && y === 2 && f === 'pz' ? [ST, 4] : [Pn, 3]);
  const armR = (f, X, Y, Z, x, y, fw, fh) => (y >= fh - 1 ? (knight ? [ST, 1] : [K, 3]) : knight ? [ST, 2] : y === fh - 2 ? [Sh, 2] : [Sh, 3]);
  const flat = (rp, i) => tex(() => [rp, i]);

  const g = new THREE.Group(), W = new THREE.Group(); W.scale.setScalar(S); g.add(W);
  const { at, box, card } = modelKit(e, k);
  /* 다리 · 몸통 · 머리. 다리와 팔은 몸통 옆면과 같은 평면에 놓이지 않게 0.01씩 비킨다 */
  const L = at(W, -.99, 6, 0), Rr = at(W, .99, 6, 0);
  for (const h of [L, Rr]) { box(h, 'lg', [-1, -5.5, -1], [1, .5, 1], tex(legR)); box(h, 'ft', [-1.01, -6.5, -1.01], [1.01, -5.5, 2.01], flat(Bt, 2)); }
  box(W, 'tr', [-2, 6, -1.5], [2, 11, 1.5], tex(torsoR));
  box(W, 'hd', [-2.5, 11, -2.5], [2.5, 16, 2.5], tex(headR));
  const AL = at(W, -3.01, 10.5, 0), AR = at(W, 3.01, 10.5, 0);
  for (const a of [AL, AR]) box(a, 'ar', [-1, -5, -1], [1, 1, 1], tex(armR));
  if (knight) {
    /* 볏 · 어깨받이 · 방패(왼팔 바깥, 앞면에 문장) · 칼(오른손에서 앞으로) */
    box(at(W, 0, 16, 0, -.2), 'cr', [-.5, 0, -2], [.5, 2, 2], tex((f, X, Y) => [TB, Y > .5 ? 4 : 3]));
    for (const a of [AL, AR]) box(a, 'pd', [-1.5, -.5, -1.5], [1.5, 1.5, 1.5], tex((f, X, Y) => [ST, Y < .4 ? 1 : 2]));
    box(AL, 'sd', [-2.3, -5, -2], [-1.3, 0, 2], tex((f, X, Y, Z, x, y, fw, fh) => {
      if (f !== 'nx') return [Wd, 2]; if (x === 0 || y === 0 || x === fw - 1 || y === fh - 1) return [ST, 3];
      return x === fw >> 1 || y === 2 ? GOLD[4] : [TB, 3];
    }));
    box(AR, 'sg', [-.5, -5, -1], [.5, -4, 1], flat(Bt, 2)); box(AR, 'sc', [-1.5, -5, 1], [1.5, -4, 2], tex(() => [ST, 1]));
    const blade = (x, y, w, h) => (y === h - 1 ? ST[4] : y === 0 ? ST[1] : ST[3]);
    card(AR, 'bl', 1, 7, blade, 0, -4.5, 5.5, -PI / 2); card(AR, 'bv', 1, 7, blade, 0, -4.5, 5.5, -PI / 2, PI / 2);
  } else if (archer) {
    /* 두건 끝 · 망토 · 화살통(등, 비스듬히) · 활(왼손, 옆에서 보이는 카드) */
    box(W, 'ht', [-1.5, 13, -3.5], [1.5, 16, -2.5], flat(HD, 3));
    card(W, 'cp', 4, 5, (x, y, w, h) => (y === h - 1 && (x === 0 || x === w - 1) ? null : HD[y === 0 ? 3 : 2]), 0, 8.5, -1.53);
    const q = at(W, 0, 9.5, -2.5, 0, 0, .35); box(q, 'qv', [-1, -2.5, -1], [1, 2.5, 1], tex((f, X, Y) => [Bt, Y > .8 ? 2 : 3]));
    const fl = (x, y) => (y === 0 ? (x ? '#e8e0cc' : '#c0392b') : Wd[3]);
    card(q, 'qa', 2, 2, fl, 0, 3.5, 0); card(q, 'qb', 2, 2, fl, 0, 3.5, 0, 0, PI / 2);
    card(AL, 'bw', 3, 9, (x, y, w, h) => { const e2 = Math.min(y, h - 1 - y), c = e2 >= 3 ? 0 : e2 >= 1 ? 1 : 2; return x === c ? Wd[e2 >= 3 ? 4 : 3] : x === 2 && y > 0 && y < h - 1 ? '#d8d0bc' : null; }, 0, -4.5, 1.2, 0, PI / 2);
  } else {
    /* 머리 모양 넷 · 쇠스랑(자루 · 가로대 · 갈퀴 두 가닥) */
    if (style === 0 || style === 1) box(W, 'hc', [-2.5, 16, -2.5], [2.5, 17, 2.5], tex((f, X, Y, Z) => [Hh, f === 'py' ? 2 : 1 + (Z > .8 ? 1 : 0)]));
    if (style === 1) box(W, 'hb', [-2.5, 10, -3.5], [2.5, 17, -2.5], tex((f, X, Y) => [Hh, Y < .15 ? 1 : 2]));
    if (style === 2) { box(W, 'sb', [-3.5, 16, -3.5], [3.5, 17, 3.5], tex((f, X, Y, Z, x, y) => [STRAW, (x + y) % 3 ? 3 : 2])); box(W, 'sw', [-2, 17, -2], [2, 19, 2], tex((f, X, Y) => (f !== 'py' && Y < .5 ? [KER, 3] : [STRAW, 3]))); }
    if (style === 3) { box(W, 'kc', [-2.5, 16, -2.5], [2.5, 17, 2.5], tex(() => [KER, 3])); box(W, 'kk', [-.5, 14.5, -3.5], [.5, 15.5, -2.5], flat(KER, 2)); }
    box(AR, 'pf', [-.5, -5, -2], [.5, -4, 8], tex((f, X, Y, Z, x, y) => [Wd, (x + y) % 4 ? 3 : 2])); box(AR, 'pc', [-1.5, -5, 8], [1.5, -4, 9], tex(() => [ST, 2]));
    card(AR, 'pt', 3, 3, (x, y) => (x === 1 ? null : ST[y === 2 ? 3 : 2]), 0, -4.5, 10.5, -PI / 2);
  }
  toGround(g, W); e.parts = { L, R: Rr, AL, AR }; return g;
}
/* 늑대(3dixel 규칙): 텍셀 하나 = 1단위, 모델은 1/15로 줄여 놓는다(bs 0.82에서 텍셀 하나가 렌더 픽셀 약 1.75개).
   몸은 가슴과 엉덩이 두 상자(엉덩이를 뒤로 낮춰 등선이 기운다), 머리는 몸 앞에 — 두개골 · 주둥이 · 아래턱.
   다리는 마디로 굽고(앞다리 2마디, 뒷다리는 뒤로 꺾인 3마디) 발이 땅에 닿는다. 갈기 · 이빨은 카드, 귀는 옆에서도 보이게 두께 1인 상자.
   색: 등 안장은 어둡게, 배 · 가슴 · 볼 · 아랫다리는 크림, 주둥이 등은 어두운 선. 눈은 노랑, 눈썹은 콧등 쪽으로 처진 어두운 텍셀 */
function wolfMesh(e, D) {
  const c = D && D.color || WOLFC[R() * WOLFC.length | 0], k = 'w' + c, S = 1 / 15;
  const F = rampOf(c, 8), DK = rampOf(new THREE.Color(c).multiplyScalar(.72).getHex(), 8), CR = rampOf(new THREE.Color(c).lerp(new THREE.Color(0xe0d2b4), .45).getHex(), 8);
  const EYE = '#ffc83a', NOSE = '#141016', MOUTH = '#4a1c22', INEAR = '#6a4648', TEETH = rampOf(0xe8e0cc, 6);
  /* 칠하기: region이 [팔레트, 기본 단계] 또는 색 문자열을 돌려주면 빛 · 털결을 더해 고른다 */
  const fur = (dir, seed, region) => (f, x, y, fw, fh, fx = x, fy = y, ffw = fw, ffh = fh) => { const P = at3(f, fx, fy, ffw, ffh), r = region(f, P[0], P[1], P[2], x, y, fw, fh); return typeof r === 'string' ? (r === EYE ? eyeAt(r, fx, fy, true) : r) : r[0][clamp(r[1] + ltone(f, P[1]) + furOff(f, fx, fy, dir, seed), 0, 7)]; };
  const saddle = (Y, x, s) => Y > .64 + .16 * hsh(x, s); /* 안장 경계는 털결을 따라 들쭉날쭉 */
  const bodyR = (rear) => (f, X, Y, Z, x) => {
    if (f === 'py') return [DK, 4]; if (f === 'ny') return [CR, 4];
    if (f === 'pz') return Math.abs(X - .5) < .34 && Y < .8 ? [CR, 4] : saddle(Y, x, 2) ? [DK, 4] : [F, 4];
    if (f === 'nz') return Y < .45 ? [CR, 4] : [F, 4];
    if (saddle(Y, x, rear ? 3 : 4)) return [DK, 4]; if (Y < .3 + .12 * hsh(x, 5)) return [CR, 4]; return [F, 4];
  };
  const neckR = (f, X, Y, Z, x) => (f === 'py' ? [DK, 4] : f === 'ny' || f === 'pz' ? [CR, 4] : saddle(Y, x, 6) ? [DK, 4] : Y < .4 ? [CR, 4] : [F, 4]);
  const skullR = (f, X, Y, Z, x, y, fw) => {
    if (f === 'py') return x === (fw >> 1) ? [DK, 3] : [F, 4]; if (f === 'ny') return [CR, 4]; if (f === 'nz') return Y > .5 ? [DK, 4] : [F, 4];
    if (f === 'pz') { /* 앞면 5×5: 0줄 이마 · 눈썹, 1줄 눈(바깥 모서리) · 미간, 2~4줄은 주둥이 뒤(양옆은 볼) */
      if (y === 1 && (x === 0 || x === fw - 1)) return EYE;
      if (y === 0 && (x <= 1 || x >= fw - 2)) return [DK, x === 1 || x === fw - 2 ? 2 : 3];
      if (y <= 1 && x === fw >> 1) return [DK, 3];
      return y >= 2 ? [CR, 4] : [F, 4];
    }
    const fz = fzOf(f, x, fw); /* 옆면: 0열이 앞 */
    if (fz === 0 && y === 1) return EYE; if (fz <= 1 && y === 0) return [DK, 3]; return Y < .45 ? [CR, 4] : [F, 4];
  };
  const snoutR = (f, X, Y, Z, x, y, fw, fh) => {
    if (f === 'pz') return y === 0 || (y === 1 && x === fw >> 1) ? NOSE : [CR, y === fh - 1 ? 3 : 4];
    if (f === 'py') return x === fw >> 1 ? [DK, 3] : [F, 4]; if (f === 'ny') return [CR, 3]; if (f === 'nz') return [F, 4];
    if (fzOf(f, x, fw) === 0 && y === 0) return NOSE; if (y === fh - 1) return [DK, 2]; return y === 0 ? [F, 4] : [CR, 4];
  };
  const jawR = (f) => (f === 'py' ? MOUTH : [CR, f === 'ny' ? 3 : 4]);
  const legR = (front) => (i, f, x, y, fw, fh, fx = x, fy = y, ffw = fw, ffh = fh) => {
    const last = front ? 1 : 2, P = at3(f, fx, fy, ffw, ffh);
    const r = f === 'py' || f === 'ny' ? [F, 2] : f === 'nz' ? [F, 3] : i < last ? ((f === 'px' || f === 'nx') && P[1] > .6 ? [DK, 4] : [F, 4]) : f === 'pz' || P[1] < .6 ? [CR, 4] : [F, 4];
    return r[0][clamp(r[1] + ltone(f, P[1]) + furOff(f, fx, fy, 'y', front ? 11 : 12), 0, 7)];
  };
  const pawR = (f, x, y, fw) => DK[f === 'py' ? 4 : f === 'ny' ? 1 : f === 'pz' ? (x === fw >> 1 ? 2 : 4) : 3];
  /* 꼬리는 사슬을 뒤로 눕혀서 상자의 -z면이 등 쪽, +z면이 배 쪽이다. 끝 마디는 어둡다(회색늑대) */
  const tailR = (i, f, x, y, fw, fh, fx = x, fy = y, ffw = fw, ffh = fh) => {
    const P = at3(f, fx, fy, ffw, ffh), r = i === 2 || f === 'nz' ? [DK, 4] : f === 'pz' ? [CR, 4] : P[2] < .4 ? [DK, 4] : [F, 4];
    return r[0][clamp(r[1] + (f === 'nz' ? 1 : f === 'pz' ? -1 : 0) + furOff(f, fx, fy, 'y', 13), 0, 7)];
  };

  const g = new THREE.Group(), W = new THREE.Group(); W.scale.setScalar(S); g.add(W);
  const { at, box, card } = modelKit(e, k);

  /* 몸: 가슴(깊고 좁다) + 엉덩이(뒤로 0.12rad 낮춤, 가슴보다 0.5 낮아 어깨가 솟는다. 가슴과 옆면이 겹치지 않게 0.01 넓다) + 목 */
  box(W, 'ch', [-2.5, 4, 0], [2.5, 10, 7], fur('z', 1, bodyR(false)));
  box(at(W, 0, 9.5, 1, -.12), 'rr', [-2.51, -5, -8], [2.51, 0, 0], fur('z', 2, bodyR(true)));
  box(W, 'nk', [-2, 6.5, 6], [2, 10.5, 9], fur('z', 3, neckR));
  /* 머리: 두개골 5×5×4, 주둥이 3×3×4(코끝으로 살짝 숙임) — 이마에서 주둥이로 2단 꺾인다. 아래턱은 벌어져 이빨이 보인다 */
  box(W, 'sk', [-2.5, 7, 8], [2.5, 12, 12], fur('z', 4, skullR));
  const sn = at(W, 0, 10, 12, .12); box(sn, 'sn', [-1.5, -3, 0], [1.5, 0, 4], fur('z', 5, snoutR));
  const fang = (x, y) => (x === 0 || (x === 2 && y === 0) ? TEETH[y ? 3 : 5] : null); /* 0열(앞) 송곳니 2텍셀, 2열 이빨 1텍셀, 사이는 1텍셀 띄움 */
  card(sn, 'tr', 4, 2, fang, 1.52, -4, 2, 0, PI / 2); card(sn, 'tl', 4, 2, (x, y, w) => fang(w - 1 - x, y), -1.52, -4, 2, 0, -PI / 2);
  card(sn, 'tf', 3, 2, (x, y) => (x !== 1 ? TEETH[y ? 3 : 5] : null), 0, -4, 4.02);
  box(at(W, 0, 7, 12, .3), 'jw', [-1.5, -1, 0], [1.5, 0, 3], fur('z', 6, jawR));
  /* 귀: 두께 1인 상자(2×2) + 끝 1×1. 카드는 옆에서 보면 선으로 사라져서 상자로 짓는다. 뒤로 눕고 바깥으로 벌어진다. 앞면 안쪽 열은 귀 안 */
  for (const s of [-1, 1]) {
    const ea = at(W, s * 1.5, 12, 9.5, -.2, 0, -s * .15);
    box(ea, s < 0 ? 'eL' : 'eR', [-1, -.5, -.5], [1, 1.5, .5], (f, x, y, fw) => (f === 'pz' && (s < 0 ? x === fw - 1 : x === 0) && y > 0 ? INEAR : f === 'py' || y === 0 ? DK[4] : F[f === 'nz' ? 4 : 5]));
    box(ea, 'et', [s < 0 ? -1 : 0, 1.5, -.48], [s < 0 ? 0 : 1, 2.5, .48], (f) => DK[f === 'py' ? 4 : 3]);
  }
  /* 갈기: 목 양옆과 목 밑에 아래로 늘어진 카드. 뿌리는 몸 색, 끝은 밝다. 길이는 열마다 3~5 */
  const ruff = (x, y, w, h) => { const L = h - 2 + Math.floor(hsh(x, 21) * 2.99); return y >= L ? null : y === L - 1 ? CR[5] : y === 0 ? F[4] : F[5 - (hsh(x * 7 + y, 22) < .3 ? 1 : 0)]; };
  for (const s of [-1, 1]) card(W, 'rf', 4, 5, ruff, s * 2.55, 8.5, 8, 0, s * PI / 2, s * .12);
  card(W, 'rt', 4, 3, (x, y, w, h) => (y >= h - (hsh(x, 23) < .5 ? 1 : 0) ? null : CR[y ? 4 : 5]), 0, 6, 9.6, .3);
  /* 다리: 엉덩이 · 어깨 관절(게임이 rotation.x로 흔든다) 아래 마디 사슬, 끝에 발 */
  const legs = [], paw = (end, key) => { box(end, key, [-1, -1, -.5], [1, 0, 2.5], pawR); };
  for (const [x, z, front] of [[-1.4, 4.5, 1], [1.4, 4.5, 1], [-1.5, -4.5, 0], [1.5, -4.5, 0]]) {
    const hip = at(W, x, front ? 6.5 : 7.6, z); legs.push(hip);
    if (front) paw(limb(e, hip, k + 'lf', [[2, 5, 2, .2], [2, 4, 2, -.25]], legR(true)), 'pf');
    else paw(limb(e, hip, k + 'lh', [[2, 4, 3, -.5], [2, 5, 2, 1.1], [2, 3, 2, -.65]], legR(false)), 'ph');
  }
  /* 꼬리: 엉덩이 뒤 위에서 뒤로 나와 처진다. 가운데 마디가 굵다(술) */
  const Tl = at(W, 0, 8.2, -6.6); limb(e, at(Tl, 0, 0, 0, PI / 2 - .75), k + 'tl', [[2, 3, 2, 0], [3, 4, 3, -.3], [2, 2, 2, -.15]], tailR);
  /* 발이 땅(y=0)에 닿게 올린다 */
  toGround(g, W);
  e.parts = { legs, Tl }; return g;
}
/* 마법사(3dixel 규칙): 텍셀 하나 = 1단위, 1/15로 줄여 놓는다(bs 0.9에서 텍셀 하나가 렌더 픽셀 약 1.9개). 성별 sex: 'm' | 'f'.
   로브는 몸통 아래에 심 상자 + 둘레 판 넷을 아래로 벌려 치마처럼 퍼진다(여자가 더 퍼진다). 소매는 끝이 넓은 종 소매, 모자는 챙 + 세 단(위로 갈수록 뒤로 꺾임).
   남자: 넓은 어깨, 흰 눈썹 · 콧수염 · 가슴까지 오는 수염(끝이 뾰족). 여자: 좁은 어깨와 허리띠, 등까지 오는 적갈색 머리와 얼굴 옆 머리, 속눈썹 · 입술, 모자 띠는 분홍.
   게임이 쓰는 것: parts.staff(지팡이, rotation.x로 휘두름 · visible), parts.Rb(몸 흔들림 — position.y), parts.hat(자는 자세에서 얼굴을 덮음), e.orb(지팡이 보석 색) */
function wizardMesh(e, sex = 'm') {
  const fem = sex === 'f', k = 'wz' + sex, S = 1 / 15;
  const Rb_ = rampOf(0x2f4fb5), Hh = rampOf(0x4a2470), K = rampOf(fem ? 0xf4d0b0 : 0xf1c9a5), B = rampOf(0xd8d8e4), HR = rampOf(0x8a3a24), Wd = rampOf(0x8a6a44), G_ = GOLD, BAND = fem ? rampOf(0xc04a6a) : G_, EYE = '#1a1420';
  const kinds = new Map([[Rb_, 'cloth'], [Hh, 'cloth'], [B, 'hair'], [HR, 'hair'], [Wd, 'wood']]);
  const tex = (region) => texOf(kinds, region, [EYE]);
  const { at, box, card } = modelKit(e, k);
  const g = new THREE.Group(), Rb = new THREE.Group(), Wb = new THREE.Group(), Ws = new THREE.Group(); Wb.scale.setScalar(S); Ws.scale.setScalar(S); Rb.add(Wb); g.add(Rb, Ws);
  /* 로브: 심 상자 + 앞뒤 판(벌림은 rotation.x) · 옆 판(rotation.z). 옆 판은 윗면이 앞뒤 판과 겹치지 않게 0.01 낮다. 밑단 두 줄은 금색 */
  const fl = fem ? .2 : .12, hem = (f, X, Y, Z, x, y, fw, fh) => (f !== 'py' && f !== 'ny' && y >= fh - 2 ? (y === fh - 1 ? G_[2] : G_[4]) : [Rb_, (x * 5 + y * 3) % 11 === 0 ? 2 : 3]);
  box(Wb, 'rc', [-2, 0, -1.5], [2, 8, 1.5], tex(() => [Rb_, 1]));
  box(at(Wb, 0, 8, 1.5, -fl), 'rf', [-3, -8, 0], [3, 0, 1], tex(hem)); box(at(Wb, 0, 8, -1.5, fl), 'rb', [-3, -8, -1], [3, 0, 0], tex(hem));
  for (const s of [-1, 1]) box(at(Wb, s * 2.5, 7.99, 0, 0, 0, s * fl), 'rs', [s < 0 ? -1 : 0, -8, -2.5], [s < 0 ? 0 : 1, 0, 2.5], tex(hem));
  /* 몸통: 남자 5폭, 여자 4폭에 허리띠. 앞 가운데 금 단추 줄, 목은 흰 옷깃 */
  const tw = fem ? 4 : 5, th = tw / 2;
  box(Wb, 'up', [-th, 8, -1.5], [th, 13, 1.5], tex((f, X, Y, Z, x, y, fw, fh) => {
    if (fem && y === fh - 1 && f !== 'py') return f === 'pz' && x === fw >> 1 ? G_[4] : BAND[3];
    if (f === 'py') return Math.abs(X - .5) < .3 && Math.abs(Z - .5) < .4 ? [K, 3] : [Rb_, 4];
    if (f === 'pz' && y === 0 && Math.abs(X - .5) < .35) return [B, 4];
    if (f === 'pz' && !fem && x === fw >> 1 && y % 2 === 1) return G_[4];
    return [Rb_, 3];
  }));
  /* 팔: 소매 · 종 소매 끝(밝은 안감) · 손 */
  for (const s of [-1, 1]) {
    const a = at(Wb, s * (th + 1.01), 12.5, 0);
    box(a, 'sl', [-1, -5, -1.5], [1, 1, 1.5], tex(() => [Rb_, 3]));
    box(a, 'sc', [-1.5, -6, -2], [1.5, -4, 2], tex((f, X, Y) => (f === 'ny' ? [Rb_, 0] : Y < .5 ? G_[3] : [Rb_, 3])));
    box(a, 'hn', [-.5, -7, -.5], [.5, -6, .5], tex(() => [K, 3]));
  }
  /* 머리 5×5×5. 앞면: 0줄 머리카락, 1줄 눈썹(남자 흰색), 2줄 눈(여자는 바깥 끝이 속눈썹), 3 · 4줄 남자는 콧수염 · 수염, 여자는 코 그늘 · 입술 */
  box(Wb, 'hd', [-2.5, 13, -2.5], [2.5, 18, 2.5], tex((f, X, Y, Z, x, y, fw) => {
    const hair = fem ? HR : B;
    if (f === 'py') return [hair, 3]; if (f === 'nz') return [hair, 3]; if (f === 'ny') return [K, 2];
    if (f === 'pz') {
      if (y === 0) return [hair, 4];
      if (y === 1) return fem ? (x === 0 || x === fw - 1 ? [hair, 3] : [K, 4]) : x === 2 ? [K, 4] : [B, 5];
      if (y === 2) return x === 1 || x === 3 ? EYE : fem && (x === 0 || x === fw - 1) ? [hair, 3] : [K, 4];
      if (fem) return y === 4 && x === 2 ? '#c05a6a' : y === 3 && x === 2 ? [K, 3] : x === 0 || x === fw - 1 ? [hair, 3] : [K, 4];
      return y === 3 ? (x === 2 ? [K, 3] : [B, 4]) : [B, 4];
    }
    const fz = fzOf(f, x, fw); if (fz >= 2 || y <= 1 || (!fem && y >= 3)) return [hair, fz >= 3 ? 2 : 3]; return fz === 1 && y === 2 ? [K, 2] : [K, 3];
  }));
  if (fem) {
    /* 등까지 오는 머리(끝이 들쭉날쭉한 카드) · 얼굴 옆 머리 */
    box(Wb, 'hb', [-2.5, 10, -3.5], [2.5, 18, -2.5], tex((f, X, Y, Z, x, y, fw, fh) => [HR, y === fh - 1 ? 2 : (x + y) % 3 ? 3 : 4]));
    card(Wb, 'he', 5, 2, (x, y) => (y === 1 && x % 2 ? null : HR[2]), 0, 9, -3.53);
    for (const s of [-1, 1]) box(Wb, 'hs', [s < 0 ? -3.5 : 2.5, 11, -2.5], [s < 0 ? -2.5 : 3.5, 17, .5], tex((f, X, Y, Z, x, y) => [HR, y % 2 ? 3 : 4]));
  } else {
    /* 수염: 턱에서 가슴까지, 끝은 좁고 뾰족하게 */
    box(Wb, 'bd', [-2, 10, 2.5], [2, 14, 3.5], tex((f, X, Y, Z, x, y) => [B, (x + y) % 3 ? 4 : 3]));
    box(Wb, 'bp', [-1, 8, 2.5], [1, 10, 3.5], tex(() => [B, 3]));
  }
  /* 모자: 머리 위 관절에 붙는다 — 자는 자세에서는 관절을 얼굴 앞으로 옮기고 앞으로 눕혀 얼굴을 덮는다 */
  const hat = at(Wb, 0, 18, 0); hat.userData = { awake: [new THREE.Vector3(0, 18, 0), 0], sleep: [new THREE.Vector3(0, 15.5, 2.6), PI / 2] };
  box(hat, 'hr', [-4.5, 0, -4.5], [4.5, 1, 4.5], tex((f, X, Y, Z, x, y) => [Hh, f === 'py' ? ((x * 3 + y) % 7 ? 2 : 1) : 0]));
  box(hat, 'h1', [-2.5, 1, -2.5], [2.5, 4, 2.5], tex((f, X, Y, Z, x, y, fw, fh) => (f !== 'py' && f !== 'ny' && y === fh - 1 ? BAND[4] : [Hh, 2])));
  const t2 = at(hat, 0, 4, -.3, -.15); box(t2, 'h2', [-1.5, 0, -1.5], [1.5, 3, 1.5], tex(() => [Hh, 2]));
  const t3 = at(t2, 0, 3, -.2, fem ? -.3 : -.4); box(t3, 'h3', [-.5, 0, -.5], [.5, 2, .5], tex(() => [Hh, 2]));
  box(at(t3, 0, 2, 0, fem ? -.3 : -.6), 'h4', [-.5, 0, -.5], [.5, 1, .5], tex(() => (fem ? BAND[4] : G_[4])));
  /* 지팡이: 오른쪽 소매 앞, 땅에서 22단위. 끝의 보석은 빛을 받지 않는 상자(색은 고른 마법), 나무 갈퀴 두 쌍이 감싼다 */
  const staff = at(Ws, th + 1.6, 0, 2.6);
  box(staff, 'st', [-.5, 0, -.5], [.5, 22, .5], tex((f, X, Y, Z, x, y) => [Wd, y % 6 === 0 ? 2 : 3]));
  const prong = (x, y, w) => (x === 0 || x === w - 1 ? Wd[y === 0 ? 4 : 3] : null);
  card(staff, 'p1', 4, 3, prong, 0, 23.5, 0); card(staff, 'p2', 4, 3, prong, 0, 23.5, 0, 0, PI / 2);
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), orb = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), orbMat); orb.position.set(0, 24, 0); orb.rotation.set(PI / 4, PI / 4, 0); staff.add(orb);
  toGround(g, Wb, Ws); e.parts = { staff, Rb, hat }; e.orb = orbMat; return g;
}
/* 굴(3dixel 규칙, 1/15): 흙 심 위에 판 넷을 안쪽으로 기울여 둥근 언덕을 만들고(지붕 기법), 꼭대기는 풀 덮인 덩이. 앞에는 돌 기둥 둘 · 상인방이 받친 어두운 입구,
   둘레에 기울어진 바위, 입구 앞 땅에 뼈 카드. 움직이는 곳은 없다 */
function denMesh(e) {
  const k = 'den', S = 1 / 15, E = rampOf(0x5e4a36, 7), ST = rampOf(0x6a6660, 7), GR = rampOf(0x4f8a3c, 6), BONE = rampOf(0xe8e0c8, 6);
  const kinds = new Map([[ST, 'metal']]), tex = (region) => texOf(kinds, region);
  const { at, box, card } = modelKit(e, k);
  const g = new THREE.Group(), W = new THREE.Group(); W.scale.setScalar(S); g.add(W);
  /* 흙: 위쪽은 풀(들쭉날쭉한 경계), 군데군데 박힌 돌 */
  const earth = (f, X, Y, Z, x, y, fw, fh) => { if (f === 'py' || (Y > .8 + .15 * hsh(x, 3))) return [GR, hsh(x, y) < .3 ? 1 : 2]; const h = hsh(x * 3 + 1, y * 5 + 2); return h < .07 ? [ST, 3] : [E, h > .8 ? 2 : 3]; };
  box(W, 'cr', [-10, 0, -9], [10, 6, 9], tex(earth));
  box(at(W, 0, 6, 9, -.55), 'sf', [-9, 0, -1], [9, 6, 0], tex(earth)); box(at(W, 0, 6, -9, .55), 'sb', [-9, 0, 0], [9, 6, 1], tex(earth));
  for (const s of [-1, 1]) box(at(W, s * 10, 5.99, 0, 0, 0, s * .55), 'ss', [s < 0 ? 0 : -1, 0, -8], [s < 0 ? 1 : 0, 6, 8], tex(earth));
  box(W, 'cp', [-7, 9.5, -6], [7, 11.5, 6], tex((f, X, Y, Z, x, y) => [GR, hsh(x, y + 9) < .3 ? 1 : 2]));
  /* 입구: 어두운 굴 안 · 돌 기둥 둘 · 비스듬한 상인방 */
  const stone = (f, X, Y, Z, x, y) => [ST, (x + y * 2) % 5 === 0 ? 2 : 3];
  box(W, 'ho', [-3.5, 0, 8.6], [3.5, 6, 9.6], () => '#0b0806');
  for (const s of [-1, 1]) box(W, 'po', [s < 0 ? -5.5 : 3.5, 0, 8], [s < 0 ? -3.5 : 5.5, 7, 10.5], tex(stone));
  box(at(W, 0, 7, 9.25, 0, 0, .06), 'li', [-6.5, 0, -1.5], [6.5, 2, 1.5], tex(stone));
  /* 바위: 크기 · 기울기가 다른 돌 다섯 */
  [[-9, 7, 4, .3, .5], [9.5, 6, 3, -.2, -.4], [-10.5, -4, 3, .1, .8], [10, -6, 4, .4, .2], [-3, -10, 3, -.3, .3]].forEach(([x, z, s, rx, ry], i) => box(at(W, x, s / 2 - .5, z, rx, ry, rx * .5), 'r' + s, [-s / 2, -s / 2, -s / 2], [s / 2, s / 2, s / 2], tex(stone)));
  /* 뼈: 입구 앞 땅에 누운 카드 둘 */
  card(W, 'bn', 5, 3, (x, y, w, h) => (y === 1 || x === 0 || x === w - 1 ? BONE[y === 1 ? 3 : 2] : null), -2, .06, 12.5, -PI / 2, 0, .5); card(W, 'bn', 5, 3, (x, y, w, h) => (y === 1 || x === 0 || x === w - 1 ? BONE[y === 1 ? 3 : 2] : null), 2.5, .07, 13.5, -PI / 2, 0, -.9);
  toGround(g, W); e.parts = {}; return g;
}
/* 멧돼지(3dixel 규칙, 1/15): 솟은 어깨(가슴이 엉덩이보다 높다), 등줄기의 뻣뻣한 털(바깥으로 벌린 카드 둘), 코끝으로 숙인 쐐기 머리 · 분홍 코판과 콧구멍,
   아래에서 위로 휜 엄니(카드), 짧은 두 마디 다리와 굽. 털은 어두운 갈색에 털결, 배는 더 어둡다 */
function boarMesh(e) {
  const k = 'boar', S = 1 / 15, F = rampOf(0x6a4a34, 8), DK = rampOf(0x3a2618, 8), SN = rampOf(0xb07a68, 6), TK = rampOf(0xe8e0c8, 6), EYE = '#1a1010';
  const fur = (dir, seed, region) => (f, x, y, fw, fh, fx = x, fy = y, ffw = fw, ffh = fh) => { const P = at3(f, fx, fy, ffw, ffh), r = region(f, P[0], P[1], P[2], x, y, fw, fh); return typeof r === 'string' ? (r === EYE ? eyeAt(r, fx, fy, true) : r) : r[0][clamp(r[1] + ltone(f, P[1]) + furOff(f, fx, fy, dir, seed), 0, r[0].length - 1)]; };
  const { at, box, card } = modelKit(e, k);
  const g = new THREE.Group(), W = new THREE.Group(); W.scale.setScalar(S); g.add(W);
  const bodyR = (f, X, Y) => (f === 'ny' ? [DK, 2] : f === 'py' || Y > .75 ? [DK, 4] : Y < .3 ? [DK, 3] : [F, 4]);
  box(W, 'ch', [-3, 4, 0], [3, 10.5, 6], fur('z', 1, bodyR));
  box(at(W, 0, 9.5, .5, -.15), 'rr', [-2.51, -5, -6], [2.51, 0, 0], fur('z', 2, bodyR));
  /* 등줄기 털: 끝이 들쭉날쭉한 카드 둘을 바깥으로 벌려, 위에서 보면 V */
  const crest = (x, y, w, h) => (y < Math.floor(hsh(x, 31) * 1.6) ? null : DK[y === h - 1 ? 2 : 3]);
  for (const s of [-1, 1]) card(W, 'cr', 10, 2, crest, s * .4, 11, 1.5, 0, PI / 2, s * .15);
  /* 머리: 두개골 · 주둥이(코판은 분홍, 콧구멍 둘) · 엄니 · 귀 */
  const H = at(W, 0, 8.5, 5.5, .35);
  box(H, 'sk', [-2.5, -3.5, 0], [2.5, 1.5, 5], fur('z', 3, (f, X, Y, Z, x, y, fw) => {
    if (f === 'px' || f === 'nx') { if (fzOf(f, x, fw) === 1 && y === 1) return EYE; return Y > .6 ? [DK, 4] : [F, 4]; }
    return f === 'py' ? [DK, 4] : f === 'ny' ? [DK, 2] : [F, 3];
  }));
  box(H, 'sn', [-1.5, -3.5, 5], [1.5, -.5, 8], fur('z', 4, (f, X, Y, Z, x, y, fw, fh) => (f === 'pz' ? (y === 1 && (x === 0 || x === fw - 1) ? '#2a1410' : [SN, 3]) : f === 'py' ? [F, 3] : [SN, 2])));
  const tusk = (x, y) => ((y === 0 && x === 1) || (y === 1 && x === 1) || (y === 2 && x === 0) ? TK[y === 0 ? 5 : 3] : null);
  card(H, 'tr', 2, 3, tusk, 1.55, -3, 6.5, 0, PI / 2); card(H, 'tl', 2, 3, (x, y, w) => tusk(w - 1 - x, y), -1.55, -3, 6.5, 0, -PI / 2);
  for (const s of [-1, 1]) box(at(H, s * 1.8, 1.5, 1.5, -.4, 0, -s * .35), 'er', [-.5, 0, -.5], [.5, 2, .5], fur('y', 5, (f) => (f === 'pz' ? [SN, 1] : [DK, 4])));
  /* 다리: 짧은 두 마디 + 굽 */
  const legR = (i, f, x, y, fw, fh, fx = x, fy = y, ffw = fw, ffh = fh) => { const P = at3(f, fx, fy, ffw, ffh); return DK[clamp((i ? 3 : 4) + ltone(f, P[1]) + furOff(f, fx, fy, 'y', 7), 0, 7)]; };
  const hoof = (end, key) => box(end, key, [-1.01, -1, -1.01], [1.01, 0, 1.51], (f) => (f === 'py' ? '#2a1a10' : '#1a100a'));
  const legs = [];
  for (const [x, z, front] of [[-1.8, 4.5, 1], [1.8, 4.5, 1], [-1.6, -3.5, 0], [1.6, -3.5, 0]]) {
    const hip = at(W, x, front ? 5 : 5.5, z); legs.push(hip);
    hoof(limb(e, hip, k + (front ? 'lf' : 'lh'), front ? [[2, 3, 2, .1], [2, 3, 2, -.1]] : [[2, 3, 3, -.35], [2, 3, 2, .45]], legR), front ? 'hf' : 'hh');
  }
  /* 꼬리: 가는 두 마디가 뒤로 처지고 끝에 털 술 */
  const Tl = at(W, 0, 8.6, -5.6); const te = limb(e, at(Tl, 0, 0, 0, PI / 2 - .9), k + 'tl', [[1, 3, 1, 0], [1, 2, 1, -.4]], () => DK[3]);
  card(te, 'tt', 2, 2, (x, y) => DK[y ? 2 : 3], 0, -.5, 0);
  toGround(g, W); e.parts = { legs, Tl }; return g;
}
/** 뷰의 개체 그림 하나(엔진 개체의 사본 + 그림 상태). 마법사는 'wizard' 종류 */
function makeAV(kind, x, z, face, actorId) {
  const e = { kind, x, z, face, ang: face, mats: [], fl: -1, anim: R() * 6, mv: 0, flash: 0, swing: 0, lunge: 0, castT: 0, grow: 1, dead: false, deadT: 0, hp: 1, maxhp: 1, label: '', p0: null, p1: null };
  if (kind === 'wizard') { e.rig = 'wizard'; e.bs = .9; e.oh = 1.6; }
  else { const D = ENEMIES[kind] || ALLIES[kind] || {}; e.rig = D.rig; e.bs = D.bs || .85; e.oh = (D.rig === 'human' ? 1.25 : .95) * e.bs / .85; e.enemy = !!ENEMIES[kind]; }
  e.seed = actorId == null ? R() * 1e9 | 0 : Math.imul(actorId, 2654435761); e.m = meshFor(e); scene.add(e.m); return e;
}
/* 개체 그림 짓기. 무작위 겉모습(옷 색 · 머리 모양)은 개체의 씨앗으로 정해서, 화질을 바꿔 다시 지어도 같은 사람이 같은 모습으로 나온다 */
function meshFor(e) {
  const r0 = R; let s = e.seed; R = () => { s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  try {
    const D = ENEMIES[e.kind] || ALLIES[e.kind] || {};
    const m = e.kind === 'wizard' ? wizardMesh(e, wizSex) : D.rig === 'human' ? humanMesh(e, D) : D.rig === 'wolf' ? wolfMesh(e, D) : D.rig === 'den' ? denMesh(e) : boarMesh(e, D);
    m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return m;
  } finally { R = r0; }
}
/* 화질 · 성별이 바뀌면 그림만 다시 짓는다(자리 · 방향 · 크기 · 지팡이 보임 · 모자 자세는 그대로) */
function rebuildAV(e) {
  const old = e.m, vis = e.parts && e.parts.staff ? e.parts.staff.visible : true; scene.remove(old); e.mats = []; e.fl = -1;
  e.m = meshFor(e); e.m.position.copy(old.position); e.m.quaternion.copy(old.quaternion); e.m.scale.copy(old.scale); scene.add(e.m);
  if (e.rig === 'wizard') { e.parts.staff.visible = vis; if (e.sleep) hatPose(true); updBar(); }
}
function rebuildAllAV() { for (const e of AV.values()) rebuildAV(e); if (player && ![...AV.values()].includes(player)) rebuildAV(player); }
function dropAV(e) { scene.remove(e.m); }

/* ---------- 날아가는 것(엔진의 balls · arrows 사본) ---------- */
const ballGeo = new THREE.SphereGeometry(.2, 12, 10), ballMat = new THREE.MeshBasicMaterial({ color: 0xffc060 });
const arrowGeo = new THREE.BoxGeometry(.03, .03, .42), arrowMat = lam(0x8a6a44);
const ballV = new Map(), arrowV = new Map();
const airMat = new THREE.MeshBasicMaterial({ color: 0x80efff });
function syncMissiles(balls, arrows, direct = []) {
  const seenB = new Set(); for (const [id, x, y, z] of balls) { seenB.add(id); let b = ballV.get(id); if (!b) { const air = direct.includes(id); b = { air, m: new THREE.Mesh(ballGeo, air ? airMat : ballMat) }; scene.add(b.m); ballV.set(id, b); } b.x = x; b.y = y; b.z = z; b.m.position.set(x, y, z); }
  for (const [id, b] of ballV) if (!seenB.has(id)) { scene.remove(b.m); ballV.delete(id); }
  const seenA = new Set(); for (const [id, x, y, z, ux, uz] of arrows) { seenA.add(id); let a = arrowV.get(id); if (!a) { a = { m: new THREE.Mesh(arrowGeo, arrowMat) }; a.m.rotation.y = Math.atan2(ux, uz); scene.add(a.m); arrowV.set(id, a); } a.m.position.set(x, y, z); }
  for (const [id, a] of arrowV) if (!seenA.has(id)) { scene.remove(a.m); arrowV.delete(id); }
}
function clearMissilesV() { for (const b of ballV.values()) scene.remove(b.m); ballV.clear(); for (const a of arrowV.values()) scene.remove(a.m); arrowV.clear(); }

/* ---------- 흐름 선 · 싸움 중 빌드 판과 발동 이펙트 ---------- */
const BS = () => BOARD, ARROW = '▶▼◀▲';
const ck = (x, y) => x + ',' + y;
const defOf = (pc) => (pc.type === 'rune' ? RUNES[pc.key] : GEMS[pc.key]);
const cellMap = () => { const m = new Map(); for (const c of BOARD.cells) m.set(ck(c.x, c.y), c); return m; };
const pieceAt = (x, y) => BOARD.pieces.find((q) => q.cells.some(([a, b]) => a === x && b === y));
const pathOfSpell = (id) => { for (const [side, P] of Object.entries(BOARD.paths)) if (P.spell === id) return { side, ...P }; return null; };
const RELIC_ICON = {}; for (const [id, r] of Object.entries(RELICS)) RELIC_ICON[id] = icon(r.art, { '#': r.col, h: '#fff8e0' });
const PC_ICON = {}; for (const [k, g] of [...Object.entries(RUNES), ...Object.entries(GEMS)]) PC_ICON[k] = icon(g.art, { '#': g.col, h: '#fff8e0' });
const pcName = (pc) => defOf(pc).name, pcCol = (pc) => defOf(pc).col, pricePc = (pc) => defOf(pc).price;
function shapeMini(sh, col) { const w = Math.max(...sh.map((v) => v[0])) + 1, h = Math.max(...sh.map((v) => v[1])) + 1; let s = `<i class="mini" style="grid-template-columns:repeat(${w},8px)">`; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) s += `<i style="${sh.some((v) => v[0] === x && v[1] === y) ? 'background:' + col : ''}"></i>`; return s + '</i>'; }
function modText(m) { if (!m) return '강화 없음'; const s = []; if (m.mul !== 1) s.push(`피해 ×${m.mul.toFixed(2)}`); if (m.rMul !== 1) s.push(`범위 ×${m.rMul.toFixed(2)}`); if (m.costMul !== 1) s.push(`마나 ×${m.costMul.toFixed(2)}`); if (m.chainAdd) s.push(`번개 옮김 +${m.chainAdd}`); if (m.split > 1) s.push(`${m.split}개로 나뉨`); if (m.echo) s.push(`메아리 ${Math.round(m.echo * 100)}%`); if (m.add.burn) s.push('맞으면 불탐'); if (m.add.chill) s.push('맞으면 느려짐'); return s.length ? s.join(' · ') : '강화 없음'; }
function drawFlowSvg(box, sel, selS) {
  const cell = (x, y) => box.querySelector(`[data-x="${x}"][data-y="${y}"]`);
  const ctr = (x, y, px, py) => { const c = cell(x, y); if (c) return [c.offsetLeft + c.offsetWidth / 2, c.offsetTop + c.offsetHeight / 2]; const p = cell(px, py); const w = p.offsetWidth; return [p.offsetLeft + w / 2 + (x - px) * w * .55, p.offsetTop + w / 2 + (y - py) * w * .55]; };
  let s = `<svg class="fsvg" width="${box.scrollWidth}" height="${box.scrollHeight}">`;
  for (const side of SIDE_KEYS) {
    const P = BOARD.paths[side]; if (!P) continue; const { pts } = P, hot = selS === side || (sel && P.pieces.includes(sel.uid)), col = SPELLS[P.spell].col;
    const Pp = pts.map((p, i) => ctr(p[0], p[1], (pts[i - 1] || p)[0], (pts[i - 1] || p)[1]));
    s += `<polyline points="${Pp.map((p) => p.join(',')).join(' ')}" stroke="${col}" stroke-width="${hot ? 5 : 3}" opacity="${hot ? .95 : .55}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
    const [ax, ay] = Pp[Pp.length - 1], [bx, by] = Pp[Pp.length - 2] || Pp[0], a = Math.atan2(ay - by, ax - bx), k = hot ? 9 : 7;
    s += `<polygon points="${ax + Math.cos(a) * k},${ay + Math.sin(a) * k} ${ax + Math.cos(a + 2.4) * k},${ay + Math.sin(a + 2.4) * k} ${ax + Math.cos(a - 2.4) * k},${ay + Math.sin(a - 2.4) * k}" fill="${col}" opacity="${hot ? 1 : .6}"/>`;
    for (const p of Pp.slice(1, -1)) s += `<circle cx="${p[0]}" cy="${p[1]}" r="${hot ? 4 : 3}" fill="${col}" opacity="${hot ? 1 : .6}"/>`;
  }
  box.insertAdjacentHTML('beforeend', s + '</svg>');
}
// 싸움 중: 체력 창 아래 작은 판(몸+장비, 흐름 선)과 유물 줄
function renderBuildHud() {
  const el = $('buildhud'); if (META_?.weave || !RUN || !BOARD || !BOARD.cells.length) { el.innerHTML = ''; el.hidden = true; return; }
  const { x0, y0, x1, y1 } = BOARD.bb, W_ = x1 - x0 + 1, H_ = y1 - y0 + 1, MC = Math.max(8, Math.min(13, Math.floor(132 / Math.max(W_, H_)))), MG = 1, MP = 4, cm = cellMap();
  let h = `<div class="mg" style="grid-template-columns:repeat(${W_},${MC}px);grid-auto-rows:${MC}px;gap:${MG}px;padding:${MP}px">`;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = cm.get(ck(x, y));
    if (!c) { h += '<i class="mc no"></i>'; continue; }
    if (c.kind === 'heart') { h += '<i class="mc hr"></i>'; continue; }
    if (c.kind === 'slot') { const id = BOARD.slots[c.side]; h += id ? `<i class="mc rn" data-k="s${c.side}" style="--c:${SPELLS[id].col}"></i>` : '<i class="mc"></i>'; continue; }
    const q = pieceAt(x, y); h += q ? `<i class="mc on" data-k="p${q.uid}" style="--c:${pcCol(q)}"></i>` : `<i class="mc${c.kind === 'equip' ? ' eq' : ''}${c.sp ? ' st' : ''}"></i>`;
  }
  h += '</div>';
  const Cc = (x, y) => [MP + (x - x0) * (MC + MG) + MC / 2, MP + (y - y0) * (MC + MG) + MC / 2]; let s = `<svg class="msvg" width="${MP * 2 + W_ * MC + (W_ - 1) * MG}" height="${MP * 2 + H_ * MC + (H_ - 1) * MG}">`;
  for (const side of SIDE_KEYS) { const P = BOARD.paths[side]; if (!P) continue; const { pts } = P; const Pp = pts.map((p, i) => { const q = pts[i - 1] || p; return p[2] ? Cc(q[0] + (p[0] - q[0]) * .55, q[1] + (p[1] - q[1]) * .55) : Cc(p[0], p[1]); });
    s += `<polyline class="fl" data-k="f${side}" pathLength="100" points="${Pp.map((p) => p.join(',')).join(' ')}" stroke="${SPELLS[P.spell].col}" fill="none" stroke-linejoin="round"/>`; }
  h += s + '</svg>';
  if (RUN.relics.length) h += `<div class="rr">${RUN.relics.map((id) => `<button class="rs" data-k="r${id}" aria-label="${RELICS[id].name}"><i class="ri" style="background-image:url(${RELIC_ICON[id]})"></i></button>`).join('')}</div>`;
  el.className = 'bh grid'; el.hidden = false; el.innerHTML = h;
}
const lastPulse = {};
// 칸을 번쩍이고 그 위에 짧은 글(+12, ×2 …)을 띄운다
function pulse(k, txt, col, delay) {
  const now = performance.now(); if (lastPulse[k] && now - lastPulse[k] < 110 && !delay) return; lastPulse[k] = now;
  const go = () => {
    const box = $('buildhud'), els = box.querySelectorAll(`[data-k="${k}"]`); if (!els.length) return;
    els.forEach((e) => { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); });
    if (txt) { const e = els[els.length - 1], r = e.getBoundingClientRect(), b = box.getBoundingClientRect(), s = document.createElement('span'); s.className = 'pl'; s.textContent = txt; s.style.color = col || '#ffd27a'; s.style.left = (r.left - b.left + r.width / 2) + 'px'; s.style.top = (r.top - b.top - 4) + 'px'; box.appendChild(s); setTimeout(() => s.remove(), 850); }
  };
  delay ? setTimeout(go, delay) : go();
}
// 마법을 쓸 때: 마법 자리부터 흐름을 따라 조각을 차례로 번쩍인다. 룬·젬은 tag, ★칸은 그 효과 글
function castPulse(id) {
  if (!BOARD || META_?.weave) return; const P = pathOfSpell(id); if (!P) return; pulse('s' + P.side, null, null);
  const fl = $('buildhud').querySelector(`[data-k="f${P.side}"]`); if (fl) { fl.classList.remove('go'); void fl.getBoundingClientRect(); fl.classList.add('go'); }
  let i = 0; for (const uid of P.pieces) { const q = BOARD.pieces.find((p) => p.uid === uid); if (!q) continue; const D = defOf(q); pulse('p' + uid, D.tag ? D.tag(q.lv) : '', D.col, 90 * (++i)); for (const s of P.sps) if (s[0] === uid) pulse('p' + uid, '★' + SPECIAL[s[1]].tag, SPECIAL[s[1]].col, 90 * (++i)); }
}

/* ---------- spells (그림) ---------- */
let armed = -1, target = null, drag = null, aimKey = null;
const bolts = [], rings = [], floats = [];
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), ringGeo = new THREE.RingGeometry(.8, 1, 44);
const curId = () => (BOARD && armed >= 0 ? BOARD.order[armed] : null);
function bolt(a, b, segs, jit, w) {
  const g = new THREE.Group(), core = new THREE.MeshBasicMaterial({ color: 0xf4fdff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), glow = new THREE.MeshBasicMaterial({ color: 0x4fc8ff, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false });
  const ps = [a.clone()]; for (let s = 1; s < segs; s++) { const p = a.clone().lerp(b, s / segs); p.x += (R() * 2 - 1) * jit; p.y += (R() * 2 - 1) * jit * .4; p.z += (R() * 2 - 1) * jit; ps.push(p); } ps.push(b.clone());
  for (let s = 0; s < ps.length - 1; s++) { const p = ps[s], q = ps[s + 1], d = q.clone().sub(p), L = d.length(); d.normalize(); for (const [mt, r] of [[core, w], [glow, w * 3.2]]) { const m = new THREE.Mesh(cylGeo, mt); m.position.copy(p).add(q).multiplyScalar(.5); m.scale.set(r, L, r); m.quaternion.setFromUnitVectors(UP, d); g.add(m); } }
  scene.add(g); bolts.push({ g, core, glow, t: 0, life: .32 });
}
function ring(x, z, col, r0, r1, life, y) { const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); const m = new THREE.Mesh(ringGeo, mat); m.rotation.x = -PI / 2; m.position.set(x, y || .05, z); scene.add(m); rings.push({ m, mat, t: 0, life, r0, r1 }); }

/* ---------- input → control(조작 상태) ---------- */
const keys = {}, aim = { sx: 0, sy: 0, ok: false, mouse: false, until: 0 }, touches = new Map();
let press = false, pressMode = null, curP = null, waitHeld = false, pinch = null, firstPending = false, downP = null;
const fighting = () => SCREEN.name === 'fight' && !viewPause;
function sendControl() {
  const sx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), sy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
  link.send({ t: 'control', aim: curP, mouse: aim.mouse, press: press !== false, first: firstPending, down: firstPending ? downP : null, mode: pressMode, armed, move: [sx, sy], wait: waitHeld });
  firstPending = false;
}
addEventListener('keydown', (e) => {
  if (!fighting()) {
    if (e.code === 'Escape' && planSel) closePicker();
    else if (e.code === 'Escape' && !$('travel').classList.contains('hide')) $('travx').click();
    return;
  }
  if (e.code === 'Enter') { e.preventDefault(); if (!e.repeat) confirmSpell(); return; }
  if (e.code === 'Space') { waitHeld = true; $('wait').classList.add('on'); e.preventDefault(); return; } if (e.repeat) return; keys[e.code] = true;
  const n = '12345'.indexOf(e.key); if (n >= 0 && e.key.length === 1) startKeyAim(n,e.code); if (e.code === 'Escape') { if (armed >= 0 || drag) { clearAim(); } else openHelp(); } if (/Arrow/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === aimKey) { aimKey = null; updBar(); } if (e.code === 'Space') { waitHeld = false; $('wait').classList.remove('on'); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; touches.clear(); pinch=null; clearAim(); press = false; waitHeld = false; $('wait').classList.remove('on'); });
view.addEventListener('contextmenu', (e) => e.preventDefault());
const pdist = () => { const a = [...touches.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); };
view.addEventListener('pointerdown', (e) => {
  if (!fighting() || drag || aimKey) return;
  if (target) { toast('확정을 누르거나 마법을 다시 꾹 눌러 조준하세요'); return; }
  audioOn(); if (e.pointerType === 'touch') { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touches.size >= 2) { press = false; pinch = { d: pdist(), z: zoom }; return; } }
  view.setPointerCapture(e.pointerId); press = e.pointerId; aim.sx = e.clientX; aim.sy = e.clientY; aim.ok = true; aim.mouse = e.pointerType === 'mouse';
  pressMode = 'move';
  if (fighting()) { curP = pick(aim.sx, aim.sy); downP = curP; firstPending = true; sendControl(); }
});
view.addEventListener('pointermove', (e) => {
  if (aimKey && fighting()) { target = pick(e.clientX,e.clientY); return; }
  if (touches.has(e.pointerId)) { touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pinch && touches.size >= 2) { setZoom(pinch.z * pdist() / pinch.d); return; } }
  if (e.pointerType === 'mouse') { aim.mouse = true; aim.ok = true; aim.sx = e.clientX; aim.sy = e.clientY; } else if (press === e.pointerId) { aim.sx = e.clientX; aim.sy = e.clientY; }
});
const endPress = (e) => {
  touches.delete(e.pointerId); if (touches.size < 2) pinch = null;
  if (press === e.pointerId) { press = false; earthBreak = false; pressMode = null; if (e.pointerType !== 'mouse') aim.until = performance.now() + 400; if (fighting()) sendControl(); }
};
view.addEventListener('pointerup', endPress); view.addEventListener('pointercancel', endPress);
view.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && press === false) aim.ok = false; });
view.addEventListener('wheel', (e) => { e.preventDefault(); if (fighting()) setZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
const wEl = $('wait');
wEl.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!fighting() || drag || aimKey) return;
  audioOn();
  if (target) { confirmSpell(); return; }
  wEl.setPointerCapture(e.pointerId); waitHeld = true; wEl.classList.add('on'); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) wEl.addEventListener(ev, () => { waitHeld = false; updBar(); });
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
const aimPath = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),
  new THREE.LineBasicMaterial({color:0xffe1a0, transparent:true, opacity:.85, depthTest:false, depthWrite:false}));
aimPath.frustumCulled = false;
aimPath.renderOrder = 10;
scene.add(curRing, curBox, curTile, destMark, aimPath);
function updCursor() {
  aimPath.visible = curRing.visible = curBox.visible = curTile.visible = false; destMark.visible = !!(player && player.dest && inRun()); if (destMark.visible) { destMark.position.set(player.dest[0], .04, player.dest[1]); destMark.rotation.z += .03; }
  const p = curP; if (!p || !player || player.dead || !inRun()) return; const ci = p.k % G, cj = (p.k / G) | 0, id = curId();
  if (target && id) {
    const pos = aimPath.geometry.attributes.position;
    pos.setXYZ(0,player.x,1,player.z);
    pos.setXYZ(1,p.x,p.wall ? visH(p.k) : .04,p.z);
    pos.needsUpdate = true;
    aimPath.visible = true;
  }
  if (!id) { if (aim.mouse && !press) { curRing.visible = true; curRing.position.set(p.x, .04, p.z); curRing.scale.setScalar(.22); curRing.material.color.setHex(0xffffff); } return; }
  const s = SPELLS[id], P = BOARD.stats ? BOARD.stats[id] : null;
  if (s.kind === 'fire' || s.kind === 'frost') { curRing.visible = true; curRing.position.set(p.x, .04, p.z); curRing.scale.setScalar(P ? P.r : 1); curRing.material.color.setHex(s.hex); }
  else if (s.kind === 'projectile' || s.kind === 'zap') { curRing.visible = true; curRing.position.set(p.x, .04, p.z); curRing.scale.setScalar(.7); curRing.material.color.setHex(s.hex); }
  else if (p.wall || earthBreak) { curRing.visible = true; curRing.position.set(p.x, .04, p.z); curRing.scale.setScalar(P ? P.breakR : .55); curRing.material.color.setHex(0xff8a6a); if (p.wall) { curBox.visible = true; curBox.position.set((ci + .5) * C, 0, (cj + .5) * C); curBox.scale.y = Math.max(.05, trees[p.k] ? 2 : hgt[p.k] * C); curBox.material.color.setHex(0xff8a6a); } }
  else { curTile.visible = true; curTile.position.set((ci + .5) * C, .04, (cj + .5) * C); curTile.material.color.setHex(s.hex); }
}
let earthBreak = false;

/* ---------- HUD ---------- */
const barEl = $('bar');
function renderBar() { if (!RUN || !BOARD) { barEl.innerHTML = ''; return; } barEl.innerHTML = BOARD.order.map((id, i) => { const s = SPELLS[id], l = BOARD.levels[id]; return `<button data-i="${i}" style="color:${s.col}" aria-label="${s.name}"><b>${i + 1}</b><small>${BOARD.costs[id]}</small><svg viewBox="0 0 24 24">${s.icon}</svg><span>${s.name}${l > 1 ? ' ' + l : ''}</span></button>`; }).join(''); hudCache = ''; updBar(); }
// 조준은 화면에만 남긴다. 확정하는 순간에만 엔진의 단발 입력을 보낸다.
function clearAim() {
  clearTimeout(drag?.timer);
  drag = aimKey = target = curP = null;
  armed = -1; earthBreak = false; updBar();
}
function startKeyAim(i,code) {
  if (drag || press !== false || !BOARD?.order[i]) return;
  armed = i; aimKey = code;
  target = pick(aim.ok ? aim.sx : VW/2, aim.ok ? aim.sy : VH/2);
  updBar();
}
function confirmSpell() {
  if (!fighting() || !target || drag || aimKey || armed < 0) return;
  curP = downP = target;
  pressMode = 'cast'; firstPending = true; sendControl();
  pressMode = null; target = curP = null;
  updBar();
}
function pointSpell() {
  if (!drag || !drag.active) return;
  target = pick(drag.x, Math.max(0,drag.y - drag.offset));
  curP = target;
}
barEl.addEventListener('contextmenu', e => e.preventDefault());
barEl.addEventListener('pointerdown', e => {
  const b = e.target.closest('button');
  if (!b || !fighting() || e.button !== 0 || press !== false || drag || aimKey || waitHeld) return;
  e.preventDefault(); audioOn(); b.setPointerCapture(e.pointerId);
  drag = { id:e.pointerId, i:+b.dataset.i, x:e.clientX, y:e.clientY, offset:e.pointerType==='touch'?44:0 };
  drag.timer = setTimeout(() => {
    if (!fighting()) { clearAim(); return; }
    drag.active = true; armed = drag.i;
    pointSpell(); updBar();
  },180);
});
barEl.addEventListener('pointermove', e => {
  if (drag?.id !== e.pointerId) return;
  drag.x = e.clientX; drag.y = e.clientY; pointSpell();
});
barEl.addEventListener('pointerup', e => {
  if (drag?.id !== e.pointerId) return;
  clearTimeout(drag.timer);
  if (!drag.active) {
    if (armed === drag.i) clearAim();
    else toast('마법을 꾹 누른 채 전장으로 끌어 보세요');
  } else if (e.clientY >= barEl.getBoundingClientRect().top) clearAim();
  else { drag.x = e.clientX; drag.y = e.clientY; pointSpell(); }
  drag = null; updBar();
});
for (const event of ['pointercancel','lostpointercapture']) barEl.addEventListener(event,e=>{
  if (drag?.id === e.pointerId) clearAim();
});
function updBar() {
  const ready = target && !drag && !aimKey;
  $('frz').textContent = ready ? '슬롯 탭 · 취소' : drag?.active || aimKey ? '조준 중' : '시간 정지';
  wEl.classList.toggle('on', !!ready || waitHeld);
  wEl.querySelector('small').textContent = ready ? '마법 시전' : drag?.active || aimKey ? '조준 중' : '길게 · 시간';
  [...barEl.children].forEach((b,k)=>b.classList.toggle('sel', k===armed));
  if (player?.orb) player.orb.color.setHex(armed>=0 && BOARD?.order[armed] && inRun()? SPELLS[BOARD.order[armed]].hex:0xffffff);
}
let toastT = 0, toastTxt = ''; const tEl = $('toast');
function toast(t) { if (t === toastTxt && toastT > 0) return; toastTxt = t; tEl.textContent = t; tEl.classList.add('show'); toastT = 1.6; }
let hudCache = '';
function updHud(dt) {
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) tEl.classList.remove('show'); }
  const paused = !fighting();
  $('tint').style.opacity = paused || !inRun() ? 0 : (1 - TS) * .6; $('frz').classList.toggle('show', !paused && inRun() && TS < .08); $('hud').classList.toggle('off', !inRun()); if (!inRun() || !HUD || !player) return;
  const hp = Math.max(0, HUD.hp); $('hpb').style.width = hp / HUD.maxhp * 100 + '%'; $('mpb').style.width = HUD.mana / HUD.maxMana * 100 + '%';
  const battle = META_.lobby.roam?.battle;
  const nv = HUD.nv, ne = HUD.ne, mi = battle || REQS[HUD.mi] || { name: '의뢰' };
  const key = `${mi.name}|${HUD.mi}|${HUD.day}|${HUD.waves}|${Math.ceil(hp)}|${HUD.mana | 0}|${nv}|${ne}|${HUD.purse}|${HUD.wave}|${HUD.mode}|${RUN.relics.join()}`;
  if (key !== hudCache) {
    hudCache = key; $('hpt').textContent = '체력 ' + Math.ceil(hp); $('mpt').textContent = '마나 ' + (HUD.mana | 0);
    const defense = HUD.mode !== 'offense' && HUD.mode !== 'raze';
    const wave = Math.max(1, Math.min(HUD.wave + 1, HUD.waves));
    const stage = battle ? (battle.defense ? '마을 방어' : battle.ambush ? '기습' : '조우') : defense ? `웨이브 ${wave}/${HUD.waves}` : HUD.mode === 'raze' ? '습격' : '원흉 치기';
    $('mission').innerHTML = `<strong>${mi.name}</strong><span>${battle ? clockText(META_.lobby.clock) : HUD.day+'/'+HUD.days+'일'}</span>`;
    $('cnt').innerHTML = `<div><b>${stage}</b><span class="enemies">${HUD.mode === 'raze' ? '저항' : '남은 적'} <b>${ne}</b></span></div>
      <div>${defense ? `<span>주민 <b>${nv}</b>명</span>` : ''}<span class="purse">금화 <b>${HUD.purse}</b></span></div>`;
    [...barEl.children].forEach((b, k) => b.classList.toggle('poor', HUD.mana < BOARD.costs[BOARD.order[k]]));
  }
}

/* ---------- audio ---------- */
let AC = null, muted = false, nbuf = null; const lastS = {};
function audioOn() { try { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; } if (AC.state === 'suspended') AC.resume(); } catch (e) { /* 소리를 못 쓰는 곳 */ } }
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
/* 화질 바꾸기: 렌더 해상도(픽셀 모드)와 텍셀 모델 밀도를 함께 바꾸고, 개체 그림을 다시 짓는다 */
function setQuality(q) { quality = q; pixelMode = q === 'lo'; MD = pixelMode ? 1 : 2; $('pixb').classList.toggle('on', pixelMode); rebuildAllAV(); rebuildLobbyRig(); resize(); }
/* 이동 중 달구지 · 말도 밀도에 따라 다시 짓는다(자리는 placeCart가 매 프레임 다시 놓는다) */
function rebuildLobbyRig() {
  if (!lob.cart) return; for (const m of [lob.cart, lob.horse]) { scene.remove(m); lobbyProps.splice(lobbyProps.indexOf(m), 1); }
  lob.cart = cartMesh(); lob.horse = horseMesh(); scene.add(lob.cart, lob.horse); lobbyProps.push(lob.cart, lob.horse); placeCart(0);
}
$('pixb').onclick = () => setQuality(quality === 'hi' ? 'lo' : 'hi');
$('snd').onclick = () => { audioOn(); muted = !muted; $('snd').classList.toggle('on', !muted); $('snd').textContent = muted ? '소리 끔' : '소리'; };

/* ---------- fullscreen, overlays ---------- */
function fullscreen() { const d = document, el = d.documentElement; try { if (d.fullscreenElement || d.webkitFullscreenElement) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } else { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (!f) throw 0; const r = f.call(el); if (r && r.catch) r.catch(() => toast('여기서는 전체 화면을 쓸 수 없어요')); } } catch (e) { toast('여기서는 전체 화면을 쓸 수 없어요'); } }
$('fs').onclick = fullscreen; $('fs2').onclick = fullscreen;
/* ---------- screens ---------- */
let viewPause = false; // 뷰가 연 멈춤 창(하는 법 · 설정) — 엔진에 pause 명령으로 알린다
const setViewPause = (on) => { if (on) clearAim(); viewPause = on; cmd({ cmd: 'pause', on }); };
const show = (id, on) => $(id).classList.toggle('hide', !on);
const OVLS = ['pick', 'shopw', 'over', 'shop', 'sett', 'dayend', 'load', 'found', 'ask', 'travel', 'town', 'plan', 'choice', 'inspect'];
const hideAll = () => { for (const o of OVLS) show(o, false); };
function openHelp() { setViewPause(true); show('intro', true); }
$('help').onclick = openHelp;
$('go').onclick = () => { audioOn(); show('intro', false); setViewPause(false); };
$('rebuild').onclick = () => { show('intro', false); viewPause = false; cmd({ cmd: 'to_map' }); };
// 비선형 진행(PROGRESSION.md): 장소 · 의뢰 · 일 · 파는 것은 데이터 그대로 읽는다(엔진은 진행 상태만 보낸다)
const CT = first.content, PLACES = Object.fromEntries(CT.places.places.map((p) => [p.id, p])), REQS = Object.fromEntries(CT.requests.requests.map((r) => [r.id, r])), ACTS = CT.actions.actions;
const points = projectPlaces(PLACES);
const SLOTN = { morning: '오전', afternoon: '오후', evening: '저녁', night: '밤' }, SLOTS_ = CT.progress.clock.slots;
const RESULTN = { full: '완전히 해냄', held: '지켜냄', done: '해냄', razed: '부숨', failed: '실패', abandoned: '버림' };
const clockText = (k) => `${k.day}일째 ${SLOTN[k.name] || k.name}`;
let selM = null;
function enterMap() {
  clearBattleEffects(); HUD = null; hudCache = ''; renderBar(); renderBuildHud(); hideAll();
  selM = null; show('map', true); renderMap();
  if (WORLD.kind === 'none') cmd({ cmd: 'visit' });
}
/* 이동 장면만 뷰가 직접 짓는다. 길은 PER m마다 되풀이된다. */
const LZ = 22, PER = 16, X0 = 15, lobbyProps = [];
const lob = { x: 30, anchor: 30, dir: -1, walk: 0, speed: 0, zT: 0, cart: null, horse: null, animals: [], grass: null, leaves: null, t: 0 };
// 길의 돌 기둥 겉면(전투 세계의 겉면은 host의 3D 뷰 조각이 만들고, 이 장면은 뷰가 혼자 짓는다)
const lobShade = (k, l) => { const s = Math.sin(k * 12.9898 + l * 78.233) * 43758.5453; return .8 + (s - Math.floor(s)) * .24; };
function lobSetCol(k, t, h) { hgt[k] = h; vtype[k] = t; const sh = []; for (let l = 0; l < h; l++) sh.push(lobShade(k, l)); cols.set(k, [k, t, h, 0, ...sh]); voxDirty = true; }
function lobbyGround() {
  const s = TP * C, P2 = PER * 2; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const ii = i % P2, r = mulberry(ii * 131 + j * 7 + 3)(), r2 = mulberry(ii * 17 + j * 977 + 5)(), z = (j + .5) * C, dz = Math.abs(z - LZ - .25);
    const rd = dz < .95 + .15 * Math.sin(ii * .7), edge = dz < 1.3; gg.fillStyle = rd ? `hsl(34,${30 + r * 8}%,${50 + r * 8}%)` : edge ? `hsl(70,${34 + r * 8}%,${36 + r * 6}%)` : `hsl(${80 + r * 16},${42 + r * 12}%,${36 + r * 8}%)`; gg.fillRect(i * s, j * s, s, s);
    if (!rd && r2 < .06) { gg.fillStyle = r2 < .02 ? '#f4f0d8' : r2 < .04 ? '#b89ae8' : '#ffe07a'; gg.fillRect(i * s + s * .3, j * s + s * .3, s * .4, s * .4); }
    if (rd && r2 < .12) { gg.fillStyle = 'rgba(120,80,40,.35)'; gg.fillRect(i * s, j * s + s * .4, s, s * .2); }
  }
  gtex.needsUpdate = true;
}
function lobbyBox(w, h, d, col, x, y, z, o) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o ? new THREE.MeshBasicMaterial(Object.assign({ color: col }, o)) : lam(col)); m.userData.own = true; m.position.set(x, y, z); m.castShadow = !o; scene.add(m); lobbyProps.push(m); return m; }
// 한 조각(PER m) 안의 나무·바위 자리. x는 0~PER, z는 길에서의 거리(음수는 북쪽)
const TILE_TREES = [[2.2, -4.2], [6.8, -6.5], [11.5, -3.6], [13.8, -8.2], [4.5, 4.4], [9.6, 5.6], [14.6, 3.4], [1.2, 8], [8.2, -11], [12, 9.5]];
const TILE_ROCKS = [[3.6, -2.3, 1], [10.4, 2.6, 1], [15.2, -2.8, 2], [7.4, 7.2, 1]];
function lobbyDecor() {
  for (let c = 0; c * PER < WM + PER; c++) {
    const ox = c * PER;
    // 나무 크기·색·방향도 조각 안 자리로 정해서, 되풀이된 나무가 똑같이 보이게(끝없이 걷기의 이음매가 안 보이게)
    TILE_TREES.forEach(([x, dz], ti) => { const X = ox + x, Z = LZ + dz; if (X < 0 || X >= WM || Z < 0 || Z >= WM) return; const k = kOf(X, Z); if (hgt[k] || trees[k]) return; const o = addTreeV(k); const r = mulberry(ti * 97 + 11); o.s = .85 + r() * .4; o.tint = TREE_TINT[(r() * 3) | 0]; o.rot = r() * 6; });
    for (const [x, dz, h] of TILE_ROCKS) { const X = ox + x, Z = LZ + dz; if (X >= 0 && X < WM) lobSetCol(kOf(X, Z), 2, h); }
  }
  // 풀: 가는 잎 블록을 한 조각에 흩뿌리고 PER마다 되풀이. 매 프레임 바람에 기울인다
  const rnd = mulberry(29), base = []; for (let k = 0; k < 170; k++) { const x = rnd() * PER, dz = (rnd() - .5) * 20; if (Math.abs(dz) < 1.4) continue; for (let b = 0; b < 3; b++) base.push([x + (b - 1) * .06, dz + (b - 1) * .03, .14 + rnd() * .18, rnd() * 6.28, rnd() < .45]); }
  const pos = []; for (let c = 0; c * PER < WM + PER; c++) for (const b of base) { const X = c * PER + b[0]; if (X < WM) pos.push([X, LZ + b[1], b[2], b[3], b[4]]); }
  const geo = new THREE.BoxGeometry(.07, 1, .07); geo.translate(0, .5, 0); const mk = (col, list) => { const m = new THREE.InstancedMesh(geo, lam(col), list.length); m.userData.own = true; m.userData.list = list; scene.add(m); lobbyProps.push(m); return m; };
  lob.grass = [mk(0xf4e48a, pos.filter((p) => p[4])), mk(0x8fbf3a, pos.filter((p) => !p[4]))];
  // 날리는 잎
  const lg = new THREE.BoxGeometry(.1, .025, .06), lm = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ color: 0xf2e07a }), 28); lm.userData.own = true; scene.add(lm); lobbyProps.push(lm); lob.leaves = lm;
}
const LT = new THREE.Object3D();
function lobbyWind() {
  const t = lob.t; for (const m of lob.grass) { m.userData.list.forEach(([x, z, h, p], i) => { const w = t * 2.7 - x * .8 + z * .35, d = Math.sin(w) * .35 + Math.sin(w * 1.7 + p) * .12; LT.position.set(x, 0, z); LT.rotation.set(d * .6, p, d); LT.scale.set(1, h, 1); LT.updateMatrix(); m.setMatrixAt(i, LT.matrix); }); m.instanceMatrix.needsUpdate = true; }
  for (let i = 0; i < 28; i++) { const a = lob.anchor, x = a + 10 - ((i * 3.77 + t * 1.6 + Math.sin(t + i)) % 22), z = LZ - 9 + ((i * 9.07 + t * .5) % 18), y = .6 + ((i * 1.3 + Math.sin(i + t * 2) * .4) % 2.4); LT.position.set(x, y, z); LT.rotation.set(i + t * 2, i * .7, Math.cos(i * 9 + t * 3)); LT.scale.set(1, 1, 1); LT.updateMatrix(); lob.leaves.setMatrixAt(i, LT.matrix); } lob.leaves.instanceMatrix.needsUpdate = true;
}
/* 동물: 토끼(크림·꿀색) · 다람쥐 · 새(파랑·참새). 달구지가 가까이 오면 달아나고, 멀리 지나가면 앞쪽에 새로 나타난다 */
const ANIMALS = [['rabbit', 0xf0e0c0], ['rabbit', 0xd8a050], ['bird', 0x5577ac], ['bird', 0xae724c], ['squirrel', 0xa0552a], ['rabbit', 0xd8a050], ['bird', 0x5577ac]];
/* 로비 동물: 텍셀 상자(1단위에 텍셀 32개). 몸은 위가 밝고 배는 크림색, 머리 옆면에 눈, 토끼 귀 안은 분홍, 새 부리는 노랑 */
function animalMesh(kind, col) {
  const g = new THREE.Group(), k = kind + col, F = rampOf(col, 6), DK = rampOf(new THREE.Color(col).multiplyScalar(.7).getHex(), 6), CRM = rampOf(new THREE.Color(col).lerp(new THREE.Color(0xf4ecdc), .6).getHex(), 6);
  const body = (P) => (f, x, y, fw, fh) => (f === 'ny' ? CRM[2] : f === 'py' ? P[4] : y >= fh - 1 && fh > 2 ? CRM[3] : P[clamp(bnd(f, y, fh, 6), 1, 5)]);
  const head = (P) => (f, x, y, fw, fh) => ((f === 'px' || f === 'nx') && fzOf(f, x, fw) === 1 && y === (fh >> 1) - 1 ? '#141014' : f === 'pz' && y === fh - 2 && x === fw >> 1 ? '#3a2020' : body(P)(f, x, y, fw, fh));
  const add = (key, w, h, d, paint, x, y, z, par = g) => { const b = pbox('an' + k + key, w, h, d, paint), m = new THREE.Mesh(b.geo, b.mat); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
  if (kind === 'rabbit') {
    add('b', .2, .16, .28, body(F), 0, .12, 0); add('h', .14, .14, .14, head(F), 0, .24, .15);
    const ear = (f, x, y) => (f === 'pz' && y > 0 ? '#d89a9a' : F[f === 'py' ? 5 : 4]);
    g.userData.ears = [add('e', .04, .14, .03, ear, -.04, .38, .13), add('e', .04, .14, .03, ear, .04, .38, .13)]; add('t', .06, .06, .06, () => '#f8f4ec', 0, .15, -.15);
  } else if (kind === 'squirrel') {
    add('b', .12, .12, .2, body(F), 0, .1, 0); add('h', .1, .1, .1, head(F), 0, .2, .12);
    const tl = add('t', .09, .26, .07, (f, x, y, fw, fh) => (y < 2 ? CRM[3] : DK[clamp(bnd(f, y, fh, 6), 1, 5)]), 0, .22, -.13); tl.rotation.x = -.3;
  } else {
    add('b', .1, .09, .18, body(F), 0, .1, 0); add('h', .08, .08, .08, head(F), 0, .16, .1); add('k', .03, .02, .06, () => '#e8b040', 0, .15, .16);
    g.userData.wings = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * .05, .13, 0); add('w', .18, .02, .11, (f, x, y, fw) => (f === 'py' ? DK[(x % 2) ? 4 : 3] : DK[2]), s * .09, 0, 0, p); g.add(p); return p; });
  }
  return g;
}
function placeAnimal(a, ahead) { const side = R() < .5 ? -1 : 1; a.x = (ahead ?? lob.x - 8 - R() * 10); a.z = LZ + side * (1.6 + R() * 2.6); a.side = side; a.t = null; a.gone = false; a.y = 0; a.m.visible = true; a.m.scale.setScalar(1); a.m.rotation.y = R() * 6.28; }
function lobbyAnimals() { lob.animals = ANIMALS.map(([k, c], i) => { const m = animalMesh(k, c); scene.add(m); lobbyProps.push(m); const a = { kind: k, m, range: 2.4 + R() * 1.6 }; placeAnimal(a, lob.x - 3 - i * 2.6 - R() * 2); return a; }); }
function updAnimals() {
  const t = lob.t; for (const a of lob.animals) {
    const m = a.m;
    if (a.gone || a.x > lob.anchor + 9) { if (a.x > lob.anchor + 9 || a.gone && t - a.t > 4) placeAnimal(a); continue; }
    const near = Math.hypot(lob.x - a.x, LZ - a.z); if (a.t === null && near < a.range) a.t = t;
    if (a.t === null) { // 가만히: 토끼는 귀를 쫑긋, 새는 쪼고, 다람쥐는 꼬리를 흔든다
      if (a.kind === 'bird') m.rotation.x = .25 * Math.max(0, Math.sin(t * 3.9 + a.x)) ** 5; if (a.kind === 'rabbit') a.m.userData.ears.forEach((e, i) => e.rotation.x = .25 * Math.sin(t * 5 + i + a.x) ** 8);
      m.position.set(a.x, 0, a.z); continue;
    }
    const u = t - a.t;
    if (a.kind === 'bird') { const fl = Math.sin(u * 37); a.m.userData.wings.forEach((w, i) => w.rotation.z = (i ? -1 : 1) * (.2 + fl * .9)); m.rotation.set(-.35, a.side > 0 ? 0 : PI, 0); m.position.set(a.x - u * 1.6, 1.6 * u + .6 * u * u, a.z + a.side * u * 1.4); if (u > 2.6) a.gone = true; }
    else {
      const step = a.kind === 'squirrel' ? .29 : .4, hop = Math.max(0, u - .1) / step, n = Math.floor(hop), f = hop - n, air = Math.sin(PI * f), move = n + f;
      const dx = -move * .35, dz = a.side * move * (a.kind === 'squirrel' ? .5 : .42); m.position.set(a.x + dx, air * (a.kind === 'squirrel' ? .18 : .28), a.z + dz); m.rotation.set(-air * .3, Math.atan2(-.35, a.side * .42), 0);
      m.scale.set(1 + .15 * air, 1 - .1 * air, 1); if (u > (a.kind === 'squirrel' ? 1.5 : 2.4)) { const k = Math.max(.01, 1 - (u - (a.kind === 'squirrel' ? 1.5 : 2.4)) * 3); m.scale.setScalar(k); if (k <= .02) a.gone = true; }
    }
  }
}
function roadWorld() {
  clearWorldV(); lobbyGround(); lobbyDecor(); lobbyAnimals();
  player = makeAV('wizard', lob.x, LZ, 0); player.sleep = true; hatPose(true); player.parts.staff.visible = false;
  lob.cart = cartMesh(); lob.horse = horseMesh(); scene.add(lob.cart, lob.horse); lobbyProps.push(lob.cart, lob.horse);
  lob.x = lob.anchor = 30; lob.dir = -1; lob.walk = 0; lob.zT = 0;
  placeCart(); rebuildVox();
}
function clearLobby() { for (const m of lobbyProps) { scene.remove(m); m.traverse((o) => { if (o.isMesh && (m.userData.own || o.geometry.userData.own)) { o.geometry.dispose(); } }); } lobbyProps.length = 0; lob.cart = lob.horse = null; lob.animals = []; lob.grass = null; lob.leaves = null; }
// 끝없이 걷기: 달구지가 X0보다 앞으로 가면 모두 PER만큼 뒤로(초원이 같은 무늬라 티가 나지 않는다)
function lobbyWrap() { if (lob.x > X0) return; lob.x += PER; lob.anchor += PER; camT.x += PER; for (const a of lob.animals) a.x += PER; for (const f of floats) if (f.lob) f.x += PER; }
/* 달구지(3dixel 규칙, 1/15): 판자 바닥(판 사이 어두운 틈) · 옆과 앞뒤 판자 난간 · 네 모서리 기둥(못) · 끌채 둘 · 바퀴 둘.
   바퀴는 테 조각 14개(바깥 면은 쇠 테) · 바퀴살 넷 · 가운데 통. 짐칸 윗면 높이(0.65)와 크기는 예전 그대로 — 자는 마법사 자리가 맞는다 */
function cartMesh() {
  const e = { mats: [] }, k = 'cart', S = 1 / 15, Wd = rampOf(0x8a6a44, 7), DW = rampOf(0x5a3e24, 7), IR = rampOf(0x4a4a50, 6);
  const kinds = new Map([[Wd, 'wood'], [DW, 'wood'], [IR, 'metal']]), tex = (region) => texOf(kinds, region);
  const { at, box } = modelKit(e, k);
  const g = new THREE.Group(), W = new THREE.Group(); W.scale.setScalar(S); g.add(W);
  /* 판자: 판 방향(along)과 판 폭(3텍셀)마다 어두운 틈 */
  const planks = (across) => (f, X, Y, Z, x, y, fw, fh) => { const a = across === 'x' ? x : y; return a % 3 === 2 ? [DW, 1] : [Wd, 3 - ((a / 3 | 0) % 2)]; };
  box(W, 'bd', [-7, 7.75, -11], [7, 9.75, 11], tex((f, X, Y, Z, x, y, fw, fh) => (f === 'py' ? planks('x')(f, X, Y, Z, x, y) : [DW, 2])));
  for (const s of [-1, 1]) box(W, 'rs', [s * 7 - .5, 9.75, -11], [s * 7 + .5, 13.75, 11], tex((f, X, Y, Z, x, y) => (f === 'py' ? [Wd, 4] : planks('y')(f, X, Y, Z, x, y))));
  for (const s of [-1, 1]) box(W, 're', [-6.5, 9.75, s * 11.1 - .5], [6.5, 13.75, s * 11.1 + .5], tex((f, X, Y, Z, x, y) => (f === 'py' ? [Wd, 4] : planks('y')(f, X, Y, Z, x, y))));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(W, 'po', [sx * 7 - 1, 9, sz * 11 - 1], [sx * 7 + 1, 14.5, sz * 11 + 1], tex((f, X, Y, Z, x, y) => (f !== 'py' && f !== 'ny' && y === 1 && x === 1 ? IR[4] : [DW, 3])));
  for (const s of [-1, 1]) box(at(W, s * 4.5, 8.25, 11, -.06), 'sh', [-.5, -.5, 0], [.5, .5, 14], tex(() => [DW, 3]));
  /* 바퀴: 축은 x 방향, 반지름 3.75 */
  const wheels = [];
  for (const [x, z] of [[-7.5, 5.25], [7.5, 5.25]]) {
    const w = at(W, x, 4.35, z);
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, r = at(w, 0, Math.sin(a) * 3.75, Math.cos(a) * 3.75, -a); box(r, 'rm', [-.6, -.6, -1], [.6, .6, 1], tex((f) => (f === 'py' ? [IR, 3] : [DW, 2]))); }
    for (let i = 0; i < 2; i++) box(at(w, 0, 0, 0, i * PI / 2), 'sp', [-.4, -3.5, -.4], [.4, 3.5, .4], tex(() => [Wd, 3]));
    box(w, 'hb', [-1, -1, -1], [1, 1, 1], tex((f) => (f === 'px' || f === 'nx' ? [IR, 2] : [DW, 2])));
    wheels.push(w);
  }
  g.userData.wheels = wheels; g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
/* 말(3dixel 규칙, 1/15): 가슴과 몸통 둘(엉덩이가 조금 낮다), 앞으로 기운 목 · 목 뒤 갈기(한쪽으로 늘어진 카드), 끄덕이는 머리(긴 주둥이 · 이마의 흰 줄 · 굴레 · 귀 · 앞머리),
   앞다리 2마디 · 뒷다리 뒤로 꺾인 3마디 · 굽(뒷왼발은 흰 양말), 목에 가죽 목걸이와 놋 장식, 꼬리 뿌리 + 늘어진 꼬리털 카드. 밤색 털에 다리 아래 · 갈기 · 꼬리는 어둡다 */
function horseMesh() {
  const e = { mats: [] }, k = 'horse', S = 1 / 15, F = rampOf(0x7a4a2a, 8), DK = rampOf(0x2a1a10, 8), WH = rampOf(0xe8e0d4, 6), LEA = rampOf(0x4a2e1c, 6), BR = rampOf(0xc8a040, 6), EYE = '#0b0806';
  const fur = (dir, seed, region) => (f, x, y, fw, fh, fx = x, fy = y, ffw = fw, ffh = fh) => { const P = at3(f, fx, fy, ffw, ffh), r = region(f, P[0], P[1], P[2], x, y, fw, fh); return typeof r === 'string' ? (r === EYE ? eyeAt(r, fx, fy, true) : r) : r[0][clamp(r[1] + ltone(f, P[1]) + furOff(f, fx, fy, dir, seed), 0, r[0].length - 1)]; };
  const { at, box, card } = modelKit(e, k);
  const g = new THREE.Group(), W = new THREE.Group(); W.scale.setScalar(S); g.add(W);
  const bodyR = (f, X, Y) => (f === 'ny' ? [F, 2] : f === 'py' ? [F, 3] : [F, 4]);
  box(W, 'ch', [-3, 8, 1], [3, 15, 9], fur('z', 1, bodyR));
  box(at(W, 0, 14.5, 1, -.05), 'rr', [-3.01, -7, -9], [3.01, 0, 0], fur('z', 2, bodyR));
  /* 목 · 갈기 · 목걸이 */
  const Nk = at(W, 0, 13, 7.5, .55);
  box(Nk, 'nk', [-2, -1, -2.5], [2, 9, 2.5], fur('y', 3, (f, X, Y) => (f === 'nz' ? [DK, 3] : [F, 4])));
  box(Nk, 'mn', [-.5, -1, -3.5], [.5, 10, -2.5], fur('y', 4, () => [DK, 3]));
  card(Nk, 'mc', 4, 10, (x, y, w) => (x < w - 2 - Math.floor(hsh(y, 42) * 2.2) ? null : DK[x === w - 1 ? 2 : 3]), 2.05, 4.5, -2, 0, PI / 2); /* 열 0이 목 앞쪽이라 갈기는 뒤쪽 열부터 */
  box(Nk, 'cl', [-2.6, 0, -3.1], [2.6, 2, 3.1], fur('z', 5, (f, X, Y, Z, x, y) => (y === 0 ? [LEA, 2] : [LEA, 3])));
  for (const s of [-1, 1]) box(Nk, 'hm', [s * 2.6 - .5, 1, -1], [s * 2.6 + .5, 3.5, 0], fur('y', 6, () => [BR, 3]));
  /* 머리: 끄덕임 관절(게임이 rotation.x = 0.25 + 흔들림으로 돌린다). 두개골 + 긴 주둥이, 이마에서 코까지 흰 줄, 굴레 가죽 줄 */
  const Hd = at(W, 0, 20.5, 12.3, .25), Hi = at(Hd, 0, 0, 0, .5); /* 머리 모양은 안쪽 관절에서 더 숙인다(모두 0.75rad) */
  const headR = (muzzle) => (f, X, Y, Z, x, y, fw, fh) => {
    if (f === 'pz' && muzzle) return y === fh - 2 && (x === 0 || x === fw - 1) ? '#140c08' : [F, 3];
    if ((f === 'py' || f === 'pz') && x === fw >> 1) return [WH, 4];
    if (muzzle && f !== 'ny' && y === 1) return [LEA, 2];
    if (!muzzle && (f === 'px' || f === 'nx') && fzOf(f, x, fw) === 1 && y === 1) return EYE;
    return f === 'ny' ? [F, 2] : [F, muzzle ? 3 : 4];
  };
  box(Hi, 'sk', [-2, -2.5, -2], [2, 2.5, 3], fur('z', 7, headR(false)));
  box(Hi, 'mz', [-1.5, -3, 3], [1.5, 1, 8], fur('z', 8, headR(true)));
  for (const s of [-1, 1]) box(at(Hi, s * 1.3, 2.5, -1, -.3, 0, -s * .2), 'er', [-.5, 0, -.5], [.5, 3, .5], fur('y', 9, (f) => (f === 'pz' ? [DK, 2] : [F, 4])));
  card(Hi, 'fl', 3, 3, (x, y) => (y === 2 && x !== 1 ? null : DK[y ? 3 : 2]), 0, 2, 3.05, -.3);
  /* 다리 */
  const legR = (sock) => (i, f, x, y, fw, fh, fx = x, fy = y, ffw = fw, ffh = fh) => { const P = at3(f, fx, fy, ffw, ffh), low = i > 0; const r = sock && low && P[1] < .7 ? [WH, 3] : low ? [DK, 3] : [F, 4]; return r[0][clamp(r[1] + ltone(f, P[1]) + furOff(f, fx, fy, 'y', 10), 0, r[0].length - 1)]; };
  const hoof = (end, key) => box(end, key, [-1.01, -1, -1.26], [1.01, 0, 1.26], (f) => (f === 'py' ? '#2a2420' : '#1a1612'));
  const legs = [];
  for (const [x, z, front, sock] of [[-1.6, 6.5, 1, 0], [1.6, 6.5, 1, 0], [-1.6, -5.5, 0, 1], [1.6, -5.5, 0, 0]]) {
    const hip = at(W, x, front ? 9 : 10.7, z); legs.push(hip);
    hoof(limb(e, hip, k + (front ? 'lf' : sock ? 'ls' : 'lh'), front ? [[2, 5, 3, .05], [2, 5, 2, -.05]] : [[3, 5, 4, -.3], [2, 5, 2, .55], [2, 3, 2, -.25]], legR(sock)), front ? 'hf' : 'hh');
  }
  /* 꼬리: 뿌리 두 마디 + 늘어진 꼬리털(끝이 들쭉날쭉) */
  const Tl = at(W, 0, 13.6, -8.4); const te = limb(e, at(Tl, 0, 0, 0, PI / 2 - 1.05), k + 'tl', [[2, 3, 2, 0], [2, 3, 2, -.25]], () => DK[3]);
  card(te, 'th', 3, 9, (x, y, w, h) => (y > h - 1 - Math.floor(hsh(x, 43) * 3) ? null : DK[(x + y) % 3 ? 3 : 2]), 0, -3.5, 0, 0, .4);
  toGround(g, W); g.userData = { legs, Tl, Hd }; g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g;
}
// 자는 자세: 모자 관절을 얼굴 앞으로 옮겨 얼굴을 덮는다. 깨면 머리 위로
function hatPose(sleep) { const h = player && player.parts.hat; if (!h) return; const [p, rx] = sleep ? h.userData.sleep : h.userData.awake; h.position.copy(p); h.rotation.x = rx; }
/* 마법사 성별(뷰의 겉모습 설정 — 설정 창에서 바꾸고, ?wizard=f 로 시작할 수 있다). 바꾸면 지금 마법사 그림을 다시 짓는다 */
function rebuildWizard() { if (player && player.rig === 'wizard') rebuildAV(player); }
// 달구지 · 말 · 자는 마법사의 자리와 자세. 카메라 기준(player.x)은 lob.anchor라서, 달려 나갈 때는 카메라가 남는다
function placeCart() {
  const d = lob.dir, cx = lob.x, cz = LZ + .2; lob.cart.position.set(cx, 0, cz); lob.cart.rotation.y = d > 0 ? PI / 2 : -PI / 2;
  lob.horse.position.set(cx + d * 1.75, 0, cz); lob.horse.rotation.y = d > 0 ? PI / 2 : -PI / 2;
  const sw = Math.sin(lob.walk * 9) * Math.min(1, lob.speed ? 1 : 0), L = lob.horse.userData.legs, big = .7; L[0].rotation.x = L[3].rotation.x = sw * big; L[1].rotation.x = L[2].rotation.x = -sw * big;
  lob.horse.userData.Tl.rotation.y = Math.sin(lob.t * 2.5) * .4; lob.horse.userData.Hd.rotation.x = .25 + Math.sin(lob.walk * 9) * .08; lob.horse.position.y = 0;
  for (const w of lob.cart.userData.wheels) w.rotation.x = lob.walk * d * -3.5; lob.cart.position.y = Math.abs(Math.sin(lob.walk * 7)) * .02;
  // 달구지가 가는 반대쪽에 머리를 두고 짐칸에 눕는다.
  const yv = new THREE.Vector3(-d, 0, 0), xv = new THREE.Vector3().crossVectors(yv, UP);
  player.x = lob.anchor; player.z = cz;
  player.m.position.set(cx + d * .65, .86 + lob.cart.position.y, cz);
  player.m.setRotationFromMatrix(new THREE.Matrix4().makeBasis(xv, yv, UP)); player.m.scale.setScalar(player.bs);
}
function updLobby(dt) {
  if (!trip || !lob.cart || !player) return;
  if (trip.paused || trip.pending || !$('sett').classList.contains('hide')) return;
  lob.t += dt;
  lob.x += lob.dir * 1.1 * dt; lob.walk += dt; lob.speed = 1; lob.anchor = lob.x;
  lobbyWrap();
  placeCart(); updAnimals(); lobbyWind(); updParticles(dt);
  lob.zT -= dt; if (lob.zT <= 0) { lob.zT = 1.1; floats.push({ x: lob.x + lob.dir * -.4, y: 1.25, z: LZ + .2, t: 0, txt: 'z', col: '#e8e2ff', big: 1, lob: 1 }); }
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; if (f.lob) { f.t += dt * .55; f.x += lob.dir * 1.1 * dt * .6; if (f.t > .9) floats.splice(i, 1); } }
}
const nowAt = k => (k.day - 1) * SLOTS_.length + k.slot;
const slotText = at => `${Math.floor(at / SLOTS_.length) + 1}일 ${SLOTN[SLOTS_[at % SLOTS_.length]]}`;
let trip = null, high = false, targets = [], shot = null;
const tiles = ctex(160, 12, (ctx, w, h) => {
  const rnd = mulberry(826);
  for (let i = 0; i < w; i += 8) {
    ctx.fillStyle = ['#efefef', '#dcdcdc', '#ffffff', '#cccccc', '#e4e4e4'][rnd() * 5 | 0];
    ctx.fillRect(i, 0, 8, h);
    ctx.fillStyle = '#fff4de'; ctx.fillRect(i, 0, 1, h - 1);
    ctx.fillStyle = '#856e69'; ctx.fillRect(i + 7, 0, 1, h); ctx.fillRect(i, h - 2, 8, 2);
  }
});
const roofs = roofLayer(THREE, scene, lam(0xffffff, { map: tiles }), C);
// 도입부의 건물과 마차는 기존 장면을 재사용한다. 세계 시계는 첫 계획부터 흐른다.
let openingPage = -1, awaitingStart = false;
const openingScene = () => story.opening[openingPage]?.scene;
const scenePlace = () => PLACES[openingScene() === 'tower' ? story.origin : META_.lobby.at];
function beginLesson() {
  $('prologue').close();
  openLesson({ nodes:first.content.spells.nodes, wizard: e => wizardMesh(e, wizSex), reduced, sound:sfx,
    save: circuit => cmd({cmd:'inscribe', circuit}) });
}
function readOpening(index) {
  const page = story.opening[index];
  const previous = openingScene();
  if (META_.lesson?.stage === 'tower' && page?.scene !== 'tower') return beginLesson();
  if (!page) {
    openingPage = -1;
    $('prologue').close();
    const id = META_.lobby.here.find(id => REQS[id].tutorial);
    if (id) cmd({cmd:'accept', id});
    return;
  }
  openingPage = index;
  if (previous !== page.scene) {
    high = page.scene === 'tower';
    if (page.scene === 'road') {
      trip = { cinematic:true, paused:reduced };
      roadWorld();
    } else if (trip?.cinematic) {
      trip = null;
      cmd({cmd:'full'});
    } else refreshVillage();
  }
  $('story-place').textContent = page.scene === 'road' ? '초원길' : scenePlace().facility;
  $('story-speaker').textContent = page.speaker;
  $('story-line').textContent = page.line;
  $('story-skip').textContent = page.scene === 'tower' ? '바로 수업으로' : '건너뛰기';
  $('story-next').textContent = page.button;
  $('story-page').textContent = (index + 1) + ' / ' + story.opening.length;
  if (!$('prologue').open) $('prologue').showModal();
  $('story-next').focus({preventScroll:true});
}
$('story-next').onclick = () => readOpening(openingPage + 1);
function skipOpening() {
  if (META_.lesson?.stage === 'tower') return beginLesson();
  if (trip?.cinematic) { trip = null; cmd({cmd:'full'}); }
  high = false;
  openingPage = -1;
  refreshVillage();
  $('prologue').close();
}
$('story-skip').onclick = skipOpening;
$('prologue').oncancel = e => {e.preventDefault();skipOpening();};
function drawJournal(byTime=false) {
  const L = META_.lobby, spec = CT.requests.roam.story;
  const {groups,count,timeline} = journal(spec,L);
  $('journal-heading').textContent = '이야기 수첩 · ' + count + '개 이야기';
  $('journal-note').textContent = groups.length ? (byTime ? '같은 사건이 어떤 이야기와 연결되는지 확인하세요.' : '소식은 시간이 흐르며 바뀝니다. 연결된 이야기와 장소를 확인하세요.') : '첫 약속이 끝나면 각 지역의 소식이 여기에 모입니다.';
  $('journal-clusters').setAttribute('aria-pressed',!byTime);
  $('journal-timeline').setAttribute('aria-pressed',byTime);
  const list = $('journal-pages'); list.replaceChildren();
  function eventSection(event,group) {
    const section = document.createElement('section');
    const day = document.createElement('small');
    const related = event.clusters.filter(id=>id!==group).map(id=>spec.clusters[id].name);
    day.textContent = [event.at && slotText((event.at.day-1)*SLOTS_.length+event.at.slot),...related].filter(Boolean).join(' · ');
    const line = document.createElement('p'); line.textContent = event.line;
    section.append(day,line);
    const routes = document.createElement('div'); routes.className='story-routes';
    for (const target of event.places.filter(id=>L.open.includes(id))) {
      const go = document.createElement('button'); go.textContent = PLACES[target].name + (target===L.at ? ' · 탐색' : ' · 지도');
      go.onclick = () => {
        $('journal').close();
        if (target===L.at) { if (book.active()) cmd({cmd:'roam',op:'explore'}); }
        else { destination=target; renderTravel(); show('travel',true); }
      };
      routes.append(go);
    }
    section.append(routes);
    return section;
  }
  if (byTime) {
    for (const event of timeline) {
      const row = document.createElement('li');
      row.append(eventSection(event)); list.append(row);
    }
  } else {
    for (const c of groups) {
      const row = document.createElement('li');
      const heading = document.createElement('h3'); heading.textContent = c.name; row.append(heading);
      const intro = document.createElement('small'); intro.textContent = c.intro; row.append(intro);
      for (const event of c.signals) row.append(eventSection(event,c.id));
      list.append(row);
    }
  }
}
function showJournal() { drawJournal(); $('journal').showModal(); }
$('journal-open').onclick = showJournal;
$('journal-clusters').onclick = () => drawJournal();
$('journal-timeline').onclick = () => drawJournal(true);
$('journal-close').onclick = () => $('journal').close();

function refreshVillage() {
  if (trip || SCREEN.name !== 'map' || WORLD.kind !== 'village' || !player) return;
  targets = villageTargets(META_.lobby.at, WORLD, AV.values(), CT.missions.night.townsfolk);
  const place = scenePlace();
  roofs.build(WORLD.houses, (x, z) => hgt[kOf(x, z)] * C, player, place.house, look.architecture[place.architecture]);
  shot = villageShot(player, targets, (x, z) => {
    const k = kOf(x, z);
    return trees[k] ? trees[k].s * 1.85 : hgt[k] * C;
  });
}
function mapCamera() {
  if (!player || (!trip && !shot)) return;
  const aspect = VW / VH, wide = W > H && W >= 640;
  const yaw = high ? PI / 4 : trip ? -.18 : shot.yaw, tilt = high ? .77 : trip ? .253 : .265;
  const width = openingScene() === 'tower' ? 16 : high ? (trip ? 8 : 24) : trip ? 5.35 : shot.width;
  const w = width * (wide ? Math.max(1.7, aspect) : Math.max(1, aspect * 1.35)), h = w / aspect;
  const shift = wide ? w * .195 : 0;
  cam.left = -w / 2 + shift; cam.right = w / 2 + shift; cam.bottom = -h / 2; cam.top = h / 2;
  cam.updateProjectionMatrix();
  if (trip) camT.set(lob.x - .85, wide ? .85 : .85 + h * (H < 680 ? .018 : .061), LZ + .2);
  else {
    const h = high && WORLD.houses?.[scenePlace().house];
    const weight = openingScene() === 'tower' ? 1 : h ? .64 : 0;
    camT.set(shot.x + (h ? h.x+h.w/2-shot.x : 0)*weight, openingScene() === 'tower' ? 0 : high ? -2.4 : wide ? .85 : -.15,
      shot.z + (h ? h.y+h.h/2-shot.z : 0)*weight);
  }
  if (trip?.cinematic && !wide) camT.y -= h * .14;
  cam.position.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)).multiplyScalar(40).add(camT);
  cam.lookAt(camT); cam.updateMatrixWorld();
  const site = $('site-pin'), place = PLACES[META_.lobby.at], hse = WORLD.houses?.[place.house];
  site.hidden = !high || !!trip || !hse || !META_.lobby.offers || !!META_.saved;
  if (!site.hidden) {
    const cx = hse.x + hse.w / 2, cz = hse.y + hse.h / 2;
    pv.set(cx, 0, cz).project(cam);
    const x = (pv.x + 1) * VW / 2;
    const below = cx + cz >= camT.x + camT.z;
    if (below) pv.set(hse.x + hse.w, 0, hse.y + hse.h).project(cam);
    else pv.set(hse.x, hse.height * C, hse.y).project(cam);
    let y = (1 - pv.y) * VH / 2 + (below ? 10 : -10);
    if (!below) {
      pv.set(cx, roofs.peak, cz).project(cam);
      y = Math.min(y, (1 - pv.y) * VH / 2 - 10);
    }
    site.classList.toggle('below', below);
    site.textContent = place.facility;
    site.style.left = Math.max(88, Math.min(W-88,x))+'px';
    site.style.top = Math.max(108, Math.min(H-100,y))+'px';
    site.hidden = x < 0 || x > W || y < 0 || y > H || (!wide && y > H-$('letter').offsetHeight-12);
  }
  const pin = $('resident'), a = shot?.resident && AV.get(shot.resident.id);
  pin.hidden = !a || !!trip;
  if (pin.hidden) return;
  pv.set(a.x, a.oh + .12, a.z).project(cam);
  const x = (pv.x + 1) * VW / 2, y = (1 - pv.y) * VH / 2;
  pin.hidden = x < 32 || x > W - 32 || y < 108 || (!wide && y > H - $('letter').offsetHeight - 20);
  pin.style.left = x + 'px'; pin.style.top = y + 'px';
}
$('lens').onclick = () => { high = !high; $('lens').setAttribute('aria-pressed', high); };
$('motion').onclick = () => { if (trip) { trip.paused = !trip.paused; renderMap(); } };
function inspect(key) {
  if (!key || trip || SCREEN.name !== 'map') return;
  const t = resolveTarget(targets, key);
  if (!t) return;
  const place = PLACES[key.place].name;
  if (key.kind === 'resident') {
    const e = AV.get(key.id);
    if (!e || e.dead) return;
    $('target-title').textContent = place + ' 주민';
    $('target-info').textContent = `체력 ${Math.ceil(e.hp)} / ${Math.ceil(e.maxhp)} · 이곳의 의뢰 ${META_.lobby.here.length}건`;
  } else {
    const h = t.house;
    $('target-title').textContent = place + ' · ' + (CT.world.materials[h.mat].name + ' 건물');
    let blocks = 0;
    for (let x = h.x; x < h.x + h.w; x += C) for (let z = h.y; z < h.y + h.h; z += C) {
      const k = kOf(x, z);
      if (vtype[k] === h.mat) blocks += hgt[k];
    }
    $('target-info').textContent = `남은 블록 ${blocks}개 · 입구는 ${SIDE[h.door]}쪽 · 가로 ${h.w}m · 세로 ${h.h}m`;
  }
  const p = PLACES[key.place], contact = key.kind === 'resident' || p.house === key.index;
  if (contact && p.rumor) $('target-info').textContent += ' · ' + p.rumor;
  $('visit-facility').hidden = !META_.lobby.tut || !contact || !META_.lobby.offers || !!META_.saved;
  $('visit-facility').textContent = (p.facility || '시설') + ' 이용';
  show('inspect', true);
}
$('site-pin').onclick = $('facility').onclick = $('visit-facility').onclick = () => {
  show('inspect', false); renderTown(); show('town', true);
};
$('inspectx').onclick = () => show('inspect', false);
$('resident').onclick = () => inspect(shot?.resident);
view.addEventListener('pointerup', e => {
  if (SCREEN.name !== 'map' || trip || !player || !shot) return;
  const wall = pick(e.clientX, e.clientY), roof = roofs.hit(ray);
  let selected = roof && targets.find(t => t.key.index === roof.index);
  let best = roof?.distance ?? Infinity;
  if (wall?.wall) {
    const dist = Math.hypot(wall.x - ray.ray.origin.x, wall.z - ray.ray.origin.z) / Math.hypot(ray.ray.direction.x, ray.ray.direction.z);
    if (dist < best) {
      best = dist;
      selected = targets.find(({ house: h }) => h && wall.x >= h.x && wall.x < h.x + h.w && wall.z >= h.y && wall.z < h.y + h.h);
    }
  }
  for (const t of targets) if (t.key.kind === 'resident') {
    const hit = ray.intersectObject(AV.get(t.key.id).m, true)[0];
    if (hit && hit.distance < best) { selected = t; best = hit.distance; }
  }
  const wizard = ray.intersectObject(player.m, true)[0];
  if (wizard && wizard.distance < best) $('loadb').click();
  else inspect(selected?.key);
});
const book = roamBook({
  data:CT.requests.roam, places:PLACES, requests:REQS, actions:ACTS, meta:()=>META_, clock:clockText, send:cmd,
  outing:(a,auto)=>field.start([a],nowAt(META_.lobby.clock),auto,a.id),
  travel:id=>{ destination=id; renderTravel(); show('travel',true); }
});
$('retreat').onclick=()=>{ if (fighting() && META_.lobby.roam?.battle) cmd({cmd:'retreat'}); };
$('detour').onclick=()=>{
  if (!trip || trip.pending || !book.active()) return;
  trip=null; cmd({cmd:'full'}); cmd({cmd:'roam',op:'explore'});
};
function renderMap() {
  if (trip?.cinematic) return;
  const L = META_.lobby, P = PLACES[L.at], saved = META_.saved;
  useChapterSkin(CHAPTERS[0]);
  $('mgold').textContent = META_.gold;
  $('today').textContent = slotText(nowAt(L.clock)) + (trip ? ' 출발' : '');
  $('place').textContent = trip ? '초원길' : P.name;
  $('roadmap').hidden = !trip;
  $('motion').hidden = !trip;
  $('motion').disabled = !!trip?.pending;
  $('motion').textContent = trip?.paused ? '▶' : 'Ⅱ';
  $('motion').setAttribute('aria-label', trip?.paused ? '마차 재생' : '마차 정지');
  $('loadb').hidden = !!trip;
  $('travb').hidden = !!trip || !!saved || (!L.here.length && !L.offers);
  $('facility').hidden = !L.tut || !!trip || !!saved || !L.offers || !L.here.length;
  $('shopb').hidden = !!trip || P.kind !== 'shop';
  $('shopb').textContent = META_.canBuy ? '강화 •' : '강화';
  const here = L.here;
  if (!here.includes(selM)) selM = here[0] || null;
  $('cycle').hidden = !!trip || !!saved || here.length < 2;
  $('cycle').textContent = `${here.indexOf(selM) + 1} / ${here.length}  ›`;
  const rep = `명성 ${L.rep.fame} · 악명 ${L.rep.infamy}`;
  let card;
  if (trip) {
    card = [trip.paused ? '이동 일시 정지' : '이동 중', P.name + ' 출발', PLACES[trip.to].name + ' 가는 길',
      `${trip.cost}칸 이동 · ${slotText(trip.arrival)} 도착`, trip.offers.length ? `의뢰 수락 시 ${slotText(trip.start)} 시작` : '도착하면 세계 시계가 진행됩니다.', trip.pending ? '도착 중' : '바로 도착'];
  } else if (saved) {
    card = ['진행 중인 의뢰', '', saved.name, savedText(saved), rep, '이어하기'];
  } else if (selM) {
    const q = REQS[selM], until = L.req.incoming.find(x => x.id === selM).until;
    const start = L.clock.day + (L.clock.slot ? 1 : 0);
    card = ['마을 의뢰', until + '일까지 수락', q.name, `위험 ${q.power} · ${q.days}일간 ${q.goal === 'raze' ? '부수기' : q.ends.every(x => x.on === 'root') ? '원흉 제거' : '방어'} · 보상 ${q.reward} 금화`,
      `시작 ${start}일 오전 · 종료 ${start + q.days - 1}일 밤`, '의뢰 받기'];
  } else if (L.offers) {
    const school = P.kind === 'school';
    card = [school ? '마법 학교' : '상점', '', school ? '마법 수업' : '오늘의 진열대',
      school ? `수업 ${L.offers.teach.length}개 · 수업마다 시간이 흐릅니다.` : `상품 ${L.offers.sell.length}개 · 장비와 마법서, 룬과 젬`, rep, school ? '수업 보기' : '상점 열기'];
  } else card = ['마을 소식', '', '지금은 의뢰가 없어요', '다른 마을의 의뢰를 살펴보세요.', rep, '세계지도 열기'];
  ['category', 'expires', 'subject', 'summary', 'schedule', 'primary'].forEach((id, i) => { $(id).textContent = card[i]; });
  const { count } = journal(CT.requests.roam.story, L);
  $('journal-open').hidden = !!trip || !!saved;
  $('journal-open').textContent = '이야기 수첩' + (count ? ' · '+count+'개 이야기' : '') + '  ›';
  $('story-lead').textContent = !trip && !saved && selM ? story.quests[selM]?.lead || '' : '';
  $('primary').disabled = !!trip?.pending;
  $('primary').hidden = false;
  $('detour').hidden = !trip || !!trip.pending || !book.active();
  if (trip && book.active()) $('schedule').textContent='도착 전에 마차를 세우면 출발지 주변을 탐색합니다.';
  book.update(!trip && !RUN);
  if (!$('travel').classList.contains('hide')) renderTravel();
  if (!$('town').classList.contains('hide')) renderTown();
}
$('cycle').onclick = () => {
  const here = META_.lobby.here;
  selM = here[(here.indexOf(selM) + 1) % here.length]; renderMap();
};
$('primary').onclick = () => {
  audioOn();
  if (trip) {
    arrive();
  } else if (META_.saved) cmd({ cmd: 'resume' });
  else if (book.active()) book.open();
  else if (selM) { sfx('summon'); cmd({ cmd: 'accept', id: selM }); }
  else if (META_.lobby.offers) { renderTown(); show('town', true); }
  else $('travb').click();
};
// 이어하기(docs/SAVE.md): 엔진이 meta.saved(저장된 판의 요약)를 보낼 때만 보인다. 다른 의뢰를 받으려면 그 의뢰를 버린다
function savedText(s) {
  const at = s.phase === 'fight' ? (s.mode === 'offense' ? '원흉 치기' : s.mode === 'raze' ? '습격' : s.wave < 0 ? '싸움이 시작될 때' : `${s.wave + 1}번째 웨이브`) : { plan: '계획', deploy: '주민 배치', choice: '소식을 들은 때', shop: '판 고치기' }[s.phase] || '';
  return `${s.name || '의뢰'} · ${s.day}일째 · ${at}`;
}
// 설정 창: 판 안에서 열면 세계를 멈추고, 닫으면 다시 흐르게 한다(엔진이 싸우던 중일 때만 흐른다)
function openSett() { updSett(); $('pquit').hidden = !(SCREEN.name === 'plan' || META_.saved && !inRun()); $('s-runrow').hidden = !inRun(); if (inRun()) setViewPause(true); show('sett', true); }
function closeSett() { show('sett', false); setViewPause(false); }
$('setb').onclick = openSett; $('setb2').onclick = openSett; $('settx').onclick = closeSett;
$('s-help').onclick = () => { show('sett', false); openHelp(); }; $('s-home').onclick = () => { show('sett', false); viewPause = false; cmd({ cmd: 'to_map' }); };
function updSett() { $('s-wiz').textContent = wizSex === 'f' ? '마법사: 여자' : '마법사: 남자'; $('s-snd').textContent = muted ? '소리 끔' : '소리 켬'; $('s-snd').classList.toggle('on', !muted); $('s-pix').textContent = quality === 'hi' ? '화질: 높음' : '화질: 낮음'; $('s-pix').classList.toggle('on', quality === 'hi'); }
$('s-wiz').onclick = () => { wizSex = wizSex === 'f' ? 'm' : 'f'; rebuildWizard(); updSett(); }; $('s-snd').onclick = () => { $('snd').click(); updSett(); }; $('s-pix').onclick = () => { $('pixb').click(); updSett(); }; $('s-fs').onclick = () => fullscreen();
$('shopb').onclick = () => { renderShop(); show('shop', true); }; $('shopx').onclick = () => { show('shop', false); renderMap(); };
function unlockRow(id, name, desc, cost) { const has = META_.unl[id]; return `<div class="row2"><div><b>${name}</b><small>${desc}${has ? '' : ' — 해금하면 장착할 수 있다'}</small></div><button data-unl="${id}" ${has || META_.gold < cost ? 'disabled' : ''}>${has ? '해금됨' : cost + ' 금화'}</button></div>`; }
function renderShop() {
  $('sgold').textContent = META_.gold; const rows = ['<h3>영구 강화</h3>'];
  for (const u of META_.upgrades) { const U = META.find((x) => x.id === u.id), max = u.lv >= u.max, c = u.cost; rows.push(`<div class="row2"><div><b>${U.name} <span class="lv">${u.lv}/${u.max}</span></b><small>${U.desc}</small></div><button data-up="${u.id}" ${max || META_.gold < c ? 'disabled' : ''}>${max ? '최대' : c + ' 금화'}</button></div>`); }
  rows.push('<h3>동료 해금</h3>'); for (const [id, a] of Object.entries(ALLIES)) if (a.unlock) rows.push(unlockRow(id, a.name, a.desc, a.unlock));
  $('shoplist').innerHTML = rows.join('');
}
$('shoplist').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.up) cmd({ cmd: 'meta_upgrade', id: b.dataset.up }); else cmd({ cmd: 'meta_unlock', id: b.dataset.unl }); sfx('summon'); });

/* ---------- 장착 · 마법 공방 · 동료 · 유물 ---------- */
function renderLoad() {
  const L = META_.load;
  $('lspells').innerHTML = '<button class="big" id="lforge" '+(META_.saved?'disabled':'')+'>마법 공방</button><p class="lnote">'+
    Object.values(L.spells).filter(Boolean).map(k=>SPELLS[k].name).join(' · ')+'<br>'+
    Object.values(L.equip).filter(Boolean).map(k=>EQUIPS[k].name).join(' · ')+(META_.saved?'<br>이어하기 후 계획에서 수정하세요.':'')+'</p>';
  $('lforge').onclick=forge;
  const al = L.ally ? ALLIES[L.ally] : null; $('lally').innerHTML = `<button data-la="1"><b>${al ? al.name : '없음'}</b><small>${al ? al.desc : META_.known.allies.length ? '누르면 바뀌어요' : '강화에서 해금하면 고를 수 있어요'}</small></button>`;
  const owned = META_.lobby.collection || [], active = META_.relics || [];
  $('collection').hidden = !owned.length;
  $('collection').innerHTML = '<h3>유물 ' + active.length + '/' + RELIC_SLOTS + '</h3>' + owned.map(key => {
    const i = active.indexOf(key), item = RELICS[key];
    return `<div class="row2"><div><b>${item.name}</b><small>${item.desc}</small></div><button data-toggle="${key}" ${META_.saved || (i < 0 && active.length >= RELIC_SLOTS) ? 'disabled' : ''}>${i < 0 ? '장착' : (i + 1) + ' · 해제'}</button></div>`;
  }).join('');
}
$('loadb').onclick = () => { audioOn(); renderLoad(); show('load', true); }; $('loadx').onclick = () => { show('load', false); renderMap(); };
$('load').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.toggle) cmd({ cmd: 'toggle_relic', key: b.dataset.toggle }); else if (b.dataset.ls) cmd({ cmd: 'load_spell', side: b.dataset.ls }); else if (b.dataset.la) cmd({ cmd: 'load_ally' }); else if (b.dataset.le) cmd({ cmd: 'load_equip', side: b.dataset.le }); else return; sfx('cast'); });

/* ---------- 웨이브 상점 · 연구 · 준비: 판(엔진의 board 사본)을 그리고, 누르면 명령을 보낸다 ---------- */
let selP = 0, selS = null, receiveWorkshop;
const spellData=first.content.spells;
const runeName=k=>spellData.nodes.find(n=>n.id===k)?.name;
function forge() {
  receiveWorkshop=openWorkshop({meta:META_,board:BOARD,data:spellData,equip:EQUIPS,reduced,
    wizard:e=>wizardMesh(e,wizSex),sound:sfx,send:cmd});
}
function workshopTitle() {
  $('pboard').innerHTML=(META_.weave && !META_.weave.routes.fire?'화염구 만들기':'마법 공방')+'<small>시간 소모 없음</small>';
}
function haveOf(t, k) { return BOARD.pieces.find((q) => q.type === t && q.key === k) || (BOARD.hand && BOARD.hand.type === t && BOARD.hand.key === k ? BOARD.hand : null) || BOARD.bag.find((q) => q.type === t && q.key === k); }
function offerHtml(o, i) {
  if (META_.weave) {
    if(o.type==='bagged')return '';
    const rune=spellData.kit.parts[o.key], owned=ownsRune(spellData.kit,o.key,META_,BOARD);
    const disabled=owned||o.sold||SCREEN.purse<o.price||(!o.price&&!SCREEN.freeLeft);
    return '<button class="offer" data-o="'+i+'" '+(disabled?'disabled':'')+'><i class="ri" style="background-image:url('+PC_ICON[o.key]+')"></i><b style="--c:#ffdd98">'+runeName(rune)+'</b><span>공방에 쓸 룬</span><em>'+(owned||o.sold?'보유 중':o.price?o.price+' 금화':'무료')+'</em></button>';
  }
  if (o.sold) return '<div class="offer sold"></div>';
  if (o.type === 'bagged') { const q = BOARD.bag.find((p) => p.uid === o.uid); if (!q) return ''; return `<button class="offer" data-o="${i}" ${BOARD.hand ? 'disabled' : ''}><i class="ri" style="background-image:url(${PC_ICON[q.key]})"></i><b style="--c:${pcCol(q)}">${pcName(q)}${q.lv > 1 ? ' ' + q.lv : ''}</b>${shapeMini(q.shape, pcCol(q))}<span>가방에 든 조각</span><em>꺼내기</em></button>`; }
  const D = defOf(o), have = haveOf(o.type, o.key), poor = SCREEN.purse < o.price, busy = !!BOARD.hand && !have, lock = SCREEN.freeLeft === 0 && o.price === 0;
  return `<button class="offer" data-o="${i}" ${poor || busy || lock ? 'disabled' : ''}><i class="ri" style="background-image:url(${PC_ICON[o.key]})"></i><b style="--c:${D.col}">${D.name}</b><small class="kind">${o.type === 'rune' ? '룬 · 마법 강화' : '젬 · 수치 강화'}</small>${shapeMini(D.shape, D.col)}<span>${have ? `${D.name} ${have.lv + 1}단계로 합친다` : D.desc}</span><em>${o.price ? o.price + ' 금화' : '무료'}</em></button>`;
}
// 판 칸 크기: 너비와 높이 둘 다에 맞춘다(가로 화면은 오른쪽 칸 안, 세로 화면은 화면 높이의 40% 안)
function boardCell() { const W_ = BOARD.bb.x1 - BOARD.bb.x0 + 1, H_ = BOARD.bb.y1 - BOARD.bb.y0 + 1, land = innerWidth > innerHeight && innerHeight <= 540, avail = land ? 310 : Math.min(innerWidth, 560) - 56, availH = land ? innerHeight - 250 : innerHeight * .4; return clamp(Math.min(Math.floor(avail / W_), Math.floor(availH / H_)) - 3, 18, 44); }
function renderBoard() {
  const { x0, y0, x1, y1 } = BOARD.bb, W_ = x1 - x0 + 1, sel = BOARD.pieces.find((q) => q.uid === selP), linked = new Set(), order = new Map(), cm = cellMap();
  if (selS && BOARD.paths[selS]) BOARD.paths[selS].pieces.forEach((uid, i) => { linked.add(uid); order.set(uid, i + 1); });
  let h = ''; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = cm.get(ck(x, y));
    if (!c) { h += `<i class="bx" data-x="${x}" data-y="${y}"></i>`; continue; }
    if (c.kind === 'heart') { h += `<i class="bc heart" data-x="${x}" data-y="${y}"><svg viewBox="0 0 24 24">${ICON.heart}</svg></i>`; continue; }
    if (c.kind === 'slot') { const id = BOARD.slots[c.side], S = id && SPELLS[id]; h += `<button class="bc bslot${S ? ' on' : ''}${selS === c.side ? ' sel' : ''}" data-x="${x}" data-y="${y}" data-side="${c.side}" ${S ? `style="--c:${S.col}"` : ''} aria-label="${SIDE_NAME[c.side]} 마법 자리${S ? ': ' + S.name : ''}">${S ? `<svg viewBox="0 0 24 24" style="fill:${S.col}">${S.icon}</svg>` : ''}</button>`; continue; }
    const q = pieceAt(x, y), eqc = c.kind === 'equip' ? EQUIPS[c.eq].col : null, sp = c.sp ? `<i class="sp" style="color:${SPECIAL[c.sp].col}">★</i>` : '';
    if (!q) { h += `<button class="bc${eqc ? ' eq' : ''}" data-x="${x}" data-y="${y}" ${eqc ? `style="--e:${eqc}"` : ''}>${sp}</button>`; continue; }
    const col = pcCol(q), anchor = [...q.cells].sort((a, b) => a[1] - b[1] || a[0] - b[0])[0], isA = anchor[0] === x && anchor[1] === y, oc = q.out, isO = oc[0] === x && oc[1] === y;
    const same = (a, b) => { const p = pieceAt(a, b); return p === q; }, edges = `${same(x, y - 1) ? 't' : ''}${same(x + 1, y) ? 'r' : ''}${same(x, y + 1) ? 'b' : ''}${same(x - 1, y) ? 'l' : ''}`;
    h += `<button class="bc on${eqc ? ' eq' : ''}${q === sel ? ' sel' : ''}${linked.has(q.uid) ? ' link' : ''}" data-x="${x}" data-y="${y}" data-e="${edges}" style="--c:${col}${eqc ? ';--e:' + eqc : ''}">${isA ? `<i class="ri" style="background-image:url(${PC_ICON[q.key]})"></i>` : ''}${sp}${isA && q.lv > 1 ? `<small>${q.lv}</small>` : ''}${isO ? `<i class="ar">${ARROW[q.rot % 4]}</i>` : ''}${isA && order.has(q.uid) ? `<em class="ord">${order.get(q.uid)}</em>` : ''}</button>`;
  }
  const box = $('sbook'); box.style.setProperty('--cell', boardCell() + 'px'); box.style.gridTemplateColumns = `repeat(${W_},var(--cell))`; box.innerHTML = h; drawFlowSvg(box, sel, selS);
  const hand = BOARD.hand; $('shand').innerHTML = hand ? `<span>손에 든 것</span>${shapeMini(hand.shape, pcCol(hand))}<b>${pcName(hand)} ${ARROW[hand.rot % 4]}</b>` : '';
  $('sinfo').innerHTML = boardInfo(hand, sel, selS);
  const it = hand || sel; $('brot').disabled = !it; $('blift').disabled = !sel || !!hand; $('bsell').disabled = !it;
  $('bsell').textContent = it ? `팔기 +${Math.floor(pricePc(it) / 2)}` : '팔기';
  $('broll').hidden = SCREEN.kind !== 'wave'; $('broll').textContent = `새로고침 ${SCREEN.rerollCost}`; $('broll').disabled = SCREEN.purse < SCREEN.rerollCost || !!hand; $('snext').disabled = !!hand;
}
function pathText(id) { const P = pathOfSpell(id); if (!P) return ''; const parts = P.pieces.map((uid) => { const q = BOARD.pieces.find((p) => p.uid === uid); const sp = P.sps.filter((s) => s[0] === uid).map((s) => SPECIAL[s[1]].name); return pcName(q) + (sp.length ? `(★${sp.join('·')})` : ''); }); return parts.length ? '→ ' + parts.join(' → ') : '(이어진 조각 없음)'; }
function boardInfo(hand, sel, selS_) {
  if (hand) return '빈칸을 누르면 놓여요. 돌리기로 화살표 방향을 바꿔요. 흐름은 조각을 지나 화살표 쪽으로 나가요';
  if (selS_) { const id = BOARD.slots[selS_]; if (!id) return `${SIDE_NAME[selS_]} 마법 자리는 비어 있어요. 마법은 메인화면 장착에서 바꿔요`; return `<b style="color:${SPELLS[id].col}">${SPELLS[id].name} ${BOARD.levels[id]}단계</b> ${pathText(id)} · 마나 ${BOARD.costs[id]} · ${modText(BOARD.mods[id])}`; }
  if (sel) { const D = defOf(sel), who = Object.values(BOARD.paths).filter((P) => P.pieces.includes(sel.uid)).map((P) => SPELLS[P.spell].name); return `<b style="color:${D.col}">${D.name}${sel.lv > 1 ? ' ' + sel.lv + '단계' : ''}</b> ${D.desc}${who.length ? ' · 받는 마법: ' + who.join(', ') : ' · 아직 흐름에 안 걸렸어요'}`; }
  return '마법 자리를 누르면 그 마법의 흐름이 보여요. 조각을 누르면 고를 수 있어요. ★칸에 놓인 조각이 흐름에 걸리면 ★ 효과도 더해져요';
}
function boardClick(b) {
  if (b.dataset.side) { selS = selS === b.dataset.side ? null : b.dataset.side; selP = 0; return; }
  if (b.dataset.x != null) {
    const x = +b.dataset.x, y = +b.dataset.y;
    if (BOARD.hand) { cmd({ cmd: 'board_place', x, y }); return; }
    const q = pieceAt(x, y); selP = q && q.uid !== selP ? q.uid : 0; selS = null; return;
  }
  if (b.id === 'brot') { cmd({ cmd: 'board_rotate', uid: selP }); return; }
  if (b.id === 'blift') { if (!selP) return; cmd({ cmd: 'board_lift', uid: selP }); selP = 0; return; }
  if (b.id === 'bsell') { const hand = !!BOARD.hand; cmd({ cmd: 'board_sell', uid: selP }); if (!hand) selP = 0; return; }
  if (b.id === 'broll') { cmd({ cmd: 'reroll' }); return; }
}
function renderShopW() {
  $('spurse').textContent = SCREEN.purse;
  const kind = SCREEN.kind; $('soffh').textContent = kind === 'research' ? '연구: 룬 하나를 고르세요' : kind === 'prep' ? '준비' : '룬 · 젬';
  $('swt').textContent = kind === 'wave' ? `웨이브 ${SCREEN.wave} 막아냄` : kind === 'prep' ? '판 고치기' : `${SCREEN.day}일째 낮 · 연구`; $('snext').textContent = kind === 'wave' ? '다음 웨이브' : kind === 'prep' ? '계획으로' : '밤을 맞는다';
  $('bsell').hidden = kind === 'prep'; $('broll').hidden = kind !== 'wave';
  const offs = SCREEN.offers; $('soffR').innerHTML = offs.length ? offs.map((o, i) => offerHtml(o, i)).join('') : '<p class="sinfo">조각은 영구로 가진 것이에요. 놓을 자리를 바꾼 뒤 계획으로 돌아가세요</p>';
  $('shopw').classList.toggle('circuits',!!META_.weave);
  if(META_.weave) {
    if(!offs.length) $('soffR').innerHTML='<p class="sinfo">공방에서 보유한 룬으로 주문을 바꿀 수 있어요.</p>';
    $('soffh').textContent=kind==='research'?'연구할 룬 고르기':'룬';
    $('srefresh').hidden=kind!=='wave';
    $('srefresh').disabled=SCREEN.purse<SCREEN.rerollCost;
    $('srefresh').textContent='새로고침 '+SCREEN.rerollCost;
    $('snext').disabled=false;
    return;
  }
  if (selP && !BOARD.pieces.some((q) => q.uid === selP)) selP = 0;
  renderBoard();
}
$('shopw').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled || SCREEN.name !== 'shop') return;
  if(b.id==='sforge')return forge();
  if(b.id==='srefresh')return cmd({cmd:'reroll'});
  if (b.dataset.o) { cmd({ cmd: 'offer', i: +b.dataset.o }); return; }
  if (b.id === 'snext') { if (BOARD.hand) return; hudCache = ''; cmd({ cmd: 'shop_next' }); return; }
  boardClick(b); renderShopW();
});

/* ---------- 결과 화면(밤을 지켜냄): 유물 · 다음 밤 미리보기 · 활동 ---------- */
let relPick = null, relSel = -1;
function nightPreviewHtml(p) { return `<b>${p.day}일째 밤</b> · 웨이브 ${p.waves} · ${p.totals.map(([t, c]) => `${ENEMIES[t].name} ${c}`).join(' · ')}${p.boss ? ' · <span class="boss">우두머리</span>' : ''}${p.last ? ' · 마지막 밤' : ''}`; }
function renderDayEnd() {
  const S = SCREEN, rel = S.relics; $('dpurse').textContent = S.purse; const full = rel.length >= RELIC_SLOTS, picked = S.relOffer.some((o) => o.taken);
  $('drel').innerHTML = S.relOffer.map((o, i) => { const Rl = RELICS[o.id]; if (o.taken) return '<div class="offer sold"></div>'; return `<button class="offer${relPick === i ? ' on' : ''}" data-r="${i}" ${picked ? 'disabled' : ''}><i class="ri" style="background-image:url(${RELIC_ICON[o.id]})"></i><b style="--c:${Rl.col}">${Rl.name}</b><span>${Rl.desc}</span><em>${relPick === i ? '바꿀 칸을 누르세요' : full ? '칸과 바꾸기' : '받기'}</em></button>`; }).join('');
  let sl = ''; for (let i = 0; i < RELIC_SLOTS; i++) { const id = rel[i]; sl += id ? `<button class="slot${i === relSel ? ' sel' : ''}" data-s="${i}" aria-label="${RELICS[id].name}"><i class="ri" style="background-image:url(${RELIC_ICON[id]})"></i><small>${i + 1}</small></button>` : `<div class="slot empty"><small>${i + 1}</small></div>`; }
  $('dslots').innerHTML = sl; const sel = relSel >= 0 && rel[relSel] ? RELICS[rel[relSel]] : null;
  $('dinfo').innerHTML = relPick != null ? '바꿀 유물 칸을 누르세요' : sel ? `<b style="color:${sel.col}">${sel.name}</b> ${sel.desc}` : '유물은 왼쪽 칸부터 차례로 계산돼요. 누르면 순서를 바꾸거나 팔 수 있어요';
  $('dleft').disabled = !(relSel > 0); $('dright').disabled = !(relSel >= 0 && relSel < rel.length - 1); $('dsell').disabled = !sel; $('dsell').textContent = sel ? `팔기 +${Math.floor(sel.price / 2)}` : '팔기';
  $('dnext').innerHTML = nightPreviewHtml(S.preview);
  $('dact').innerHTML = ACTIVITIES.map((a) => `<button data-a="${a.id}"><b>${a.name}</b><span>${a.desc}</span></button>`).join('');
}
$('dayend').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled || SCREEN.name !== 'dayend') return; const rel = SCREEN.relics;
  if (b.dataset.r) { const i = +b.dataset.r; if (rel.length < RELIC_SLOTS) cmd({ cmd: 'relic_take', i }); else relPick = relPick === i ? null : i; }
  else if (b.dataset.s) { const i = +b.dataset.s; if (relPick != null) { cmd({ cmd: 'relic_take', i: relPick, slot: i }); relPick = null; } else relSel = relSel === i ? -1 : i; }
  else if (b.id === 'dleft' || b.id === 'dright') { const i = relSel, j = i + (b.id === 'dleft' ? -1 : 1); cmd({ cmd: 'relic_swap', i, j }); relSel = j; }
  else if (b.id === 'dsell') { cmd({ cmd: 'relic_sell', i: relSel }); relSel = -1; }
  else if (b.dataset.a) { cmd({ cmd: 'activity', id: b.dataset.a }); return; }
  renderDayEnd();
});
// 훈련 카드(엔진이 계산한 단계 수치로 글을 만든다)
function upDesc(c) {
  const s = SPELLS[c.id], a = c.from, b = c.to;
  if (a.gain!=null) return '회로 위력 '+Math.round(a.gain*100)+'% → '+Math.round(b.gain*100)+'%';
  if (s.kind === 'projectile') return `단일 피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}`;
  if (s.kind === 'fire') return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 폭발 반지름 ${a.r.toFixed(1)} → ${b.r.toFixed(1)} m`;
  if (s.kind === 'zap') return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 옮겨 가는 수 ${a.chain} → ${b.chain}`;
  if (s.kind === 'frost') return `피해 ${Math.round(a.dmg)} → ${Math.round(b.dmg)}, 느려지는 시간 ${a.slow} → ${b.slow}초`;
  return `부수는 반지름 ${a.breakR.toFixed(2)} → ${b.breakR.toFixed(2)} m`;
}
function cardView(c) {
  if (c.kind === 'spell') return { title: `${SPELLS[c.id].name} ${c.lv}단계`, desc: upDesc(c), col: SPELLS[c.id].col, icon: SPELLS[c.id].icon };
  if (c.kind === 'ally') return { title: `${ALLIES[c.id].name} ${c.lv}단계`, desc: `동료 체력과 공격 +${c.pct}%`, col: '#f2dcae', icon: ICON.person };
  return { title: '마나 단련', desc: `최대 마나 +${c.v}`, col: '#7ab0ff', icon: ICON.drop };
}
function renderPick() { $('pickt').textContent = '무엇을 훈련할까요'; $('cards').innerHTML = SCREEN.cards.map((c0, i) => { const c = cardView(c0); return `<button data-c="${i}" style="--c:${c.col}"><svg viewBox="0 0 24 24">${c.icon}</svg><b>${c.title}</b><span>${c.desc}</span></button>`; }).join(''); }
$('cards').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || SCREEN.name !== 'pick') return; cmd({ cmd: 'train', i: +b.dataset.c }); });
const MSG = { weak_next: '다음 밤 무리 -30%', relic_plus: '다음 유물 후보 +1' };
function renderFound() {
  const id = SCREEN.id, E = EQUIPS[id], msg = (SCREEN.msg || []).map((m) => MSG[m] || m); $('fh').textContent = '새 장비를 얻었다';
  const [cells,parts]=spellData.kit.gear[id];
  $('ftxt').textContent=E.name+' · '+cells.length+'칸 · '+[...parts].map(runeName).join(' · ')+' '+msg.join(' · ');
  $('fon').hidden = false;
}
$('fon').onclick = () => cmd({ cmd: 'found_wear' });
$('foff').onclick = () => cmd({ cmd: 'found_skip' });
function renderOver() {
  const S = SCREEN;
  $('story-after').textContent = aftermath(story, RUN?.mi, S.result);
  $('overh').textContent = `${S.reqName} · ${RESULTN[S.result] || (S.win ? '해냄' : '실패')}`;
  const why = S.result === 'failed' ? (S.wizAlive ? '마을이 버티지 못했다' : '마법사가 쓰러졌다') : S.result === 'abandoned' ? '의뢰를 버렸다' : '';
  $('overtxt').innerHTML = (S.gifts?.length ? '첫 보상 · ' + S.gifts.map(giftName).join(' · ') + '<br>' : '') + `${why ? why + '<br>' : ''}${S.day}/${S.days}일 · 쓰러뜨린 적 ${S.kills} · 얻은 금화 ${S.reward}${S.missionReward ? ` (의뢰 보상 ${S.missionReward} 포함)` : ''}${S.eq ? `<br>얻은 장비: <b style="color:${EQUIPS[S.eq].col}">${EQUIPS[S.eq].name}</b> (장착에서 낄 수 있어요)` : ''}`;
}
$('tomap').onclick = () => cmd({ cmd: 'to_map' });
$('buildhud').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b || !RUN) return; const k = b.dataset.k; if (k[0] === 'r') { const R_ = RELICS[k.slice(1)]; toast(`${R_.name}: ${R_.desc}`); } else if (k[0] === 'p') { const q = BOARD.pieces.find((q) => 'p' + q.uid === k); if (q) toast(pcName(q)); } else if (k[0] === 's') { const id = BOARD.slots[k.slice(1)]; if (id) toast(SPELLS[id].name + ' ' + pathText(id)); } });

/* ---------- 로비: 이동 · 상점 마을 · 학교 ---------- */
let destination = null;
function giftName(o) { return o.type === 'relic' ? RELICS[o.key].name : sellName(o); }
function renderTravel() {
  const L = META_.lobby, here = PLACES[L.at];
  const route = itinerary(L, destination, REQS, SLOTS_.length);
  $('travc').textContent = here.name + ' · ' + clockText(L.clock);
  $('travlist').innerHTML = atlas(PLACES, points, L, route?.to);
  const e = L.encounters?.[destination];
  $('stop').hidden = !route || !e;
  if (route && e) {
    const detour = itinerary(L, destination, REQS, SLOTS_.length, e.span);
    $('stop').disabled = META_.gold < e.price;
    $('stop').textContent = `${e.name} · ${e.desc} ${e.price ? '−' + e.price + '금화' : ''} (+${e.span}칸) · ${slotText(detour.arrival)} 도착${detour.expired ? ' · 의뢰 마감 주의' : ''}`;
  }
  $('depart').textContent = e ? '바로 출발' : '출발하기';
  $('depart').disabled = !route;
  if (!route) {
    $('routeinfo').textContent = L.open.length > 1 ? '지도에서 목적지를 선택하세요.' : '첫 의뢰를 마치면 다른 지역으로 갈 수 있어요.';
    return;
  }
  const p = PLACES[route.to], offers = route.offers.map(o => REQS[o.id].name).join(' · ');
  const deadline = Object.values(L.roam?.jobs || {}).some(j => route.arrival >= j.deadline*SLOTS_.length);
  const note = book.active() ? (deadline ? '도착 전에 맡은 의뢰의 기한이 지납니다' : '맡은 일을 유지한 채 이동합니다') : offers ? `${offers} · 수락 시 ${slotText(route.start)} 시작` : route.expired ? '도착 전에 현재 의뢰 마감' :
    ({ shop: '장비와 마법서, 룬과 젬 구입', school: '마법 수업' }[p.kind] || '현재 의뢰 없음');
  $('routeinfo').innerHTML = `<div><strong>${p.name}</strong><b>이동 ${route.cost}칸</b></div>
    <p>${slotText(nowAt(L.clock))} 출발　→　${slotText(route.arrival)} 도착</p><small>${p.facility ? p.facility + ' · ' : ''}${note}</small>`;
}
$('travb').onclick = () => {
  if (trip || META_.saved) return;
  audioOn();
  const L = META_.lobby, routes = L.open.map(to => itinerary(L, to, REQS, SLOTS_.length)).filter(Boolean);
  destination = (routes.find(r => r.to===destination) || routes[0])?.to;
  renderTravel(); show('travel', true);
};
$('travx').onclick = () => { show('travel', false); $('travb').focus(); };
function selectPlace(e) {
  const pin = e.target.closest('[data-go]');
  if (!pin || (e.type === 'keydown' && !['Enter', ' '].includes(e.key))) return;
  e.preventDefault(); destination = pin.dataset.go; renderTravel();
  if (e.type === 'keydown') $('travlist').querySelector('[aria-pressed=true]')?.focus();
}
$('travlist').addEventListener('click', selectPlace);
$('travlist').addEventListener('keydown', selectPlace);
$('depart').onclick = () => depart(false);
$('stop').onclick = () => depart(true);
function depart(stop) {
  const L = META_.lobby, e = stop && L.encounters?.[destination];
  const route = itinerary(L, destination, REQS, SLOTS_.length, e?.span || 0);
  if (trip || !route || META_.saved || SCREEN.name !== 'map') return;
  show('travel', false);
  trip = { ...route, stop: e?.id, paused: reduced, pending: false, elapsed: 0, duration: 2200 + route.cost * 1500 };
  $('roadmap').innerHTML = atlas(PLACES, points, L, route.to, true);
  roadWorld(); renderMap(); sfx('cast');
  trip.draw = trackRoute($('roadmap')); trip.draw(0);
};
function arrive() {
  if (!trip || trip.pending) return;
  trip.pending = true; trip.draw(1); renderMap();
  cmd({ cmd: 'travel', to: trip.to, stop: trip.stop });
}
function advanceTrip(ms) {
  if (!trip || trip.cinematic || trip.pending || trip.paused || document.hidden || !$('sett').classList.contains('hide')) return;
  trip.elapsed += Math.min(250, ms);
  const fraction = Math.min(1, trip.elapsed / trip.duration);
  trip.draw(fraction);
  if (fraction === 1) arrive();
}
const TYPEN = { gem: '룬', rune: '룬', book: '마법서', equip: '장비' };
function sellName(o) { if(META_.weave && (o.type==='gem'||o.type==='rune')) return runeName(spellData.kit.parts[o.key]); if (o.type === 'gem') return GEMS[o.key] ? GEMS[o.key].name : o.key; if (o.type === 'rune') return RUNES[o.key] ? RUNES[o.key].name : o.key; if (o.type === 'book') return `${SPELLS[o.key].name} 마법서`; return EQUIPS[o.key] ? EQUIPS[o.key].name : o.key; }
function renderTown() {
  const L = META_.lobby, O = L.offers; $('tgold').textContent = META_.gold; $('townh').textContent = PLACES[L.at].facility || PLACES[L.at].name; if (!O) { $('townlist').innerHTML = ''; return; }
  const rows = [];
  const village = L.villages[L.at];
  if (village) rows.push(`<p>신뢰 ${village.trust} · 명성 ${L.rep.fame} · 악명 ${L.rep.infamy}</p>`);
  const offers = CT.offers?.offers?.find(o => o.place === L.at);
  const requirement = cond => cond?.replaceAll('trust','신뢰').replaceAll('fame','명성').replaceAll('infamy','악명').replaceAll('>=','≥');
  if (PLACES[L.at].sight) rows.push(`<p>적이 ${PLACES[L.at].sight}m 안으로 들어오면 보입니다.</p>`);
  if (PLACES[L.at].rumor) rows.push(`<p>${PLACES[L.at].rumor}</p>`);
  if (O.sell.length) { rows.push('<h3>파는 것 <small>산 것은 영구</small></h3>'); for (const o of O.sell) rows.push(`<div class="row2"><div><b>${sellName(o)}</b><small>${TYPEN[o.type]}${o.ok ? '' : ' · ' + requirement(offers?.sell[o.i]?.cond || '조건 미달')}</small></div><button data-buy="${o.i}" ${!o.ok || o.owned || META_.gold < o.price ? 'disabled' : ''}>${o.owned ? '가짐' : o.price + ' 금화'}</button></div>`); }
  if (O.teach.length) { rows.push('<h3>배우기 <small>배움은 짧고 숙련은 길다</small></h3>'); for (const t of O.teach) rows.push(`<div class="row2"><div><b>${offers?.teach[t.i]?.teacher || "강사"} · ${SPELLS[t.spell].name}</b><small>숙련 ${t.mastery}/${t.cap} · ${t.span}칸${t.ok ? '' : ' · ' + requirement(offers?.teach[t.i]?.cond || '조건 미달')}</small></div><button data-learn="${t.i}" ${!t.ok || t.mastery >= t.cap || META_.gold < t.price ? 'disabled' : ''}>${t.price} 금화</button></div>`); }
  for (const id of L.here) {
    const q = REQS[id];
    for (const gift of L.rewards?.[id] || []) {
      const end = q.ends.find(x => x.result === gift.result);
      rows.push(`<div class="row2"><div><b>${q.name}</b><small>${({root:'원흉 제거',survive:'기한까지 방어',targets:'목표 파괴'})[end.on]} · 첫 보상 ${giftName(gift)}</small></div></div>`);
    }
  }
  $('townlist').innerHTML = rows.join('');
}
$('townx').onclick = () => show('town', false);
$('townlist').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.buy) cmd({ cmd: 'buy', i: +b.dataset.buy }); else if (b.dataset.learn) cmd({ cmd: 'learn', i: +b.dataset.learn }); sfx('summon'); });

/* ---------- 의뢰 계획: 칸마다 마법사 · 마을의 일 ---------- */
let planSel = null;
const actOf = x => x && ACTS.find(a => a.id === x.id);
function renderPlan() {
  workshopTitle();
  const S = SCREEN, P = S.prog, Q = REQS[S.req.id], a = P.req.active, v = P.villages[Q.place], now = nowAt(P.clock);
  $('story-day').textContent = story.quests[Q.id]?.days?.[P.clock.day - a.start] || '';
  $('planh').textContent = Q.name;
  $('pdate').textContent = `${PLACES[Q.place].name} · ${slotText(now)} · ${a.deadline}일 밤까지 · ${v.trust >= CT.actions.deployTrust ? '전투 전 주민 배치 가능' : '신뢰 '+CT.actions.deployTrust+'부터 주민 배치'}`;
  if (Q.ends.every(x => x.on === 'root')) $('planh').textContent += ' · 원흉 제거 필수';
  const g = v.grown, d = v.damage, net = id => Math.max(0, (g[id] || 0) - (d[id] || 0));
  const folk = CT.progress.folk + (g.folk || 0) - (d.folk || 0);
  const stats = [['마을 예산', v.budget], ['신뢰', v.trust], ['금화', S.gold], ['주민', folk + '명'], ['목책', net('wall')], ['파수', net('watch')]];
  $('pinfo').innerHTML = stats.map(([label, value]) => `<span>${label}<b>${value}</b></span>`).join('');
  const atk = new Set(P.attacks || []);
  const forecast = !P.attacks ? '시각 미상' : atk.size ? slotText(P.attacks[0]) : '없음';
  $('pnote').innerHTML = Q.goal === 'raze' ? '<div>의뢰 목표<b>목표물 파괴</b></div>' :
    `<div>다음 공격<b>${forecast}</b><small>${!P.attacks ? '탐색하거나 파수를 세우세요' : Q.tell ? '의뢰인이 알려 준 시각' : '확인한 공격 정보'}</small></div>
    <div>외출 중 소식<b>${P.news ? '수신 가능' : '수신 불가'}</b><small>${P.news ? '공격 시 귀환 선택 가능' : '자리를 비우면 마을이 방어'}</small></div>`;
  $('pslots').innerHTML = P.plan.map((c, k) => {
    const at = now + k, attack = atk.has(at), late = Math.floor(at / SLOTS_.length) >= a.deadline;
    if (late) return '';
    const both = actOf(c.wiz)?.slots === 'both';
    const cell = who => {
      const x = c[who], A = actOf(x);
      const note = A ? [both && '함께', A.span > 1 && (x.first ? A.span + '칸' : '진행 중')].filter(Boolean).join(' · ') : '';
      const title = slotText(at) + ' ' + (who === 'wiz' ? '마법사' : '마을') + ' ' + (A?.name || '일 추가');
      return `<button data-at="${at}" data-who="${who}" aria-label="${title}" class="${A ? 'filled' : 'blank'}${both ? ' both' : ''}">${A?.name || '＋'}${note ? '<small>' + note + '</small>' : ''}</button>`;
    };
    return `<div class="time-row${k === 0 ? ' now' : ''}${attack ? ' attack' : ''}"><span><strong>${slotText(at)}</strong><small>${attack ? '공격' : k ? '' : '지금'}</small></span>${cell('wiz')}${both ? '' : cell('town')}</div>`;
  }).join('');
  const current = P.plan[0], actions = [...new Set([actOf(current.wiz), actOf(current.town)].filter(Boolean))];
  $('pnow').innerHTML = `<strong>${SLOTN[P.clock.name]} 일정</strong>` + (actions.length
    ? actions.map(A => `<div><b>${A.name}</b> ${A.desc}</div>`).join('')
    : '<div>＋를 눌러 일을 정하세요. 빈칸은 그대로 넘길 수 있어요.</div>');
  const manual = [current.wiz, current.town].some(x => x?.first && actOf(x)?.field);
  $('pauto').hidden = !manual;
  $('pnext').innerHTML = `${manual ? '현장으로' : SLOTN[P.clock.name]+' 진행'}<small>${slotText(now)} → ${slotText(now + 1)}</small>`;
  $('picker').hidden = !planSel;
  if (!planSel) return;
  const { at, who } = planSel, wiz = who === 'wiz', chosen = actOf(P.plan[at - now]?.[who]);
  $('pwhen').textContent = slotText(at) + ' · ' + (wiz ? '마법사' : '마을') + ` · 금화 ${S.gold} / 예산 ${v.budget}`;
  if (chosen) {
    const c = chosen.cost || {}, refund = [c.budget && `마을 예산 ${c.budget}`, c.gold && `금화 ${c.gold}`].filter(Boolean).join(' · ');
    let first = at - now;
    while (first > 0 && !P.plan[first][who].first && P.plan[first - 1][who]?.id === chosen.id) first--;
    const started = !P.plan[first][who].first;
    $('pacts').innerHTML = `<p><b>${chosen.name}</b><br>${chosen.desc}</p>` + (started ? '<p>이미 시작한 일정입니다.</p>' :
      `<p>${chosen.span > 1 || chosen.slots === 'both' ? '연결된 칸을 함께 비웁니다. ' : ''}${refund ? refund + ' 반환' : ''}</p><button data-remove>일정 취소</button>`);
    return;
  }
  const allowed = A => {
    if (A.slots !== who && A.slots !== 'both') return false;
    if (Q.opens && !Q.opens.includes(A.id)) return false;
    if (A.effect.some(e => e.kind === 'raze') && Q.goal !== 'raze') return false;
    if (A.effect.some(e => e.kind === 'strike_root') && !Q.ends.some(e => e.on === 'root')) return false;
    return true;
  };
  $('pacts').innerHTML = ACTS.filter(allowed).map(A => {
    const c = A.cost || {}, cost = [c.gold && '금화 ' + c.gold, c.budget && '예산 ' + c.budget, A.span + '칸', A.slots === 'both' && '함께'].filter(Boolean).join(' · ');
    const need = A.slots === 'both' ? ['wiz', 'town'] : [A.slots];
    const busy = P.plan.slice(at - now, at - now + A.span).some(cell => need.some(w => cell[w]));
    const reason = at + A.span > a.deadline * SLOTS_.length ? '기한 초과' : busy ? '다른 일정과 겹침' :
      c.gold > S.gold ? '금화 부족' : c.budget > v.budget ? '예산 부족' : '';
    const disabled = !!reason;
    return `<button data-act="${A.id}" ${disabled ? 'disabled' : ''}><b>${A.name}</b> · ${cost}<small>${reason || A.desc}</small></button>`;
  }).join('') || '<p>이 의뢰에서 맡길 수 있는 일이 없어요.</p>';
}
$('pslots').addEventListener('click', e => {
  const b = e.target.closest('button[data-at]'); if (!b || SCREEN.name !== 'plan') return;
  planSel = { at: +b.dataset.at, who: b.dataset.who }; renderPlan(); $('pacts').scrollTop = 0;
});
function closePicker() { planSel = null; $('picker').hidden = true; }
$('pcancel').onclick = closePicker;
$('picker').onclick = e => { if (e.target === $('picker')) closePicker(); };
$('pacts').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || !planSel) return;
  const { at, who } = planSel; closePicker();
  cmd(b.dataset.act ? { cmd: 'assign', at, id: b.dataset.act } : { cmd: 'unassign', at, who });
  sfx('thud');
});
let fieldActors = [];
const field = fieldPanel({
  size: G, unit: C, actors: () => fieldActors, solid: k => hgt[k] || trees[k],
  town: CT.missions.night.townsfolk, orders: CT.actions.orders, send: cmd, restore: resize, sound: sfx
});
function runSlot(auto = false) {
  closePicker(); hudCache = '';
  const P = SCREEN.prog, c = P.plan[0];
  const list = [...new Set([c.wiz, c.town].filter(x => x?.first).map(actOf))];
  field.start(list, nowAt(P.clock), auto);
}
$('pnext').onclick = () => runSlot();
$('pauto').onclick = () => runSlot(true);
$('pboard').onclick = forge;
$('pmenu').onclick = openSett;
$('pquit').onclick = () => {
  closeSett();
  $('askt').textContent = '의뢰를 포기하면 명성과 신뢰가 떨어질 수 있어요.';
  $('ask-y').textContent = '의뢰 포기'; show('ask', true);
};
$('ask-y').onclick = () => { show('ask', false); cmd({ cmd: inRun() ? 'give_up' : 'abandon' }); };
$('ask-n').onclick = () => show('ask', false);
$('ch-back').onclick = () => cmd({ cmd: 'choose', prepare: true, back: true });
$('ch-stay').onclick = () => cmd({ cmd: 'choose', prepare: true, back: false });

/* ---------- 엔진 메시지 적용 ---------- */
const SIDE = { n: '북', e: '동', s: '남', w: '서' };
const CANT = { deadline: '의뢰 기한 안에 끝낼 수 없어요', no_target: '이 의뢰에는 부술 목표물이 없어요', closed: '이 의뢰에서는 아직 못 하는 일이에요', no_root: '이 의뢰에는 칠 원흉이 없어요', cond: '신뢰가 더 있어야 해요', gold: '금화가 모자라요', budget: '마을 예산이 모자라요', busy: '그 칸은 이미 찼어요', past: '지난 칸이에요' };
const NOTICE = {
  invalid_site: () => '배치할 공간이 없어요. 자리를 다시 골라 주세요.',
  no_mana: () => '마나가 모자라요', too_far: () => '너무 멀어요', cant_go: () => '거기로는 못 가요', no_fit: () => '그 자리에는 안 들어가요', no_room: () => '돌리면 자리가 모자라요',
  night: (e) => `${e.day}일째 밤${e.boss ? ' · 우두머리가 온다' : ''}`, wave: (e) => `웨이브 ${e.n} · ${SIDE[e.from]}쪽 숲에서 온다`, boss: (e) => `우두머리 등장: ${ENEMIES[e.kind].name}`,
  offense: () => '원흉을 쳐라', raze: () => '목표물을 부숴라 · 마을 사람과 경비가 맞선다', razed: () => '목표물을 부쉈다', news: () => '마을에 공격이 왔다는 소식', cant_accept: () => '그 의뢰는 받을 수 없어요', cant_assign: (e) => CANT[e.why] || '그 칸에는 넣을 수 없어요', rested: () => '체력을 모두 회복했고 마을 사람이 돌아왔어요', den_cleared: (e) => '늑대 굴을 무너뜨렸다 · ' + e.msg.map((m) => MSG[m] || m).join(' · '), to_bag: () => '빠진 조각은 가방에 들어갔어요',
};
let worldSeqShown = -1, needCamSnap = false;
// 세계를 비운다(그림만): 개체 · 날아가는 것 · 파티클 · 조각 · 데칼 · 메인화면 장면
function clearWorldV() {
  roofs.clear(); targets = []; shot = null; clearLobby(); clearBattleEffects(); clearDecals();
  hgt.fill(0); vtype.fill(0); for (const o of [...treeList]) removeTreeV(o.k); rising.clear(); cols.clear(); voxDirty = true;
  if (player && !AV.has(player.id)) dropAV(player);
  for (const e of AV.values()) dropAV(e);
  AV.clear(); player = null;
}
// 같은 마을로 돌아올 때 지형과 개체 그림은 그대로 두고 멈춰 있는 전투 효과만 걷어 낸다.
function clearBattleEffects() {
  clearMissilesV(); for (const o of pfx) o.kill(); pfx.length = 0;
  shakeT = shakeA = flashT = fxLight.intensity = 0;
  for (const b of bolts) { scene.remove(b.g); b.core.dispose(); b.glow.dispose(); } bolts.length = 0; for (const r of rings) { scene.remove(r.m); r.mat.dispose(); } rings.length = 0; floats.length = 0;
  for (let j = 0; j < debs.length; j++) { debs[j].on = false; debMesh.setMatrixAt(j, ZERO); } debMesh.instanceMatrix.needsUpdate = true; pLife.fill(0); for (let i = 0; i < MAXP; i++) { pPos[i * 3 + 1] = -100; pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0; }
  clearAim();
}
function applyWorld(w) {
  const same = w.kind === WORLD.kind && w.seq === worldSeqShown;
  WORLD = w;
  if (same && !trip) return;
  trip = null; worldSeqShown = w.seq;
  if (w.kind === 'none') { clearWorldV(); return; }
  clearWorldV(); paintGround(w.houses || [], w.targets || []); camBias.set(0, 0, 0); needCamSnap = true;
}
let screenKey = '';
function applyScreen() {
  const S = SCREEN, key = S.name + '|' + (S.kind || '') + '|' + (S.day || '') + '|' + (S.wave || '') + '|' + (S.req ? S.req.id : '');
  const entered = key !== screenKey, wasMap = screenKey.startsWith('map|'); screenKey = key;
  if (S.name !== 'fight' && (drag || armed >= 0)) clearAim();
  const battle = META_.lobby.roam?.battle;
  if (S.name!=='map') book.close();
  $('retreat').hidden = S.name!=='fight' || !battle;
  if (entered && S.name==='fight' && battle?.scene && !battle.defense) paintGround(WORLD.houses || [],[],battle.scene);
  if (field.open && S.name !== 'map' && S.name !== 'plan' && S.name !== 'deploy') field.close();
  roofs.show(S.name === 'map');
  if (S.name === 'deploy') { hideAll(); show('map', false); return; }
  if (wasMap && S.name !== 'map') {
    resize(); camBias.set(0, 0, 0);
    if (player) camT.set(player.x, 0, player.z);
    curP = null; aim.ok = false; press = false;
  }
  if (S.name === 'map') { if (entered) enterMap(); else if (!$('shop').classList.contains('hide')) renderShop(); return; }
  if (S.name === 'fight') { if (entered) { hideAll(); show('map', false); show('intro', false); show('sett', false); viewPause = false; renderBar(); renderBuildHud(); } return; }
  if (S.name === 'plan') { if (entered) { hideAll(); show('map', false); planSel = null; renderBar(); renderBuildHud(); } renderPlan(); if (entered) show('plan', true); return; }
  if (S.name === 'choice') { if (entered) { hideAll(); show('map', false); show('choice', true); } return; }
  if (S.name === 'shop') { if (entered) { hideAll(); show('map', false); selP = 0; selS = null; } renderShopW(); if (entered) show('shopw', true); return; }
  if (S.name === 'dayend') { if (entered) { hideAll(); relPick = null; relSel = -1; $('dayh').textContent = `${S.day}일째 밤을 지켜냈다`; } renderDayEnd(); if (entered) show('dayend', true); return; }
  if (S.name === 'pick') { if (entered) { hideAll(); renderPick(); show('pick', true); } return; }
  if (S.name === 'found') { if (entered) { hideAll(); renderFound(); show('found', true); } return; }
  if (S.name === 'over') { if (entered) { hideAll(); renderOver(); show('over', true); sfx(S.win ? 'summon' : 'die'); } }
}
function applyMeta(m) { META_ = m; if (SCREEN.name === 'map') { renderMap(); if (!$('load').classList.contains('hide')) renderLoad(); if (!$('shop').classList.contains('hide')) renderShop(); } }
function applyChanged(m) {
  if ('run' in m) RUN = m.run;
  if (m.world) applyWorld(m.world);
  if (m.cells && !trip && WORLD.kind !== 'none') applyCells(m.cells, m.cellsAll);
  if ('board' in m) BOARD = m.board;
  if (m.meta) {applyMeta(m.meta); receiveWorkshop?.(m.meta);}
  if (m.board && SCREEN.name === 'plan') {renderBar(); renderBuildHud(); workshopTitle();}
  if (m.board !== undefined && SCREEN.name === 'fight') { renderBar(); renderBuildHud(); }
  if (m.screen) { SCREEN = m.screen; applyScreen(); }
  if ($('tower').open && m.meta?.lesson?.stage === 'learned') {
    $('tower').close();
    readOpening(story.opening.findIndex(p => p.scene === 'road'));
  }
  if (awaitingStart && m.world?.kind === 'village' && m.screen?.name === 'map' && m.meta && !m.meta.saved) {
    awaitingStart = false;
    readOpening(0);
  }
}
function applyFull(m) {
  META_ = m.meta; BOARD = m.board; RUN = m.run; SCREEN = m.screen; worldSeqShown = -1;
  applyWorld(m.world); if (WORLD.kind !== 'none') applyCells(m.world.cells, true); screenKey = ''; applyScreen(); applyTick(m);
}
function avOf(id) { return AV.get(id) || (player && player.id === id ? player : null); }
function applyTick(m) {
  fieldActors = m.actors;
  TS = m.ts; if (m.hud) HUD = m.hud; if (m.tick !== lastTick) { lastTick = m.tick; estTick = Math.max(estTick, m.tick); if (estTick > m.tick + 2) estTick = m.tick + 2; }
  if (!trip && WORLD.kind !== 'none') {
    const seen = new Set();
    for (const a of m.actors) {
      seen.add(a.id); let e = AV.get(a.id);
      if (!e) { e = makeAV(a.wiz ? 'wizard' : a.kind, a.x, a.z, a.face, a.id); e.id = a.id; AV.set(a.id, e); if (a.wiz) { player = e; updBar(); } e.p1 = { x: a.x, z: a.z, t: m.tick }; }
      if (e.p1 && e.p1.t !== m.tick) e.p0 = e.p1; e.p1 = { x: a.x, z: a.z, t: m.tick };
      e.face = a.face; e.mv = a.mv; e.hp = a.hp; e.maxhp = a.maxhp; e.grow = a.grow; e.label = a.label || ''; e.boss = !!a.boss; e.burn = !!a.burn; e.dest = a.dest || null;
      if (a.dead && !e.dead) { e.dead = true; e.deadT = a.deadT; } else if (!a.dead) { e.dead = false; e.m.rotation.z = 0; if (!inRun()) { e.flash = e.swing = e.castT = 0; e.p0 = null; } }
    }
    for (const [id, e] of AV) if (!seen.has(id)) { dropAV(e); AV.delete(id); if (e === player) player = null; }
    if (SCREEN.name === 'map') {
      for (const e of AV.values()) { e.x = e.p1.x; e.z = e.p1.z; }
      refreshVillage();
    }
    syncMissiles(m.balls || [], m.arrows || [], m.direct);
    if (needCamSnap && player) { needCamSnap = false; player.x = player.p1.x; player.z = player.p1.z; updBar(); rebuildVox(); cam.position.copy(camT.set(player.x, 0, player.z)).add(camOff); cam.lookAt(camT); }
  }
  if (SCREEN.name === 'deploy' && !field.open) field.deploy();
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
    case 'notice':
      if (ev.id === 'cant_go' && trip) { trip = null; $('roadmap').hidden = true; cmd({ cmd: 'full' }); }
      if (NOTICE[ev.id]) toast(NOTICE[ev.id](ev)); break;
    case 'blame': toast([ev.saved ? `살린 마을 사람 ${ev.saved}` : '', ev.houses ? `마법에 탄 집 ${ev.houses}` : '', ev.people ? `마법에 쓰러진 사람 ${ev.people}` : ''].filter(Boolean).join(' · ')); break;
    case 'merged': if (player) flt(player.x, player.z, 2, '합치기!', '#ffd27a', 1.5); break;
    case 'interest': if (player) flt(player.x, player.z, 2, `+${ev.v} 이자`, '#f2d26a', 1.4); break;
    case 'road_stop': toast(ev.name + ' · ' + ev.desc); break;
      case 'bought': case 'open_board': case 'day_end': case 'found': case 'relic_taken': sfx('summon'); break;
    case 'placed': selP = ev.uid; sfx('thud'); if (SCREEN.name === 'shop') renderShopW(); break;
  }
}
function noteCast() { if (!drag && !aimKey && !target) clearAim(); }

/* ---------- loop ---------- */
let shakeT = 0, shakeA = 0, flashT = 0, last = performance.now(), hold = false;
function shake(a) { if (reduced) return; shakeA = Math.max(shakeA, a); shakeT = .3; }
function lerpAng(a, b, t) { const d = ((b - a + PI * 3) % (PI * 2)) - PI; return a + d * t; }
function input() { const showAim = aim.ok && (aim.mouse || press !== false || performance.now() < aim.until); pointSpell(); curP = target || (showAim ? pick(aim.sx, aim.sy) : null); sendControl(); }
function animate(dt) {
  const rtk = estTick - 2;
  for (const e of AV.values()) {
    if (e.p1) { if (e.p0 && rtk < e.p1.t) { const a = clamp((rtk - e.p0.t) / Math.max(1, e.p1.t - e.p0.t), 0, 1); e.x = e.p0.x + (e.p1.x - e.p0.x) * a; e.z = e.p0.z + (e.p1.z - e.p0.z) * a; } else { e.x = e.p1.x; e.z = e.p1.z; } }
    const sight = WORLD.kind === 'village' && PLACES[META_.lobby.at]?.sight;
    e.m.visible = !sight || !player || !e.enemy || Math.hypot(e.x-player.x, e.z-player.z) <= sight;
    const m = e.m; e.anim += dt * (2 + e.mv * 3.2); m.position.set(e.x, 0, e.z);
    if (e.dead) { e.deadT += dt; const f = Math.min(1, e.deadT * 4); m.rotation.z = f * PI / 2 * (e.rig === 'human' || e.rig === 'wizard' ? -1 : 1); if (e.deadT > 6) m.position.y = -(e.deadT - 6) * .6; setFlash(e, 0); continue; }
    if (dt > 0) e.ang = lerpAng(e.ang, e.face, Math.min(1, dt * 12)); m.rotation.y = e.ang;
    const g = e.grow, s = g < 1 ? (1 + 2.2 * Math.pow(g - 1, 3) + 1.2 * Math.pow(g - 1, 2)) : 1; m.scale.setScalar(Math.max(.01, s * e.bs));
    if (e.flash > 0) e.flash -= dt; setFlash(e, e.flash > 0 ? .75 : 0);
    const sw = Math.sin(e.anim) * Math.min(1, e.mv / 1.5);
    if (e.rig === 'human') { const P = e.parts; P.L.rotation.x = sw * .7; P.R.rotation.x = -sw * .7; P.AL.rotation.x = -sw * .6; if (e.swing > 0) { e.swing -= dt; P.AR.rotation.x = -2.3 * Math.sin((e.swing / .3) * PI); } else P.AR.rotation.x = sw * .6; }
    else if (e.rig === 'wolf' || e.rig === 'boar') { const P = e.parts; P.legs[0].rotation.x = P.legs[3].rotation.x = sw * .8; P.legs[1].rotation.x = P.legs[2].rotation.x = -sw * .8; P.Tl.rotation.y = Math.sin(e.anim * 1.5) * .4; if (e.lunge > 0) { e.lunge -= dt; const f = Math.sin((e.lunge / .25) * PI) * .35; m.position.x += Math.sin(e.ang) * f; m.position.z += Math.cos(e.ang) * f; } }
    else if (e.rig === 'den') { /* 굴은 움직이지 않는다 */ }
    else { e.parts.Rb.position.y = Math.abs(sw) * .03; if (e.castT > 0) { e.castT -= Math.max(dt, .016); e.parts.staff.rotation.x = -Math.sin(Math.max(0, e.castT) / .25 * PI) * .7; } else e.parts.staff.rotation.x = 0; }
    if (e.burn && dt > 0 && R() < .35) emit(e.x + (R() - .5) * .3, .5 + R() * .6, e.z + (R() - .5) * .3, (R() - .5) * .3, .8 + R(), (R() - .5) * .3, .3 + R() * .3, PC.fire[R() * 4 | 0], -1);
  }
  for (const b of ballV.values()) if (dt > 0) for (let k = 0; k < 3; k++) emit(b.x + (R() - .5) * .15, b.y + (R() - .5) * .15, b.z + (R() - .5) * .15, (R() - .5) * .6, .5 + R(), (R() - .5) * .6, .35 + R() * .3, b.air ? PC.zap[R() * 3 | 0] : PC.fire[R() * 4 | 0], -1);
  let lb = null; for (const b of ballV.values()) lb = b; if (lb) { ballLight.color.setHex(lb.air ? 0x74deff : 0xff9a40); ballLight.position.set(lb.x, lb.y, lb.z); ballLight.intensity = 1.6; } else ballLight.intensity = 0;
  const px = player ? player.x : WM / 2, pz = player ? player.z : WM / 2;
  drawTrees(dt, px, pz);
  if (rising.size && dt > 0) { for (const [k, p] of rising) { const np = p + dt * 5; if (np >= 1) rising.delete(k); else rising.set(k, np); } voxDirty = true; }
  if (voxDirty || Math.abs(px - voxPX) + Math.abs(pz - voxPZ) > .5) rebuildVox();
  for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t += dt; const f = 1 - b.t / b.life; b.core.opacity = f * (dt > 0 && R() < .25 ? .3 : 1); b.glow.opacity = .5 * f; if (b.t >= b.life) { scene.remove(b.g); b.core.dispose(); b.glow.dispose(); bolts.splice(i, 1); } }
  for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; const f = r.t / r.life; r.m.scale.setScalar(r.r0 + (r.r1 - r.r0) * Math.sqrt(f)); r.mat.opacity = 1 - f; if (f >= 1) { scene.remove(r.m); r.mat.dispose(); rings.splice(i, 1); } }
  for (let i = floats.length - 1; i >= 0; i--) { if (floats[i].lob) continue; floats[i].t += dt; if (floats[i].t > .9) floats.splice(i, 1); }
  fxLight.intensity *= Math.exp(-7 * dt); if (flashT > 0) { flashT -= dt; hemi.intensity = .62 + flashT * 6; } else hemi.intensity = .62;
  updDebris(dt); if (inRun()) updParticles(dt); updPfx(dt); updCursor();
}
const pv = new THREE.Vector3();
function drawOverlay() {
  og.setTransform(DPR, 0, 0, DPR, 0, 0); og.clearRect(0, 0, W, H); og.textAlign = 'center'; og.lineJoin = 'round';
  if (inRun()) for (const e of AV.values()) {
    if (!e.m.visible || e.dead || e === player || e.grow < 1) continue; pv.set(e.x, e.oh, e.z).project(cam); const sx = (pv.x + 1) / 2 * VW, sy = (1 - pv.y) / 2 * VH; if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) continue;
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
  if (!hold) requestAnimationFrame(frame);
  const ms = Math.max(0, now - last), dt = Math.min(.05, ms / 1000); last = now;
  drain();
  if ($('tower').open || $('workshop').open) return; // 수업은 별도 캔버스에 그린다. 저장 응답은 계속 받는다.
  let sdt = 0; if (fighting() && inRun()) { input(); sdt = dt * TS; estTick += dt * 60 * TS; if (estTick > lastTick + 2) estTick = lastTick + 2; }
  animate(sdt); advanceTrip(ms); updLobby(dt); updHud(dt);
  if (player) { camT.x += (player.x + camBias.x - camT.x) * Math.min(1, dt * 6); camT.z += (player.z + camBias.z - camT.z) * Math.min(1, dt * 6); }
  cam.position.copy(camT).add(camOff); if (shakeT > 0 && sdt > 0) { shakeT -= sdt; const a = shakeA * shakeT / .3; cam.position.x += (R() - .5) * a; cam.position.y += (R() - .5) * a; cam.position.z += (R() - .5) * a; } else if (shakeT <= 0) shakeA = 0; cam.lookAt(camT);
  if (SCREEN.name === 'map') mapCamera();
  if (field.open) field.camera(cam, VW, VH);
  sun.position.set(camT.x - 12, 24, camT.z + 5); sun.target.position.copy(camT);
  if (pixelMode && rt) { renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(blitScene, blitCam); } else renderer.render(scene, cam); drawOverlay();
}
addEventListener('resize', () => { resize(); if (SCREEN.name === 'shop' && !$('shopw').classList.contains('hide')) renderShopW(); }); resize();
applyFull(first);
// 시작 화면은 첫 접속 때만 연다. 웹소켓 재연결로 full이 다시 와도 플레이를 가리지 않는다.
function openTitle() {
  const title = $('title-screen'), fresh = $('start-new'), resume = $('start-continue');
  const hasSave = !!(first.hasSave || META_.saved || RUN);
  const L = META_.lobby;
  if (RUN) setViewPause(true);
  fresh.disabled = false;
  resume.disabled = !hasSave;
  (hasSave ? resume : fresh).classList.add('primary');
  const current = RUN && { ...RUN, name: REQS[RUN.mi]?.name, phase: SCREEN.name };
  const summary = current || META_.saved;
  $('save-caption').textContent = !hasSave ? '저장된 여정이 없습니다' :
    META_.lesson?.stage === 'tower' ? '마탑 · 첫 수업' : summary ? savedText(summary) : PLACES[L.at].name + ' · ' + slotText(nowAt(L.clock));

  function enter(reset) {
    if (title.hidden) return;
    audioOn();
    if (reset) { awaitingStart = true; cmd({cmd:'new_game', confirm:true, training:true}); }
    else if (META_.saved) cmd({cmd:'resume'});
    if (viewPause) setViewPause(false);
    title.hidden = true;
    $('game').inert = false;
    if (!reset && !META_.saved && SCREEN.name==='map') {
      renderMap();
      if (META_.lesson?.stage === 'tower') {
        openingPage = 0;
        high = true;
        refreshVillage();
        beginLesson();
      }
    }
  }
  function confirmReset(on) {
    $('start-options').hidden = on;
    $('restart-options').hidden = !on;
    (on ? $('restart-cancel') : fresh).focus();
  }
  fresh.onclick = () => hasSave ? confirmReset(true) : enter(true);
  resume.onclick = () => enter(false);
  $('restart-cancel').onclick = () => confirmReset(false);
  $('restart-confirm').onclick = () => enter(true);
  title.onkeydown = e => { if (e.key === 'Escape' && !$('restart-options').hidden) confirmReset(false); };
}
openTitle();
// 시험용: 그리기 루프를 멈추고 볼 프레임만 그린다(CPU를 아낀다)
if (location.search.includes('debug')) window.__view = { hold(on) { hold = on; if (!on) requestAnimationFrame((t) => { last = t; frame(t); }); }, frame() { frame(performance.now()); }, get screen() { return SCREEN; },
  screenOf(x, z, y = 0) { pv.set(x, y, z).project(cam); return [(pv.x + 1) / 2 * VW, (1 - pv.y) / 2 * VH]; }, get armed() { return armed; } };
requestAnimationFrame((t) => { last = t; frame(t); });
}
