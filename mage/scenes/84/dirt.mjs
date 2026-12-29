// 검토 84 · 때의 법칙과 처음 기억이 맞나. node scenes/84/dirt.mjs
import { yard, one, live } from '../../engine/test/yard.js';
const P = (L) => ({ plans: { 1: [[...L, { act: { do: 'rest' }, for: 99999 }]] } });
const dirt = (w) => w.bench.from.smears.felt(w.k(1));
const water = []; for (let x = 2.25; x < 5; x += 0.5) for (let z = -2.75; z < 3; z += 0.5) water.push([x, z, 100]);
const run = (o, L, sec) => { const w = live(yard('brook', { people: [one(1, [0, 0, 0], { dir: [1, 0], body: { dirt: o.d ?? 0 } })], air: { day: o.T ?? 20, night: o.T ?? 20 }, ...(o.water ? { water } : {}), sky: o.sky }), P(L)); const a = dirt(w); w.run(sec); return `${a.toFixed(1)} → ${dirt(w).toFixed(1)}`; };
const walk = Array.from({ length: 700 }, (_, i) => ({ act: { do: 'go', path: [[i % 2 ? 1.5 : -6, 0, 0]], pace: 0.3 } }));
console.log('한 시간 섬, 20도', run({}, [], 3600), '| 한 시간 섬, 35도', run({ T: 35 }, [], 3600));
console.log('한 시간 걸음, 20도', run({}, walk, 3600), '| 걸음, 비', run({ sky: '비' }, walk, 3600));
console.log('한 시간 누움, 20도', run({}, [{ act: { do: 'pose', pose: 'lie', dir: [1, 0] } }], 3600));
console.log('때 40인 이가 물에 10분 ↔ 뭍에 10분', run({ d: 40, water: 1 }, [{ act: { do: 'go', path: [[3.5, -1, 0]], pace: 0.3 } }], 600), '|', run({ d: 40 }, [], 600));
