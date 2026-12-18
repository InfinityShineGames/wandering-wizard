// 기대값 뽑기 — JS 1-world(engine/1-world/*)의 결과를 파일로 남겨 Rust 1-world(crates/1-world)가 같은지 시험한다.
//   node tools/gen-world-cases.mjs ["까닭"]
// 뽑는 것:
//   crates/1-world/tests/world_cases.json  장면마다 씨앗 · 차례대로 부르는 함수들(op) · 그 결과(out) · 그동안 난 사건(ev)
//   crates/0-base/tests/math_cases.json    Math.exp · Math.atan2 · Math.min · Math.max(wiz-base math가 V8과 같은 값을 내는지)
// 장면의 op는 Rust 시험(crates/1-world/tests/world_cases.rs)이 같은 뜻으로 다시 부른다 — op를 더하면 두 곳에 함께 더한다.
// 수는 JSON 수로 남기고, NaN · 무한 · -0만 {"bits": 16진}으로 남긴다(JSON 수는 그 셋을 담지 못한다). 비교는 비트로 한다.
// 기대값 파일은 시험 중에 자동으로 고치지 않는다. JS 쪽 규칙이 바뀌어 다시 뽑을 때만 이 도구를 돌리고, 까닭을 "_why"와 커밋 메시지에 적는다.
import { readFileSync, writeFileSync } from 'node:fs';
import { Rand } from '../engine/0-base/rand.js';
import { createEvents, setTick, take } from '../engine/0-base/events.js';
import { createGrid, clearGrid, setCol, solidAt, dmgCol, addTree, dmgTree, takeCells, buildWorld, rebuildHouses, kOf, G, C } from '../engine/1-world/grid.js';
import { createActors, addActor, collide, los, occupied, resetIntent, separate, integrate, sweepDead } from '../engine/1-world/actors.js';
import { createPath, astar, buildFlee, bestFlee, getWay, moveTo, go, wander } from '../engine/1-world/path.js';
import { createMissiles, addBall, addArrow, stepBalls, stepArrows } from '../engine/1-world/missiles.js';

const root = new URL('../', import.meta.url);
const W = JSON.parse(readFileSync(new URL('data/world.json', root), 'utf8'));
const R = JSON.parse(readFileSync(new URL('data/rules.json', root), 'utf8')); // 규칙 수치(1-world 함수가 받는 값)
const WHY = process.argv[2] || '처음 만듦(2026-12-18) — Rust 1-world가 JS engine/1-world와 같은 결과를 내는지 비교';

const bits = (x) => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, x); return d.getBigUint64(0).toString(16).padStart(16, '0'); };
/** 수 하나: 보통은 JSON 수, NaN · 무한 · -0은 비트 */
const F = (x) => (Number.isFinite(x) && !Object.is(x, -0) ? x : { bits: bits(x) });
/** 도망 지도의 지문: f32 비트를 FNV-1a 64로 */
function fnv(f32) {
  const u = new Uint32Array(f32.buffer, f32.byteOffset, f32.length); let h = 0xcbf29ce484222325n; const P = 0x100000001b3n, M = (1n << 64n) - 1n;
  for (const v of u) for (let s = 0; s < 32; s += 8) { h ^= BigInt((v >>> s) & 255); h = (h * P) & M; }
  return h.toString(16).padStart(16, '0');
}
const evOut = (list) => list.map((e) => {
  switch (e.t) {
    case 'break': return ['break', e.tick, e.k, e.mat, e.n, e.h];
    case 'tree_fall': case 'tree_hit': return [e.t, e.tick, e.k];
    case 'vanish': return ['vanish', e.tick, e.id, F(e.x), F(e.z)];
    default: throw new Error(`모르는 사건 ${e.t}`);
  }
});
const cellOut = (c) => ({ all: c.all, cells: c.cells });
const actorOut = (e) => [e.id, F(e.x), F(e.z), F(e.face), F(e.mv), F(e.dvx), F(e.dvz), F(e.kvx), F(e.kvz), F(e.grow), F(e.deadT), e.dead, F(e.hp), F(e.atkCd ?? 0), F(e.slow ?? 0), F(e.pathT ?? 0), e.path ? e.path.length : -1];

