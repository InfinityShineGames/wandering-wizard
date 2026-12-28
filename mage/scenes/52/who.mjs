// 두 사람의 번호만 바꾼다. 한 일이 같아야 한다. node who.mjs
import { yard, g } from '../51/kit.mjs';
const A = { p: [0, 0, 1], at: { bed: 0 }, nature: { 성미: 0.3 }, body: { hunger: 40, cold: 20 } }, B = { p: [0, 0, -1.5], at: { bed: 1 }, nature: { 성미: 0.8 }, body: { hunger: 60, tired: 40 } };
const seq = (w, k) => w.did(k).map((d) => [d.act.do, d.act.how, d.act.what?.like, d.act.pose, +(d.n ?? 0).toFixed(3), d.sec].join(' '));
const a = yard({ H: 3, n: 10, who: [A, B] }), b = yard({ H: 3, n: 10, who: [B, A] });
for (const [x, y, n] of [[seq(a, 1), seq(b, 2), '가'], [seq(a, 2), seq(b, 1), '나']]) { const i = x.findIndex((v, i) => v !== y[i]); console.log(n, x.length, y.length, i < 0 && x.length === y.length ? '똑같음' : `${i}번째부터 다름: ${x[i]} / ${y[i]}`); }
