// 통이 선 사람의 몸 위에 놓인 것으로 적혀, 거기 누우려다 세계가 멈춘다(life.test.js 11번). node scenes/sight/bucket.mjs
import { scat, tale } from '../../engine/test/lives.js';
const w = scat({ x0: 4.036, z0: 2.352, side: 1, bed: [4.357, -4.374], pot: [-6.43, -3.115], cooked: [-3.811, -2.207], raw: [5.231, -5.772] });
let t = 0;
try {
  for (; t < 86400; t += 60) w.run(60);
  console.log('끝까지', JSON.stringify(tale(w).n));
} catch (e) {
  const o = w.T.of(+/"on":(\d+)/.exec(e.message)[1]);
  console.log(`${(t / 3600).toFixed(2)}시간에 멈춤:`, e.message.slice(0, 40), '| 누우려던 데', o.kind, JSON.stringify(o.at), '| 그것이 놓인 곳이 제 몸인가', o.at.on === w.k(1));
}
