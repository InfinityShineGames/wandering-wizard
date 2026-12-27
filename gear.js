// 지닌 것 — 손, 허리, 등, 그릇 속. 모두 땅에 있는 것과 같은 물체이고, 어디에 있느냐만 다르다. 누구 것인지는 여기 없다(사람의 기억에만 있다). 화면을 모른다.
import { build, heft } from './fracture.js'; import { ARM, stuff, bruise } from './laws.js'; import { freeUp, release, wake, spin, mul, I, nearest } from './thing.js';
// 몸의 자리: 어느 몸에 붙고(at), 몸에서 어디이며(p), 어떻게 기우나(r). 몸 앞이 +z, 왼쪽이 +x
export const SEAT = { hand: { key: 'holds', at: 'armL', p: [0.18, 0.95, 0.4], r: [1, 0, 0, 0.35] }, grip: { key: 'tool', at: 'armR', p: [-0.2, 0.87, 0.31], r: [1, 0, 0, 0.5] }, belt: { key: 'belt', at: 'root', p: [0.26, 0.86, -0.1], r: [1, 0, 0, 0.16] }, back: { key: 'pack', at: 'chest', p: [0, 1.0, -0.29], r: [1, 0, 0, -0.12] } };
const kg = (b) => b.kg, long = (b) => Math.max(...b.span), arm = (a) => ({ ...ARM, ...a.arm });
export const carried = (b) => !!b.F && (b.hid === 'in' || b.hid in SEAT);
export const gearOf = (sim, a) => { const L = []; for (const s in SEAT) { const id = a[SEAT[s].key], b = id && sim.bodies.find((o) => o.id === id); if (b && b.alive) L.push({ b, at: s }); } return L; };
export const inside = (sim, c) => (c.hollow ? sim.bodies.filter((o) => o.hid === 'in' && o.by === c.id && o.alive) : []);
export const holder = (sim, b) => { let o = b; for (let i = 0; i < 3 && o && carried(o); i++) o = sim.bodies.find((q) => q.id === o.by); return o && o !== b ? o : null; };
// 무엇에 쓸 수 있나는 모양과 무게와 재료에서 나온다
export const swingable = (a, b) => kg(b) < arm(a).lift * 0.22 && long(b) > 0.35 && long(b) < 1.9 && !b.hollow, beltable = (b) => kg(b) < 9 && long(b) < 1 && !b.burning && !b.hollow, fits = (c, b) => !!c.hollow && b !== c && !b.hollow && kg(b) < 10 && long(b) < 1.05;
const hard = (b) => { let m = 0; for (const p of b.pieces) m = Math.max(m, { metal: 1, stone: 0.9, wood: 0.42 }[p.sort ?? 'stone'] ?? 0); return m; };
export const edge = (b) => (b ? hard(b) * Math.min(1.5, Math.sqrt(kg(b)) / 1.7) + (b.burning ? 0.6 : 0) : 0), arming = (b) => edge(b) > 0.55; // 얼마나 아프게 하나
export const wields = (sim, a) => sim.bodies.find((o) => o.id === a.tool) ?? (a.kind === 'player' ? sim.bodies.find((o) => o.id === a.holds && swingable(a, o)) : null);
export const armedOf = (sim, a) => gearOf(sim, a).some(({ b, at }) => at !== 'back' && swingable(a, b) && arming(b));
export const loadOf = (sim, a) => { let n = 0; for (const { b } of gearOf(sim, a)) { n += kg(b); for (const o of inside(sim, b)) n += kg(o); } return n; };
export const burden = (sim, a) => (a.holds || a.tool || a.belt || a.pack ? 1 - 0.55 * Math.min(1, loadOf(sim, a) / arm(a).lift) : 1); // 무거울수록 느리다
export const bothHands = (b) => kg(b) > 7 || Math.min(...b.span) > 0.3;
export const iron = (sim, a) => gearOf(sim, a).some(({ b }) => b.pieces.some((p) => p.sort === 'metal'));

