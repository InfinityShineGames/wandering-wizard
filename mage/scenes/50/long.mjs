// 사흘. 사람 수와 성미. 시간마다 같은 몸짓을 센다. node long.mjs <시간> <성미…>
import { yard, line, g } from '../45/kit.mjs';
const H = +process.argv[2], N = process.argv.slice(3).map(Number), t0 = Date.now();
const w = yard({ H: 0, who: N.map((성미) => ({ nature: { 성미 } })), n: +(process.env.N ?? 30), food: process.env.FOOD === '0' ? [] : undefined, x: +(process.env.X ?? 5) });
let was = N.map(() => 0);
for (let h = 6; h <= H; h += 6) { w.run(6 * 3600); N.forEach((_, i) => { const L = line(w, i + 1), P = L.part ?? 0; if (h % 12 === 0) console.log(h + 'h', i + 1, '볼일', P, 's', JSON.stringify(w.mind(i + 1).know['s part'] ?? {}), JSON.stringify(g(w, i + 1)), '앓음', Math.round(w.mind(i + 1).self.sick ?? 0), JSON.stringify(Object.fromEntries(Object.entries(L).filter(([, v]) => v >= 12))), ((Date.now() - t0) / 1000).toFixed(0) + 's'); }); if (Date.now() - t0 > 90000) { console.log('90초 넘음'); break; } }
