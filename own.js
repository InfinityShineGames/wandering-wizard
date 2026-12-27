// 지닌 것에 대한 기억 — 누구 것인지, 지금 어디 있는지, 없어지면 누가 가져갔을지. 모두 그 사람이 만져 보고, 보고, 들은 것에서 나온다. 틀릴 수 있다. 세계를 모른다.
import { expect, trust, link } from './mind.js';
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), claim = (s) => s.c.m !== '바람' && s.c.m !== '모름', ON = ['grip', 'hand', 'belt'];
export const thing = (me, k) => me.things.get('것:' + k), things = (me) => [...me.things.values()].filter((w) => w.what === '것');
const set = (me, o, q, now) => { let w = thing(me, o.k); if (!w) me.things.set('것:' + o.k, (w = { what: '것', key: o.k, name: o.name, fixed: true, x: o.x ?? me.x, z: o.z ?? me.z })); if (o.arms != null) w.arms = o.arms; Object.assign(w, q, { t: now }); return w; };
export const armedBy = (me) => things(me).some((w) => w.with === me.key && w.arms && ON.includes(w.at)); // 무기가 있다고 여기나. 정말 있는지는 손을 대 봐야 안다
const had = (l, k) => l.a === '지님' && l.f.by === k;
export const thief = (me, k, now) => (me.links.some((l) => had(l, k)) ? expect(me, '지님', { by: k }, '훔침', now, 0.05, 0.4) : 0);
function back(me, w, by, now, mark) { w.lost = null; w.said = null; for (const m of me.marks) if (m.what === '들고있음' && m.key === w.key && m.by !== me.key) m.what = '훔쳤었음'; me.marks = me.marks.filter((m) => !(m.key === w.key && ['없어짐', '들고있음', '낯선것', '돌려받음', '찾음'].includes(m.what))); for (const m of me.marks) if (m.what === '훔침' && m.key === w.key) m.what = '훔쳤었음'; if (by && by !== me.key) { link(me, '지님', { by }, { 훔침: 0 }, now, 1.2); mark({ what: '돌려받음', key: w.key, name: w.name, by, x: me.x, z: me.z, imp: 0.6 }); } else mark({ what: '찾음', key: w.key, name: w.name, x: me.x, z: me.z, imp: 0.6 }); }
export function own(me, got, now, mark, up) {
  const near = (me.near ??= []); for (const p of got.seen) if (p.who && p.d < 2.3) { const l = near.findLast((n) => n.who === p.who); if (l && now - l.t1 < 1.5) l.t1 = now; else near.push({ who: p.who, t0: now, t1: now }); } while (near[0] && now - near[0].t1 > 90) near.shift();
  const P = (me.pairs ??= []), S = got.seen.filter((p) => p.who); for (const a of S) for (const b of S) if (a.who !== b.who && D(a, b) < 2) { const l = P.find((n) => n.a === a.who && n.b === b.who); if (l) l.t = now; else P.push({ a: a.who, b: b.who, t: now }); }
  if (me.kin === 'wolf') return;
  // 남이 하는 것을 보았다
  for (const s of got.takes ?? []) { const w0 = thing(me, s.k), of = w0?.of;
    if (s.how === 'pick') { set(me, s, { with: s.by, at: 'hand', x: s.x, z: s.z }, now); continue; }
    if (s.how === 'gave') { const w = set(me, s, { with: s.to, at: s.to === me.key ? s.slot ?? 'grip' : 'hand', x: s.x, z: s.z, sure: now }, now); if (s.to === me.key) { w.from = s.by; up(0.55, '건네받음'); if (w.of === me.key) back(me, w, s.by, now, mark); } else { if (s.by === w.of) w.gave = s.to; if (s.to === w.of) { w.said = null; me.marks = me.marks.filter((m) => !(m.key === w.key && ['들고있음', '훔침'].includes(m.what))); if (s.by) link(me, '지님', { by: s.by }, { 훔침: 0 }, now, 0.7); } } continue; }
    if (s.how === 'stow') { const w = set(me, s, { with: s.from, at: 'in', x: s.x, z: s.z, sure: now }, now); if (s.from === me.key) up(0.8, '누가 무엇을 넣음'); if (s.by) mark({ what: '넣음', key: s.k, name: w.name, by: s.by, on: s.from, of: w.of ?? null, x: s.x, z: s.z, imp: 0.95 }); up(0.6, '넣는 것을 봄'); continue; }
    if (of && s.by === of || of === undefined && s.from == null || of != null && s.from !== of) { set(me, s, { with: s.by, at: 'hand', x: s.x, z: s.z }, now); continue; } // 제 것을 되찾는 것은 훔치는 것이 아니다
    const w = set(me, s, { with: s.by, at: 'hand', x: s.x, z: s.z, sure: now }, now); w.of ??= s.from; if (w.of === me.key) { w.lost = now; w.with = s.by; } else w.said = now; if (s.by) { mark({ what: '훔침', key: s.k, name: w.name, by: s.by, of: w.of, x: s.x, z: s.z, imp: 1 }); link(me, '지님', { by: s.by }, { 훔침: 1 }, now, 1); } up(0.95, w.of === me.key ? '빼 가는 것을 느낌' : '빼 가는 것을 봄');
  }
  // 내 몸을 만져 본 것
  for (const h of got.touch ?? []) {
    for (const o of h.L) { const w0 = thing(me, o.k), was = w0?.with === me.key, w = set(me, o, { with: me.key, at: h.at, x: me.x, z: me.z, sure: now }, now); if (w.of === undefined) w.of = null; if (w.of === me.key && w.lost) back(me, w, w.from ?? null, now, mark); w.from = was ? w.from : null; if (!was && h.at === 'in' && w.of !== me.key) { mark({ what: '낯선것', key: o.k, name: o.name, of: w.of, x: me.x, z: me.z, imp: 0.9 }); up(0.7, '모르는 것이 들어 있음'); } }
    for (const w of things(me)) if (w.with === me.key && w.at === h.at && !h.L.some((o) => o.k === w.key)) { w.with = null; w.at = null; if (me.fell?.k === w.key && now - me.fell.t < 5) { Object.assign(w, { at: 'ground', x: me.x, z: me.z, hot: !!me.fell.hot, lost: w.of === me.key ? now : null }); continue; } if (w.of === me.key) { w.lost = now; mark({ what: '없어짐', key: w.key, name: w.name, of: me.key, x: w.x, z: w.z, since: w.sure ?? 0, imp: 0.9, clear: new Set() }); up(0.95, '있어야 할 것이 없음'); } }
  }
  // 눈에 보이는 것
  for (const o of got.own ?? []) { const w0 = thing(me, o.k), was = w0?.with, w = set(me, o, { x: o.x, z: o.z }, now); if (o.who) { if (w.of === undefined) w.of = o.who; const fresh = was !== o.who || o.found && w.at !== 'seen'; w.with = o.who; w.at = o.found ? 'seen' : o.at; if (w.of === o.who) { w.said = null; continue; }
      if (w.of === me.key && w.gave !== o.who) { w.lost ??= now; if (!mark({ what: '들고있음', key: o.k, name: w.name, by: o.who, of: me.key, x: o.x, z: o.z, imp: 0.95 }) && fresh) { up(0.9, '내 것을 든 사람을 봄'); link(me, '지님', { by: o.who }, { 훔침: 1 }, now, 0.7); } } else if (w.of && w.said && w.gave !== o.who && fresh) { mark({ what: '들고있음', key: o.k, name: w.name, by: o.who, of: w.of, x: o.x, z: o.z, imp: 0.95 }); up(0.6, '남의 것을 든 사람을 봄'); }
    } else { if (w.of === undefined) w.of = null; if (w.of === me.key && w.with !== null) w.lost ??= now; const f = w.at !== 'ground'; w.with = null; w.at = 'ground'; if (w.of === me.key && f) { w.lost ??= now; up(0.65, '내 것이 떨어진 것을 봄'); } } }
  for (const w of things(me)) if (w.at === 'ground' && now - w.t > 1 && D(w, me) < 2) { w.at = null; if (w.hot || me.fires.some((f) => D(f, w) < 2.5)) w.lost = null; } // 가 보니 없다
}
// 정말 가져갔던 일을 알고 있으면, 되찾은 뒤에 들은 말도 틀린 말이 아니다
export const knew = (me, c) => me.marks.some((m) => ['훔침', '훔쳤었음', '돌려받음', '들고있음'].includes(m.what) && m.key === c.key && m.by === c.s);
// 들은 말에서 물건에 대한 것만 받는다
export function hearOwn(me, s, now, mark) { const c = s.c, k = c.key; if (!k || !['없어졌다', '가져갔다', '가지고있다', '넣었다', '건넸다', '들어있다', '찾았다'].includes(c.v) || c.m === '모름' && c.v !== '가져갔다') return; const w = set(me, { k, name: c.item, x: s.x, z: s.z }, {}, thing(me, k)?.t ?? now), r = trust(me, s.by, now); if (c.of !== undefined && w.of === undefined) w.of = c.of; if (c.v === '찾았다') { w.said = null; if (w.of !== me.key) { w.with = s.by; me.marks = me.marks.filter((m) => !(m.key === k && m.what === '들고있음')); } return; } if (w.of !== me.key) w.said = now; if (c.m === '모름') return; if (w.of === me.key && w.with === me.key && ['가져갔다', '가지고있다', '넣었다'].includes(c.v) && c.s !== me.key) { if (!c.neg && !c.was && r >= 0.3 && !knew(me, c)) me.check = w.at; return; } if (c.v === '없어졌다') { for (const m of me.marks) if (m.what === '훔침' && m.key === k) m.told.delete(s.by); if (w.with && w.with !== w.of && w.with !== me.key) mark({ what: '들고있음', key: k, name: w.name, by: w.with, of: w.of, x: w.x, z: w.z, imp: 0.95 }); return; } if (r < 0.3 || c.neg) return;
  if (c.v === '건넸다') { if (c.on === me.key) me.check = 'belt'; else { w.with = c.on; w.at = 'hand'; if (c.on === w.of) w.said = null; } return; }
  if (c.v === '들어있다') { w.with = s.by; w.at = 'in'; w.openly = s.by; } if (c.v === '넣었다') { w.with = c.on; w.at = 'in'; w.openly = c.on; } if (c.v === '가지고있다') w.with = c.s; if ((c.v === '가져갔다' || c.v === '넣었다') && c.s !== me.key) { if (w.of !== me.key && !w.with) w.with = c.s; if (c.m !== '들음' || c.by !== me.key) link(me, '지님', { by: c.s }, { 훔침: 1 }, now, 0.55 * r); } }
