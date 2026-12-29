// 밤 23시 19분의 저장에서 이어, 무엇 때문에 물을 마시나(일의 이름)와 추위. 기억에서 무엇을 빼면 달라지나. node scenes/80/night.mjs <저장> <그대로|무더기|덕> [분]
import fs from 'node:fs';
import { yard } from '../tmp/kit.mjs';
const [F, which, MIN = 60] = process.argv.slice(2), { w: W } = JSON.parse(fs.readFileSync(F)), m = W.minds[0][1], POO = ['오줌', '뒷거름'], born = Date.now();
if (which === '무더기') m.more = m.more.filter((o) => !POO.includes(o.like));
if (which === '덕') for (const k in m.know) if (/^(l )?[nec] /.test(k)) delete m.know[k].full;
const w = yard({ n: 12, food: ['마', '마'], h: 6, H: 0, who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, saved: W }), C = {}, L = []; let last = 0, i = 0;
for (; i < MIN * 6 && Date.now() - born < 160000; i++) { w.run(10); const d = w.mind(1).doing, k = `${d?.what} ${JSON.stringify(d?.key)}`; if (k !== last) { L.push(((i / 6) | 0) + '분 ' + k + ' ' + (d?.acts ?? []).map((x) => (x.act.how ?? x.act.pose ?? x.act.do) + (x.act.what?.like ? '=' + x.act.what.like + (x.act.n ? ' ' + x.act.n : '') : '')).join('/')); last = k; } }
const g = w.own.bodies.read.of(w.k(1)), G = w.did(1).filter((x) => x.do === 'gulp' && /개울물/.test(x.act.what?.like)).reduce((s, x) => s + (x.n ?? x.act.n ?? 1), 0);
console.log(which, (i / 6).toFixed(0) + '분', '물', G.toFixed(2), '추위', g.g.cold.toFixed(0), '앓음', g.sick?.toFixed(0), '잠', g.asleep ? 1 : 0, Date.now() - born + 'ms\n   ' + L.join('\n   ').slice(0, 2600));
process.exit();
