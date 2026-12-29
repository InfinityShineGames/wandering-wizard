// 느린 분을 찾아 그때 무엇이 많은지 적는다: 본 것의 수, 똥오줌 무더기, 앎의 줄. node scenes/81/slow.mjs <저장> <먹을 것> [분]
import fs from 'node:fs';
import { yard } from '../tmp/kit.mjs';
const [F, FOOD, MIN = 60] = process.argv.slice(2), was = JSON.parse(fs.readFileSync(F));
const w = yard({ n: 12, food: [FOOD, FOOD], h: 6, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, saved: was.w }), T = w.own.things.read, t9 = Date.now();
for (let i = 0; i < +MIN && Date.now() - t9 < 60000; i++) { const t0 = Date.now(); w.run(60); const ms = Date.now() - t0, m = w.mind(1); if (ms > 2500) console.log((w.own.time.read.now() / 3600).toFixed(2), ms + 'ms', m.doing?.what, '무더기', T.all().filter((o) => ['뒷거름', '오줌'].includes(o.kind) && o.at.p).length, '믿는 것', (m.more ?? []).length, '앎', Object.keys(m.know).length, '곁의 앎', Object.keys(m.know).filter((k) => /n /.test(k)).length, '낯선 것', new Set(Object.keys(m.know).map((k) => k.replace('l ', '').split(' ')[1]).filter((x) => x?.length > 6)).size); }
process.exit();
