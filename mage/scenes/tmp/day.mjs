import { yard } from './kit.mjs';
if (process.env.L) globalThis.T = { n: 0, k: {}, log: 1 };
const [n, min, temper] = process.argv.slice(2).map(Number);
const w=yard({ n: n||10, H: 14, who: { nature: { 성미: temper||.2 } } }); const t0=Date.now(); let last={},c={};
for(let i=0;i<(min||1440);i+=2){ w.run(120); const m=w.mind(1); const g=m.self.g; const k=m.self.pose; for(const q in g){ if((g[q]??0)<(last[q]??0)-3) c[q]=(c[q]??0)+1; } last={...g}; if(i%120===0) console.log(String(((i/60)+14)%24|0).padStart(3)+'시', ((Date.now()-t0)/1000).toFixed(1)+'s', k, Object.entries(g).map(([a,b])=>a+' '+Math.round(b)).join(' '), 'sick',m.self.sick?.toFixed?.(1)); if(Date.now()-t0>(+process.env.T||100)*1000)break; }
console.log('줄어든 횟수', JSON.stringify(c), (Date.now()-t0)/1000);
