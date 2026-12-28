// 한 사람은 땅의 억새를 비비고, 곁의 사람은 땅을 치거나 허공을 민다
import { load } from '../../engine/0-land/load.js';
import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
const { known: K, truth: B } = load('brook');
for (const [n, on] of [['없음', undefined], ['땅', { p: [2.6, 0, 0] }], ['허공', { p: [2.6, 1, 0] }], ['나뭇가지(타서 없어질 것)', { p: [2.6, 0, 0], like: '나뭇가지' }]]) {
  try {
    const w = world([man(1, [-0.5, 0, 0], { dir: [1, 0], skill: { '끈 꼬기': 1 } }), man(2, [2, 0, 0], { dir: [1, 0] })], [{ kind: '억새', n: 1, at: { p: [0, 0, 0] } }, { kind: '나뭇가지', at: { p: [2.6, 0, 0] } }], { 1: [[{ act: { do: 'force', with: null, on: { p: [0, 0.05, 0], like: '억새' }, dir: [1, 0, 0], size: 1 }, for: 3000 }, rest(1e7)]], ...(on ? { 2: [[{ act: { do: 'force', with: null, on, dir: [0, -1, 0], size: 0.5 }, for: 3000 }, rest(1e7)]] } : {}) }, { ground: ground(), more: wild(null, { kinds: K.kinds, truth: B.kinds, top: { mats: B.mats, bare: B.bare, spoil: B.spoil, turns: B.turns, why: { ...B.why }, start: 36000, first: [{ s: { work: { rub: 30000 } } }, {}] } }) });
    w.run(20); const T = w.bench.own.things.read; console.log(n, '→', T.all().filter((o) => o.kind !== '사람').map((o) => o.kind + ' ' + o.n.toFixed(2)).join(), JSON.stringify(w.bench.own.bodies.read.all()[1].hands)?.slice(0, 120));
  } catch (e) { console.log(n, '!! ' + e.message.slice(0, 150), e.stack.split('\n')[1]); }
}
