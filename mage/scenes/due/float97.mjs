// 공기-2: 떠서 버티는 몸은 쉬는 몸이 아니다. 깊은 못에 뜬 이가 분마다 얼마나 지치나, 힘이 다하면 어떻게 되나. 짝: 뭍에 누운 이는 앞과 똑같이 풀린다
//   node scenes/due/float97.mjs [지친 만큼 97.9] [못의 깊이 cm 250, 0이면 뭍] [자세 없음|lie|sit] [붙든 초 150]
import { town, rest, pose } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
const pit = (x, z) => x > 0 && x < 6 && Math.abs(z) < 5,
  [tired = 97.9, d = 250, how = '', hold = 150] = process.argv.slice(2).map((v, i) => (i === 2 ? v : +v)),
  w = town([{ home: 0, at: { p: [3, d ? -0.5 : 0, 0], dir: [0, 1] }, body: { hunger: 20, thirst: 20, tired } }], [], { homes: [[-6, -6]], ground: ground((x, z) => (pit(x, z) ? -d : 0), (x, z) => (pit(x, z) ? Math.max(0, d - 15) : 0)), more: wild('맑음'), force: { 0: [[...(how ? [pose(how)] : []), rest(hold)]] } });
let last = '';
for (let i = 10; i <= 400; i += 10) {
  w.run(10);
  const b = w.own.bodies.read.of(w.k(0)),
    s = `${w.T.pose(w.k(0))} 몸 ${b.told.deep ?? '-'} ${b.alive ? '' : '숨짐'}`;
  if (s !== last || i % 60 === 0) console.log(i + '초', s, '지침', b.g.tired.toFixed(3), '자리', w.at(0).map((v) => v.toFixed(2)).join());
  last = s;
}
