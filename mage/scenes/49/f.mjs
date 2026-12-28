import * as l from './lib.mjs';
import { load } from '../../engine/0-land/load.js';
const S = load('sky'), { drop, broke, all } = l;
for (const k of ['쇠솥', '망치', '방패', '종']) { try { console.log(k, [1, 9].map((h) => (broke(drop(k, h, { on: '판돌', top: 0.3, sec: 3, x: { [k]: S.known.kinds[k] } }), k) ? 1 : 0)).join(' ')); } catch (e) { console.log(k, '멈춤', e.message.slice(0, 150)); } }
