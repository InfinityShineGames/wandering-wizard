// 겪은 것을 방들이 함께 쓰는 처음 기억으로 엮는다: node rooms/gather.mjs → rooms/lived.json · rooms/lived-child.json
// 다 자란 이: 마을 사람이 벌써 겪은 것(engine/test/lived.json)에 방의 것을 겪은 줄(run/raise/rooms-few.json)을 잇는다. 벌써 겪은 것은 다시 안 겪었으므로 그 줄을 그대로 둔다
// 여섯 살: 물건끼리의 일은 누가 보든 같으므로 그대로 받고, 몸의 줄은 제 몸으로 겪은 것(rooms-few-아이.json)만 둔다. 겪은 횟수는 산 햇수만큼으로 줄인다
import fs from 'node:fs';
import { BODY } from './people.js';
import { join, near, skyward, turned, uniq } from '../tools/weave.mjs';
const at = (f) => new URL(f, import.meta.url),
  read = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8')),
  /* 다 자란 이가 산 햇수: 시험의 여느 사람(kit.js 의 man) */ YEARS = 30;
const OLD = read('../engine/test/lived.json'),
  grown = join(OLD, read('../run/raise/rooms-few.json'), 'rooms');
fs.writeFileSync(at('lived.json'), JSON.stringify(grown));
const kid = read('../run/raise/rooms-few-아이.json'),
  /* 제 몸으로 겪은 것들만 안다 */ same = (l) => kid.look.some((q) => q.g === l.g || q.like === l.like),
  KEEP = grown.look.map((l, i) => i).filter((i) => same(grown.look[i])),
  AT = new Map(KEEP.map((i, j) => [i, j])),
  FROM = KEEP.map((i) => near(grown.look[i], kid.look)[1]),
  less = (r) => ({ ...r, runs: Math.round((100 * (r.runs ?? 1) * BODY.아이.age) / YEARS) / 100, ...(r.ok ? { ok: Math.round((100 * r.ok * BODY.아이.age) / YEARS) / 100 } : {}) }),
  back = skyward(grown.skies, kid.skies, OLD.weigh.sky);
const child = {
  ...grown,
  look: KEEP.map((i) => (({ via, ...l }) => ({ ...l, ...(AT.has(via) ? { via: AT.get(via) } : {}) }))(grown.look[i])),
  things: turned(grown.things, (i) => AT.get(i)).filter((r) => r.l || r.then?.length || r.back),
  /* 하늘은 누구에게나 같다. 그 하늘 아래 제 몸이 느낀 것은 가장 닮은 하늘에서 겪은 것이다 */ body: [
    ...grown.skies.flatMap((_, s) => kid.body.filter((r) => r.sky === back[s]).map((r) => ({ ...r, sky: s }))),
    ...kid.body.filter((r) => r.sky === undefined && r.b === undefined),
    ...FROM.flatMap((k, j) => kid.body.filter((r) => r.b === k).map((r) => ({ ...r, b: j }))),
  ].map(less),
  hands: [...FROM.flatMap((k, j) => kid.hands.filter((r) => r.a === k && r.in === undefined).map((r) => ({ ...r, a: j }))), ...uniq(turned(grown.hands.filter((r) => r.in !== undefined), (i) => AT.get(i)), (r) => [r.a, r.in])],
  law: { body: kid.law.body, things: grown.law.things },
};
fs.writeFileSync(at('lived-child.json'), JSON.stringify(child));
for (const [n, l] of [['다 자란 이', grown], ['여섯 살', child]]) console.log(`${n}: 겪은 것 ${new Set(l.look.map((q) => q.g)).size}가지, 모습 ${l.look.length}, 물건끼리 ${l.things.length}줄, 몸 ${l.body.length}줄, 손 ${l.hands.length}줄`);
process.exit(0);
