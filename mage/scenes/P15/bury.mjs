// 40-3-5바: 붉은 숯을 무엇으로 얼마나 덮나. 땔감 × 덮개 × 두께마다 산 시간(시), 두 시간 뒤의 세기 · 온도 · 공기 몫 · 잃는 몫
// node scenes/P15/bury.mjs [덮개] [땔감] [끝 시간]
import { scene } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K } = load('brook'), r = (v, n = 3) => (typeof v === 'number' ? +v.toPrecision(n) : v);
const kinds = { 나뭇가지: K.kinds.나뭇가지, 장작: { mat: '굵은나무', parts: [{ block: [0, 0.06, 0], h: [0.2, 0.06, 0.06] }] }, 숯: { mat: '숯', flows: 1, fill: 0.5 }, 재: K.kinds.재, 흙: K.kinds.흙, 모래: { mat: '모래', flows: 1, fill: 0.6 } };
const mats = { 모래: { sip: 0.2, wick: 0.02, dens: 2650, hard: 2000, earth: 1, c: 800, lead: 0.3, grain: 0.0005, of: { 광물: 1 } } };
const fuels = { 가지: ['나뭇가지', 1, 0.877], 장작: ['장작', 1, 0.877], '숯 가루': ['숯', 0.5, 0] }, covs = { 재: ['재', 0], 흙: ['흙', 0], 모래: ['모래', 0], '젖은 재': ['재', 1] };
const run = (F, C, d, hours) => {
  const [kind, n, burnt] = fuels[F], [ck, wet] = covs[C];
  const w = scene([{ kind, n, at: { p: [0, 0, 0] } }], { more: { kinds, mats, top: { first: [{ s: { burnt, heat: 600 } }] } } }), T = w.own.things.read, k = T.all()[0].k;
  w.own.fire.do.light({ k, t: w.own.time.read.now(), W: 300 }); w.run(120);
  let g = null;
  if (d) { const B = T.boxes(k, w.own.time.read.now())[0], top = B.c[1] + B.e[1], S = 4 * (B.h[0] * B.h[2] + B.h[1] * (B.h[0] + B.h[2])), kg = d * S * { 재: 1600 * (K.kinds.재.fill ?? 1), 흙: 1600 * (K.kinds.흙.fill ?? 1), 모래: 2650 * 0.6 }[ck];
    g = kg; w.own.things.do.gain({ kind: ck, n: kg, s: wet ? { wet } : {} }, { p: [0, top, 0] }, 999); }
  let mid = '', ht = 0;
  for (let i = 1; i <= hours * 12; i++) { w.run(300); const f = w.fires()[0]; if (!f || !T.of(k)) return `${r(i / 12, 3)}시 끝${T.of(k) ? '(꺼짐 탄 몫 ' + r(T.of(k).s.burnt ?? 0) + ')' : '(다 탐)'} ${mid} 덮개 ${r(g ?? 0)}kg`;
    if (i === 24) { const s = w.bench.from.burn.strength(f); mid = `[2시: ${r(s.W)}W ${r(s.T)}도 공기 ${r(s.s)} 샘 ${r(s.l)}]`; } }
  return `${hours}시 넘게 삶(탄 몫 ${r(T.of(k).s.burnt)}) ${mid} 덮개 ${r(g ?? 0)}kg`;
};
const [, , a, b, h = 24] = process.argv;
for (const F of b && b !== '-' ? [b] : Object.keys(fuels)) for (const C of a && a !== '-' ? [a] : Object.keys(covs)) for (const d of C === '재' ? [0, 0.01, 0.03, 0.1, 0.3] : [0.01, 0.03, 0.1]) { try { console.log(F, C, d * 100 + 'cm', run(F, C, d, +h)); } catch (e) { console.log(F, C, d, '멈춤', e.stack.slice(0, 300)); } }
