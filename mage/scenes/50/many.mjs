// 물건이 많을 때 두 시간을 사는 데 드는 시간
import { yard, g } from '../45/kit.mjs';
const n = +process.argv[2], H = 2, t0 = Date.now(), w = yard({ n: n / 2, H: 0, who: { nature: { 성미: +(process.argv[3] ?? 0.5) }, body: { hunger: 40 } } }), t1 = Date.now(); w.run(H * 3600);
console.log('먹을 것', n, '개', H + 'h', ((Date.now() - t1) / 1000).toFixed(1) + 's', JSON.stringify(g(w)));
