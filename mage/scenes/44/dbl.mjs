// 앞날의 표에 같은 나뭇가지가 두 번 드나: 타는 것 둘 사이에 놓은 나뭇가지
process.env.ENG = new URL('./eng', import.meta.url).pathname;
const { L } = await import('./lib.mjs');
const f = (x) => JSON.stringify(x, (k, v) => (typeof v === 'number' ? (Number.isFinite(v) ? +v.toFixed(1) : String(v)) : v));
const chill = (l) => l.body.forEach((r) => r.pose && r.sky === '밤' && (r.l.find((x) => x.what === 'cold').rate = 6));
const w = L.eve(chill, { bed: [-0.3, 0, -1.5], H: 0.0003 }); let T = null;
globalThis.LOG = (n, x) => n === 'world' && (T = x);
let worst = 0;
for (let i = 0; i < 2000; i += 20) { w.run(20); if (!T) continue; const n = {}; for (const t of T) if (t[6]) (n[f(t[2])] ??= []).push(t); for (const k in n) if (n[k].length > 1) { const [a, b] = n[k]; const both = Math.min(a[5], b[5]) - Math.max(a[4], b[4]); if (both > worst) { worst = both; console.log('t', i, '한 나뭇가지', k, '줄', f(n[k]), '겹치는 분', both.toFixed(0)); } } T = null; }
console.log('가장 오래 겹친 분', worst);