/** 개체 하나를 첫 인자로 받는 op */
const ONE_ACTOR = new Set(['pos', 'intent', 'knock', 'dead', 'atk', 'slow', 'collide', 'move_to', 'go', 'way', 'wander']);
let name0;
/** 장면 하나를 돌린다: 세계 하나에 op를 차례로. 결과는 { name, seed, steps: [{ op, out?, ev? }] } */
function scene(name, seed, ops) {
  const g = createGrid(W.materials), E = createEvents(), A = createActors(), P = createPath(), M = createMissiles();
  let rnd = new Rand(seed);
  const byId = (id) => A.list.find((e) => e.id === id);
  const steps = [];
  ops.forEach((op, i) => {
    setTick(E, i);
    const [name, ...a] = op; let out;
    // 개체 하나를 가리키는 op인데 그 개체가 없으면(치워짐) 부르지 않고 "none"
    if (ONE_ACTOR.has(name) && !byId(a[0])) name0 = 'none';
    else name0 = name;
    switch (name0) {
      case 'none': out = 'none'; break;
      // ── 칸 세계 ──
      case 'build': { const r = new Rand(a[0]); buildWorld(g, r, W, R.world, a[1]); out = r.u32(); break; }
      case 'clear': clearGrid(g); break;
      case 'set_col': setCol(g, a[0], a[1], a[2], a[3]); break;
      case 'vline': for (let j = a[1]; j <= a[2]; j++) setCol(g, a[0] + j * G, a[3], a[4]); break;
      case 'dense': { const r = new Rand(a[0]); for (let k = 0; k < G * G; k++) if (r.next() < a[1]) setCol(g, k, a[2], a[3]); break; }
      case 'hline': for (let i = a[1]; i <= a[2]; i++) setCol(g, i + a[0] * G, a[3], a[4]); break;
      case 'dmg_col': out = dmgCol(g, E, a[0], num(a[1])); break;
      // null · 0 · NaN = 체력을 주지 않음 → 데이터의 나무 체력(data/rules.json world.trees.hp)
      case 'add_tree': addTree(g, a[0], (a[1] === null ? 0 : num(a[1])) || R.world.trees.hp); break;
      case 'dmg_tree': dmgTree(g, E, a[0], num(a[1])); break;
      case 'take': out = cellOut(takeCells(g)); break;
      case 'rebuild': { const busy = new Set(a[0]); rebuildHouses(g, W, R.world, (k) => busy.has(k)); break; }
      case 'rebuild_occupied': rebuildHouses(g, W, R.world, (k) => occupied(A, k)); break;
      case 'probe': out = [g.hgt[a[0]], g.vtype[a[0]], g.topHp[a[0]], g.blk[a[0]], g.tree[a[0]]]; break;
      case 'solid': out = !!solidAt(g, num(a[0]), num(a[1])); break;
      case 'k_of': out = kOf(num(a[0]), num(a[1])); break;
      // ── 길찾기 ──
      case 'astar': { const p = astar(P, g, a[0], a[1], a[2], a[3]); out = p === null ? null : p.flat().map(F); break; }
      case 'flee': {
        buildFlee(P, g, a[0].map(([x, z]) => ({ x, z })), R.ai.flee);
        const r = new Rand(a[1]); const samples = [];
        for (let t = 0; t < 40; t++) { const k = r.int(G * G); samples.push([k, F(P.flee[k])]); }
        out = { hash: fnv(P.flee), samples }; break;
      }
      case 'best_flee': out = a[0].map((k) => bestFlee(P, g, k)); break;
      case 'flee_t': P.fleeT = a[0]; out = P.fleeT; break;
      // ── 개체 ──
      case 'seed': rnd = new Rand(a[0]); break;
      case 'add': out = addActor(A, a[0], a[1], a[2], { r: a[3], hp: a[4], maxhp: a[5], grow: a[6], fixed: a[7] }).id; break;
      case 'clear_actors': A.list.length = 0; break;
      case 'pos': { const e = byId(a[0]); e.x = a[1]; e.z = a[2]; break; }
      case 'intent': { const e = byId(a[0]); e.dvx = a[1]; e.dvz = a[2]; break; }
      case 'knock': { const e = byId(a[0]); e.kvx = a[1]; e.kvz = a[2]; break; }
      case 'dead': byId(a[0]).dead = true; break;
      case 'atk': byId(a[0]).atkCd = a[1]; break;
      case 'slow': byId(a[0]).slow = a[1]; break;
      case 'collide': { const e = byId(a[0]); collide(g, e); out = [F(e.x), F(e.z)]; break; }
      case 'los': out = los(g, a[0], a[1], a[2], a[3], a[4]); break;
      case 'occupied': out = a[0].map((k) => occupied(A, k)); break;
      case 'reset': resetIntent(A, a[0]); break;
      case 'separate': separate(A, a[0] === null ? null : byId(a[0]), R.wizard.push_give); break;
      case 'integrate': integrate(A, g, a[0], R.actors); break;
      case 'sweep': sweepDead(A, E, a[0] === null ? null : byId(a[0]), R.actors.vanish_after); break;
      case 'move_to': out = F(moveTo(byId(a[0]), a[1], a[2], a[3], a[4])); break;
      case 'go': go(P, g, byId(a[0]), a[1], a[2], a[3], a[4]); break;
      case 'way': out = getWay(P, g, byId(a[0]), a[1], a[2]).map(F); break;
      case 'wander': wander(g, rnd, byId(a[0]), a[1], a[2], a[3], R.ai.wander); break;
      case 'snap': out = A.list.map(actorOut); break;
      // ── 날아가는 것 ──
      case 'ball': out = addBall(M, { x: a[0], z: a[1], y: a[2], ux: a[3], uz: a[4], len: a[5], trav: a[6], split: a[7] }).id; break;
      case 'arrow': out = addArrow(M, { x: a[0], z: a[1], y: a[2], ux: a[3], uz: a[4], left: a[5], dmg: a[6] }).id; break;
      case 'step_balls': {
        // 맞음 함수(Rust 시험과 같은 뜻): 기록하고, 맞은 칸 기둥에 피해 1, 반경 1 안의 개체를 쓰러뜨리고, split이 남았으면 옆으로 새 화염구.
        const hits = [];
        stepBalls(M, g, A, a[0] === null ? null : byId(a[0]), a[1], R.missiles.ball, R.world.trees.height, (b, x, z, y) => {
          hits.push([b.id, F(x), F(z), F(y)]);
          dmgCol(g, E, kOf(x, z), 1);
          for (const e of A.list) if (!e.dead && Math.hypot(e.x - x, e.z - z) < 1) e.dead = true;
          if (b.split > 0) hits.push(['spawn', addBall(M, { x, z, y: 1.3, ux: -b.uz, uz: b.ux, len: 2, trav: 0, split: b.split - 1 }).id]);
        });
        out = hits; break;
      }
      case 'step_arrows': {
        // 맞음 함수: 기록하고, 체력에서 dmg를 빼고, 0 이하면 쓰러뜨린다. 과녁은 종류 이름이 a[1]인 개체.
        const hits = [];
        stepArrows(M, g, A, a[0], R.missiles.arrow, (e) => e.kind === a[1], (ar, e) => { hits.push([ar.id, e.id]); e.hp -= ar.dmg; if (e.hp <= 0) e.dead = true; });
        out = hits; break;
      }
      case 'msnap': out = { balls: M.balls.map((b) => [b.id, F(b.x), F(b.z), F(b.y), F(b.trav)]), arrows: M.arrows.map((r) => [r.id, F(r.x), F(r.z), F(r.left)]) }; break;
      default: throw new Error(`모르는 op ${name}`);
    }
    const ev = take(E); const st = { op: op.map((v) => (typeof v === 'number' ? F(v) : v)) };
    if (out !== undefined) st.out = out; if (ev.length) st.ev = evOut(ev);
    steps.push(st);
  });
  return { name, seed, steps };
}
/** op 안의 수 인자: {bits}면 풀어서 */
function num(v) { if (typeof v === 'number') return v; const d = new DataView(new ArrayBuffer(8)); d.setBigUint64(0, BigInt('0x' + v.bits)); return d.getFloat64(0); }

