// 저녁의 몸이 맨땅과 침대에 누워 한 시간 · 네 시간 뒤의 추위와 속 · 살갗 온도, 땅이나 널로 간 열(W). node scenes/W23/ground.mjs [도 …] · COVER=1 이면 짚 이불을 덮고
import { yard, live, one } from '../../engine/test/yard.js';
import { pose, rest } from '../../engine/test/kit.js';
const airs = (process.argv.slice(2).length ? process.argv.slice(2) : ['2', '10', '20']).map(Number), COVER = process.env.COVER;
for (const air of airs) for (const bed of [0, 1]) {
  const w = live(yard('brook', { sky: { air: { day: air, night: air } }, air: { day: air, night: air }, start: 21 * 3600, people: [one(1, [0, 0, 0.05], { dir: [0, 1], body: { hunger: 25, thirst: 25, tired: 60, sleepy: 70, cold: 30, sore: 30 } })], first: bed ? [{ kind: '침대', at: { p: [0, 0, 0] } }] : [] }), { plans: { 1: [[pose('lie', [0, bed ? 0.5 : 0, 0.05], [0, 1]), rest(1e6)]] } }),
    k = w.k(1), out = [];
  for (const h of [0.25, 0.75, 3]) {
    w.run(h * 3600);
    const b = w.own.bodies.read.of(k), B = w.bench.from.blood.now(k), t = w.own.time.read.now(), L = w.bench.from.mantle.ways(k), all = w.T.at(k, t).p[1];
    out.push(`추위 ${Math.round(B.cold)} 속 ${B.T.map((v) => v.toFixed(1))} 길 ${L.map((x) => `${x.k ? w.T.of(x.k).kind : x.T === undefined ? '?' : '밖'} ${x.S.toFixed(2)}㎡ R${x.R.toFixed(3)} T${x.T.toFixed(1)} ${((x.S / (x.R + 0.02)) * (B.T[0] - x.T)).toFixed(0)}W`).join(' | ')}`);
    if (h === 3) out.push(`높이 ${all.toFixed(2)}`);
  }
  console.log(`${air}도 ${bed ? '침대' : '맨땅'}\n   ` + out.join('\n   '));
}
