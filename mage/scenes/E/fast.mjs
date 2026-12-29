// 가만히 앉은 어른이 아무것도 안 먹고 하루를 보내면 얼마나 마르고 배고파지고 가벼워지나. node scenes/E/fast.mjs [kg] [시간] [온도]
import { man, rest, pose } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
const [kg = 63, H = 24, T = 26] = process.argv.slice(2).map(Number);
const tall = { 10: 0.68, 30: 1.17, 63: 1.7, 110: 2.25 }[kg] ?? 1.7;
const w = scene([], { sky: { air: { day: T, night: T }, wind: 0 }, more: { top: { start: 75600 } }, people: [man(1, [0, 0, 0], { kg, tall, clad: [{ kind: '옷' }], body: { hunger: 0, thirst: 0, tired: 0, sleepy: 0, gut: 0 } })], plans: { 1: [[pose('sit'), rest(1e8)]] } }),
  k = w.k(1),
  f = () => w.bench.from.flesh.now(k),
  b = () => w.own.bodies.read.of(k),
  gut = () => w.T.gut(k).reduce((s, o) => s + w.T.kg(o.k), 0),
  out = () => w.T.all().filter((o) => o.at.gut === undefined && !w.own.bodies.read.of(o.k) && /거름|오줌|똥/.test(o.kind)).reduce((s, o) => s + w.T.kg(o.k), 0);
const a = f();
console.log('처음', JSON.stringify({ kg: a.kg.toFixed(2), A: Object.fromEntries(Object.entries(a.A).map(([n, v]) => [n, +v.toFixed(3)])) }));
let was = f();
for (let h = 1; h <= H; h++) {
  w.run(3600);
  const x = f(), g = b().g;
  if (h <= 3 || h % 3 === 0) console.log(`${h}h 몸 ${x.kg.toFixed(3)} 물 ${(x.A.water - a.A.water).toFixed(3)} 당 ${(x.A.fuel - a.A.fuel).toFixed(3)} 기름 ${(x.A.store - a.A.store).toFixed(3)} 살 ${(x.A.meat - a.A.meat).toFixed(4)} | 뱃속 ${gut().toFixed(3)} 밖 ${out().toFixed(3)} | 굶 ${g.hunger.toFixed(0)} 목 ${g.thirst.toFixed(0)} 볼일 ${g.full.toFixed(0)} 추 ${g.cold.toFixed(0)} 더 ${g.heat.toFixed(0)} 졸 ${g.sleepy.toFixed(0)} ${b().pose ?? ''}`);
}
