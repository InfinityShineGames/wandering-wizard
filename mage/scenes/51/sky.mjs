// 비가 오면서 바람이 세게 부는 때가 있나. 네 땅의 하늘을 200일씩 굴린다
import { make } from '../../engine/2-law/weather.js';
import { load } from '../../engine/0-land/load.js';
for (const land of ['brook', 'hill', 'river', 'sky']) {
  const truth = load(land).truth; let S = null, t = 0, c = {};
  const law = make({ time: { now: () => t, seed: () => 7 }, sky: { plan: () => S?.next, rain: () => S?.rain ?? 0, fog: () => S?.fog ?? 0 } }, (L) => { for (const [f, x] of L) if (f === 'sky.turn') S = x; }, truth);
  let top = 0, dry = 0;
  for (; t < 200 * 86400; t += 1800) { law.run(); if (!S) continue; const k = S.next.is; c[k] = (c[k] ?? 0) + 1; if (S.rain > 0) top = Math.max(top, S.wind); else dry = Math.max(dry, S.wind); }
  console.log(land, truth.sky ? '' : '하늘 없음', c, '비 올 때 가장 센 바람', top, '안 올 때', dry.toFixed(1));
}
