// 다시 겪은 「삼키기」 줄을 처음 기억에 넣는다. node scenes/lived/gulps-in.mjs <잰 폴더>   모두를 다시 재고 나면 이 폴더는 지운다
import fs from 'node:fs';
import { row } from '../../tools/raise.mjs';
const D = process.argv[2],
  F = new URL('../../engine/test/lived.json', import.meta.url),
  L = JSON.parse(fs.readFileSync(F)),
  G = new Map();
for (const f of fs.readdirSync(D)) {
  const { i, v, err } = JSON.parse(fs.readFileSync(`${D}/${f}`));
  if (err) console.log('못 겪음', f, err);
  if (v) G.set(i, [...(G.get(i) ?? []), v]);
}
/* 많고 적은 것만 다른 물은 똑같이 삼킨다. 가장 많이 겪은 것을 함께 쓴다 */ for (const [i, q] of L.look.entries()) if (q.like === '개울물') G.set(i, G.get(L.look.findIndex((o) => o.like === '개울물')));
L.body = L.body.map((r) => {
  if (r.do !== 'gulp' || !G.has(r.b)) return r;
  const n = row(G.get(r.b), { b: r.b, do: 'gulp' }),
    t = (o, k, g) => { const x = (o[k] ?? []).find((x) => x.what === g); return x ? Math.round((x.rate * x.for) / 360 / (o.n ?? 1)) / 10 : 0; };
  if (!n.no) console.log(r.b, L.look[r.b].like, 'n', r.n, '→', n.n, ['hunger', 'thirst', 'cold', 'heat', 'sick', 'hurt'].map((g) => `${g} ${t(r, 'l', g)}/${t(r, 'late', g)} → ${t(n, 'l', g)}/${t(n, 'late', g)}`).filter((s) => !/ 0\/0 → 0\/0$/.test(s)).join(' · '));
  return n;
});
fs.writeFileSync(F, JSON.stringify(L));
