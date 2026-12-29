// 검토 70-4: 짧고 크게 온 것의 탓. 정말 까닭인 것 곁에 짧게 있었어도 배우나. 열두 번 거듭 겪은 뒤 「다음에 그만큼 있으면 이만큼 나빠지리라」
// 셋을 나란히: 지금 · 검토 70 때(fc689aff 바로 앞의 credit.js, 0.06이던 판) · 그 앞(검토 70 때의 것에서 stray 를 k 로 나눈 판, 8.57이던 판)
// 옛 판은 git 에서 꺼낸다(그때는 불러오는 것이 없어서 글째로 띄울 수 있다). 지금 판은 엔진에서 그대로 불러온다
// 짝: 늘 입던 옷(held 100)은 같은 동안 곁에 있었어도 탓을 거의 안 진다. 물만 배우고 옷은 안 배워야 한다
import { execFileSync } from 'node:child_process';
import { credit } from '../../engine/2-mind/credit.js';
const then = execFileSync('git', ['show', 'fc689aff^:mage/engine/2-mind/credit.js'], { encoding: 'utf8', cwd: new URL('.', import.meta.url) }),
  load = async (s) => (await import('data:text/javascript,' + encodeURIComponent(s))).credit,
  at70 = await load(then),
  before = await load(then.replace('s + u, stray);', 's + u, stray / k);'));
if (then === then.replace('s + u, stray);', 's + u, stray / k);')) throw new Error('옛 판에 바꿀 줄이 없다');
const o = (h) => ({ h, idle: { cold: [6, 6] }, doubt: 0.6 });
for (const [name, f] of [['지금', credit], ['검토 70 때', at70], ['그 앞', before]]) for (const [what, h, off] of [['찬물에 9초, 추위 22.8', 9 / 3600, 22.8], ['찬물에 36초, 추위 22.8', 36 / 3600, 22.8], ['불에 3초, 뎀 30', 3 / 3600, 30], ['찬물에 5분, 추위 40', 1 / 12, 40]]) {
  let b = 0, n = {}, c = 0, m = {}, L = [], C = [];
  for (let i = 0; i < 12; i++) {
    const r = f([{ key: '물', x: h, b: { cold: b }, one: 1, n }, { key: '옷', x: h, b: { cold: c }, one: 1, n: m, held: 100 }], { cold: 0 }, { cold: off }, o(h));
    b = r.know.find(([k]) => k === '물')?.[2] ?? b; n = r.seen['물'].n;
    c = r.know.find(([k]) => k === '옷')?.[2] ?? c; m = r.seen['옷'].n;
    L.push((b * h).toFixed(2)); C.push((c * h).toFixed(2));
  }
  console.log(name, '|', what, '| 물:', L.join(' '), '| 늘 입던 옷:', C.at(-1));
}
