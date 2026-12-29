// 처음 기억의 불붙은 모습들을 지금 법칙에서 다시 맡아 보고(연기의 법칙은 그 기억을 겪은 뒤에 생겼다) 칸마다의 무게를 다시 센다. 모두를 다시 재고 나면 이 폴더는 지운다
// node scenes/lived/look.mjs [써]
import fs from 'node:fs';
import { make, sniffs, reek, heft } from '../../tools/raise.mjs';
const json = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))),
  F = new URL('../../engine/test/lived.json', import.meta.url),
  { S } = json('./pairs.json'),
  AIR = json('./airs.json'),
  L = JSON.parse(fs.readFileSync(F)),
  R = make('brook', [...new Set(S.map((o) => o.like))]),
  smells = S.map((a) => (a.fire ? sniffs(R, a, [...AIR.day, ...AIR.night]) : null));
smells.forEach((q, i) => {
  if (!q) return;
  const smell = reek(q);
  console.log(i, S[i].like, '불' + L.look[i].lit, JSON.stringify(q));
  delete L.look[i].smell;
  if (Object.keys(smell).length) L.look[i].smell = smell;
});
console.log('무게', JSON.stringify(L.weigh.look));
L.weigh.look = heft(L, S, smells);
console.log('  →', JSON.stringify(L.weigh.look));
if (process.argv[2] === '써') fs.writeFileSync(F, JSON.stringify(L));
