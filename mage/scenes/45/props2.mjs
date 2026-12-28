// 물성만 바꾼 짝(흩뜨린 마당의 작은 판, life.test 의 day). node scenes/45/props2.mjs
import { day, eve, tale, kindsOf } from '../../engine/test/lives.js';
const big = (k, s, x = {}) => { const K = structuredClone(kindsOf(k)); return { ...K, ...x, parts: K.parts.map((p) => ({ ...p, ...(p.block ? { block: p.block.map((v) => v * s), h: p.h.map((v) => v * s) } : {}), ...(p.rod ? { rod: p.rod.map((q) => q.map((v) => v * s)), r: p.r * s } : {}) })) }; };
const P = {
  '원본': [day, { H: 8 }],
  '침대 길이 0.4배(80cm)': [day, { H: 8, own: { 침대: big('침대', 0.4) } }],
  '침대가 천(무르다)': [day, { H: 8, own: { 침대: big('침대', 1, { mat: '천' }) } }],
  '물이 0.5m 더 멀다': [day, { H: 8, x: 6 }],
  '저녁 원본': [eve, { H: 2 }],
  '저녁, 불붙은 가지가 굵기 2배': [eve, { H: 2, own: { 나뭇가지: big('나뭇가지', 2) } }],
  '저녁, 추위 45 → 0': [eve, { H: 2, cold: 0 }],
};
let base;
for (const [k, [f, o]] of Object.entries(P)) { try { const t = tale(f(() => {}, o)); if (k.endsWith('원본')) base = t.id; console.log(`${k} | ${t.id === base ? '똑같음' : '달라짐'} | ${t.m}m | ${JSON.stringify(t.n)} | ${JSON.stringify(t.g)} 다친 데 ${t.wounds}`); } catch (e) { console.log(k, '| 멈춤', e.message.slice(0, 200)); } }
