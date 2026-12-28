// 검토 76. 세계 없이 식만. node scenes/76/kernel.mjs
import { props } from '../../engine/0-kernel/strain.js';
import { soak, fresh, depth, aches, dies } from '../../engine/0-kernel/sear.js';
import { feel, gist, place, same } from '../../engine/0-kernel/gist.js';
import { settle } from '../../engine/0-kernel/heat.js';
let s = 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647), sum = (L) => L.reduce((a, b) => a + b, 0);
// 1. 받치는 힘: 합 · 돌림 · 차례 · 이어짐
let nul = 0, badsum = 0, badturn = 0, badord = 0, jump = 0, nulls = [], worst = 0, jumps = [], big = 0; const N = 40000;
for (let i = 0; i < N; i++) {
  const l = 0.05 * 10 ** (2 * R()), n = 2 + Math.floor(R() * 5), S = Array.from({ length: n }, () => (R() * 2 - 1) * l); if (R() < 0.5) S.push(S[0] + (R() < 0.5 ? 1e-16 : 1e-7 * R())); S.push(-l * R(), l * R());
  const Q = Array.from({ length: Math.floor(R() * 4) }, () => [(R() * 2 - 1) * l, 10 ** (R() * 4 - 1)]), w = R() < 0.2 ? 0 : 10 ** (R() * 3 - 1), all = 2 * l * w + sum(Q.map((q) => q[1])), turn = sum(Q.map((q) => q[0] * q[1])), r = props(l, S, Q, w);
  if (!(all > 0)) continue; const lo = Math.min(...S), hi = Math.max(...S), c = turn / all, can = c > lo + 1e-6 * l && c < hi - 1e-6 * l;
  if (!r) { if (can) { nul++; if (nulls.length < 2) nulls.push({ l, S, Q, w, c }); } continue; }
  if (Math.abs(sum(r) / all - 1) > 1e-4) { badsum++; worst = Math.max(worst, Math.abs(sum(r) / all - 1)); }
  if (Math.abs(sum(r.map((v, j) => v * S[j])) - turn) > 1e-4 * all * l) badturn++; big = Math.max(big, Math.max(...r) / all);
  const P = S.map((x, j) => [x, j]).sort(() => R() - 0.5), r2 = props(l, P.map((x) => x[0]), Q, w); if (!r2 || P.some(([, j], q) => Math.abs(r2[q] - r[j]) > 1e-3 * all)) badord++;
  const r3 = props(l, S.map((x) => x + 1e-9 * l * (R() - 0.5)), Q, w); if (!r3 || r3.some((v, j) => Math.abs(v - r[j]) > 1e-2 * all)) { jump++; if (jumps.length < 2) jumps.push({ l, S, Q, w, r, r3 }); }
}
console.log(`받치는 힘 ${N}번: 받쳐지는데 답 없음 ${nul}, 합이 안 맞음 ${badsum}(가장 ${worst}), 돌림이 안 맞음 ${badturn}, 차례에 따라 다름 ${badord}, 1e-9 옮겨 1% 넘게 달라짐 ${jump}, 가장 큰 몫 ${big}`); for (const x of nulls) console.log('  없음', JSON.stringify(x)); for (const x of jumps) console.log('  뚝', JSON.stringify(x));
for (const h of [0.36, 0.36000000000000004]) console.log('74-1', h, props(h, [-0.36, 0, 0.36], [], 1.566 * 9.8 / 0.72));
// 2. 살: 한 번에 세든 나눠 세든, 온도와 때에 이어지나
const S = { T: 34, e: Math.sqrt(0.4 * 1000 * 3500), lead: 0.4 }, hit = (T, sec, o = {}) => ({ T, e: 0, h: 0, R: 0, press: 1, ...o }), run = (x, n, k) => { let q = fresh(S); for (let i = 0; i < n; i += k) q = soak(q, x, S, k); return q; };
for (const [T, e, h] of [[60, 1200, 0.02], [70, 1200, 0.02], [100, 7000, 0.01], [-30, 7000, 0.01]]) { const x = hit(T, 0, { e, h }); console.log(`닿은 것 ${T}도`, [1, 2, 5, 10, 60, 600].map((n) => `${n}초 ${depth(run(x, n, n), S).toFixed(3)}`).join(' · '), ' 1초씩 60번', depth(run(x, 60, 1), S).toFixed(3)); }
// 3. 느낌의 칸
console.log('느낌 칸', [0, 6.2, 6.3, 18.7, 18.8, 93.7, 93.8, 100].map((v) => [v, feel(v)]).join(' | '));
