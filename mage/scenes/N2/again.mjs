// 옷 한 줄만 다시 겪는다(tools/raise.mjs 의 wears). node scenes/N2/again.mjs [써 넣을 파일]
import fs from 'node:fs';
import { airs, make, row, work } from '../../tools/raise.mjs';
const R = make('brook', ['옷']),
  /* 하늘을 산 것은 오래 걸려 한 번만 하고 적어 둔다 */ L = [1, 2, 3, 4].flatMap((s) => { const f = `/tmp/h${s}.json`; if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify(R.heavens(6, s))); return JSON.parse(fs.readFileSync(f)); }),
  F = process.argv[2],
  J = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url))),
  b = J.look.findIndex((l) => l.like === '옷' && !l.lit && J.body.some((r) => r.worn && r.b === J.look.indexOf(l))),
  g = R.groups().find((q) => q.all.includes('옷')),
  out = work(R, [{ g: g.key, like: '옷', s: {} }], airs(L), []).body(0, 0, [], 'worn'),
  r = { ...row(out.map(({ x: _, ...o }) => o), { b, worn: 1 }) },
  i = J.body.findIndex((q) => q.worn && q.b === b);
console.log('앞', JSON.stringify(J.body[i]));
console.log('뒤', JSON.stringify(r));
console.log('앓음이 달랐던 판', out.filter((o) => o.l?.some((x) => x.what === 'sick')).length, '/', out.length);
if (F) { J.body[i] = r; fs.writeFileSync(F, JSON.stringify(J)); }
