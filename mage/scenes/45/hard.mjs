// 굳기가 있나, 단위에 따라 덕이 갈리나. node scenes/45/hard.mjs
import { credit } from '../../engine/2-mind/credit.js';
const q = 0.4, both = [['먹기', 1, 1], ['서기', 5 / 60, 0.15]];
const go = (K, L, was, now) => { for (const [k, g, v] of credit(L.map(([key, x, s]) => ({ key, x, s, b: K[key] })), { sore: was }, { sore: now }, q)) K[k] = { ...K[k], [g]: v }; };
for (const n of [3, 10, 30, 300]) { const K = {}; for (let i = 0; i < n; i++) go(K, both, 60, 55); const a = K.먹기.sore; go(K, [['먹기', 1, 1]], 60, 60); console.log(`${n}번 맞은 믿음 ${a.toFixed(2)} → 한 번 어긋난 뒤 ${K.먹기.sore.toFixed(2)} (남은 몫 ${(K.먹기.sore / a).toFixed(2)})`); }
{ const K = { 먹기: { sore: -27 } }; go(K, [['먹기', 1, 1]], 60, 60); console.log('평생 알던 것(처음 기억) -27 → 한 번 어긋난 뒤', K.먹기.sore.toFixed(1)); }
for (const [u, x] of [['개로 센 먹기 1', 1], ['kg으로 센 먹기 0.45', 0.45], ['한 입씩 센 먹기 10', 10]]) { const K = {}; go(K, [['먹기', x, 1], ['서기', 0.5, 0.15]], 60, 50); console.log(`${u}: 먹은 덕 ${(K.먹기.sore * x).toFixed(2)} 선 덕 ${(K.서기.sore * 0.5).toFixed(2)}`); }
for (const s of [0.15, 1]) { const K = {}; for (let i = 0; i < 30; i++) go(K, [['먹기', 1, 1], ['서기', 0.5, s]], 60, 50); console.log(`자세의 두드러진 만큼 ${s}: 서른 번 뒤 먹기 ${K.먹기.sore.toFixed(1)} 서기 ${K.서기.sore.toFixed(1)}`); }
