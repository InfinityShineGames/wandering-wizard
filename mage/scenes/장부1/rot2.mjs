// 54-1 자세히: 썩은 마 셋(1.5m) 성한 마 셋(4m), 허기 85. 처음 다섯 번 무엇을 삼켰나, 그때 무엇으로 알아봤나, 앓음을 어느 것 탓으로 아나
import { yard } from '../../scenes/54/pairs.mjs';
import { G, cnt } from './mlib.mjs';
const T = Date.now();
const w = yard({ body: { hunger: 85 }, more: [...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.3] }, s: { rot: 0.9 } })), ...[0, 1, 2].map((i) => ({ kind: '마', at: { p: [-1, 0, -3 - i * 0.3] } }))] });
const see = () => w.bench.sense.round(w.k(1)).things.filter((o) => o.like === '마' || o.i !== undefined).slice(0, 9).map((o) => JSON.stringify([o.i ?? o.like, o.look?.smell ?? 0, o.look?.hue ?? 0])).join(' ');
w.run(1); console.log('눈과 코', see().slice(0, 700));
const e = () => Object.entries(w.mind(1).know).filter(([k]) => /^(e|l e|l) /.test(k)).map(([k, v]) => k + ' ' + JSON.stringify({ 허기: v.hunger, 앓음: v.sick })).join(' | ');
for (let i = 0; i < 7; i++) { w.run(i ? 1800 : 600); const g = w.did(1).filter((d) => d.act.do === 'gulp' && d.n > 0); const m = w.mind(1);
  console.log(`${i * 30 + 10}분 허기 ${Math.round(m.self.g.hunger)} 앓음 ${Math.round(m.self.sick ?? 0)} 삼킨 것(가까운/먼/딴것)`, g.filter((d) => d.act.what.like === '마' && (d.act.what.p?.[0] ?? 0) > 0.5).reduce((s, d) => s + d.n, 0).toFixed(2), g.filter((d) => d.act.what.like === '마' && (d.act.what.p?.[0] ?? 9) < -0.5).reduce((s, d) => s + d.n, 0).toFixed(2), g.filter((d) => d.act.what.like !== '마').length, '마에 대해', e().slice(0, 420)); if (Date.now() - T > 140000) break; }
console.log(w.did(1).filter((d) => d.act.do === 'gulp').slice(0, 8).map((d) => JSON.stringify([d.act.what, d.n])).join(' ').slice(0, 900));
