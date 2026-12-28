import { L, spots, scat } from './lib.mjs';
const h = (t) => { let h = 0; for (const c of t.id) h = (h * 31 + c.charCodeAt(0)) % 1e9; return h; };
const out = (n, w) => { const t = L.tale(w); console.log(process.env.TAG, n, h(t), JSON.stringify(t.n), JSON.stringify(t.g), t.m + 'm'); };
out('eve', L.eve());
{ const w = scat(spots(11)); w.run(12 * 3600); out('scat11', w); }