// ── 장면들 ──
const scenes = [];
const DT = 1 / 60;
const pick = new Rand(2026);
const rr = (a, b) => Math.round(pick.range(a, b) * 1000) / 1000; // 소수 셋째 자리 수(op에 남기기 좋게)

// 1. 세계 짓기: 같은 씨앗 → 같은 칸, 짓고 난 뒤 난수 위치까지
for (const s of [5, 1, 42, 777, 123456789, 4294967295]) for (const v of [true, false]) scenes.push(scene(`build-${s}-${v ? 'village' : 'wild'}`, 0, [['build', s, v], ['take'], ['take']]));

// 2. 부수기 · 쌓기 · 나무 · 바뀐 칸 목록 · 다시 세우기
{
  const g = createGrid(W.materials); buildWorld(g, new Rand(5), W, R.world, true);
  const walls = [], trees = [];
  for (let k = 0; k < G * G; k++) { if (g.hgt[k] > 0) walls.push(k); if (g.tree[k] > 0) trees.push(k); }
  const w = (i) => walls[(i * 37) % walls.length], t = (i) => trees[(i * 11) % trees.length];
  const nan = { bits: bits(NaN) };
  const ops = [['build', 5, true], ['take'],
    ['dmg_col', w(0), 1], ['dmg_col', w(0), 1], ['probe', w(0)], ['dmg_col', w(1), 0.5], ['probe', w(1)], ['dmg_col', w(1), 0.6], ['probe', w(1)],
    ['dmg_col', w(2), 10], ['probe', w(2)], ['dmg_col', w(3), 0], ['dmg_col', w(4), -1], ['dmg_col', w(5), nan], ['dmg_col', 0, 3], ['take'],
    ['set_col', 100, 2, 3, false], ['dmg_col', 100, 2], ['dmg_col', 100, 1], ['probe', 100], ['dmg_col', 100, 1.5], ['dmg_col', 100, 2.5], ['probe', 100],
    ['set_col', 101, 3, 4, false], ['dmg_col', 101, 0.1], ['probe', 101], ['set_col', 102, 1, 200, true], ['dmg_col', 102, 150.5], ['probe', 102], ['take'],
    ['dmg_tree', t(0), 1], ['dmg_tree', t(0), 1], ['dmg_tree', t(0), 1], ['dmg_tree', t(1), 5], ['dmg_tree', t(2), 0.5], ['probe', t(2)], ['dmg_tree', t(3), nan], ['probe', t(3)],
    ['add_tree', 200, null], ['add_tree', 201, 0], ['add_tree', 202, 1.7], ['add_tree', 203, 200], ['add_tree', 204, -3], ['add_tree', 205, 5], ['add_tree', w(6), null], ['add_tree', 200, 7],
    ['probe', 200], ['probe', 201], ['probe', 202], ['probe', 203], ['probe', 204], ['probe', 205], ['dmg_tree', 203, 1], ['dmg_tree', 205, -200], ['probe', 205], ['dmg_tree', 202, 1], ['take'],
    ['solid', 0, 0], ['solid', -0.1, 3], ['solid', 44, 3], ['solid', 43.99, 3], ['solid', nan, 3], ['solid', nan, -1], ['solid', 3, 1e9], ['k_of', -5, 50], ['k_of', 43.9, 0.2], ['k_of', 12.25, 7.75],
  ];
  for (let i = 0; i < 40; i++) ops.push(['dmg_col', w(10 + i), [1, 2, 3, 0.75, 7][i % 5]]);
  ops.push(['take'], ['rebuild', [w(10), w(11), w(12)]], ['take'], ['take'], ['rebuild', []], ['take']);
  ops.push(['set_col', w(20), 2, 1, false], ['rebuild', []], ['take'], ['clear'], ['take'], ['take'], ['build', 9, false], ['take']);
  scenes.push(scene('grid-edit', 0, ops));
}

