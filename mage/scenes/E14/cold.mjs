// 저장한 밤에서 이어, 추운 이가 찬물을 해 보려고(try) 삼키나. 저장은 scenes/81/nights.mjs 가 쓴 것. node scenes/E14/cold.mjs <저장> [분]
import fs from 'node:fs';
import { yard } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const [F, MIN = 60] = process.argv.slice(2), w = yard({ n: 12, food: ['익은 마', '익은 마'], h: 6, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, saved: JSON.parse(fs.readFileSync(F)).w }), k = w.k(1), b = () => w.own.bodies.read.of(k);
let n = w.did(1).length, times = 0, kg = 0, top = 0, last = null; const T = {};
for (let s = 0; s < MIN * 60; s++) {
  w.run(1); top = Math.max(top, b().g.cold); const c = compared.get(w.bench.minds.get(k).save());
  if (c && c !== last) for (const o of (last = c).mused?.L ?? []) if (o.key.try && /^gulp/.test(o.what)) T[o.key.try] = Math.max(T[o.key.try] ?? -1e9, o.v ?? -1e9);
  for (const d of w.did(1).slice(n)) if (d.do === 'gulp') { times++; kg += d.n ?? 0; console.log((s / 60).toFixed(1) + '분', d.act.what.like ?? '손', (d.n ?? 0).toFixed(2), '추위', b().g.cold.toFixed(0)); } n = w.did(1).length;
}
console.log('삼킨 번', times, '모두', kg.toFixed(2), '가장 추울 때', top.toFixed(0), '해 볼 만하다고 따진 것', JSON.stringify(T)); process.exit();
