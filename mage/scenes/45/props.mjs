// 물성만 바꾼 짝. 앎은 그대로다. node scenes/45/props.mjs
import { yard, line, g, tale, B } from './kit.mjs';
const big = (K, k, s) => (K[k].parts = K[k].parts.map((p) => ({ ...p, ...(p.block ? { block: p.block.map((v) => v * s), h: p.h.map((v) => v * s) } : {}), ...(p.rod ? { rod: p.rod.map((q) => q.map((v) => v * s)), r: p.r * s } : {}) })));
const DRY = '맑음';
const P = {
  '원본': {},
  '몸무게 63 → 110kg': { who: { kg: 110 } },
  '힘 12 → 3': { who: { strong: 3 } },
  '나이 30 → 78': { who: { age: 78 } },
  '키 1.7 → 1.1, 25kg, 8살': { who: { tall: 1.1, kg: 25, age: 8, strong: 3 } },
  '양동이가 열 배 무겁다(널이 쇠처럼)': { kinds: (K) => { K['양동이'].mat = '돌'; } },
  '구운 마가 반만 하다(길이 0.6배)': { kinds: (K) => big(K, '구운 마', 0.6) },
  '구운 마가 1.5배 길다': { kinds: (K) => big(K, '구운 마', 1.5) },
  '침대가 길이 0.4배(80cm)': { kinds: (K) => big(K, '침대', 0.4) },
  '침대가 천이다(무르다)': { kinds: (K) => (K['침대'].mat = '천') },
  '침대가 돌이다': { kinds: (K) => (K['침대'].mat = '돌') },
  '물이 1m 더 멀다': { x: 6 },
  '성미 0.5 → 0.9': { who: { nature: { 성미: 0.9 } } },
  '부지런 0.5 → 0.1': { who: { nature: { 부지런: 0.1 } } },
  '겁 0.5 → 1': { who: { nature: { 겁: 1 } } },
};
let base; const t0 = Date.now();
for (const [k, o] of Object.entries(P)) { try { const w = yard({ ...o, H: 16, n: 8 }), t = tale(w); base ??= t.id; console.log(`${k} | ${t.id === base ? '똑같음' : '달라짐'} | ${t.m}m | ${JSON.stringify(line(w))} | ${JSON.stringify(g(w))}`); } catch (e) { console.log(k, '| 멈춤', e.message.slice(0, 200)); } }
console.log(Date.now() - t0, 'ms');
