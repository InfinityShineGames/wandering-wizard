// 하루를 살리며 헛돎을 센다: 한 발도 못 뗀 가기가 몇이고 가장 길게 몇 번 이어지나, 한 분에 가기를 가장 많이 낸 때, 1초 안에 끝난 일이 이어진 수. 저장하며 잇는다. node scenes/82/day.mjs <폴더> <먹을 것> <판> [벽시계 초] [시간 30]
import fs from 'node:fs';
import { yard } from '../tmp/kit.mjs';
const [OUT, FOOD, V, WALL = 150, H = 30] = process.argv.slice(2), born = Date.now(), F = `${OUT}/${FOOD.replace(' ', '')}-${V}.json`;
fs.mkdirSync(OUT, { recursive: true }); const was = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : null;
const who = { 가: { body: { hunger: 45 } }, 나: { body: { hunger: 5, thirst: 40 } }, 다: { nature: { 성미: 0.7 } }, 원: {} }[V];
const w = yard({ n: 12, food: [FOOD, FOOD], h: 6, H: 0, who: { nature: { 성미: 0.3, ...who.nature }, clad: [{ kind: '옷' }], body: who.body }, ...(was ? { saved: was.w } : {}) });
const S = was?.S ?? { ms: 0, 잔: 0, 추위100: 0, 최고: 0, 느린분: 0, 앓음: 0, 가기: 0, 못뗌: 0, 못뗌이음: 0, 분가기: 0, 분가기때: 0, 짧은이음: 0, 짧은때: 0, run: 0, sh: 0, 많은분: [] }; let s = was?.s ?? 0, seen = w.did(1).length;
if (s >= H * 3600 || S.숨짐) { console.log('끝난 판', JSON.stringify(S)); process.exit(); }
for (; s < H * 3600 && Date.now() - born < WALL * 1000; s += 60) {
  const t0 = Date.now(); w.run(60); const one = Date.now() - t0; S.ms += one; if (one > S.느린분) { S.느린분 = one; S.느린때 = +(6 + s / 3600).toFixed(2); }
  const b = w.own.bodies.read.of(w.k(1)); if (!b.alive) { S.숨짐 = 6 + s / 3600; break; } if (b.asleep) S.잔++; S.최고 = Math.max(S.최고, b.g.cold); if (b.g.cold >= 99.5) S.추위100++; S.앓음 = Math.max(S.앓음, b.sick ?? 0);
  const D = w.did(1); let n = 0;
  for (const d of D.slice(seen)) {
    if (d.do === 'go') { n++; S.가기++; if (!d.moved && !d.cut) { S.못뗌++; S.run++; S.못뗌이음 = Math.max(S.못뗌이음, S.run); } else if (d.moved) S.run = 0; }
    if ((d.sec ?? 9) <= 1) { S.sh++; if (S.sh > S.짧은이음) { S.짧은이음 = S.sh; S.짧은때 = +(6 + s / 3600).toFixed(2); } } else S.sh = 0;
  }
  seen = D.length; if (n > S.분가기) { S.분가기 = n; S.분가기때 = +(6 + s / 3600).toFixed(2); } if (n >= 15) S.많은분.push(+(6 + s / 3600).toFixed(2));
}
fs.writeFileSync(F, JSON.stringify({ s, S, w: w.save() })); console.log(FOOD, V, (s / 3600).toFixed(1) + '시간', JSON.stringify({ ...S, 앓음: +S.앓음.toFixed(1), 최고: +S.최고.toFixed(1) })); process.exit();
