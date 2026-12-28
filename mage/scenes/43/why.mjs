// 무슨 까닭으로 삼키나. 배긴 만큼(sore)이 까닭이 되나
import { spots, scat, L } from './lib.mjs';
const H = +(process.argv[3] ?? 24), w = scat(spots(+(process.argv[2] ?? 11)), { more: [0,1,2,3,4,5,6,7,8,9].map((i) => ({ kind: '마', at: { p: [-1 + i * 0.25, 0, -6.5] } })) });
let last = '', n = {}; const R = [];
for (let i = 0; i < H * 120; i++) { w.run(30); const m = w.mind(1), d = m.doing, k = d ? d.what + ' ' + JSON.stringify(d.key) + ' ' + d.acts.map((a) => a.act.how ?? a.act.do + (a.act.pose ?? '')).join('+') : '-'; if (k !== last) { last = k; n[d?.what] = (n[d?.what] ?? 0) + 1; R.push([((m.t / 3600) % 24).toFixed(2), k, 't' + Math.round(m.self.g.thirst), 'h' + Math.round(m.self.g.hunger), 'sore' + Math.round(m.self.g.sore), 'sl' + Math.round(m.self.g.sleepy), m.self.pose].join(' ')); } }
console.log(JSON.stringify(n)); console.log(R.join('\n')); console.log('know', JSON.stringify(w.mind(1).know));
