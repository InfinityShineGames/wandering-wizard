// 느린 때(저장)에서 마음의 기억만 바꿔 같은 다섯 분을 다시 돈다. 무엇이 느리게 하나
// 그대로 / 무더기: 똥오줌 무더기를 본 기억을 지움 / 덕: 똥오줌 곁에 있으면 볼일이 달라진다는 믿음(n · l n 줄의 full)만 0으로 / 덕모두: 똥오줌 곁의 줄(n)에서 나아진다(0 아래)는 것을 모두 0으로
import fs from 'node:fs';
import { yard } from '../tmp/kit.mjs';
const [OUT, which, MIN = 5] = process.argv.slice(2), { w: W } = JSON.parse(fs.readFileSync(OUT + '/at.json')), m = W.minds[0][1], POO = ['오줌', '뒷거름'];
if (which === '무더기') m.more = m.more.filter((o) => !POO.includes(o.like));
if (which === '덕') for (const k in m.know) if (/^(l )?n /.test(k)) delete m.know[k].full;
if (which === '덕모두') for (const k in m.know) if (/^(l )?n /.test(k)) for (const g in m.know[k]) m.know[k][g] = Math.max(0, m.know[k][g]);
const w = yard({ n: 12, food: ['마', '마'], h: 6, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, saved: W }), L = [];
for (let i = 0; i < MIN; i++) { const t = Date.now(); w.run(60); L.push(Date.now() - t); }
console.log(which, '분마다 ms', L.join(' '), '모두', L.reduce((a, b) => a + b, 0), w.did(1).map((d) => (d.how ?? d.do) + (d.act.what?.like ?? '')).join(' ').slice(0, 200));
process.exit();
