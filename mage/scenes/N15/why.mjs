// 때 40 인 이가 첫 반 시간에 무엇을 까닭으로 무엇을 골랐나. node scenes/N15/why.mjs
import { yard, one, live } from '../../engine/test/yard.js';
import { compared } from '../../engine/2-mind/think.js';
const water = []; for (let x = 5.25; x < 9; x += 0.5) for (let z = -2.75; z < 3; z += 0.5) water.push([x, z, 80]);
const w = live(yard('brook', { people: [one(1, [0, 0, 0], { dir: [1, 0], body: { dirt: 40, hunger: 5, thirst: 5, tired: 5, sleepy: 5, cold: 0 } })], air: { day: 28, night: 28 }, water }), {});
w.run(1800);
for (const [, t, k, why, acts] of (w.log.why ?? []).filter((q) => !q[2]).slice(0, 6)) console.log(Math.round(t), why, JSON.stringify(acts)?.slice(0, 150));
