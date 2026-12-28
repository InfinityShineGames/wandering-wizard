import { area, press } from './value.mjs';
import { readFileSync } from 'node:fs';
const SIP = 34, V = 1.35, f = (x) => Math.round(x * 10) / 10, H = 900;
const drink = (g) => ({ ...g, thirst: Math.max(0, g.thirst - Math.min(1.2, g.thirst / SIP) * SIP) });
const trip = (d, then) => [{ act: 'walk', min: (d * 1.25) / V / 60 }, { act: 'stand', min: 0.4, then }, { act: 'walk', min: (d * 1.25) / V / 60 }];
const M = { hunger: 10, thirst: 3, tired: 10, sleepy: 17, cold: 0 };
console.log('## H 앞날을 보는 때(τ, 분)마다, 목마름 3인 사람이 50m 를 지금 가나(앞날의 나는 아무것도 안 함)');
console.log('  ', [10, 20, 30, 60, 120, 480, 1e9].map((T) => { const w = (t) => Math.exp(-t / T); return `${T}:${f(area(M, [], H, { w }).A - area(M, trip(50, drink), H, { w }).A)}`; }).join(' '));
console.log('## I 앞날의 내가 목마름 X 에 마시러 간다고 칠 때 하루 넓이가 가장 작은 X (모든 값을 견줌)');
for (const d of [3, 50, 500]) for (const T of [120, 1e9]) { const w = (t) => Math.exp(-t / T); let b = null; const L = []; for (let X = 2; X <= 60; X += 2) { const A = area(M, [], H, { w, policy: (g) => (g.thirst >= X ? trip(d, drink) : null) }).A; L.push([X, A]); if (!b || A < b[1]) b = [X, A]; } console.log(`  ${d}m τ=${T}: X=${b[0]} 넓이 ${f(b[1])} · X=30 이면 ${f(L.find((q) => q[0] === 30)[1])} · X=2 이면 ${f(L[0][1])}`); }
console.log('## J 믿는 만큼이 거리를 이기나. 목마름 40. 가까운 새 샘(겪은 수 n) 과 먼 개울(99번)');
{ const g = { ...M, thirst: 40 }, no = area(g, [], H).A, val = (d, y, n = 0) => { const gain = no - area(g, trip(0, drink), H).A, cost = area(g, trip(d, (x) => x), H).A - no; return ((y + 1) / (y + n + 2)) * gain - cost; };
  for (const y of [1, 3, 9, 30]) { let far = 0; for (let d = 10; d < 40000; d += 10) if (val(d, 99) > val(10, y)) far = d; else break; console.log(`  10m 샘 ${y}번 겪음(믿는 ${f((y + 1) / (y + 2) * 100)}%) 값 ${f(val(10, y))} → 99번 겪은 개울이 ${far}m 까지 이긴다`); } }
console.log('## K 5-4 의 자르기. 진짜 물건 353개의 자리에서, 다음에 집을 것을 이어 붙인 차례의 수');
{ const K = JSON.parse(readFileSync(new URL('../../engine/0-land/brook/known.json', import.meta.url))), P = K.first.filter((o) => o.at.p).map((o) => [o.at.p[0], o.at.p[2], o.kind]);
  const per = 13.4 / 125; /* 걷는 1m(실제 1.25배 길)의 넓이 */
  const count = (R, lim, cap = 3e6) => { const S = P.filter((_, i) => i % Math.ceil(P.length / R) === 0); let n = 0; const D = []; const go = (x, z, c, d) => { for (const s of S) { const e = c + Math.hypot(s[0] - x, s[1] - z) * 1.25 * per; if (e > lim) continue; n++; D[d] = (D[d] ?? 0) + 1; if (n > cap) return; go(s[0], s[1], e, d + 1); if (n > cap) return; } }; go(P[0][0], P[0][1], 0, 1); return [n > cap ? '3백만 넘음' : n, '깊이', D.length - 1]; };
  // 너비로 센 것: 깊이마다 남는 차례의 수(자리가 같아도 다른 차례)
  const wide = (R, lim) => { const S = P.filter((_, i) => i % Math.ceil(P.length / R) === 0); let L = [[P[0][0], P[0][1], 0]]; const out = []; for (let d = 1; d <= 5 && L.length < 2e6; d++) { const N = []; for (const [x, z, c] of L) for (const s of S) { const e = c + Math.hypot(s[0] - x, s[1] - z) * 1.25 * per; if (e <= lim) N.push([s[0], s[1], e]); if (N.length > 3e6) break; } out.push(N.length > 3e6 ? '3백만+' : N.length); if (N.length > 3e6) break; L = N; } return out.join(' '); };
  for (const R of [10, 30]) for (const [n, lim] of [['글대로: 가장 좋은 값 39,000까지', 39000], ['위쪽 끝으로: 가장 좋은 것보다 5 더 드는 데까지', 6.3], ['2 더 드는 데까지', 3.3]]) console.log(`  맞는 물건 ${R}개, ${n}: 깊이 1~5 → ${wide(R, lim)}`); }
console.log('## L 견디는 만큼의 몫: 하루 저절로 두었을 때 필요마다 넓이');
{ let g = { ...M, thirst: 40 }, S = {}; const { step } = await import('./value.mjs'); for (let i = 0; i < 900; i++) { g = step(g, 'sit'); for (const k of ['hunger', 'thirst', 'tired', 'cold']) S[k] = (S[k] ?? 0) + press(g[k]); S.sleepy = (S.sleepy ?? 0) + press((g.sleepy * 45) / 67); } console.log('  ', Object.entries(S).map(([k, v]) => k + ' ' + f(v)).join(' · ')); }
