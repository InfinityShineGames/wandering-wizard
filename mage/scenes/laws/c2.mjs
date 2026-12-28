// 카드 2: 탓이 어디까지 가나. 돌 곁 · 입은 것 · 늦게 오는 앓음
import { yard, ate, body, know, show, sum, eve } from './lib.mjs';
{ const w = yard({ food: ['구운 마'], n: 6, H: 6, more: [{ kind: '돌', at: { p: [-1.2, 0, 4.4] } }, { kind: '돌', at: { p: [4.3, 0, 0] } }] }); show('돌 곁에서 먹고 마심', body(w), know(w, 1, /돌/)); }
for (const hr of [1, 5, 8]) { const w = yard({ food: ['구운 마'], n: 1, H: 0.5, body: {} }); w.run((hr - 0.5) * 3600); w.bench.sub.submit([['bodies.ail', w.k(1), 40]], 0); w.run(3700); const K = know(w); show('먹고', hr, '시간 뒤에 앓음 →', Object.fromEntries(Object.entries(K).filter(([, e]) => e.sick).map(([k, e]) => [k, e.sick]))); }
{ const w = yard({ food: ['구운 마'], n: 4, H: 5, h: 20, who: { clad: [{ kind: '옷' }], body: { cold: 60 } } }); show('옷 입고 추위가 풀림', body(w).cold, Object.fromEntries(Object.entries(know(w)).filter(([, e]) => e.cold).map(([k, e]) => [k, e.cold]))); }
