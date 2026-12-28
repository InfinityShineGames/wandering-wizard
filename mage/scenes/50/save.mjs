// 저장해 이은 것이 줄곧 산 것과 같은가. node save.mjs <씨> <몇 시간 뒤 저장> <그 뒤 몇 시간>
import { spots, scat } from '../../engine/test/lives.js';
const [k, H, N] = process.argv.slice(2).map(Number), S = spots(k), a = scat(S), all = (w) => JSON.stringify(w.save());
a.run(H * 3600); const s = JSON.parse(all(a)), c = scat(S, { saved: s });
const dif = (x, y, p = '') => { if (JSON.stringify(x) === JSON.stringify(y)) return []; if (typeof x !== 'object' || typeof y !== 'object' || !x || !y) return [`${p}: ${JSON.stringify(x)?.slice(0, 60)} / ${JSON.stringify(y)?.slice(0, 60)}`]; return [...new Set([...Object.keys(x), ...Object.keys(y)])].flatMap((q) => dif(x[q], y[q], p + '.' + q)); };
console.log('곧바로', JSON.stringify(dif(a.save(), c.save()).slice(0, 5)));
for (let t = 0; t < N * 6; t++) { a.run(600); c.run(600); const D = dif(a.save(), c.save()); if (D.length) { console.log((t + 1) * 10 + '분 뒤 다름', D.length, JSON.stringify(D.slice(0, 8)), a.mind(1).doing?.what, JSON.stringify(a.mind(1).doing?.key), c.mind(1).doing?.what, JSON.stringify(c.mind(1).doing?.key)); break; } if (t === N * 6 - 1) console.log('끝까지 같음'); }
