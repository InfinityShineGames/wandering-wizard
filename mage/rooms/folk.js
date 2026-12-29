// 방에 서는 사람. 제 몸으로 겪은 처음 기억을 갖고 서고, 시킨 몸짓이 있으면 그것을 먼저 하고, 끝나면 제 앎대로 고른다
// 무엇을 아는지는 손으로 적지 않는다. rooms/lived.json(다 자란 몸)과 rooms/lived-child.json(여섯 살 몸)은 tools/raise.mjs 가 겪게 해서 얻고 gather.mjs 가 엮은 것이다
import GROWN from './lived.json' with { type: 'json' };
import CHILD from './lived-child.json' with { type: 'json' };
import { live } from '../engine/test/live.js';
import { ground as flat, wild } from '../engine/test/kit4.js';
import { load } from '../engine/0-land/load.js';
import { seen } from './things.js';
const { known: K, truth: B } = load('brook');
// 그 재질의 것을 겪은 적 없는 이의 앎. 겪은 모습과 그 줄을 함께 덜고 번호를 다시 매긴다. 하늘과 제 몸을 살아 본 것은 그대로다
export const without = (lived, mats) => {
  const at = new Map(),
    look = [];
  lived.look.forEach((l, i) => !mats.includes(l.g.split(' ')[0]) && at.set(i, look.push(l) - 1));
  const has = (r) => ['a', 'b', 'in'].every((n) => r[n] === undefined || at.has(r[n])),
    as = (r) => ({ ...r, ...Object.fromEntries(['a', 'b', 'in'].filter((n) => r[n] !== undefined).map((n) => [n, at.get(r[n])])), ...(r.then ? { then: r.then.filter((q) => at.has(q[1])).map(([t, j, ...x]) => [t, at.get(j), ...x]) } : {}) });
  return { ...lived, look: look.map(({ via, ...l }) => ({ ...l, ...(at.has(via) ? { via: at.get(via) } : {}) })), things: lived.things.filter(has).map(as).filter((r) => r.l || r.then?.length || r.back), body: lived.body.filter(has).map(as), hands: lived.hands.filter(has).map(as) };
};
/* 겪은 몸에 가장 가까운 것을 받는다 */ export const knows = (kg = 63, not) => ((l) => (not?.length ? without(l, not) : l))(structuredClone(Math.abs(kg - 18) < Math.abs(kg - 63) ? CHILD : GROWN));
/* 여기 놓인 것과 고인 것의 재질들. 처음 보는 이는 이것들을 겪은 적이 없다 */ export const mats = (first, kinds, ground) => [...new Set([...first.map((o) => o.kind), ...(ground?.wet ?? []).filter(Boolean)].map((k) => kinds[k]?.mat).filter(Boolean))];
// plans { 열쇠: [차례, …] } 시킨 것. fresh 면 여기 있는 것을 처음 보는 이다. sky 를 대면(null 도) 불과 물이 있는 하늘 아래다
export const folk = (people, first, plans = {}, { more = {}, ground = flat(), sky, light = [], fresh } = {}) => {
  const M = sky === undefined ? more : wild(sky, more),
    w = live(people, first, { ground, force: plans, more: { ...M, kinds: seen({ /* 겪을 때 입고 있던 것과 타고 남는 것은 이름이 있어야 한다 */ 옷: K.kinds.옷, [K.cinder]: K.kinds[K.cinder], ...M.kinds }), truth: { 옷: B.kinds.옷, ...M.truth }, known: { uses: K.uses, leaky: K.leaky, cinder: K.cinder, lived: knows(people[0]?.kg, fresh && mats(first, M.kinds, ground)), ...more.known } } }),
    { own, from } = w.bench,
    find = (kind, n = 0) => own.things.read.all().filter((o) => o.kind === kind)[n];
  for (const [kind, n] of light) {
    /* 타는 것은 뜨겁다 */ own.things.do.turn(find(kind, n).k, { heat: Math.max(0, 500 - (find(kind, n).s.heat ?? 0)) });
    own.fire.do.light({ k: find(kind, n).k, t: own.time.read.now() });
  }
  return { ...w, find, fires: () => from.burn.fires() };
};
