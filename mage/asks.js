// 부탁을 듣는 쪽 — 부탁은 그 행위를 제 후보에 넣거나, 이미 있는 후보의 점수를 올린다. 할지 말지는 다른 후보와 비교해서 정한다. 세계를 모른다.
import { trust } from './mind.js'; import { actOf } from './acts.js'; import { thing } from './own.js';
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const asksOf = (me, now, s_) => me.said.filter((s) => s !== s_ && s.c.m === '바람' && s.by !== me.key && !s.done && (s.c.s === me.key || s.c.s === '모두')).map((s) => ({ s, a: actOf(s.c, s.by), neg: !!s.c.neg })).filter((q) => q.a && now - q.s.t < (q.a.do === '옮김' ? 28 : q.a.to?.x != null ? 26 : 7));
// 후보로 하려는 일이 어떤 행위인가
export const deedOf = (c) => { const a = c.act; return a.do === 'fight' ? { do: '때림', whom: '늑대' } : a.do === 'hurl' ? { do: '던짐', whom: '늑대' } : a.do === 'give' ? { do: '옮김', what: a.k, to: { to: a.to } } : a.do === 'enter' ? { do: '이동', to: { in: true } } : c.q ? { do: '이동', to: { x: c.q.x, z: c.q.z } } : null; };
const same = (d, a) => d && d.do === a.do && (a.whom == null || d.whom === a.whom) && (a.what == null || d.what === a.what) && (a.to?.to == null || d.to?.to === a.to.to) && (a.to?.x == null || d.to?.x != null && D(d.to, a.to) < 2.6) && (a.to?.in == null || a.to.in === d.to?.in) && a.to?.by == null;
export function weigh(me, B, now, o) { // 새 후보
  const { go, foes, inn, care, last } = o, T = me.T; for (const { s, a, neg } of asksOf(me, now)) { if (neg) continue; const j = B.folk.find((k) => k.who === s.by), g = (13 + 26 * (j ? care(me, j) : 0.1) + 4 * T.다정) * Math.min(1, trust(me, s.by, now) / 0.72), add = (id, q, act, plus) => { go(id, q, act, { tag: '부탁' }, plus); last().ask = s; };
    if (a.do === '이동' && a.to.x != null && !inn) { if (D(me, a.to) < 1.1) s.met ??= now; if (s.met && now - s.met > 10) { s.done = true; continue; } // 간 자리에 얼마쯤 머문다
      add('가기:부탁한 데', a.to, { do: 'go', x: a.to.x, z: a.to.z, near: 0.7 }, g); }
    if (a.do === '옮김' && !inn) { const w = thing(me, a.what), to = a.to.to; if (!w || w.with === to) { if (w && w.with === to) s.met = s.done = now; continue; } const cost = w.of === me.key ? 1 + (w.arms ? 16 : 0) + (w.at === 'grip' ? 8 : 0) : w.of && w.of !== to ? 6 + 14 * me.W.아낌 : 0, r = B.folk.find((k) => k.who === to && !k.in && !k.lost) ?? me.things.get('일터:' + to);
      if (w.with === me.key) { if (r) add('가기:건네러', r, { do: 'give', k: w.key, to, x: r.x, z: r.z, free: w.of !== to }, g - cost); } else if (w.at === 'ground') add('가기:줍기', w, { do: 'pick', k: w.key, x: w.x, z: w.z }, g - cost); else { const h = w.with && B.folk.find((k) => k.who === w.with && !k.in && !k.lost); if (h) add('가기:가져오러', h, { do: 'grab', from: w.with, k: w.key, x: h.x, z: h.z }, g - cost - (w.of === w.with ? 30 + 30 * me.W.아낌 : 0)); } } } void foes;
}
// 이미 있는 후보: 부탁한 행위면 올리고, 하지 말라고 했으면 내린다
export function sway(me, B, now, list, care) { for (const { s, a, neg } of asksOf(me, now)) { const j = B.folk.find((k) => k.who === s.by), g = (9 + 26 * (j ? care(me, j) : 0.1)) * trust(me, s.by, now); for (const c of list) { if (c.ask || c.act.do === 'say' || !same(deedOf(c), a)) continue; c.V += neg ? -g : ['때림', '던짐'].includes(a.do) || a.do === '옮김' ? g : 0; if (!neg && a.do !== '이동') c.ask = s; } } }
