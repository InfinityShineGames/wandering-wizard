// 고른 행위를 손과 발의 차례로 푼다. 무엇이 무엇인지는 세계에 묻고, 이름표는 보지 않는다.
import { holder, freeSlot } from './gear.js'; import { canLift } from './thing.js';
const who = (sim, k) => (k === '늑대' ? sim.foes.filter((f) => f.hp > 0 && !f.hid).sort((a, b) => Math.hypot(a.x - sim.player.x, a.z - sim.player.z) - Math.hypot(b.x - sim.player.x, b.z - sim.player.z))[0] : sim.bodies.find((b) => b.key === k && b.hp > 0 && !b.hid)), thing = (sim, k) => sim.bodies.find((b) => 't' + b.id === k && b.alive);
// → { L: 할 일의 차례 } 또는 { no: 왜 못 하는지 }
export function deeds(sim, a) {
  const p = sim.player, L = [];
  if (a.do === '이동') { const q = a.to.at ? who(sim, a.to.at) : a.to; if (!q) return { no: '지금 보이지 않음' }; if (a.to.at) { const d = Math.hypot(q.x - p.x, q.z - p.z) || 1, k = Math.max(0, d - 1.5) / d; return { L: [{ go: { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k } }] }; } return { L: [{ go: { x: q.x, z: q.z } }] }; }
  if (a.do === '때림') { const q = who(sim, a.whom); return q ? { L: [{ do: 'hit', id: q.id }] } : { no: '지금 보이지 않음' }; }
  const b = a.do === '던짐' ? sim.bodies.find((o) => o.id === p.holds) : thing(sim, a.what); if (!b) return { no: a.do === '던짐' ? '손에 든 것이 없음' : '지금 보이지 않음' };
  if (a.do === '던짐') { const q = who(sim, a.whom); return q ? { L: [{ hurl: { x: q.x, z: q.z, ty: 0.8 } }] } : { no: '지금 보이지 않음' }; }
  const h = holder(sim, b), mine = h === p, to = a.to; if (mine && to.to === 'w' && !to.box) return { no: '이미 지니고 있음' };
  if (!mine) { if (h) { if (h.key && h.hid) return { no: '집 안에 있음' }; if (!freeSlot(p, b)) return { no: '손과 허리가 찼음' }; L.push({ do: 'take', id: h.id, item: b.id }); } else { if (p.holds) return { no: '손이 찼음' }; if (!canLift(p, b)) return { no: '너무 무거움' }; L.push({ do: 'lift', id: b.id }); } }
  if (to.x != null) { if (mine && p.holds !== b.id) { if (p.holds) return { no: '손이 찼음' }; L.push({ draw: b.id }); } L.push({ do: 'putAt', x: to.x, z: to.z, item: b.id }); } else if (to.to !== 'w' || to.box) { const q = who(sim, to.to); if (!q) return { no: '지금 보이지 않음' }; if (h === q) return { no: '그 사람이 이미 지님' }; L.push({ do: to.box ? 'plant' : 'give', id: q.id, item: b.id }); }
  return { L };
}
