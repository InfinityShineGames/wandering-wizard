// 검토 69(대원칙) 3의 짝: 침대 위에 얹힌 마 0 · 1 · 2 · 3개. 졸린 사람이 그 침대에 눕기까지. node scenes/69/swap.mjs
// 짐작: 하나면 한 번 집고 눕는다. 둘이면 하나를 놓고 다른 것을 집기를 되풀이한다
import { yard } from '../tmp/kit.mjs';
const top = [[-3.1, 0.42, 2.4], [-2.8, 0.42, 2.4], [-3, 0.42, 1.7]];
for (const n of [0, 1, 2, 3]) {
  const w = yard({ n: 1, x: 5, h: 21, H: 0, food: ['마'], who: { p: [-1.5, 0, 1.5], body: { hunger: 0, thirst: 0, tired: 60, sleepy: 75, sore: 30 }, at: { bed: 0, dir: [0, 1] } }, more: top.slice(0, n).map((p) => ({ kind: '마', at: { p } })) }), k = w.k(1), t0 = w.own.time.read.now();
  w.run(600);
  const L = w.own.ledger.read.lines().filter((l) => l.why && l.acts), G = w.did(1).filter((d) => d.how === 'grip' && d.got?.length), D = w.did(1).filter((d) => d.how === 'drop');
  console.log('침대 위의 마', n, '| 열 분 동안 고름', L.length, '| 집음', G.length, '| 놓음', D.length, '| 끝에', w.T.pose(k), w.T.at(k, w.own.time.read.now()).p.map((v) => Math.round(v * 100) / 100).join(','), '| 잠', w.own.bodies.read.of(k).asleep ? 1 : 0, '| 앞의 고름', L.slice(0, 8).map((l) => (l.t - t0) + '초 ' + l.why).join(' '));
}
