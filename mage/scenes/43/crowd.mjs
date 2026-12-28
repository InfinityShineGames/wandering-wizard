// 누울 데 스물넷에서 자르기: 가까운 데에 쓸데없는 것을 늘어놓으면 불 곁이 밀려나나
import { L } from './lib.mjs';
const at = (k, n, x0) => Array.from({ length: n }, (_, i) => ({ kind: k, at: { p: [x0 + (i % 4) * 0.7, 0, 0.9 + Math.floor(i / 4) * 0.7] } }));
for (const [k, n] of [['돌', 0], ['돌', 12], ['옷', 4], ['침대', 6], ['침대', 12], ['나뭇가지', 0]]) { const more = k === '침대' ? Array.from({ length: n }, (_, i) => ({ kind: k, at: { p: [-1.5 - Math.floor(i / 4) * 2.2, 0, -5 + (i % 4) * 1.3 + 1] } })) : at(k, n, -1.8); try { const t = L.tale(L.eve(() => {}, { more })); console.log(k, n, JSON.stringify(t.n), JSON.stringify(t.g), t.first); } catch (e) { console.log(k, n, String(e).slice(0, 200)); } }
