// 시험-8: 옷 없이 앉은 몸이 춥지도 덥지도 않은 공기의 온도를 찾는다. node scenes/E/mild.mjs <kg> <온도…>
import { world, man, rest, pose } from '../../engine/test/kit.js';
import { steady } from '../../engine/test/skies.js';
const tall = { 10: 0.68, 30: 1.17, 63: 1.7, 110: 2.25 };
const [kg, ...Ts] = process.argv.slice(2).map(Number);
for (const T of Ts) {
  const w = world([man(1, [0, 0, 0], { kg, tall: tall[kg], body: { hunger: 20, thirst: 20, tired: 0, sleepy: 0, gut: 0 } })], [], { 1: [[pose('sit'), rest(1e7)]] }, { more: { top: { sky: steady({ air: { day: T, night: T }, cover: 1, wind: 0 }) } } });
  const out = [];
  for (let h = 1; h <= 30; h++) {
    w.run(3600);
    const b = w.own.bodies.read.all()[0];
    if ([1, 2, 3, 4, 6, 9, 12, 18, 24, 30].includes(h)) out.push(`${h}h c${b.g.cold.toFixed(1)} h${b.g.heat.toFixed(1)} 굶${b.g.hunger.toFixed(0)} 목${b.g.thirst.toFixed(0)} 졸${b.g.sleepy.toFixed(0)}${b.pose ? '' : ''}`);
  }
  console.log(kg, T, out.join(' | '));
}
