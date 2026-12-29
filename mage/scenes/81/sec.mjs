// 느린 분을 초마다: 언제 판단하고 무엇을 고르나. node scenes/81/sec.mjs <저장> <먹을 것> [초]
import fs from 'node:fs';
import { yard } from '../tmp/kit.mjs';
const [F, FOOD, SEC = 150] = process.argv.slice(2), was = JSON.parse(fs.readFileSync(F));
const w = yard({ n: 12, food: [FOOD, FOOD], h: 6, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, saved: was.w }), T = w.own.things.read, t9 = Date.now(); let n = 0, all = 0;
for (let i = 0; i < +SEC && Date.now() - t9 < 90000; i++) { const t0 = Date.now(); w.run(1); const ms = Date.now() - t0, m = w.mind(1); all += ms; if (ms > 100) { n++; if (n < 24) console.log(i, ms + 'ms', T.pose(w.k(1)), T.at(w.k(1), w.own.time.read.now()).p.map((v) => v.toFixed(2)).join(), m.doing?.what, (m.doing?.acts ?? []).map((a) => a.act.do + (a.act.pose ?? a.act.how ?? '')).join('/'), JSON.stringify(m.doing?.key ?? '').slice(0, 60)); } }
console.log('느린 초', n, '모두', all); process.exit();