// 누가 가져갔을까: 보았나, 들었나, 그때 곁에 있었나, 전에도 그랬나
export function suspects(me, w, now) {
  const m = me.marks.find((q) => q.what === '없어짐' && q.key === w.key), out = [], ids = new Set(['w', ...[...me.things.values()].filter((t) => t.what === '일터').map((t) => t.key), ...me.seen.map((t) => t.who)].filter((k) => k && k !== me.key)); let all = 0.1;
  for (const who of ids) { let s = 0, why = null, by = null; if (w.with === who) { s = 6; why = '보임'; } else if (me.marks.some((q) => q.what === '훔침' && q.key === w.key && q.by === who)) { s = 6; why = '봄'; }
    if (m) { let c = 0; for (const n of me.near ?? []) if (n.who === who) c += Math.max(0, Math.min(n.t1, m.t) - Math.max(n.t0, m.since - 0.5) + 0.8); c = c > 0 && n0(me, who, m) ? 1 - Math.exp(-c / 2) : 0; let via = null; for (const q of me.said) if (q.c.v === '곁에있었다' && q.c.s === who && q.t > m.t && claim(q)) { const v = 0.8 * trust(me, q.by, now); if (v > c) { c = v; via = q.by; } } const v = c * expect(me, '지님', { by: who }, '훔침', now, 0.22, 0.6); if (v > s) { s = v; why = via ? '곁말' : '곁'; by = via; } }
    for (const q of me.said) if (q.c.key === w.key && claim(q) && q.by !== who && now - q.t < 60) { if (['가져갔다', '넣었다'].includes(q.c.v) && q.c.s === who && !q.c.neg) { const v = 1.5 * trust(me, q.by, now) ** 1.5; if (v > s) { s = v; why = '들음'; by = q.by; } }   else if (q.c.neg && q.c.s === who) s *= 1 - 0.5 * trust(me, q.by, now); } else if (q.c.key === w.key && q.by === who && q.c.v === '가져갔다' && q.c.s === who) s *= q.c.neg ? 1 - 0.5 * trust(me, who, now) : 4;
    if (m?.clear?.has(who) && w.with !== who) s *= 0.12; if (s > 0.01) { out.push({ who, s, why, by }); all += s; } }
  for (const o of out) o.p = o.s / all; return out.sort((a, b) => b.p - a.p);
}
const n0 = (me, who, m) => me.near.some((n) => n.who === who && n.t1 > m.since - 0.5 && n.t0 < m.t);
// 물건 때문에 하려는 일
export function claims(me, B, now, o) {
  const { say, told, inn, calm, foes, good } = o, go = (id, q, act, f, plus) => o.go(id, q, act, { ...f, tag: '물건' }, plus), W = me.W, T = me.T, V = (v) => v * calm; if (inn) return;
  for (const w of things(me)) {
    const j = w.with && w.with !== me.key ? B.folk.find((k) => k.who === w.with && !k.in && !k.lost) : null;
    if (w.of === me.key && w.lost && now - w.lost < 160 && w.with !== me.key) { const v = 12 + 12 * (w.arms ? 1 : 0) + 8 * W.일;
      if (w.at === 'ground') { go('가기:줍기', w, { do: 'pick', k: w.key, x: w.x, z: w.z }, {}, V(v + 6) + (w.arms && foes.length ? 14 * T.의지 : 0)); continue; }
      const S = suspects(me, w, now), s = S[0], m = me.marks.find((q) => q.what === '없어짐' && q.key === w.key), at = s && B.folk.find((k) => k.who === s.who && !k.in && !k.lost), c = { o: w.name, item: w.name, key: w.key, of: me.key };
      if (m && !m.told.size && !told('없' + w.key, 30) && now - m.t < 12) say('없어졌다', V(40), [{ s: w.name, v: '없어졌다', ...c, m: '봄' }], { loud: 1.25, keys: ['없' + w.key], mark: m, tell: [me.key] });
      if (j) { const d = D(j, me); if (w.openly !== w.with && !told('내놔' + w.key, 9)) { if (d < 4.5) say('내놔라', V(30), [{ s: w.with, v: '내놓는다', ...c, m: '바람', to: w.with }], { loud: 1.3, keys: ['내놔' + w.key] }); else go('가기:따지러', j, { do: 'go', x: j.x, z: j.z, near: 2.6, run: true }, {}, V(v)); } if ((T.의지 > 0.45 && told('내놔' + w.key, 60)) || w.openly === w.with) go('가기:되찾기', j, { do: 'grab', from: w.with, k: w.key, x: j.x, z: j.z }, {}, V(v * (0.6 + T.의지))); }
      else if (at && s.p > 0.3) { const k = '의심' + w.key + s.who, d = D(at, me); if (!told(k, 50)) { if (d < 3.4) say('따진다', V(26 * s.p + 8), [{ s: s.who, v: '가져갔다', ...c, m: '모름', hole: 'yn', k: '없' + w.key + s.who, why: s.why, by: s.by, to: s.who }], { loud: 1.15, keys: [k], ask: { k: '없' + w.key + s.who, c, to: s.who } }); else go('가기:따지러', at, { do: 'go', x: at.x, z: at.z, near: 2.3 }, {}, V(v * (0.5 + s.p))); } else if (m && at.t.L.pack && !m.clear.has(s.who) && !told(k, 2.4)) go('가기:뒤지기', at, { do: 'search', from: s.who, k: w.key, x: at.x, z: at.z }, {}, V(v)); }
      if (m && !m.done && !j) go('가기:찾으러', m, { do: 'go', x: m.x, z: m.z, near: 0.8, slow: true, mark: m }, {}, V(v * 0.75)); continue; }
    // 남의 것을 갖고 있거나, 찾던 것이 떨어져 있다
    if (w.of && w.of !== me.key && w.with === me.key) { const t = B.folk.find((k) => k.who === w.of && !k.in && !k.lost) ?? me.things.get('일터:' + w.of); if (t) go('가기:돌려주러', t, { do: 'give', k: w.key, to: w.of, x: t.x, z: t.z }, {}, V(9 + 20 * W.아낌 + (me.said.some((q) => q.c.v === '내놓는다' && q.c.key === w.key && now - q.t < 9) ? 14 : 0))); }
    else if (w.at === 'ground' && w.said && w.of && w.of !== me.key && now - w.t < 40 && w.kg < me.arm.lift) go('가기:줍기', w, { do: 'pick', k: w.key, x: w.x, z: w.z }, {}, V(6 + 16 * W.아낌));
    // 늑대가 있는데 빈손이고, 무기가 있으면 덜 다친다고 기억한다
    if (foes.length && !me.armed && w.arms && w.at === 'ground' && w.of !== me.key && D(w, me) < 6 && now - w.t < 40) { me.armed = true; const g = good(); go('가기:줍기', w, { do: 'pick', k: w.key, x: w.x, z: w.z }, {}, 0); me.armed = false; void g; }
  }
}
// 전할 말
export function newsOwn(me, m) { if (m.what === '들고있음' && thing(me, m.key)?.with !== m.by) return null; const heard = m.from ? { m: '들음', by: m.from } : { m: '봄' }, c = { o: m.name, item: m.name, key: m.key, of: m.of }; return m.what === '없어짐' ? { s: m.name, v: '없어졌다', ...c, of: me.key, m: '봄' } : m.what === '훔침' ? { s: m.by, v: '가져갔다', ...c, ...heard } : m.what === '들고있음' ? { s: m.by, v: '가지고있다', was: (me.B?.now ?? 0) - (thing(me, m.key)?.t ?? 0) > 4, ...c, ...heard } : m.what === '넣음' ? { s: m.by, v: '넣었다', ...c, on: m.on, ...heard } : m.what === '낯선것' ? { s: m.name, v: '들어있다', ...c, m: '봄' } : m.what === '돌려받음' ? { s: me.key, v: '고맙다', o: m.by, m: '여김' } : m.what === '찾음' ? { s: m.name, v: '찾았다', ...c, of: me.key, m: '봄' } : null; }
export function answerOwn(me, c, now, s) { if (c.v !== '가져갔다') return undefined; const w = thing(me, c.key), b = { o: c.item, item: c.item, key: c.key, of: c.of }; if (c.hole === 'yn') return c.s !== me.key ? null : w?.with === me.key ? { s: w.name, v: '들어있다', ...b, m: '봄' } : { s: me.key, v: '가져갔다', neg: true, ...b, m: '봄' };
  const m = me.marks.find((q) => ['넣음', '훔침'].includes(q.what) && q.key === c.key); if (m) return newsOwn(me, m); if (w?.with === me.key) return { s: w.name, v: '들어있다', ...b, m: '봄' }; if (w?.with && w.with !== c.of && w.with !== s.by) return { s: w.with, v: '가지고있다', was: now - w.t > 4, ...b, m: '봄' }; const p = (me.pairs ?? []).filter((q) => q.b === s.by && q.a !== me.key && now - q.t < 60).sort((a, b) => b.t - a.t)[0]; return p ? { s: p.a, v: '곁에있었다', ...b, m: '봄', on: s.by } : null; }
// 건네는 것을 받을까
export const accepts = (me, by, now, fear) => !(fear > 0.2) && thief(me, by, now) < 0.8;
