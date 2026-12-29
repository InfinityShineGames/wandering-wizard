// 다시 겪은 「몸」 줄을 처음 기억에 넣는다. node scenes/lived/body-in.mjs <잰 폴더>   모두를 다시 재고 나면 이 폴더는 지운다
import fs from 'node:fs';
import { row } from '../../tools/raise.mjs';
const D = process.argv[2],
  F = new URL('../../engine/test/lived.json', import.meta.url),
  L = JSON.parse(fs.readFileSync(F)),
  G = new Map(),
  same = (x) => JSON.stringify(Object.entries(x).sort()),
  key = (r) => same(Object.fromEntries(['b', 'do', 'hit', 'gap', 'under', 'over', 'worn'].filter((k) => r[k] !== undefined).map((k) => [k, r[k]])));
for (const f of fs.readdirSync(D)) {
  const { v, err } = JSON.parse(fs.readFileSync(`${D}/${f}`));
  if (err) console.log('못 겪음', f, err);
  for (const { x, ...o } of v) G.set(key(x), { x, R: [...(G.get(key(x))?.R ?? []), o] });
}
const N = new Map([...G].map(([k, { x, R }]) => [k, row(R, x)])),
  sort = (x) => (x.do ? ' do' : x.hit ? ' hit' : ' at'),
  who = new Set([...G.values()].map(({ x }) => x.b + sort(x))),
  old = new Map(L.body.map((r) => [key(r), r])),
  say = (r) => (r ? (r.no ? '안 됨' : (r.l ?? []).filter((x) => ['cold', 'heat', 'hurt', 'sick', 'hunger', 'thirst'].includes(x.what)).map((x) => `${x.what} ${Math.round(x.rate)}/${x.for}초`).join(' ') + (r.dead ? ' 숨짐' + r.dead : '')) : '없음');
/* 다시 겪은 것의 옛 줄은 모두 뺀다. 이제 아무 일 없는 데까지 간 거리가 달라졌을 수 있다 */ L.body = [...L.body.filter((r) => !(r.b !== undefined && !r.worn && r.deep === undefined && who.has(r.b + sort(r)))), ...[...N.values()].filter((r) => r.no || r.do || r.hit || r.gap === 0 || r.l.length || r.late || r.turn || r.sleep)];
for (const [k, r] of N) console.log(r.b, L.look[r.b].like, L.look[r.b].lit ? '불' + L.look[r.b].lit : '', JSON.parse(k).filter(([n]) => n !== 'b').join(' '), '|', say(old.get(k)), '→', say(r));
fs.writeFileSync(F, JSON.stringify(L));
