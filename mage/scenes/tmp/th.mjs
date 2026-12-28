import { yard } from './kit.mjs';
const [n,H,s]=process.argv.slice(2).map(Number);
const w=yard({ n: n||10, H: 14, who: { nature: { 성미: s||.2 } } }); globalThis.T={n:0,ms:0,k:{},log:1}; const t0=Date.now(); w.run((H||2)*3600); const m=w.mind(1); console.log('ms',Date.now()-t0,JSON.stringify(globalThis.T.k), JSON.stringify(m.tried), JSON.stringify(m.know));
