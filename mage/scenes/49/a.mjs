// 그릇 · 모양 · 밑 · 높이마다 몇 조각이 되나(0 은 안 깨짐)
import { drop, broke, all, Q } from './lib.mjs';
const H = [0.1, 0.2, 0.3, 0.5, 0.7, 1, 1.5, 2, 3, 5, 9];
for (const k of ['솥', '요강']) for (const [n, q] of Object.entries(Q)) for (const on of [undefined, '판돌']) console.log(`${k} ${n} ${on ?? '땅'}`, H.map((h) => { const w = drop(k, h, { q, on, top: on ? 0.3 : 0, sec: 4 }); return broke(w, k) ? all(w, k).length : 0; }).join(' '));
