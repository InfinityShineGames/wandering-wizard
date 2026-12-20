// 판 — 몸 회로 + 장비 회로. 마법 자리(심장 상하좌우), 조각(룬 · 젬) 놓기 · 돌리기 · 들기 · 팔기, 흐름 계산, ★칸, 마법마다 고침 값.
// 좌표: 몸 회로 왼쪽 위가 (0,0), 심장은 (H0,H0). 장비 칸은 몸 밖(음수나 BS 이상)에 놓인다.
// 마법은 심장 상하좌우 자리(slot)에 장착하고, 흐름은 그 자리에서 바깥쪽으로 나간다.
// 이 모듈의 데이터(B)는 이 모듈의 함수로만 바꾼다.
import { solve, routeOf } from '../../shared/weave.js';
export const SIDE_KEYS = ['n', 'e', 's', 'w'];
export const MOD0 = () => ({ mul: 1, rMul: 1, costMul: 1, chainAdd: 0, split: 0, echo: 0, add: {} });
const FDIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const ck = (x, y) => x + ',' + y;

/** 새 판. load: {equip:{쪽: 장비}, slots:{쪽: 마법}, levels:{마법: 단계}, order:[마법]} */
export function createBoard(load) {
  return { equip: { ...load.equip }, slots: { ...load.slots }, levels: { ...load.levels }, order: [...load.order], cells: null, bb: null,
    pieces: [], bag: [], hand: null, mods: {}, paths: {}, uid: 1 };
}
const H0of = (C) => (C.BODY.size - 1) / 2;
/** 열린 몸 칸: 심장 둘레 core 폭 + 심장의 십자 줄(틀: 마법 자리에서 흐름이 나가는 줄) + OPEN_ORDER의 앞 open칸 */
function bodyOpen(C, open) {
  const H0 = H0of(C), core = C.RULES.board.core, s = new Set();
  for (let dy = -H0; dy <= H0; dy++) for (let dx = -H0; dx <= H0; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) <= core || dx === 0 || dy === 0) s.add(ck(H0 + dx, H0 + dy));
  C.BODY.OPEN_ORDER.slice(0, open).forEach(([dx, dy]) => s.add(ck(H0 + dx, H0 + dy)));
  return s;
}
/** 장비 칸 [d,o] → 판 좌표. d: 몸 가장자리에서 바깥으로, o: 심장 줄에서 옆으로 */
function eqXY(C, side, d, o) { const H0 = H0of(C), BS = C.BODY.size; return side === 'n' ? [H0 + o, -1 - d] : side === 's' ? [H0 + o, BS + d] : side === 'e' ? [BS + d, H0 + o] : [-1 - d, H0 + o]; }
/** 칸을 다시 짓는다(강화로 더 열린 몸 칸 수 open, 장비). 칸이 없어진 자리의 조각은 가방으로 */
export function buildBoard(C, B, open) {
  if (B.weave) {
    B.bag.push(...B.pieces.splice(0));
    B.cells=new Map(); B.bb=null;
    return;
  }
  const H0 = H0of(C), cells = new Map();
  for (const k of bodyOpen(C, open)) { const [x, y] = k.split(',').map(Number); cells.set(k, { x, y, kind: 'body' }); }
  cells.get(ck(H0, H0)).kind = 'heart';
  for (const s of SIDE_KEYS) { const [dx, dy] = C.SIDES[s], c = cells.get(ck(H0 + dx, H0 + dy)); c.kind = 'slot'; c.side = s; }
  for (const s of SIDE_KEYS) {
    const id = B.equip[s]; if (!id || !C.EQUIPS[id]) continue; const E = C.EQUIPS[id];
    for (const [d, o] of E.cells) { const [x, y] = eqXY(C, s, d, o); cells.set(ck(x, y), { x, y, kind: 'equip', side: s, eq: id }); }
    for (const [d, o, sp] of E.special || []) { const c = cells.get(ck(...eqXY(C, s, d, o))); if (c) c.sp = sp; }
  }
  B.cells = cells; const V = [...cells.values()];
  B.bb = { x0: Math.min(...V.map((c) => c.x)), y0: Math.min(...V.map((c) => c.y)), x1: Math.max(...V.map((c) => c.x)), y1: Math.max(...V.map((c) => c.y)) };
  for (const q of [...B.pieces]) if (!fits(C, B, q, q.x, q.y)) { B.pieces.splice(B.pieces.indexOf(q), 1); B.bag.push(q); }
}
export const defOf = (C, pc) => (pc.type === 'rune' ? C.RUNES[pc.key] : C.GEMS[pc.key]);
export function shapeOf(C, pc) { let c = defOf(C, pc).shape.map(([x, y]) => [x, y]); for (let r = 0; r < (pc.rot || 0); r++) c = c.map(([x, y]) => [-y, x]); const mx = Math.min(...c.map((v) => v[0])), my = Math.min(...c.map((v) => v[1])); return c.map(([x, y]) => [x - mx, y - my]); }
export const cellsOf = (C, pc) => shapeOf(C, pc).map(([x, y]) => [x + pc.x, y + pc.y]);
const placeable = (B, x, y) => { const c = B.cells.get(ck(x, y)); return !!c && (c.kind === 'body' || c.kind === 'equip'); };
export function fits(C, B, pc, x, y) {
  for (const [cx, cy] of shapeOf(C, pc)) { const X = cx + x, Y = cy + y; if (!placeable(B, X, Y)) return false; for (const q of B.pieces) if (q !== pc && cellsOf(C, q).some(([a, b]) => a === X && b === Y)) return false; }
  return true;
}
export const pieceAt = (C, B, x, y) => B.pieces.find((q) => cellsOf(C, q).some(([a, b]) => a === x && b === y));
/** 조각의 나가는 칸: 화살표 방향으로 가장 끝에 있는 칸(같으면 위 · 왼쪽 — 틀: 앞쪽 거리를 100배로 먼저 본다) */
export function outCell(C, q) { const [dx, dy] = FDIRS[(q.rot || 0) % 4]; let best = null, bs = -1e9; for (const c of cellsOf(C, q)) { const s = (c[0] * dx + c[1] * dy) * 100 - (c[0] * Math.abs(dy) + c[1] * Math.abs(dx)); if (s > bs) { bs = s; best = c; } } return best; }
/** 마법 자리에서 시작한 흐름: 지나간 조각과 선을 그릴 칸(끝은 멈춘 자리, 표시 1) */
export function flowTrace(C, B, side) {
  const H0 = H0of(C), [dx, dy] = C.SIDES[side], pieces = [], pts = [[H0 + dx, H0 + dy]], seen = new Set(); let ox = H0 + dx, oy = H0 + dy, dir = [dx, dy];
  for (let k = 0; k < 40; k++) { // 틀: 흐름은 40걸음에서 끊는다(판이 아무리 커도 끝나게)
    const nx = ox + dir[0], ny = oy + dir[1], q = pieceAt(C, B, nx, ny);
    if (!q || seen.has(q)) { pts.push([nx, ny, 1]); break; }
    seen.add(q); pieces.push(q); pts.push([nx, ny]); const o = outCell(C, q); if (o[0] !== nx || o[1] !== ny) pts.push(o); ox = o[0]; oy = o[1]; dir = FDIRS[(q.rot || 0) % 4];
  }
  return { pieces, pts };
}
/** 판이 바뀔 때마다: 마법마다 흐름 → 고침 값, ★칸. 판 전체 효과(최대 마나 더함)를 돌려준다 */
export function boardSync(C, B) {
  B.mods = {}; B.paths = {};
  if (B.weave) return {maxManaAdd:0};
  for (const s of SIDE_KEYS) {
    const id = B.slots[s]; if (!id) continue; const m = MOD0(), { pieces } = flowTrace(C, B, s), kind = C.SPELLS[id].kind, sps = [];
    for (const q of pieces) { const D = defOf(C, q); if (D.apply) D.apply(m, q.lv, kind); for (const [x, y] of cellsOf(C, q)) { const c = B.cells.get(ck(x, y)); if (c && c.sp) { C.SPECIAL[c.sp].apply(m, kind); sps.push([q, c.sp]); } } }
    B.mods[id] = m; B.paths[id] = { side: s, pieces, sps };
  }
  const gl = { maxManaAdd: 0 }; for (const g of B.pieces) { const D = defOf(C, g); if (D.global) D.global(gl, g.lv); }
  return gl;
}
export function pulseOf(C, B, id) {
  const s=C.SPELLS[id];
  return s.circuit && solve(routeOf(B.weave,id,s.circuit),C.NODES);
}
/** 마법 id의 이번 수치(단계 수치 × 판 고침 값) */
export function spellP(C, B, id) {
  const P = C.SPELLS[id].stats(B.levels[id] || 1), m = (B.mods && B.mods[id]) || MOD0();
  if (C.SPELLS[id].circuit) {
    const shot=pulseOf(C,B,id);
    if (!shot) return null;
    return {...P, pulse:shot, direct:!shot.hot, dmg:shot.dmg*P.gain*m.mul, r:shot.r*m.rMul, split:m.split, echoP:m.echo, add:m.add};
  }
  return { ...P, dmg: P.dmg != null ? P.dmg * m.mul : P.dmg, r: P.r != null ? P.r * m.rMul : P.r, breakR: P.breakR != null ? P.breakR * m.rMul : P.breakR, chain: P.chain != null ? P.chain + m.chainAdd : P.chain, split: m.split, echoP: m.echo, add: m.add };
}
/** 마법 id에 드는 마나: 바탕 값 base(없으면 그 마법의 cost)에 흐름의 마나 줄임을 곱해 반올림, rules.spells.min_cost 이상 */
export function spellCost(C, B, id, base = pulseOf(C,B,id)?.cost ?? C.SPELLS[id].cost) { const m = (B.mods && B.mods[id]) || MOD0(); return Math.max(C.RULES.spells.min_cost, Math.round(base * m.costMul)); }
/** 이미 가진(판 · 손 · 가방) 같은 조각 */
export function haveOf(B, t, k) { return B.pieces.find((q) => q.type === t && q.key === k) || (B.hand && B.hand.type === t && B.hand.key === k ? B.hand : null) || B.bag.find((q) => q.type === t && q.key === k); }
/** 새 조각을 손에 든다 */
export function holdNew(B, type, key) { B.hand = { uid: B.uid++, type, key, lv: 1, x: 0, y: 0, rot: 0 }; return B.hand; }
/** 가방의 조각을 손에 든다 */
export function holdFromBag(B, pc) { const i = B.bag.indexOf(pc); if (i < 0 || B.hand) return false; B.bag.splice(i, 1); B.hand = pc; return true; }
export function handToBag(B) { if (B.hand) { B.bag.push(B.hand); B.hand = null; } }
export function mergeUp(q) { q.lv++; }
/** 손의 조각을 (x,y)에 놓는다. 놓은 조각, 못 놓으면 null */
export function place(C, B, x, y) { const h = B.hand; if (!h || !fits(C, B, h, x, y)) return null; h.x = x; h.y = y; B.pieces.push(h); B.hand = null; return h; }
/** 손의 조각(없으면 uid 조각)을 돌린다. 판 위 조각이 돌린 뒤 자리가 모자라면 되돌리고 거짓 */
export function rotate(C, B, uid) {
  const it = B.hand || B.pieces.find((q) => q.uid === uid); if (!it) return null;
  const old = it.rot || 0; it.rot = (old + 1) % 4;
  if (!B.hand && !fits(C, B, it, it.x, it.y)) { it.rot = old; return false; }
  return true;
}
/** 판 위 uid 조각을 손에 든다 */
export function lift(B, uid) { if (B.hand) return false; const q = B.pieces.find((p) => p.uid === uid); if (!q) return false; B.pieces.splice(B.pieces.indexOf(q), 1); B.hand = q; return true; }
/** 손의 조각(없으면 uid 조각)을 판다. 판 값, 팔 것이 없으면 -1 */
export function sell(C, B, uid) {
  const it = B.hand || B.pieces.find((q) => q.uid === uid); if (!it) return -1;
  const v = C.RULES.shop.piece_sell({ price: defOf(C, it).price, lv: it.lv });
  if (B.hand) B.hand = null; else B.pieces.splice(B.pieces.indexOf(it), 1);
  return v;
}
export function setEquip(B, side, id) { B.equip[side] = id; }
export function levelUp(B, id) { B.levels[id] = (B.levels[id] || 1) + 1; }
/** 메시지로 보낼 판의 모양(조각은 uid로) */
export function boardView(C, B) {
  const piece = (q) => ({ uid: q.uid, type: q.type, key: q.key, lv: q.lv, x: q.x, y: q.y, rot: q.rot || 0, cells: cellsOf(C, q), out: outCell(C, q) });
  const paths = {};
  for (const s of SIDE_KEYS) { const id = B.slots[s]; if (B.weave || !id) continue; const { pts } = flowTrace(C, B, s), P = B.paths[id]; paths[s] = { spell: id, pieces: P ? P.pieces.map((q) => q.uid) : [], sps: P ? P.sps.map(([q, sp]) => [q.uid, sp]) : [], pts }; }
  const costs = {}, stats = {}; for (const id of B.order) { costs[id] = spellCost(C, B, id); stats[id] = C.SPELLS[id].stats(B.levels[id] || 1);
    const shot=pulseOf(C,B,id);
    if(shot) Object.assign(stats[id], {dmg:shot.dmg*stats[id].gain, r:shot.r}); }
  return { cells: B.cells ? [...B.cells.values()] : [], bb: B.bb, slots: { ...B.slots }, equip: { ...B.equip }, levels: { ...B.levels }, order: [...B.order],
    pieces: B.pieces.map(piece), bag: B.bag.map((q) => ({ uid: q.uid, type: q.type, key: q.key, lv: q.lv, rot: q.rot || 0, shape: shapeOf(C, q) })),
    hand: B.hand ? { uid: B.hand.uid, type: B.hand.type, key: B.hand.key, lv: B.hand.lv, rot: B.hand.rot || 0, shape: shapeOf(C, B.hand) } : null,
    mods: JSON.parse(JSON.stringify(B.mods)), paths, costs, stats };
}
/** 저장: 장착 · 조각(판 · 가방 · 손) · 번호. 칸 · 흐름 · 고침 값은 복원할 때 다시 계산한다(open: 판이 쓰는 몸 열린 칸 수) */
export function saveBoard(B) { return JSON.parse(JSON.stringify({ weave:B.weave, equip: B.equip, slots: B.slots, levels: B.levels, order: B.order, pieces: B.pieces, bag: B.bag, hand: B.hand, uid: B.uid })); }
export function loadBoard(C, s, open) {
  const B = createBoard({ equip: s.equip, slots: s.slots, levels: s.levels, order: s.order }); const c = JSON.parse(JSON.stringify(s));
  B.weave = c.weave; B.pieces = c.pieces; B.bag = c.bag; B.hand = c.hand; B.uid = c.uid; buildBoard(C, B, open); boardSync(C, B); return B;
}