// 3. 길찾기 A*
{
  const pairs = (n) => Array.from({ length: n }, () => ['astar', rr(0, 44), rr(0, 44), rr(0, 44), rr(0, 44)]);
  scenes.push(scene('astar-village', 0, [['build', 5, true], ...pairs(80),
    ['astar', 10, 10, 10.1, 10.2], ['astar', -3, -3, 50, 50], ['astar', 22, 22, 2 * 5 * 0.5 + 0.1, 2 * 5 * 0.5 + 0.1], ['astar', 1, 1, 43, 43], ['astar', 43, 1, 1, 43]]));
  const gapWall = []; for (let j = 0; j < G; j++) if (j !== 60) gapWall.push(['set_col', 40 + j * G, 2, 2, false]);
  scenes.push(scene('astar-gap', 0, [...gapWall, ['astar', 15, 10, 25, 10], ['astar', 25, 40, 15, 2], ['astar', 15, 10, 20.1, 10], ['astar', 20.1, 10, 15, 10]]));
  // 막힌 상자 안(못 감) · 시작이 막힌 칸
  scenes.push(scene('astar-box', 0, [['hline', 30, 30, 40, 2, 1], ['hline', 40, 30, 40, 2, 1], ['vline', 30, 30, 40, 2, 1], ['vline', 40, 30, 40, 2, 1],
    ['astar', 5, 5, 17.5, 17.5], ['astar', 17.5, 17.5, 5, 5], ['astar', 15.2, 17.5, 5, 5], ['astar', 17.5, 17.5, 18.5, 18.5]]));
  // 빽빽한 기둥(A*가 꺼내는 수의 최대 3500에 닿게)
  const dense = [['dense', 31, 0.33, 2, 1]];
  for (let i = 0; i < 40; i++) dense.push(['astar', rr(0, 44), rr(0, 44), rr(0, 44), rr(0, 44)]);
  scenes.push(scene('astar-dense', 0, dense));
}

