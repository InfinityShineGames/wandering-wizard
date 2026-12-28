// 겪어 고친 앎이 그 뒤의 셈에 쓰이나
import { L, spots, scat } from './lib.mjs';
import fs from 'node:fs';
import { make } from '../../engine/2-mind/lore.js';
const w0 = scat(spots(11)); const m0 = () => w0.mind(1);
w0.run(6 * 3600);
console.log('알게 된 칸', Object.keys(m0().know).join(), JSON.stringify(m0().know));
const weak = (l) => l.body.filter((r) => r.do === 'gulp' && [2, 3, 4].includes(r.b)).forEach((r) => r.l.forEach((x) => { if (x.what === 'thirst') x.rate /= 6; }));
for (const [n, mut] of [['바른 앎', () => {}], ['물이 여섯에 하나만 축인다는 앎', weak]]) { const w = scat(spots(11), { mut }); const G = []; w.run(16 * 3600); for (const d of w.did(1)) if (d.act.do === 'gulp' && /물/.test(d.act.what.like ?? '')) G.push(+d.n.toFixed(2)); console.log(n, '마신 만큼', G.join(' '), 'know', JSON.stringify(w.mind(1).know), JSON.stringify(L.tale(w).g)); }
