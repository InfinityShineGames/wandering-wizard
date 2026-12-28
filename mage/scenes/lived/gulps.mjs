// 처음 기억의 「삼키기」 줄만 다시 겪는다(75-1). 바로 온 것은 봉우리까지, 나중 것은 그 뒤로 일곱 시간까지. 모두를 다시 재고 나면 이 폴더는 지운다
// node scenes/lived/gulps.mjs <나갈 폴더> <몇째/몇> <초> [몇 판] [몇째 것,…]   끊겨도 다시 부르면 남은 것부터 한다. 재는 길은 tools/raise.mjs 그대로다
import fs from 'node:fs';
import { make, work } from '../../tools/raise.mjs';
const [OUT, PART, SEC, RUNS = 6] = process.argv.slice(2),
  [k, n] = PART.split('/').map(Number),
  T0 = Date.now(),
  { S, day } = JSON.parse(fs.readFileSync(new URL('./pairs.json', import.meta.url)));
fs.mkdirSync(OUT, { recursive: true });
const R = make('brook', [...new Set(S.map((o) => o.like))]),
  /* 판마다 우연과 몸을 바꾼다 */ air = (r) => ({ ...day, seed: day.seed + 101 * r }),
  W = work(R, S, { day: air, night: air, wet: air }, []),
  J = Array.from({ length: +RUNS }, (_, r) => S.map((_, i) => [i, r])).flat(),
  left = J.filter(([i]) => !process.argv[6] || process.argv[6].split(",").includes(String(i))).filter(([i, r]) => !fs.existsSync(`${OUT}/g${i}.${r}.json`));
if (k === 0) console.log(`모두 ${J.length} · 남음 ${left.length}`);
for (const [i, r] of left.filter(([i]) => i % n === k)) {
  if (Date.now() - T0 > SEC * 1000) break;
  const t = Date.now();
  let o;
  try {
    o = { i, r, v: W.body(i, r, [{ x: { b: i, do: 'gulp' }, R: [] }], 1)[0], ms: Date.now() - t };
  } catch (e) {
    o = { i, r, err: e.message.slice(-300) };
  }
  fs.writeFileSync(`${OUT}/g${i}.${r}.json`, JSON.stringify(o));
}
