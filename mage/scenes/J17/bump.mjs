// 사람에게 부딪혀 보기. 물건에 맞아 보는 것(raise.mjs 의 hit)과 같은 줄을 사람에 대해 겪어 처음 기억에 넣는다
// 다가오는 빠르기마다 저만 한 몸이 와서 부딪힌다. 달릴 수 있는 것보다 빠르면 저도 마주 달린다. 적는 것은 닿고 1분까지 몸이 느낀 것뿐이다
//   node scenes/J17/bump.mjs <lived.json …>     그 처음 기억에 넣는다(있으면 다시 겪어 바꾼다). 여러 판을 겪는다(자리와 몸의 아쉬움을 흩는다)
//   node scenes/J17/bump.mjs                    겪은 줄만 보인다
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { pains } from '../../engine/0-kernel/harm.js';
import { row } from '../../tools/raise.mjs';
const BODY = '사람',
  /* 물건에 맞아 보는 빠르기(raise.mjs 의 SPEEDS) 가운데 두 사람이 낼 수 있는 것(m/s) · 가장 빠른 걸음(2-law/go.js) */ SPEEDS = [1, 2, 4, 8],
  TOP = 4.5,
  /* 이만큼 앞에서 온다(m). 시험 땅은 16m다 */ FROM = 5,
  RUNS = 3,
  SEC = 60;
const once = (v, n) => {
  const lone = (two) => {
    const mine = Math.max(0, v - 4),
      his = v - mine,
      go = (z, v) => [{ act: { do: 'go', path: [[0, 0, z]], pace: v / TOP } }, { act: { do: 'rest' }, for: 600 }],
      body = { hunger: 5 + 5 * n, thirst: 5, tired: 5, sleepy: 5, gut: 0 },
      w = home([man(1, [0, 0, 0], { dir: [0, 1], body }), ...(two ? [man(2, [0.05 * n, 0, FROM], { dir: [0, -1], body })] : [])], [], { start: (9 + 2 * n) * 3600, force: { 1: [mine ? go(6, mine) : [{ act: { do: 'rest' }, for: 600 }]], 2: [go(-6, his)] } });
    return () => ((b) => (w.run(1), { hurt: pains(b()), sick: b().sick }))(() => w.own.bodies.read.of(w.k(1)));
  };
  const [a, b] = [lone(0), lone(1)];
  let l = {};
  for (let s = 0; s < SEC; s++) {
    const [x, y] = [a(), b()];
    for (const g of ['hurt', 'sick']) l[g] = Math.max(l[g] ?? 0, y[g] - x[g]);
  }
  return { l: Object.entries(l).filter(([, d]) => d > 1e-9).map(([what, d]) => ({ what, rate: Math.round((d * 3600 * 1000) / SEC) / 1000, for: SEC })) };
};
export const rows = () => SPEEDS.map((hit) => row(Array.from({ length: RUNS }, (_, n) => once(hit, n)), { hit }));
export const put = (lived, R) => {
  const at = lived.look.findIndex((l) => l.like === BODY),
    b = at < 0 ? lived.look.length : at;
  return { ...lived, look: at < 0 ? [...lived.look, { like: BODY }] : lived.look, body: [...lived.body.filter((r) => r.b !== b), ...R.map((r) => ({ b, ...r }))] };
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const R = rows();
  for (const r of R) console.log(JSON.stringify(r));
  for (const f of process.argv.slice(2)) fs.writeFileSync(f, JSON.stringify(put(JSON.parse(fs.readFileSync(f, 'utf8')), R)));
  process.exit();
}
