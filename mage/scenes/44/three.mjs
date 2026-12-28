// 흩뜨린 장면에서 사흘: node scenes/44/three.mjs <씨> [날]
import { spots, scat, tale } from '../../engine/test/lives.js';
const s = +process.argv[2], N = +(process.argv[3] ?? 3), w = scat(spots(s)), t0 = Date.now();
let mh = 0, mt = 0, over = [], sore = 0, tired = 0;
for (let h = 0; h < 24 * N; h++) {
  w.run(3600);
  const m = w.mind(1); const g = m?.self?.g ?? {};
  if (g.hunger > mh) mh = g.hunger; if (g.thirst > mt) mt = g.thirst; if (g.sore > sore) sore = g.sore; if (g.tired > tired) tired = g.tired;
  if ((g.hunger > 60 || g.thirst > 60) && over.length < 6) over.push([h, Math.round(g.hunger), Math.round(g.thirst)]);
  if (h % 24 === 23) console.log(`씨${s} ${(h + 1) / 24}일 허기 ${g.hunger?.toFixed(0)} 목 ${g.thirst?.toFixed(0)} 최고 ${mh.toFixed(0)}/${mt.toFixed(0)} 배김 ${sore.toFixed(0)} 지침 ${tired.toFixed(0)} 넘음 ${JSON.stringify(over)} ${(Date.now() - t0) / 1000}s`);
}
const T = tale(w); console.log(`씨${s}`, JSON.stringify(T.n), T.m + 'm', T.wounds);
