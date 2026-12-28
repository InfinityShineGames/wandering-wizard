import { make } from '../../engine/2-law/weather.js';
import { make as skyOf } from '../../engine/1-world/1-own/sky.js';
import { load } from '../../engine/0-land/load.js';
import * as air from '../../engine/0-kernel/air.js';
// 날씨 법칙을 진짜 차례대로 불러 한 해 온 비를 센다
export const weather0 = (n, days) => {
  const { truth } = load(n);
  let t = 0, S = null, mm = 0, wet = 0, most = 0, day = 0, big = 0;
  const A = truth.sky, h = () => (t % 86400) / 3600, sun = () => Math.max(0, Math.sin(((h() - 6) / 12) * 3.14159)),
    W = make({ time: { now: () => t, seed: () => 1 }, sky: { plan: () => S, rain: () => (S ? air.rainOf(S) : 0), sun, air: () => (S ? air.heatOf(S, A.air, sun()) : 17) } }, (L) => { for (const [f, v] of L) if (f === 'sky.turn') S = v; }, truth);
  for (; t < days * 86400; t += 1800) { W.run(); const R = air.rainOf(S); mm += R / 2; day += R / 2; if (R > 0) wet++; most = Math.max(most, R); if (t % 86400 === 84600) { big = Math.max(big, day); day = 0; } }
  return { '한 해 mm': Math.round((mm * 365) / days), '비 오는 몫%': Math.round((1000 * wet) / (days * 48)) / 10, '올 때 mm/시간': Math.round((10 * mm * 2) / Math.max(1, wet)) / 10, '가장 센 mm/시간': Math.round(most), '하루에 가장 많이 mm': Math.round(big) };
};
