// 곁의 셋과 먼 더미를 어떤 값으로 견주었나. SET=0.8 FAR=7 N=20 node scenes/side/why.mjs
import { compared } from '../../engine/2-mind/think.js';
process.argv.splice(2, 4, '0', '60', '10', '0.02');
const S0 = [], put = compared.set.bind(compared);
compared.set = (m, s) => (S0.push(s), put(m, s));
await import('./bread.mjs');
for (const c of S0[0].L.slice(0, 8)) console.log(c.what, JSON.stringify(c, (k, v) => (typeof v === 'number' ? +v.toFixed(3) : k === 'acts' ? undefined : v)).slice(0, 420));
