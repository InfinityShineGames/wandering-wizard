// 짝: 물이 없는 땅 · 먹을 것이 없는 땅 · 다친 사람 · 옷 두께 · 비. node cook.mjs <이름>
import { yard, line, g, K } from '../45/kit.mjs';
const S = { dry: { x: 60 }, none: { food: [] }, plain: {}, hurt: { who: { wounds: { body: 40 } } }, rain: { sky: { rain: 1 } } };
const n = process.argv[2], H = +(process.argv[3] ?? 10), t0 = Date.now();
const w = yard({ n: 6, ...S[n], H });
const D = w.did(1); console.log(n, H + 'h', JSON.stringify(line(w)), JSON.stringify(g(w)), '앓음', Math.round(w.mind(1).self.sick ?? 0), JSON.stringify(w.mind(1).self.wounds), '걸음', Math.round(D.reduce((s, d) => s + (d.moved ?? 0), 0)), ((Date.now() - t0) / 1000).toFixed(0) + 's');
