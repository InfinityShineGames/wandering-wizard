// 벽에 붙은 이를 벽 쪽으로 다섯 번 걷게 한다. 옮긴 거리와 마음이 센 막힘. 반대쪽으로는 간다. node scenes/L11/wall.mjs
import { live, door } from '../../engine/test/live.js';
import { man } from '../../engine/test/kit.js';
for (const [n, d] of [['벽 쪽', 1.5], ['반대쪽', -1.5]]) {
  const m = man(1, [2, 0, 0.7]), w = live([m], door(1, 0), { force: { [m.key]: Array.from({ length: 5 }, () => [{ act: { do: 'go', path: [[2, 0, 0.7 + d]], pace: 0.3 } }]) } });
  const T = w.own.things.read, z = () => T.at(w.k(1), w.own.time.read.now()).p[2], a = z(); w.run(6);
  console.log(n, '간 거리', (z() - a).toFixed(2), '막힌 수', w.mind(1).jams.map((j) => j.n).join() || 0, JSON.stringify(w.did(1).slice(0, 6).map((x) => [x.do, x.sec, x.moved])));
}
process.exit();
