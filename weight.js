// 무게와 받침 — 모든 덩어리가 따르는 법칙 하나. 화면도 장면도 모른다.
// 덩어리는 m(무게)과 held(무엇이 얼마나 받치나)을 가진다. hold가 있는 것은 그만큼까지 버틴다.
// 무게는 받치는 것을 타고 내려가고, 버티는 힘을 넘으면 부러진다. 받침을 잃은 것은 떨어진다.
import { HEFT as H } from './laws.js';
export const weight = (b) => (b.m ?? 0) * (1 + H.dense * (b.D ?? 0));
// 버티는 힘은 지금 상태에서 나온다: 나무는 타서 없어진 만큼, 젖은 만큼 약하다
export const strength = (b) => (b.mat === 'wood' ? b.hold * Math.max(0.001, b.fuel) * (1 - H.wet * b.W) : b.hold);
const under = (o, b) => o.held?.find((s) => s.key === b.key)?.share ?? 0;
export function load(list, b, deep = 0) { let n = b.jolt ?? 0; if (deep < 8) for (const o of list) if (o !== b && o.alive && !o.fall && o.held) { const k = under(o, b); if (k) n += k * (weight(o) + load(list, o, deep + 1)); } return n; }

const still = (list, b) => { const w = list.map((o) => o.jolt); list.forEach((o) => (o.jolt = 0)); const n = load(list, b); list.forEach((o, i) => (o.jolt = w[i])); return n; };
export function weigh(sim, dt) {
  const list = sim.bodies;
  for (const b of list) if (b.alive && b.hold) {
    b.strain = load(list, b) / strength(b); const by = b.burning ? 'fire' : b.strain >= 1 && still(list, b) < strength(b) ? 'hit' : 'weight';
    if (b.strain > 0.8 && !b.creaked) { b.creaked = true; sim.emit('creak', { id: b.id, x: b.x, z: b.z, h: b.h }); } else if (b.strain < 0.75) b.creaked = false;
    if (b.strain >= 1) snap(sim, b, by);
  }
  for (const b of list) b.jolt = 0;
  for (const b of list) if (b.alive && b.held && !b.fall) { const lost = b.held.find((s) => !list.some((o) => o.alive && o.key === s.key)); if (lost) { b.fall = true; b.vy = 0; b.w = 0; b.held = null; sim.emit('fall', { id: b.id, x: b.x, z: b.z, lean: !!b.lean }); } }
  for (const b of list) if (b.alive && b.fall) (b.lean ? topple : drop)(sim, b, dt);
}
export function snap(sim, b, by) { b.alive = false; sim.broke = by; sim.emit('break', { id: b.id, kind: b.kind, mat: b.mat, x: b.x, y: (b.y ?? 0) + b.h * 0.5, z: b.z, by, h: b.h, r: b.r }); }
// 기댄 것은 발을 축으로 넘어간다
function topple(sim, b, dt) {
  const L = b.lean; b.w += 1.5 * (H.g / b.h) * Math.sin(L.th) * dt; L.th += b.w * dt; if (L.th < Math.PI / 2) return;
  L.th = Math.PI / 2; if (!b.crashed) { b.crashed = true; lying(b); hitLine(sim, b); }
  if (b.w > 0.35) { b.w *= -0.13; L.th -= 0.004; } else { b.w = 0; b.fall = false; b.lying = true; if (sim.want && sim.player.hp > 0) sim.go(sim.want); }
}
function lying(b) { const L = b.lean; b.foot = { x: b.x, z: b.z }; b.tip = { x: b.x + L.dx * b.h, z: b.z + L.dz * b.h }; }
const segD = (o, a, c) => { const dx = c.x - a.x, dz = c.z - a.z, t = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz))); return Math.hypot(o.x - a.x - dx * t, o.z - a.z - dz * t); };
function hitLine(sim, b) { sim.emit('crash', { x: (b.foot.x + b.tip.x) / 2, z: (b.foot.z + b.tip.z) / 2, foot: b.foot, tip: b.tip, r: b.r, big: true }); for (const o of [...sim.bodies]) if (o !== b && o.alive && !o.flying && segD(o, b.foot, b.tip) < o.r + b.r) crush(sim, o, b, weight(b) * 1.4); }
// 받침만 잃은 것은 곧게 떨어진다
function drop(sim, b, dt) {
  b.vy -= H.g * dt; b.y += b.vy * dt; const base = sim.floor(b.x, b.z); if (b.y > base) return;
  const v = -b.vy; b.y = base; b.vy = 0; b.fall = false; b.rest = true; sim.emit('crash', { x: b.x, z: b.z, r: b.r, v }); for (const o of [...sim.bodies]) if (o !== b && o.alive && !o.flying && Math.hypot(o.x - b.x, o.z - b.z) < (o.r + b.r) * 0.85) crush(sim, o, b, weight(b) * v * 0.25);
}
function crush(sim, o, from, n) {
  if (o.hp > 0) sim.hurt(o, Math.min(80, n * 5), 'blast', from, 4); else if (o.kind === 'river') { o.T = Math.max(o.T, 4); sim.states(o, 0); } else if (o.hold) o.jolt = (o.jolt ?? 0) + n; else if (o.kind === 'crate') snap(sim, o, 'hit');
}
