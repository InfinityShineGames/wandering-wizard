// 4m 서까래(34kg)와 들보(101kg)를 누운 이 · 선 이 위로 떨어뜨린다. 사람이 막대의 어디 밑에 있나(x)만 바꾼다
import { world, man, rest, pose } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const tot = (b) => JSON.stringify(Object.fromEntries(Object.entries(b.wounds).map(([k, v]) => [k, +v.toFixed(0)]))) + (b.alive ? '' : '숨짐');
for (const kind of ['서까래', '들보']) for (const lie of [0, 1]) {
  const R = [];
  for (const x of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8, 1, 1.3, 1.6, 1.9]) {
    const w = world([man(1, [0, 0, 0])], [{ kind, at: { p: [0, 0, 5] } }], { 1: [[...(lie ? [pose('lie', [0, 0, 0], [0, 1])] : []), rest(1000)]] }, { more });
    w.run(4); const o = w.T.all().find((q) => q.kind === kind);
    w.bench.sub.submit([['things.move', o.k, 1, o.at, { p: [x, lie ? 1.5 : 2.7, lie ? 0.3 : 0] }]]);
    w.run(6); R.push(x + tot(w.own.bodies.read.of(w.k(1))) + '@' + w.T.at(o.k, w.own.time.read.now()).p[1].toFixed(2));
  }
  console.log(kind, lie ? '누움' : '섬', R.join(' '));
}
