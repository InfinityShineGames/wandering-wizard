// 화로의 덮개돌 위에 얹은 솥. 불은 덮개돌 밑에 있다: 솥은 덮개돌이 데워진 뒤에 닿은 데로 받는다. node scenes/C/stove.mjs
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, { yard, live } = await import(M + '/engine/test/yard.js');
const stove = (more, fuel = 1) => [{ kind: '화로', at: { p: [0, 0, 0] } }, { kind: '솥', at: { p: [-0.065, 0.619, 0] } }, ...more, ...(fuel ? [{ kind: '나뭇가지', n: fuel, at: { p: [-0.25, 0.08, 0], q: [0, 0.7071067811865476, 0, 0.7071067811865476] } }] : [])];
const w = live(yard('brook', { bare: 1, sky: { wind: 0.3 }, first: stove([{ kind: '개울물', n: 2, at: { in: 1 } }], 3) }), { plans: {}, lit: 1 });
const find = (kind) => w.all(kind)[0], B = w.bench.from.burn, L = [];
let t = 0;
for (const i of [1, 5, 10, 20, 30, 45, 60, 90]) { w.run(60 * (i - t)); t = i; const p = find('솥'), h = find('화로'), f = B.fires()[0]; L.push(`${i}분 불 ${(f?.W / 1000 || 0).toFixed(1)}kW · 솥 ${p.s.heat.toFixed(1)}도 · 화로 ${h.s.heat.toFixed(1)}도(데워진 데 +${(h.s.spot ?? 0).toFixed(0)}) · 물 ${find('개울물')?.n.toFixed(2)}`); }
console.log(L.join('\n'));
