import { yard } from './kit.mjs';
const [n,H,sec]=process.argv.slice(2).map(Number);
const w=yard({ n: n||10, H: H||.02, who: { nature: { 성미: .2 } } }); globalThis.DBG=1; w.run((sec||10)); console.log("belly", w.mind(1).self.belly, JSON.stringify(w.mind(1).know).slice(0,1500), JSON.stringify(w.mind(1).tried).slice(0,800));