// 4. 도망 지도
scenes.push(scene('flee', 0, [['build', 5, true],
  ['flee', [[22, 22]], 1], ['best_flee', Array.from({ length: 120 }, (_, i) => (i * 389) % (G * G))],
  ['flee', [[5, 5], [40, 10], [20.3, 38.7]], 2], ['best_flee', Array.from({ length: 120 }, (_, i) => (i * 211 + 7) % (G * G))],
  ['flee', [[5.6, 5.6]], 3], ['best_flee', Array.from({ length: 60 }, (_, i) => (i * 97 + 3) % (G * G))],
  ['flee', [], 4], ['flee', [[-5, 60]], 5], ['best_flee', [0, 1, G, G * G - 1]], ['flee_t', 1.25]]));
{
  // 위협이 막힌 칸 안(씨앗이 되지 않음)
  const g = createGrid(W.materials); buildWorld(g, new Rand(5), W, R.world, true); let wk = 0; while (!g.blk[wk]) wk++;
  scenes.push(scene('flee-in-wall', 0, [['build', 5, true], ['flee', [[(wk % G + 0.5) * C, (((wk / G) | 0) + 0.5) * C]], 6], ['best_flee', [wk, wk + 1, wk + G]]]));
}

// 5. 블록 밀어내기 · 시야
{
  const ops = [['build', 5, true], ['add', 'x', 10, 10, 0.3, 1, 1, 1, false]];
  for (let i = 0; i < 300; i++) ops.push(['pos', 1, rr(-1, 45), rr(-1, 45)], ['collide', 1]);
  for (const r of [0.3, 0.05, 0.6]) { ops.push(['add', 'y', 10, 10, r, 1, 1, 1, false]); for (let i = 0; i < 60; i++) ops.push(['pos', ops.filter((o) => o[0] === 'add').length, rr(0, 44), rr(0, 44)], ['collide', ops.filter((o) => o[0] === 'add').length]); }
  for (let i = 0; i < 300; i++) ops.push(['los', rr(0, 44), rr(0, 44), rr(0, 44), rr(0, 44), [0, 0.2, 0.27, 0.5][i % 4]]);
  ops.push(['los', 10, 10, 10.0005, 10, 0.3], ['los', -2, 5, 3, 5, 0], ['los', 18, 10, 23, 10, 0]);
  scenes.push(scene('collide-los', 0, ops));
}

