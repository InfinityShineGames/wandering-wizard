// 물건이 많을 때 한 번 고르는 데 드는 때. node many.mjs
import { yard } from '../51/kit.mjs';
for (const [n, kinds] of [[10, 0], [60, 0], [200, 0], [60, 1]]) {
  const more = kinds ? Array.from({ length: 40 }, (_, i) => ({ kind: ['돌', '나뭇가지', '옷', '재'][i % 4], n: 1, at: { p: [-6 + (i % 10) * 0.6, 0, -2 - Math.floor(i / 10) * 0.6] } })) : [];
  const w = yard({ H: 0.003, n, food: ['구운 마'], more, who: { body: { hunger: 60, cold: 40 } } }), t = performance.now(); w.run(600); const N = w.did(1).length; console.log('먹을 것', n, '딴것', more.length, '십 분 사는 데', Math.round(performance.now() - t), 'ms · 몸짓', N);
}
