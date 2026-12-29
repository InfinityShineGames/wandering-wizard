// 처음 기억의 「물건끼리 댄 줄」 가운데 못 잰 몫을 이어 잰다(12-29 메인의 결정). 모두를 다시 재고 나면 이 폴더는 지운다
// node scenes/lived/pairs.mjs <나갈 폴더> <몇째/몇> <초>   끊겨도 다시 부르면 남은 것부터 한다. 재는 길은 tools/raise.mjs 그대로다
import fs from 'node:fs';
import { make, work } from '../../tools/raise.mjs';
const [OUT, PART, SEC] = process.argv.slice(2),
  [k, n] = PART.split('/').map(Number),
  T0 = Date.now(),
  { S, day, done } = JSON.parse(fs.readFileSync(new URL('./pairs.json', import.meta.url)));
fs.mkdirSync(OUT, { recursive: true });
const R = make('brook', [...new Set(S.map((o) => o.like))]),
  /* 대는 쪽의 묶음. 마친 몫(done)은 「무엇_묶음」으로 적혀 있다 */ G = [...new Map(S.filter((o) => o.pair).map((o) => [o.g + !!o.fire, 1])).keys()],
  J = [];
for (const [i, a] of S.entries()) if (a.pair && !R.soaks(a.like)) for (const [j, b] of S.entries()) if (b.pair && !done.includes(i + '_' + G.indexOf(b.g + !!b.fire))) J.push([a.fire && b.fire ? 1 : 0, i, j]);
/* 쓸모가 큰 것부터: 불끼리는 맨 뒤 */ J.sort((x, y) => x[0] - y[0] || ((x[2] * 7 + x[1] * 13) % 61) - ((y[2] * 7 + y[1] * 13) % 61) || x[1] - y[1]);
const have = new Set(fs.readdirSync(OUT).filter((f) => f.endsWith('.nd')).flatMap((f) => fs.readFileSync(`${OUT}/${f}`, 'utf8').split('\n').filter((l) => l.endsWith('}') && !l.includes('"err"')).map((l) => ((o) => o.i + ' ' + o.j)(JSON.parse(l))))),
  left = J.filter(([, i, j]) => !have.has(i + ' ' + j));
if (k === 0) console.log(`모두 ${J.length} · 남음 ${left.length}`);
for (const [, i, j] of left.filter(([, i, j]) => (i * 7 + j) % n === k)) {
  if (Date.now() - T0 > SEC * 1000) break;
  const t = Date.now(),
    only = S.map((o, x) => (x === i || x === j ? o : { ...o, pair: false }));
  let v, err;
  try {
    const W = work(R, only, { day: () => day, night: () => day, wet: () => day }, []);
    /* 앞에 오는 것의 묶음이 0, 묶음이 같으면 하나뿐이다 */ v = W.things(i, S[i].g + !!S[i].fire !== S[j].g + !!S[j].fire && i < j ? 1 : 0, 0, []).filter((r) => r.x.b === j);
  } catch (e) {
    err = e.message.slice(-300);
  }
  fs.appendFileSync(`${OUT}/${k}.nd`, JSON.stringify({ i, j, ms: Date.now() - t, ...(err ? { err } : { v }) }) + '\n');
}