// 6. 개체 여러 틱: 걷기 · 길 따라가기 · 어슬렁 · 서로 밀기 · 밀림 · 쓰러짐과 치움
{
  const ops = [['build', 5, true], ['seed', 77],
    ['add', 'wizard', 22, 22, 0.25, 100, 100, 1, false],
    ['add', 'wolf', 3, 3, 0.3, 30, 30, 0.2, false], ['add', 'wolf', 40, 4, 0.3, 30, 30, 1, false], ['add', 'wolf', 41, 41, 0.3, 30, 30, 1, false], ['add', 'wolf', 4, 40, 0.35, 30, 30, 1, false],
    ['add', 'villager', 20, 20.1, 0.22, 10, 10, 1, false], ['add', 'villager', 24, 23, 0.22, 10, 10, 1, false], ['add', 'den', 22.3, 22.2, 0.5, 50, 50, 1, true],
    ['atk', 2, 0.5], ['slow', 3, 0.3], ['snap']];
  for (let t = 0; t < 240; t++) {
    const dt = t >= 150 && t < 170 ? 0.5 : DT; // 쓰러진 개체가 치워지도록 잠깐 큰 걸음
    ops.push(['reset', dt]);
    ops.push(['intent', 1, Math.cos(t / 20) * 3, Math.sin(t / 20) * 3]);
    for (const id of [2, 3, 4, 5]) ops.push(['go', id, 22, 22, 3.5, dt]);
    for (const id of [6, 7]) ops.push(['wander', id, dt, 1.5, 4]);
    if (t === 10) ops.push(['knock', 1, 8, -3], ['knock', 6, -5, 0]);
    if (t === 40) ops.push(['dead', 3], ['way', 2, 22, 22], ['way', 4, 30, 10]);
    if (t === 60) ops.push(['move_to', 5, 4, 40, 2, 0], ['move_to', 5, 4.01, 40, 2, dt], ['occupied', [kOf(22, 22), kOf(3, 3), kOf(10, 10), 0]]);
    ops.push(['separate', 1], ['integrate', dt], ['sweep', 1]);
    if (t % 4 === 3 || (t >= 148 && t < 172)) ops.push(['snap']);
  }
  ops.push(['dead', 1], ['reset', 10], ['integrate', 10], ['sweep', 1], ['snap'], ['sweep', null], ['snap'], ['separate', null], ['clear_actors'], ['add', 'x', 1, 1, 0.2, 1, 1, 1, false], ['snap']);
  scenes.push(scene('actors-ticks', 0, ops));
  // 집 벽 다시 세우기는 개체가 있는 칸을 건너뛴다
  scenes.push(scene('rebuild-occupied', 0, [['build', 5, true], ['take'], ['dmg_col', kOf(5.25, 7.25), 5], ['dmg_col', kOf(5.25, 8.25), 5],
    ['add', 'x', 5.25, 7.25, 0.3, 1, 1, 1, false], ['rebuild_occupied'], ['take']]));
}

