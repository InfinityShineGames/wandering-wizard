export * from '../../engine/test/kit.js';
export { scene, ground, wild } from '../../engine/test/kit4.js';
export { load } from '../../engine/0-land/load.js';
export const r = (v, n = 3) => (typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v);
export const safe = (f) => { try { return f(); } catch (e) { return '멈춤(' + String(e.message).slice(0, 200) + ' @' + ((/(\w+\.js:\d+)/.exec(e.stack) ?? [])[1]) + ')'; } };
export const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x });
