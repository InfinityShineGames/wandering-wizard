// 겪은 것을 방들이 함께 쓰는 처음 기억으로 엮는다: node rooms/gather.mjs → rooms/lived.json · rooms/lived-child.json
// 다 자란 이: 마을 사람이 벌써 겪은 것(engine/test/lived.json)에 방의 것을 겪은 줄(run/raise/rooms-few.json)을 잇는다. 벌써 겪은 것은 다시 안 겪었으므로 그 줄을 그대로 둔다
// 여섯 살: 물건끼리의 일은 누가 보든 같으므로 그대로 받고, 몸의 줄은 제 몸으로 겪은 것(rooms-few-아이.json)만 둔다. 겪은 횟수는 산 햇수만큼으로 줄인다
import fs from 'node:fs';
import { apart, many, rough } from '../engine/2-mind/lore.js';
import { BODY } from './people.js';
import { heft } from '../tools/raise.mjs';
const at = (f) => new URL(f, import.meta.url),
  read = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8')),
  /* 다 자란 이가 산 햇수: 시험의 여느 사람(kit.js 의 man) */ YEARS = 30,
  /* 같은 것의 모습 가운데 가장 가까운 것 */ near = (l, L) => L.map((q, i) => [q.g === l.g || q.like === l.like ? apart(rough(q), rough(l)) + (l.n && q.n ? many(l.n, q.n) : 0) : Infinity, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0],
  /* 줄의 번호를 바꾼다. 갈 데가 없는 줄은 버린다 */ turned = (L, to) =>
    L.flatMap((r) => {
      const o = { ...r };
      for (const n of ['a', 'b', 'in']) if (r[n] !== undefined && (o[n] = to(r[n])) === undefined) return [];
      if (r.then) o.then = r.then.map(([t, j, ...x]) => [t, to(j), ...x]).filter((q) => q[1] !== undefined && q[1] !== o.a);
      return [o];
    }),
  /* 가장 닮은 하늘 */ skyward = (S, L, W) => S.map((s) => L.map((o, i) => [apart(rough(o.sky), rough(s.sky), W), i]).sort((a, b) => a[0] - b[0])[0][1]),
  uniq = (L, key) => [...new Map(L.map((r) => [JSON.stringify(key(r)), r])).values()];
const OLD = read('../engine/test/lived.json'),
  NEW = read('../run/raise/rooms-few.json'),
  /* 겪은 때의 낱말(g)이 달라졌어도 이름이 같으면 같은 것이다 */ had = (l) => OLD.look.some((q) => q.g === l.g || q.like === l.like),
  /* 새로 겪은 모습은 뒤에 잇고, 벌써 겪은 것의 모습은 그 가운데 가장 가까운 것으로 */ TO = [];
let n = OLD.look.length;
for (const l of NEW.look) TO.push(had(l) ? near(l, OLD.look)[1] : n++);
const fresh = (i) => i === undefined || TO[i] >= OLD.look.length,
  sky = skyward(NEW.skies, OLD.skies, OLD.weigh.sky),
  mine = (r) => (r.a !== undefined && fresh(r.a)) || (r.b !== undefined && fresh(r.b)) || (r.in !== undefined && fresh(r.in)),
  to = (i) => TO[i];
const grown = {
  ...OLD,
  look: [...OLD.look, ...NEW.look.filter((_, i) => fresh(i)).map((l) => ({ ...l, ...(l.via === undefined ? {} : { via: TO[l.via] }) }))],
  things: [...OLD.things, ...uniq(turned(NEW.things.filter(mine), to).filter((r) => r.b === undefined || r.then?.length || r.back).map((r) => (r.sky === undefined ? r : { ...r, sky: sky[r.sky] })), (r) => [r.a, r.b, r.put, r.sky])],
  body: [...OLD.body, ...turned(NEW.body.filter((r) => r.b !== undefined && fresh(r.b)), to)],
  hands: [...OLD.hands, ...uniq(turned(NEW.hands.filter(mine), to), (r) => [r.a, r.in])],
  law: { ...OLD.law, rooms: NEW.law.body },
};
/* 모습의 칸마다의 무게는 엮은 것 모두에서 다시 센다. 얼마나가 아무것도 가르지 않는 냄새는 났나 안 났나만 적는다: 연기는 짙기가 네 곱씩이라 그대로 두면 마음이 모습에 번호를 못 매긴다 */ grown.weigh = { ...OLD.weigh, look: heft(grown, grown.look.map((l) => ({ pair: l.via === undefined })), []) };
for (const l of grown.look) for (const n in l.smell) if (grown.weigh.look['smell.' + n] === 0) l.smell = { ...l.smell, [n]: 1 };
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
