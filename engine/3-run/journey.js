import { travelSlots } from './places.js';
import { nowOf } from './worldclock.js';

export function grant(C, m, item) {
  const { type, key } = item;
  if (type === 'relic') {
    m.collection ??= [...m.relics];
    if (m.collection.includes(key)) return false;
    m.collection.push(key);
    if (m.relics.length < C.RELIC_SLOTS) m.relics.push(key);
  } else if (type === 'equip') {
    if (m.equip.includes(key)) return false;
    m.equip.push(key);
  } else if (type === 'book') {
    if (m.books[key]) return false;
    m.books[key] = true;
  } else m.pieces.push({ type, key, lv: 1 });
  return true;
}

const tokenFor = (id, item) => JSON.stringify([id, item.result, item.type, item.key]);
export function remaining(C, m, id) {
  return (C.PROG.REQUESTS[id]?.loot || []).filter(item => !m.claimed?.includes(tokenFor(id,item))
    && !(item.type === 'equip' && m.equip.includes(item.key))
    && !(item.type === 'relic' && (m.collection || m.relics).includes(item.key))
    && !(item.type === 'book' && m.books[item.key]));
}

export function claim(G, result) {
  return claimFor(G, G.run.mi, result);
}

export function claimFor(G, id, result) {
  const m = G.meta, gifts = [];
  for (const item of G.C.PROG.REQUESTS[id]?.loot || []) {
    const token = tokenFor(id, item);
    if (item.result !== result || m.claimed?.includes(token)) continue;
    (m.claimed ??= []).push(token);
    if (grant(G.C, m, item)) gifts.push(item);
  }
  return gifts;
}

// The route and departure time determine the offer. Opening the map consumes no RNG.
export function encounter(C, m, to) {
  const s = m.prog, events = C.PROG.EVENTS;
  if (!events.length || !s.tut || s.at === to || !s.places.open[to]) return null;
  const index = nowOf(C, s.clock) + travelSlots(C, s.at, to) + C.PROG.PLACE_ORDER.indexOf(to);
  const e = events[index % events.length];
  if (e.once && m.encounters?.includes(e.id)) return null;
  return e;
}
