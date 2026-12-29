// 검토 79 · 1: 뜨거운 마를 마음이 고를 때 반사와 만나 헛도는가. node scenes/79/hot.mjs [도] [배고픔] [분]
import { laid } from '../../engine/test/lives.js';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { K, B, RAW, g } from '../tmp/kit.mjs';
const [hot = 80, hunger = 60, min = 10] = process.argv.slice(2).map(Number);
const kinds = Object.fromEntries(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙'].map((k) => [k, structuredClone(K.kinds[k])]));
const L = laid([0, 1, 2].map((i) => ({ kind: '익은 마', at: { p: [-0.3 + 0.3 * i, 0, 1.2] } })));
const w = home([man(1, [0, 0, 0], { nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger, thirst: 10, tired: 5, sleepy: 5, gut: 0 } })], L.F, { ground: ground(), start: 10 * 3600, more: { kinds, mats: structuredClone(B.mats), truth: B.kinds, known: { lived: structuredClone(RAW) }, top: L.top } });
const all = () => w.own.things.read.all().filter((o) => o.kind === '마');
const warm = () => { for (const o of all()) w.own.things.do.turn(o.k, { heat: hot - (w.T.of(o.k).s.heat ?? 0) }); };
warm();
let hk = null, last = '', on = 0, grips = 0, lets = 0;
for (let s = 1; s <= min * 60; s++) {
  if (process.env.KEEP) warm(); // 내내 뜨겁게
  if (process.env.HELD) for (const o of all()) if (o.at.hand?.includes(w.k(1)) || o.k === hk) { hk = o.k; w.own.things.do.turn(o.k, { heat: +process.env.HELD - (w.T.of(o.k)?.s.heat ?? 0) }); if (o.at.hand) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at }]], 0); }
  w.run(1);
  const m = w.mind(1), B = w.own.bodies.read.of(w.k(1)), h = all().filter((o) => o.at.hand?.includes(w.k(1))).length;
  if (h > on) grips++; if (h < on) lets++; on = h;
  const q = `${m.doing?.what} ${m.doing?.acts?.slice(m.self.act?.i ?? 0, (m.self.act?.i ?? 0) + 1).map((x) => x.act.do + (x.act.how ? ':' + x.act.how : '') + (x.act.bear ? ' 버팀' + x.act.bear : ''))} 손${h} [${(m.why.by ?? []).join(',')}]`;
  if (q !== last && !process.env.QUIET) console.log(`${s}초 ${q} 상처 ${JSON.stringify(Object.fromEntries(Object.entries(B.wounds).map(([k, v]) => [k, +v.toFixed(2)])))}`);
  last = q;
}
if (process.env.DID) console.log(JSON.stringify(w.did(1).filter((d) => d.do === 'gulp' || d.how === 'grip' || d.do === 'drop').map((d) => [d.do, d.how, d.n, d.sec])));
console.log(`끝: 쥠 ${grips} 놓침 ${lets} 삼킴 ${w.did(1).filter((d) => d.do === 'gulp').length} 마 ${all().map((o) => o.at.hand ? '손' : w.own.things.read.at(o.k, w.own.time.read.now()).p.map((v) => +v.toFixed(1)).join('/') + ':' + Math.round(w.T.of(o.k).s.heat ?? 0) + '도').join(' ')} ${JSON.stringify(g(w))}`);
