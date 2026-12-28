// 흩어 놓은 물건이 세계를 멈추는 가장 작은 장면. node scenes/44/crash.mjs <종류들> <수> <초>
import { L, place } from './lib.mjs';
const [, , what, N, sec] = process.argv, S = L.spots(0), k = what.split(','), r = (() => { let s = 7; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })();
const more = Array.from({ length: +N }, (_, i) => ({ kind: k[i % k.length], at: { p: [r() * 14 - 7, 0, r() * 14 - 7] } }));
let i = -1, w; try { w = place(S, { raw: 5, more }); for (i = 0; i < +(sec ?? 300); i++) w.run(1); console.log(what, N, '멀쩡'); } catch (e) { console.log(what, N, i + '초', e.message.slice(0, 60), e.stack.split('\n').slice(1, 6).map((s) => s.trim().split('/').slice(-2).join('/')).join(' < ')); }
