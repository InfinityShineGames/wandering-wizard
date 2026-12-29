// 때 40 인 이가 무엇을 견주어 골랐나. node scenes/N15/why.mjs [때]
import { yard, one, live } from '../../engine/test/yard.js';
import { compared } from '../../engine/2-mind/think.js';
const water = []; for (let x = 5.25; x < 9; x += 0.5) for (let z = -2.75; z < 3; z += 0.5) water.push([x, z, 80]);
let n = 0;
compared.set = function (m, v) { if (n++ < 2) console.log('견줌', v.L.map((o) => `${o.what}${JSON.stringify(o.key ?? {})} ${(+o.v).toFixed(2)}`).join(' | ').slice(0, 700), '| 넘김', JSON.stringify(v.out?.map((o) => o.what)), '| 떠올림', v.mused?.all); return WeakMap.prototype.set.call(this, m, v); };
const w = live(yard('brook', { people: [one(1, [0, 0, 0], { dir: [1, 0], body: { dirt: +(process.argv[2] ?? 40), hunger: 5, thirst: 5, tired: 5, sleepy: 5, cold: 0 } })], air: { day: 28, night: 28 }, water }), {});
w.run(600);
