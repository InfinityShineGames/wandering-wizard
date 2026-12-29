// 처음 기억의 「몸」 줄 가운데 몇만 다시 겪는다. 모두를 다시 재고 나면 이 폴더는 지운다. 끊겨도 다시 부르면 남은 것부터 한다. 재는 길은 tools/raise.mjs 그대로다
// node scenes/lived/body.mjs <gulp 삼키기 | hit 맞기 | stay 닿기·곁·깔기·덮기> <나갈 폴더> <몇째/몇> <초> [몇 판] [몇째 것,… | 불]
import fs from 'node:fs';
import { make, work } from '../../tools/raise.mjs';
const [HOW, OUT, PART, SEC, RUNS = 3, WHO] = process.argv.slice(2),
  [k, n] = PART.split('/').map(Number),
  T0 = Date.now(),
  json = (f) => JSON.parse(fs.readFileSync(f)),
  { S } = json(new URL('./pairs.json', import.meta.url)),
  AIR = json(new URL('./airs.json', import.meta.url)),
  /* 판마다 하늘과 우연과 몸을 바꾼다 */ air = (h) => (r) => ({ ...AIR[h][r % AIR[h].length], seed: AIR[h][0].seed + 101 * r }),
  mine = (i) => !WHO || (WHO === '불' ? !!S[i].fire : WHO.split(',').includes(String(i))),
  at = (i, r) => `${OUT}/${HOW}${i}.${r}.json`;
fs.mkdirSync(OUT, { recursive: true });
const R = make('brook', [...new Set(S.map((o) => o.like))]),
  W = work(R, S, { day: air('day'), night: air('night'), wet: air('wet') }, []),
  left = [...S.keys()].filter(mine).flatMap((i) => Array.from({ length: +RUNS }, (_, r) => [i, r])).filter(([i, r]) => !fs.existsSync(at(i, r)));
if (k === 0) console.log(`남음 ${left.length}`);
for (const [i, r] of left.filter(([i]) => i % n === k)) {
  if (Date.now() - T0 > SEC * 1000) break;
  const t = Date.now();
  let o;
  try {
    /* 둘째 판부터는 첫 판에 해 본 것만 다시 한다 */ o = { i, r, v: W.body(i, r, r ? json(at(i, 0)).v.map(({ x }) => ({ x, R: [] })) : [], HOW), ms: Date.now() - t };
  } catch (e) {
    o = { i, r, v: [], err: e.message.slice(-300) };
  }
  fs.writeFileSync(at(i, r), JSON.stringify(o));
}