// 물건 만들기: 세워서 지은 모양이 그대로 몸의 자리에 붙는다. grasp는 쥐는 데
export function craft(sim, S, at) { const b = sim.add({ kind: 'thing', mat: 'wood', x: at.x, z: at.z, ...S }); let q = 7919 * b.id + 13; b.pieces = build({ made: S.make }, 0, 0, () => (q = (q * 48271) % 2147483647) / 2147483647); b.lumps = []; b.rev = 1; b.free = true; freeUp(b); const c = [b.x, b.cy, b.z]; b.grab = (S.grasp ?? [0, c[1], 0]).map((v, k) => v - c[k]); b.hang = (S.hook ?? S.grasp ?? [0, c[1], 0]).map((v, k) => v - c[k]); b.x = at.x; b.z = at.z; b.n0 = b.pieces.length; return b; }
export function lay0(sim, b, at) { b.hid = 'move'; b.cy = (at.y ?? 0) + b.R0 * 0.4 + 0.05; b.x = at.x; b.z = at.z; b.R = spin([Math.cos(at.a ?? 0), 0, Math.sin(at.a ?? 0)], 1.45); }
export function detach(sim, b) { const a = sim.bodies.find((o) => o.id === b.by); if (a) for (const s in SEAT) if (a[SEAT[s].key] === b.id) a[SEAT[s].key] = null; b.by = null; return a; }
export function attach(sim, b, a, slot) { const x = b.x, z = b.z, loose = !b.hid; if (slot === 'in' ? !fits(a, b) : a[SEAT[slot].key]) return false; detach(sim, b); if (slot !== 'in') a[SEAT[slot].key] = b.id; b.hid = slot; b.by = a.id; b.lay = false; b.vx = b.vz = b.vy = 0; b.rev++; if (loose) wake(sim, x, z); ride(sim, b); return true; }
export const freeSlot = (a, b, own) => (own !== false && swingable(a, b) && a.kind !== 'player' && !a.tool ? 'grip' : !a.holds ? 'hand' : beltable(b) && !a.belt ? 'belt' : null);
const turn = (f, v) => [v[0] * Math.cos(f) + v[2] * Math.sin(f), v[1], -v[0] * Math.sin(f) + v[2] * Math.cos(f)], apply = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
// 지닌 것이 있는 자리. 지닌 사람을 따라간다
export function ride(sim, b) {
  const a = sim.bodies.find((o) => o.id === b.by); if (!a || !a.alive) return false;
  if (b.hid === 'in') { if (!a.pieces || a.pieces.length < a.n0 * 0.5) return false; const k = b.id % 5; b.R = mul(a.R, spin([1, 0, 0], long(b) > 0.4 ? 0.12 : 0)); b.x = a.x + ((k % 3) - 1) * 0.07; b.z = a.z + ((k >> 1) - 1) * 0.07; b.cy = a.cy + (long(b) > 0.4 ? long(b) * 0.5 - 0.14 : -0.06 + (k % 2) * 0.07); b.tucked = !!a.tucked; return true; }
  const s = SEAT[b.hid], f = a.face ?? 0; b.tucked = !!a.hid; if (b.hid === 'hand' && !b.grab) return null; const R = mul(spin([0, 1, 0], f), spin(s.r.slice(0, 3), s.r[3])), g = apply(R, (b.hid === 'belt' ? b.hang : b.grab) ?? [0, 0, 0]), p = turn(f, s.p); b.R = R; b.x = a.x + p[0] - g[0]; b.z = a.z + p[2] - g[2]; b.cy = p[1] - g[1]; return true;
}
// 불꽃이 나는 데: 지닌 것은 돌아간 모양에서 찾는다
export const spotIn = (b, p) => { const i = b.pieces.indexOf(p), v = apply(b.R, b.F[i].c); return [b.x + v[0], b.cy + v[1], b.z + v[2]]; };
// 놓치기: 아픔이 버티는 힘을 넘으면 손이 풀린다. 버티는 힘은 의지에서 나온다
export function fumble(sim, a, n) { const will = a.T0?.의지 ?? 0.75; if (!a.holds && !a.tool || a.hid || sim.time - (a.lostGrip?.t ?? -9) < 6 || // 한 번 놓치면 다음에는 꽉 쥔다
    n * (1.7 - a.hp / a.max) < 4.6 + 8 * will && a.hp > 0) return false; for (const k of ['holds', 'tool']) { const b = sim.bodies.find((o) => o.id === a[k]); if (!b) continue; const s = a.id % 2 ? 1 : -1, f = (a.face ?? 0) + s * 0.9; release(sim, b, [Math.sin(f) * 1.3, 1, Math.cos(f) * 1.3]); a.lostGrip = { k: 't' + b.id, t: sim.time }; sim.emit('drop', { by: a.id, id: b.id, x: b.x, z: b.z, name: b.name }); } a.downT = sim.time + 0.9; return true; }
