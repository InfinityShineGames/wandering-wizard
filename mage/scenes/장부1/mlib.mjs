export * from './lib.mjs';
import { laid, tale, scat, spots } from '../../engine/test/lives.js';
export { laid, tale, scat, spots };
export { yard, line, g, know, RAW, K, B, L } from '../../scenes/48/kit.mjs';
export const nm = (d) => (d.do === 'join' ? d.how : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : '') + (d.no ? '!' : '');
export const cnt = (D) => { const c = {}; for (const d of D) c[nm(d)] = (c[nm(d)] ?? 0) + 1; return JSON.stringify(c); };
export const G = (w, k = 1) => JSON.stringify(Object.fromEntries(Object.entries(w.mind(k).self.g).map(([a, b]) => [a, Math.round(b)]))) + ' 앓음 ' + Math.round(w.mind(k).self.sick ?? 0);
