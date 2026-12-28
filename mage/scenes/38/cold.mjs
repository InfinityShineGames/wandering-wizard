// 진짜 엔진에서 밤에 마른 몸이 추워지나. 추위 0, 맑은 밤, 홀로 한데
import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
for (const [name, cold, start, sky] of [['맑은 밤 한데 앉기 · 추위 30', 30, 23 * 3600, null], ['비 오는 밤 한데 · 추위 0', 0, 23 * 3600, '비']]) {
  const w = world([man(1, [1.6, 0, 1.6], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold } })], [], { 1: Array.from({ length: 80 }, () => rest(360)).map((x) => [x]) }, { look: 1, ground: ground(), more: wild(sky, { kinds: K.kinds, truth: B.kinds, top: { first: [], start } }) });
  const L = []; for (let i = 0; i < 6; i++) { w.run(3600); const n = w.log[1].findLast((q) => q.self); L.push(n?.self.g.cold.toFixed(1)); }
  console.log(name, '한 시간마다', L.join(' '));
}
