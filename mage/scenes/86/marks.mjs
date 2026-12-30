// 검토 86 · 지운 표시를 도로 붙여도 같은 여섯 시간을 사나(D16-1 · D16-2). 짝: 천의 두께를 바꾸면 다르다. node scenes/86/marks.mjs
import { apart, lived, place } from '../../engine/test/namesake.js';
const put = (f) => { const L = structuredClone(place()); for (const T of [L.known.kinds, L.truth.kinds, L.truth.mats]) for (const k in T) T[k] = f(T[k]); return L; };
console.log('모두에 soft · opens · drapes · leaky를 붙임:', apart(lived(put((o) => ({ ...o, soft: 1, opens: 1, drapes: 1, leaky: 1 })))).slice(0, 300));
console.log('짝, 천의 ply 네 곱절:', apart(lived(put((o) => (o.ply ? { ...o, ply: 4 * o.ply } : o)))).slice(0, 200));
