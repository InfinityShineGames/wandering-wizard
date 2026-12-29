// 벌써 겪은 것(OLD)에 새로 겪은 줄(NEW, tools/raise.mjs 가 run/raise 에 쓴 것)을 잇는다. 장면 방(rooms/gather.mjs)과 네 땅(tools/inherit.mjs)이 함께 쓴다
// 벌써 겪은 것은 다시 안 겪었으므로 그 줄을 그대로 둔다
import { apart, many, rough } from '../engine/2-mind/lore.js';
import { heft } from './raise.mjs';
export const /* 같은 것의 모습 가운데 가장 가까운 것 */ near = (l, L) => L.map((q, i) => [q.g === l.g || q.like === l.like ? apart(rough(q), rough(l)) + (l.n && q.n ? many(l.n, q.n) : 0) : Infinity, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0],
  /* 줄의 번호를 바꾼다. 갈 데가 없는 줄은 버린다 */ turned = (L, to) =>
    L.flatMap((r) => {
      const o = { ...r };
      for (const n of ['a', 'b', 'in']) if (r[n] !== undefined && (o[n] = to(r[n])) === undefined) return [];
      if (r.then) o.then = r.then.map(([t, j, ...x]) => [t, to(j), ...x]).filter((q) => q[1] !== undefined && q[1] !== o.a);
      return [o];
    }),
  /* 가장 닮은 하늘 */ skyward = (S, L, W) => S.map((s) => L.map((o, i) => [apart(rough(o.sky), rough(s.sky), W), i]).sort((a, b) => a[0] - b[0])[0][1]),
  uniq = (L, key) => [...new Map(L.map((r) => [JSON.stringify(key(r)), r])).values()];
// 새로 겪은 줄을 이은 것. name 은 새 줄을 겪은 때의 법칙 지문을 적을 이름
export const join = (OLD, NEW, name) => {
  const /* 겪은 때의 낱말(g)이 달라졌어도 이름이 같으면 같은 것이다 */ had = (l) => OLD.look.some((q) => q.g === l.g || q.like === l.like),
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
    law: { ...OLD.law, [name]: NEW.law.body },
  };
  /* 모습의 칸마다의 무게는 엮은 것 모두에서 다시 센다. 얼마나가 아무것도 가르지 않는 냄새는 났나 안 났나만 적는다: 연기는 짙기가 네 곱씩이라 그대로 두면 마음이 모습에 번호를 못 매긴다 */ grown.weigh = { ...OLD.weigh, look: heft(grown, grown.look.map((l) => ({ pair: l.via === undefined })), []) };
  for (const l of grown.look) for (const n in l.smell) if (grown.weigh.look['smell.' + n] === 0) l.smell = { ...l.smell, [n]: 1 };
  return grown;
};
