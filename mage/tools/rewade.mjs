// 처음 기억의 물속 줄(깊이마다 자세마다)을 모든 느낌으로 지금 법칙에서 다시 겪어 바꾼다. 딴 줄은 그대로 둔다
//   node tools/rewade.mjs
// 하늘은 raise 가 하늘을 모를 때 쓰는 것(바람 없는 맑은 한낮)이다. 때는 씻기는지 알 만큼(40) 묻히고 들어간다
import fs from 'node:fs';
import { BODY, make } from './raise.mjs';
const FILES = [['brook', '../engine/test/lived.json'], ['brook', '../engine/0-land/brook/lived.json'], ['hill', '../engine/0-land/hill/lived.json'], ['river', '../engine/0-land/river/lived.json'], ['rooms', '../rooms/lived.json']];
const at = (f) => new URL(f, import.meta.url), R = new Map(), DONE = new Map(), HOUR = 3600;
for (const [land, f] of FILES) {
  const d = JSON.parse(fs.readFileSync(at(f), 'utf8'));
  let n = 0;
  for (const r of d.body) {
    if (r.deep === undefined || r.no) continue;
    const like = d.look[r.b].like, k = [land === 'rooms' ? 'rooms' : 'land', like, r.pose, r.deep].join(' ');
    if (!DONE.has(k)) {
      const Q = R.get(land) ?? R.set(land, make(land)).get(land), o = { a: { like: 'me', body: { ...BODY, dirt: 40 } }, pose: r.pose, sec: HOUR },
        T = Q.K.kinds[like] ? Q.trial({ ...o, pool: like, deep: r.deep }) : { no: 1 };
      DONE.set(k, T.no ? null : { l: Q.tell(Q.trial(o), T, HOUR, 0, true), dead: T.at(-1)[1].dead });
      console.log(k, JSON.stringify(DONE.get(k)?.l.map((x) => [x.what, Math.round(x.rate), x.for])));
    }
    const got = DONE.get(k);
    if (!got) continue;
    r.l = got.l;
    if (got.dead) r.dead = got.dead; else delete r.dead;
    n++;
  }
  fs.writeFileSync(at(f), JSON.stringify(d));
  console.log(f, n);
}
