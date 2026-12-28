// 센 바람 세 시간. 땅에 놓인 가벼운 것이 날리나. node scenes/장부/wind.mjs
import { scene } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook'),
  sky = { start: '바람', rain: { start: 0, stop: 0, fogAfter: 0, mm: [{ of: 1, from: 1, to: 1 }] }, fog: { from: 0, to: 0, start: 0, clears: 24, stop: 0 }, wind: { start: 0, stop: 0, strong: [{ of: 1, times: 2.5 }] }, spell: { days: 8, times: [1] }, air: { day: 22, night: 12, rain: -3 } };
for (const like of ['억새', '옷', '나물', '나뭇가지']) {
  const w = scene([{ kind: like, at: { p: [0, 0, 0] } }], { sky: '맑음', more: { kinds: K.kinds, truth: B.kinds, top: { sky } } }), kg = w.T.kg(w.T.all().find((o) => o.kind === like).k);
  w.run(3 * 3600);
  console.log(like, kg.toFixed(2) + 'kg', '바람', w.own.sky.read.wind() + 'm/s', '자리', JSON.stringify(w.show(like)));
}
