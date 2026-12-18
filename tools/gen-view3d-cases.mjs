// 기대값 뽑기 — JS 3D 뷰 조각(host/view3d.js)의 겉면을 파일로 남겨 Rust 뷰 조각(crates/4-server view3d)이 비트까지 같은지 시험한다.
//   node tools/gen-view3d-cases.mjs ["까닭"]
// 뽑는 것: crates/4-server/tests/view3d_cases.json
//   "_why"   기대값의 까닭 한 줄
//   "shade"  모든 칸(88×88) × 층 0~63 × (보통 · 맨 위가 상함)의 보내는 밝기를 Math.round(v × 1000) 정수로 바꿔 FNV-1a 32와 합으로 남긴 지문
//            — 밝기 해시(sin)가 플랫폼마다 끝자리가 다를 수 있어, 쓰는 범위 전부를 비교한다
//   "cases"  장면마다 칸 목록(엔진의 칸 메시지 모양)과 그 겉면(surface 메시지 그대로)
// 칸은 JS 1-world(engine/1-world/grid.js)로 지은 세계에서 뽑는다 — 마을 · 들판 · 부수고 다시 세운 칸 · 재질 표에 없는 재질 · 높은 기둥.
// 기대값 파일은 시험 중에 자동으로 고치지 않는다. JS 쪽 계산이 바뀌어 다시 뽑을 때만 이 도구를 돌리고, 까닭을 "_why"와 커밋 메시지에 적는다.
import { readFileSync, writeFileSync } from 'node:fs';
import { Rand } from '../engine/0-base/rand.js';
import { createEvents } from '../engine/0-base/events.js';
import { createGrid, clearGrid, setCol, dmgCol, addTree, takeCells, buildWorld, G } from '../engine/1-world/grid.js';
import { createView3d } from '../host/view3d.js';

const root = new URL('../', import.meta.url);
const W = JSON.parse(readFileSync(new URL('data/world.json', root), 'utf8'));
const R = JSON.parse(readFileSync(new URL('data/rules.json', root), 'utf8')); // 세계 짓기의 규칙 수치
const WHY = process.argv[2] || '처음 만듦(2026-12-18) — Rust 4-server view3d가 JS host/view3d.js와 비트까지 같은 겉면을 내는지 비교';
const LOOK = JSON.parse(readFileSync(new URL('view/look.json', root), 'utf8')); // 겉면 밝기(겉모습)
const v3 = createView3d(W.materials, LOOK.surface);

// 밝기 지문: 칸 × 층 × (보통 · 상함). 체력이 있는 첫 재질로, 맨 위 체력이 가득한 칸(보통)과 0인 칸(상함)을 view3d 자체에 넣어 얻는다.
const LAYERS = 64, hurtMat = Object.keys(W.materials).find((t) => W.materials[t].hp > 0);
let fnv = 0x811c9dc5, sum = 0;
const feed = (v) => { const x = Math.round(v * 1000); sum += x; for (const b of [x & 255, (x >>> 8) & 255]) { fnv ^= b; fnv = Math.imul(fnv, 0x01000193) >>> 0; } };
for (let k = 0; k < G * G; k++) {
  const ok = v3.surface([[k, LAYERS, +hurtMat, W.materials[hurtMat].hp, 0, 0]], false).cols[0].slice(4);
  // 상한 밝기는 맨 위 블록에만 붙으므로, 높이 l+1 기둥의 맨 위로 층 l의 상한 밝기를 얻는다.
  for (let l = 0; l < LAYERS; l++) { feed(ok[l]); feed(v3.surface([[k, l + 1, +hurtMat, 0, 0, 0]], false).cols[0][4 + l]); }
}

const cases = [];
const add = (name, cells, all) => cases.push({ name, all, cells, surface: v3.surface(cells, all) });
const g = createGrid(W.materials), E = createEvents();
// 마을 전체(처음 takeCells는 전체)
buildWorld(g, new Rand(5), W, R.world, true);
add('마을 전체', takeCells(g).cells, true);
// 부수고 다시 세움 — 맨 위 체력이 줄거나 기둥이 낮아지고, 솟는 칸이 생긴다
const walls = []; for (let k = 0; k < G * G && walls.length < 40; k++) if (g.hgt[k] > 0) walls.push(k);
walls.forEach((k, i) => dmgCol(g, E, k, i % 3 === 0 ? 0.5 : i % 3 === 1 ? 1 : 2.5));
for (let i = 0; i < 6; i++) setCol(g, walls[i], 2, 3, true);
addTree(g, 44 + 44 * G, 3);
add('부수고 다시 세운 칸', takeCells(g).cells, false);
// 들판(집 없음)
clearGrid(g); buildWorld(g, new Rand(77), W, R.world, false);
add('들판 전체', takeCells(g).cells, true);
// 재질 표에 없는 재질 · 높은 기둥 · 끝 칸
clearGrid(g); takeCells(g);
setCol(g, 0, 9, 4, false); setCol(g, G * G - 1, 1, 40, false); setCol(g, 4321, 2, 12, true); g.topHp[4321] = 1; setCol(g, 87, 1, 1, false); g.topHp[87] = 0;
add('재질 밖 · 높은 기둥', takeCells(g).cells, false);

const out = { _why: WHY, shade: { cells: G * G, layers: LAYERS, fnv32: fnv.toString(16).padStart(8, '0'), sum }, cases };
// 줄 나눔: 객체는 키마다 한 줄, 작은 배열(수 · 글자만)은 한 줄 — 칸 · 기둥 하나가 한 줄이 되어 다시 뽑을 때 차이가 보인다.
const flat = (v) => Array.isArray(v) && v.every((x) => x === null || typeof x !== 'object');
const fmt = (v, ind = '') => {
  const i2 = ind + ' ';
  if (flat(v) || v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[\n${v.map((x) => i2 + fmt(x, i2)).join(',\n')}\n${ind}]`;
  return `{\n${Object.entries(v).map(([k, x]) => `${i2}${JSON.stringify(k)}: ${fmt(x, i2)}`).join(',\n')}\n${ind}}`;
};
writeFileSync(new URL('crates/4-server/tests/view3d_cases.json', root), fmt(out) + '\n');
console.log(`view3d 기대값: 장면 ${cases.length}개, 밝기 지문 ${out.shade.fnv32} (합 ${sum})`);
