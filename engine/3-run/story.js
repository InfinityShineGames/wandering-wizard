// 이야기 규칙은 세계의 사실과 시계만 읽는다. 장 번호나 특정 의뢰 순서는 없다.
import { refresh } from './progress.js';

export function advanceStory(G) {
  const s = G.meta.prog, r = s.roam, story = G.data.requests.roam?.story;
  if (!r || !story) return;
  const facts = r.facts ??= {};
  const seen = k => (facts[k] || 0) > 0;
  const done = k => (r.done?.[k] || s.req.done[k] || 0) > 0;
  const now = (s.clock.day - 1) * G.C.PROG.SLOTS.length + s.clock.slot;
  const arrived = a => {
    const t = r.storyAt?.[a.id];
    return t && now - ((t.day - 1) * G.C.PROG.SLOTS.length + t.slot) >= a.slots;
  };
  let changed = false, again = true;
  // 양의 사실은 한 번만 생긴다. 연쇄 규칙은 같은 시점에서 고정점까지 평가한다.
  while (again) {
    again = false;
    for (const rule of story.rules) {
      const key = 'story:' + rule.id, w = rule.when;
      if (seen(key) || (w.day != null && s.clock.day < w.day) ||
        (w.all && !w.all.every(seen)) || (w.any && !w.any.some(seen)) ||
        (w.none && w.none.some(seen)) || (w.doneAny && !w.doneAny.some(done)) || (w.after && !arrived(w.after))) continue;
      facts[key] = 1;
      (r.storyAt ??= {})[rule.id] = {day:s.clock.day, slot:s.clock.slot};
      for (const id of rule.open || []) s.places.open[id] = true;
      changed = again = true;
    }
  }
  if (changed) {
    refresh(G.C,s);
    G.saveDirty = G.dirty.meta = G.dirty.screen = true;
  }
}
