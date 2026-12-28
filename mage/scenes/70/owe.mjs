// 검토 70: 목마름 0.1점의 값. 하루에 적힌 고름에서 「하면」과 「안 하면」의 차이와 그 값을 뽑는다. node scenes/70/owe.mjs <하루.json>
import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync(process.argv[2])), at = (t) => `${String(Math.floor(t / 3600)).padStart(2, '0')}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`;
for (const [g, pick] of [['thirst', (c) => c.by?.some((b) => /^e (10|13708515663)$/.test(b[0]))], ['full', (c) => c.key?.self]])
  for (const p of d.picks) { const c = p.L.find(pick); if (c?.to && c.share?.[g] !== undefined) console.log(g, at(p.t), '지금', +p.g[g].toFixed(1), '| 안 하면', c.still[g], '하면', c.to[g], '| 값', c.share[g]); }
