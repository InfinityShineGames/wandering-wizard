// 저장한 때의 마음이 셈하는 표: 곁에 있어 무엇이 미친다고 믿는 물건(heat)과 잠자리(spots)가 몇인가. node scenes/80/heat.mjs <폴더>
import fs from 'node:fs';
const { w } = JSON.parse(fs.readFileSync(process.argv[2] + '/at.json')), m = w.minds[0][1], c = {};
for (const k in m.know) { const q = k.replace(/^l /, 'l').split(' ')[0]; c[q] = (c[q] ?? 0) + 1; }
console.log('앎의 갈래', JSON.stringify(c)); const L = {};
for (const o of m.more) if (o.n > 0) L[o.like] = (L[o.like] ?? 0) + 1;
console.log('믿는 물건', JSON.stringify(L));
console.log(Object.entries(m.know).filter(([k]) => /^(l )?n /.test(k)).slice(0, 60).map(([k, v]) => k + ' ' + JSON.stringify(v)).join('\n').slice(0, 5000));