// 7. 날아가는 것
{
  const ops = [['build', 5, true],
    ['add', 'wizard', 22, 22, 0.25, 100, 100, 1, false], ['add', 'wolf', 26, 22, 0.3, 3, 3, 1, false], ['add', 'wolf', 22, 27, 0.3, 3, 3, 0.5, false], ['add', 'wolf', 15, 15.5, 0.3, 2, 2, 1, false],
    ['add', 'villager', 18, 22, 0.22, 5, 5, 1, false]];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ops.push(['ball', 22, 22, 1.3, Math.cos(a), Math.sin(a), [3, 6, 12, 20][i % 4], 0, i % 5 === 0 ? 1 : 0]); }
  ops.push(['ball', 43.5, 10, 1.3, 1, 0, 5, 0, 0], ['ball', 10, 10, 1.3, 0, 1, 0, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.1; ops.push(['arrow', 22 + Math.cos(a) * 10, 22 + Math.sin(a) * 10, 1.0, -Math.cos(a), -Math.sin(a), 14, [1, 2, 5][i % 3]]); }
  ops.push(['arrow', 1, 1, 0.2, 1, 0, 3, 1], ['arrow', 26, 18, 1, 0, 1, 10, 1]);
  ops.push(['msnap'], ['step_balls', 1, 0], ['msnap']);
  for (let t = 0; t < 90; t++) ops.push(['step_balls', 1, DT], ['step_arrows', DT, t < 45 ? 'wolf' : 'villager'], ['msnap']);
  ops.push(['take'], ['snap']);
  scenes.push(scene('missiles', 0, ops));
}

function writeFile(path, obj) {
  const parts = Object.entries(obj).map(([k, v]) => Array.isArray(v)
    ? `${JSON.stringify(k)}: [\n${v.map((x) => '  ' + JSON.stringify(x)).join(',\n')}\n]`
    : `${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  writeFileSync(path, `{\n${parts.join(',\n')}\n}\n`);
}
// 장면은 한 줄에 op 하나씩(차이를 읽기 좋게).
const sceneText = scenes.map((s) => `  {"name":${JSON.stringify(s.name)},"seed":${s.seed},"steps":[\n${s.steps.map((x) => '    ' + JSON.stringify(x)).join(',\n')}\n  ]}`).join(',\n');
writeFileSync(new URL('crates/1-world/tests/world_cases.json', root), `{\n"_why": ${JSON.stringify(`${WHY} — JS engine/1-world(62c1a30)의 결과`)},\n"scenes": [\n${sceneText}\n]\n}\n`);

// ── Math.exp · atan2 · min · max ──
const mr = new Rand(11); const exp = [], atan2 = [], minmax = [];
const SP = [0, -0, 1, -1, Infinity, -Infinity, NaN, 1e-300, -1e-300, 709.78, 709.8, -745.13, -745.2, 0.5, 0.3465, 1.0397, 2 ** -29, -7 / 60, -7 / 30, -3.5];
for (const x of SP) exp.push([F(x), F(Math.exp(x))]);
for (let i = 0; i < 1000; i++) { const x = (mr.next() * 2 - 1) * [800, 5, 0.5][i % 3]; exp.push([F(x), F(Math.exp(x))]); }
for (const y of SP) for (const x of SP) atan2.push([F(y), F(x), F(Math.atan2(y, x))]);
for (let i = 0; i < 1000; i++) { const s = [1e-30, 1, 100, 1e30][i % 4]; const y = (mr.next() * 2 - 1) * s, x = (mr.next() * 2 - 1) * (i % 5 === 0 ? 1 : s); atan2.push([F(y), F(x), F(Math.atan2(y, x))]); }
for (const a of SP) for (const b of SP) minmax.push([F(a), F(b), F(Math.min(a, b)), F(Math.max(a, b))]);
writeFile(new URL('crates/0-base/tests/math_cases.json', root), { _why: `${WHY} — V8 Math.exp · Math.atan2 · Math.min · Math.max`, exp, atan2, minmax });

console.log(`장면 ${scenes.length}(op ${scenes.reduce((n, s) => n + s.steps.length, 0)}), exp ${exp.length}, atan2 ${atan2.length}, minmax ${minmax.length}`);
