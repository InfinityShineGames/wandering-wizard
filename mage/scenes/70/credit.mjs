// 검토 70: 크게 놀란 것의 탓. 정말 까닭인 찬물도 짧게 있으면 못 배우나. credit 을 고치기 앞(stray / k)과 나란히
import fs from 'node:fs';
import { credit } from '../../engine/2-mind/credit.js';
const src = fs.readFileSync(new URL('../../engine/2-mind/credit.js', import.meta.url), 'utf8').replace('s + u, stray);', 's + u, stray / k);');
const old = (await import('data:text/javascript,' + encodeURIComponent(src))).credit;
const o = (h) => ({ h, idle: { cold: [6, 6] }, doubt: 0.6 });
for (const [name, f] of [['지금', credit], ['고치기 앞', old]]) for (const [what, h, off] of [['찬물에 9초, 추위 22.8', 9 / 3600, 22.8], ['찬물에 36초, 추위 22.8', 36 / 3600, 22.8], ['불에 3초, 뎀 30', 3 / 3600, 30], ['찬물에 5분, 추위 40', 1 / 12, 40]]) {
  let b = 0, n = {}, L = [];
  for (let i = 0; i < 12; i++) {
    const r = f([{ key: '물', x: h, b: { cold: b }, one: 1, n }, { key: '옷', x: h, b: { cold: 0 }, one: 1, n: {}, held: 100 }], { cold: 0 }, { cold: off }, o(h));
    b = r.know.find(([k]) => k === '물')?.[2] ?? b; n = r.seen['물'].n;
    L.push((b * h).toFixed(2));
  }
  console.log(name, '|', what, '| 다음에 그만큼 있으면 이만큼 나빠지리라:', L.join(' '));
}
