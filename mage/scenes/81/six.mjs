// care.mjs 의 불열숨진 · 불열을 불의 자리를 조금씩 흔들어 여섯 번씩. node scenes/81/six.mjs
import { care } from '../82/sweep.mjs';
for (const o of [{ n: 10, dead: 1 }, { n: 10 }, { n: 1, dead: 1 }]) { const L = Array.from({ length: 6 }, (_, s) => care({ ...o, s, sec: 240 })), a = (k) => (L.reduce((x, q) => x + q[k], 0) / 6).toFixed(1); console.log(JSON.stringify(o), '나', a('me'), L.map((q) => q.me).join(), '| 그이', a('him'), L.map((q) => q.him).join(), '| 쥠', a('grips')); }
