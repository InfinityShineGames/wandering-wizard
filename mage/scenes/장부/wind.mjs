// 땅에 놓인 것이 몇 m/s 의 바람에 날리나. 받는 넓이와 무게에서만 갈려야 한다. node scenes/장부/wind.mjs
// 하늘의 바람은 10m 높이의 것이라 땅바닥 5cm 에서는 그 18%다. 22m/s 의 날에도 갠 옷과 묶은 단은 4m/s 를 받는다
import { scene } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook'),
  grass = (fill) => ({ ...K.kinds.억새, spread: undefined, fill }),
  ball = (fill, mat = '천') => ({ mat, fill, parts: [{ block: [0, 0.15, 0], h: [0.15, 0.15, 0.15] }] });
for (const [say, kind] of [['억새 한 단', K.kinds.억새], ['그 크기에 한 줌만 든 억새', grass(0.02)], ['그 반만 든 억새', grass(0.01)], ['그 무게와 크기의 나무', { ...grass((0.02 * 150) / 560), mat: '나무', parts: grass(1).parts.map((x) => ({ ...x, mat: '나무' })) }], ['갠 옷', K.kinds.옷], ['성글게 뭉친 천', ball(0.02)], ['나물', K.kinds.나물]]) {
  let at = null,
    kg = 0;
  for (const wind of [5, 9, 15, 22, 26, 32, 45]) {
    const w = scene([{ kind: '시료', at: { p: [0, 0, 0] } }], { sky: { wind }, more: { kinds: { ...K.kinds, 시료: kind }, truth: B.kinds } }),
      it = () => w.T.all().find((o) => o.kind === '시료');
    kg = w.T.kg(it().k);
    w.run(600);
    const p = it() && w.T.at(it().k, w.bench.own.time.read.now()).p;
    if (p && Math.sqrt(p[0] * p[0] + p[2] * p[2]) < 0.05) continue;
    at = wind;
    break;
  }
  console.log(say, kg.toFixed(3) + 'kg', at ? `${at}m/s 에 밀려 간다` : '45m/s 에도 그대로');
}