export function spill(sim, c) { for (const b of inside(sim, c)) release(sim, b, [((b.id * 7) % 5) * 0.3 - 0.6, 0.6, ((b.id * 3) % 5) * 0.3 - 0.6]); }
// ---- 남의 몸에서 빼내고, 넣고, 건넨다. 막는 규칙은 없다. 느끼는 사람과 본 사람이 있을 뿐이다
export const behind = (o) => ({ x: o.x - Math.sin(o.face ?? 0) * (o.r + 0.5), z: o.z - Math.cos(o.face ?? 0) * (o.r + 0.5) });
const tug = (sim, o, w) => { const t = o.T0; if (!t) return 0; const busy = (o.moving ?? 0) > 0.5 || o.ear?.t > sim.time || o.mind?.noise.some((s) => sim.time - s.t < 2) || o.Q > 3; return 0.19 * Math.sqrt(w) * (0.5 + t.주의) * (busy ? 0.55 : 1); };
export function filch(sim, a, o, b) { if (!b || holder(sim, b) !== o) return 'gone'; const s = freeSlot(a, b); if (!s) return 'full'; const w = kg(b) + inside(sim, b).reduce((n, q) => n + kg(q), 0), felt = o.mind && tug(sim, o, w) > 0.5; if (w > arm(a).lift) return 'heavy'; attach(sim, b, a, s); sim.emit('took', { by: a.id, from: o.id, id: b.id, name: b.name, x: o.x, z: o.z, felt }); return felt ? 'felt' : 'took'; }
export function plant(sim, a, o, b) { if (holder(sim, b) !== a) return 'gone'; const c = gearOf(sim, o).map((g) => g.b).find((c) => fits(c, b)); if (!c) return 'full'; const felt = o.mind && tug(sim, o, kg(b)) * 0.72 > 0.5; attach(sim, b, c, 'in'); // 등에 진 것은 덜 느낀다
  sim.emit('stowed', { by: a.id, from: o.id, id: b.id, name: b.name, x: o.x, z: o.z, felt }); return felt ? 'felt' : 'stowed'; }
export function give(sim, a, o, b, own) { if (holder(sim, b) !== a) return 'gone'; const s = own && beltable(b) && !o.belt ? 'belt' : freeSlot(o, b), c = s ? null : gearOf(sim, o).map((g) => g.b).find((c) => fits(c, b)); if (kg(b) > arm(o).lift || !s && !c) return 'full'; attach(sim, b, c ?? o, s ?? 'in'); sim.emit('gave', { by: a.id, to: o.id, id: b.id, name: b.name, x: o.x, z: o.z }); return 'gave'; }
export const toBelt = (sim, a, b) => beltable(b) && attach(sim, b, a, 'belt'), near = (a, b) => { const q = nearest(b, a); return Math.hypot(q[0] - a.x, q[2] - a.z) - a.r; };
export const swing = (sim, a) => { const b = wields(sim, a); return bruise(arm(a).hit) * (1 + 0.55 * edge(b)); };
export { stuff, heft, I };
