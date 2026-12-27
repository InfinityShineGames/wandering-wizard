// 말하고 듣는 마음. 말은 방향 · 크기 · 내용뿐이고, 내용은 사실이다(said.js). 들은 사람의 기억만 바뀌고, 무엇을 할지는 들은 사람이 정한다
// 제 기억과 지금 보이는 것(c)만 받는다. 세계는 받지 않는다
import { JOIN, STUFF as X, PEOPLE, HOMES } from './land.js';
import { TAKE, HAND, bid, nay, aye, ask, knows, feels, core, hole, head, isAsk } from './said.js';
import * as M from './mind.js';
import { rel, kin, isChild, press, powi, bel, belT, held, foods, drinks, tap, eff, target, lose, sum, crave, spot, note, staple, parch, heed, guess } from './mind.js';
import { together, face, named, liveAt, crew, bond, about } from './known.js';
import { ways } from './matter.js';
import { yields } from './course.js';
import { POS } from './nav.js';
import { sway, learnOf, feel } from './feel.js';
const P_ = (q) => 'p' + q,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  today = (t) => Math.floor(t / 1440);
const LACK = { 허기: '배고픔', 목마름: '목마름', 피로: '피곤' },
  most = (me) => ['허기', '목마름', '피로'].sort((a, b) => me.g[b] - me.g[a])[0];
// 말한 형편이 듣는 사람의 어느 앎이 되나
const SAID = { 배고픔: ['hun', 66], 목마름: ['dry', 72], 앓음: ['bad', 50], 추움: ['cold', 60] };

// 내 것이 저 사람 손으로 가는 일인가: 내가 건네거나, 저 사람이 집어 간다
const gift = (me, q, f) => f.x && ((f.a === HAND && f.w === me.id) || (f.a === TAKE && f.w === q));
// ---- 남이 바라는 일을 내가 할까. 무엇을 바라든 저울은 하나다: 그 사람을 위하는 마음과 내게 돌아오는 것에서, 드는 것과 꺼림을 뺀다. 몫은 잠정
export function willing(me, q, f, c) {
  const r = rel(me, q),
    T = me.t,
    g = me.g,
    warm = (r.like / 100) * 9 + T.인정 * 8 + T.믿음 * 1.5 - r.sore * 0.2 - (c.t - r.no < 14400 ? 7 * (0.5 + T.성미) : 0) - 4.5,
    toil = g.피로 * 0.05 + (c.busy ? 6 : 0) + (me.sick > 40 ? 20 : 0);
  if (gift(me, q, f)) {
    // 내 것이 줄어드는 일. 얼마나 아쉬운지는 지금 가진 것과 쓸 데에서, 반가움은 받을 것과 그 사람의 형편에서 나온다
    const mine = (s) => s === me.home || spot(me, s)?.own === me.home,
      have = f.from && (f.from !== me.home || f.w === q) ? bel(me, f.from, f.x) : held(me, f.x) + (me.at === me.home ? bel(me, me.home, f.x) : 0),
      hun = me.mem.seen[q]?.hun ?? 0,
      debts = me.mem.lent.filter((o) => o.to === q && c.t - o.t > 2880).length,
      gone = f.mk && Object.keys(me.mem.stock).some((s) => mine(s) && me.mem.stock[s][f.mk]?.top >= 1 && me.mem.stock[s][f.mk].n < 1);
    let n = Math.min(f.n, Math.floor(have));
    if (n < 1) return { yes: false, none: 1 };
    const v = (k) =>
      warm +
      (hun > 55 ? press(hun) * 0.16 * (0.5 + T.인정) : 0) +
      (f.give ? sum(me, f.give.x, f.give.n) * (k / f.n) + 5.5 : 0) +
      (f.mk ? Math.max(crave(me, f.mk), gone ? X[f.mk].val : 0) : 0) +
      (!eff(me, f.x).h && !f.give && have > target(me, f.x) + 6 ? 4 : 0) -
      lose(me, f.x, k) -
      debts * 5;
    while (n > 1 && v(n) <= 0) n = f.give ? 0 : n - 1;
    return n >= 1 && v(n) > 0 ? { yes: true, n } : { yes: false };
  }
  let v = warm;
  if (f.a === '말') v += 2;
  else if (f.of !== undefined && typeof f.of === 'number')
    v += (kin(me.id, f.of) ? 12 : rel(me, f.of).like * 0.1 + 3) - g.피로 * 0.02; /* 다른 사람을 위한 일이면 그 사람도 셈에 든다 */
  else if (f.a === '묵음')
    v = HOMES[me.home] ? -1 : warm + 4 + g.피로 / 15 + (c.h > 16 || c.dark > 0.3 ? 3.5 : 0) + (me.age < 18 ? 1 : 0) - 5 * T.겁;
  else if (f.a === '엶') v = me.aim ? 1 : -1;
  else if (f.a === '빔' || f.a === '붙듦') v += T.믿음 * 9 - T.겁 * 5;
  else v += T.부지런 * 3 - toil;
  return { yes: v > 0, v };
}
// 바라는 말을 들었다. 할 마음이 서면 하거나 그날을 마음에 두고, 아니면 바라지 않는다고 말한다
function bidden(me, q, f, c, say) {
  const y = willing(me, q, f, c),
    t = c.t;
  if (!y.yes) return say(y.none ? { ...nay(me.id, f), none: 1 } : nay(me.id, f));
  if (gift(me, q, f)) {
    const g = { ...f, n: y.n };
    (me.mem.let ??= {})[q] = { x: f.x, t }; // 가져가도 된다고 했다. 나중에 없어진 것을 보아도 까닭을 안다
    if (f.a === TAKE) {
      me.mem.lent.push({ to: q, x: f.mk ?? f.x, n: f.mk ? 1 : y.n, t });
      return say(bid(me.id, g)); // 그대가 가져가기를 바란다
    }
    return say(aye(me.id, g), { act: { give: { ...g, of: f.n } } });
  }
  if (f.a === '말') me.mem.say.push({ to: f.to, c: f.c, src: q, via: q, t });
  else if (f.a === TAKE) {
    /* 저기 있는 것을 함께 들어 달라 */ (me.mem.bid = (me.mem.bid ?? []).filter((b) => b.w !== q).slice(-3)).push({ w: q, f, t });
    me.think = 1;
  }
  else if (f.a === '엶') {
    me.mem.say = me.mem.say.filter((s) => !(core(s.c)?.a === '엶' && s.to === q));
    if (me.mem.pact && me.mem.pact.day <= f.day) return say(aye(me.id, { ...f, day: me.mem.pact.day }));
    me.mem.pact = { day: f.day, by: q };
  } else if (f.a === '빔') me.mem.lend = { day: f.day, to: q };
  else if (f.a === '묵음') return say(aye(me.id, f), { act: { lodge: f.to } });
  else if (f.a === '들어냄') {
    (me.mem.seen[f.of] ??= { t }).t = t;
    me.mem.seen[f.of].down = true;
    return say(aye(me.id, f), { act: { go: { to: P_(f.of), with: q } } });
  } else if (f.a === '이동' && !(f.day > today(t))) return say(aye(me.id, f), { act: { go: { to: f.to, with: q } } });
  else if (f.a !== '붙듦')
    (me.mem.vow = (me.mem.vow ?? []).filter((v) => v.to !== q).slice(-3)).push({ to: q, k: f, day: f.day ?? today(t), t });
  return say(aye(me.id, f));
}
// 지금 어디로 가던 참인가. 이름 없는 데로 가던 중이면 거기서 가장 가까운, 내가 아는 데
const bound = (me) => {
  const k = me.plan.find((s) => s.a === '이동' && (s.to || s.xz));
  if (!k || k.to) return k?.to;
  const d = (r) => (POS[r][0] - k.xz[0]) * (POS[r][0] - k.xz[0]) + (POS[r][1] - k.xz[1]) * (POS[r][1] - k.xz[1]);
  return [me.home, ...Object.keys(me.mem.place)].filter((r) => POS[r]).sort((a, b) => d(a) - d(b))[0];
};
// 무엇을 알고 싶어 한다. 빈칸이 무엇이든 제 기억에서 찾아 채우고, 모르면 모른다고 한다
function fill(me, q, f, c, say) {
  const h = hole(f),
    t = c.t;
  if (h === 'at' && f.w) {
    const o = me.mem.seen[f.w],
      /* 지금 곁에 있으면 여기, 아니면 마지막으로 본 데. 길에서 본 사람은 어디 있는지 모른다 */ at = c.near.some((v) => v.id === f.w) ? me.at : o?.at;
    return say(o && at && t - o.t < 1440 && f.w !== me.id ? { w: f.w, at, t: o.t } : { w: f.w, at: '?', not: true });
  }
  if (h === 'at') {
    /* 모르는 것을 물으면 그것과 가장 닮은 것으로 알아듣는다 */ const g = me.mem.tried[f.x] ? null : guess(me, f.x),
      x = g?.like && g.odd <= 0.5 ? g.like : f.x;
    let b = null,
      bn = 1;
    for (const ref in me.mem.stock) {
      if (ref === me.home && bel(me, ref, x) < 5) continue;
      if (spot(me, ref)?.own && spot(me, ref).own !== liveAt(me, q)) continue;
      const n = bel(me, ref, x);
      if (n > bn && t - belT(me, ref, x) < 5760) {
        bn = n;
        b = ref;
      }
    }
    return say(b ? { x, at: b, n: bn, ...(x === f.x ? {} : { but: f.x }) } : { x: f.x, at: '?', not: true });
  }
  if (h === 'w') {
    const o = me.mem.took?.[f.x],
      v = me.mem.ev.find((k) => k.e.a === f.a && k.e.x === f.x && k.e.from === f.from && t - k.t < 2880);
    return say(o && t - o.t < 2880 ? { ...f, w: me.id, n: Math.round(o.n), ans: 1 } : v ? { ...v.e, ans: 1 } : { ...f, ans: 1, not: true });
  }
  if (h === 'how') {
    const v = f.a && me.mem.ev.find((o) => o.eid === (f.rid ?? f.i));
    return say(
      !f.a
        ? { cause: {}, of: { s: f.s } }
        : v && (v.e.push || v.e.how)
          ? { cause: { push: v.e.push, how: v.e.how }, of: v.e }
          : { cause: '?', of: { a: f.a, s: f.s } },
    );
  }
  if (h === 'nm') return say(f.x ? { x: f.x, nm: c.nameless?.(f.x) ? '?' : 1 } : { w: me.id, nm: 1 });
  if (h === 'pic') {
    /* 어떻게 지을 생각이냐고 물었다 */ const L = Object.keys(me.mem.pic ?? {}).filter((k) => k === f.at || (k[0] === 'c' && f.at?.[0] === 'c' && k.slice(4) === f.at.slice(4))),
      p = L.map((k) => me.mem.pic[k]).find((o) => !o.none);
    if (!p) return null;
    const { sig: _s, t: _t, from: _f, saw: _w, ...pic } = p;
    return say(aye(me.id, { a: f.a, w: me.id, at: f.at, pic: structuredClone(pic) }));
  }
  if (h === 'to') return say(aye(me.id, { a: f.a, w: me.id, x: f.x, to: bound(me) ?? me.mem.dest ?? me.home }));
  if (f.a) return say({ a: f.a, w: me.id, p: f.p, for: true });
  return say({ s: me.sick > 40 ? '앓음' : me.g[most(me)] > 45 ? LACK[most(me)] : '괜찮음', w: me.id });
}
// 내가 한 일이 싫다는 말을 들었다. 한 기억이 있으면 정직한 만큼 인정하고, 한 적이 없으면 아니라고 한다
function blamed(me, q, f, c, say) {
  const t = c.t,
    r = rel(me, q),
    hot = me.t.성미 + r.sore / 90;
  if (f.w === me.id && (f.a === '말' || f.a === undefined))
    return hot + c.pick(30) / 100 > 0.62 + 0.4 * me.t.인정 ? say(feels(me.id, -1, { a: '말', w: q })) : say(feels(me.id, -1, f));
  const did =
    f.w === me.id &&
    me.mem.did.find(
      (d) => d.a === f.a && t - d.t < 14400 && (d.x === f.x || f.a === TAKE) && (d.to === f.to || (d.own && d.own === (liveAt(me, q) ?? f.own))),
    );
  if (did) {
    if (!(did.told || c.pick(100) < me.t.정직 * 90 + me.mem.guilt * 20)) return say({ ...f, not: true }, { lie: true });
    did.told = 1;
    if (f.a === TAKE) {
      me.mem.guilt += 0.3;
      me.mem.owe.push({ to: q, x: did.x, n: did.n, t: t - 1300 });
    }
    return say(feels(me.id, -1, { ...M.shape(did), w: me.id }));
  }
  /* 한 줄 몰랐던 일이다. 마음이 너그러우면 받아들인다 */ if (f.w === me.id && f.a !== TAKE && f.a !== '떨어짐')
    return yields(me, r.like) ? say(feels(me.id, -1, f)) : say({ ...f, not: true });
  return say(hot > 0.42 || c.pick(10) < 4 ? feels(me.id, -1, { ...f, not: true }) : { ...f, not: true });
}
// 일어난 일과 상태를 들었다. 믿는 만큼 내 기억이 된다. 돌려줄 말이 있으면 돌려준다
export function tell(me, e, f, c, say = () => null) {
  const q = e.w,
    t = c.t,
    r = rel(me, q),
    trust = clamp(0.35 + r.like / 130 - (me.mem.liar[q] ?? 0) * 0.35, 0.05, 1) * (e.to === me.id ? 1 : 0.85),
    doubt = () => say(knows(me.id, { w: q }, { not: 1 })),
    glad = () => say(feels(me.id, 1, { a: '말', w: q }));
  if (f.s === '못돌아옴' || f.s === '숨졌어' || f.dead) {
    const w = f.who ?? f.w,
      knew = me.mem.gone?.[w];
    if (!knew && trust < 0.35) return doubt();
    M.mourn(me, w, t);
    return knew ? null : say(bid(me.id, { s: '평안', of: w }));
  }
  if (f.lore) {
    (me.mem.told ??= {})[q + f.lore[0]] = +f.lore[1];
    if (trust < 0.4) return doubt();
    const C = (me.mem.craft ??= {}),
      [key, v] = f.lore,
      had = C[key];
    if (typeof v === 'number' ? (had ?? 0) >= v - 0.01 : had) return say(knows(me.id, { w: q }));
    C[key] = v;
    me.mem.taught = { key, by: q, t };
    for (const z in me.mem.pic ?? {}) me.mem.pic[z].t = -1e9;
    return glad();
  }
  if (f.w && f.at !== undefined && !f.a && !f.x && !f.s) {
    if (f.at === '?' || f.w === me.id) return null;
    if (trust < 0.3) return doubt();
    const o = (me.mem.seen[f.w] ??= { t: -1e9 });
    if ((f.t ?? t) > (o.t ?? -1e9)) {
      o.t = Math.max(f.t ?? t, t - 100);
      o.at = f.at;
      o.looked = -1e9;
      o.told = q;
    }
    delete me.mem.nogo?.[f.w];
    if (me.mem.sought?.w === f.w) {
      me.mem.sought = undefined;
      me.mem.led = { w: f.w, at: f.at, t };
      return glad();
    }
    return null;
  }
  if (f.ans && me.mem.lack2?.x === f.x && e.to === me.id) {
    /* 우리 것이 비었다고 식구에게 물은 답이 왔다 */ const K = me.mem.lack2;
    if (!f.not) {
      delete me.mem.lack2;
      if (f.w !== q) M.remember(me, { ...f, ans: undefined }, t, { src: q, hop: 1, trust });
      return f.w === q ? null : say(knows(me.id, { w: q }));
    }
    K.left = K.left.filter((i) => i !== q);
    if (K.left.length) me.mem.say.push({ to: K.left[0], c: ask(me.id, { a: TAKE, x: K.x, n: K.n, from: me.home, w: '?' }), t });
    else {
      delete me.mem.lack2;
      me.mem.lost2 = { x: K.x, n: K.n };
    }
    return null;
  }
  if (f.w && !f.a && SAID[f.s]) {
    if (trust < 0.3 && f.w === q) return doubt();
    if (f.w !== me.id) {
      const s = (me.mem.seen[f.w] ??= { t: -1e9 }),
        [k, v] = SAID[f.s];
      s[k] = Math.max(s[k] ?? 0, v);
      s.said = { f: k, v, t };
      if (k === 'bad') s.sick = true;
      s.t = Math.max(s.t, t - 5);
      if (f.w === q) s.at = me.at ?? s.at;
      me.think = 1;
      if (f.s === '목마름' && f.w === q && !together(me.id, q))
        for (const x of drinks(me)) {
          const at = tap(me, x);
          if (at) return say({ x, at, n: bel(me, at, x) });
        } // 목마르다는 낯선 사람에게 물 있는 데를 일러 준다
    }
    return c.pick(3) ? say(bid(me.id, { s: f.s === '앓음' ? '나음' : '쉬기', w: f.w })) : null;
  }
  if (f.cause !== undefined) {
    const v = f.of?.a && me.mem.ev.find((o) => o.eid === (f.of.rid ?? f.of.i));
    if (v && f.cause !== '?') {
      v.e.push ??= f.cause.push;
      v.e.how ??= f.cause.how;
    }
    return null;
  }
  if (f.nm !== undefined) return f.x || me.mem.who?.[q]?.told || together(me.id, q) ? null : say({ w: me.id, nm: 1 });
  if (f.s === '낯선이') {
    (about(me, f.w).spread ??= {})[q] = 1;
    return me.mem.who[f.w].f ? say(knows(me.id, { w: f.w }, { seen: 1 })) : null;
  }
  if (f.a && f.w === me.id && e.no?.[me.id] === 2) return say(knows(me.id, { w: me.id }, { self: 1 })); // 이름만 듣고 내 이야기를 나에게 한다
  if (f.a && f.w === me.id && !f.not) return null; // 내가 한 일은 내가 안다. 남에게서 배우지 않는다
  if (f.ill) {
    const T2 = me.mem.tried[f.x];
    if (T2?.ill) {
      (T2.to ??= {})[q] = 1;
      return null;
    }
    if (trust < 0.25) return null;
    if (T2 && !T2.src && T2.n > 3) return doubt();
    const g = eff(me, f.x);
    me.mem.tried[f.x] = { h: g.h, d: g.d, raw: 0, ill: 40, n: T2?.n ?? 0, src: q };
    if (me.mem.odd) delete me.mem.odd[f.x];
    me.mem.tv = (me.mem.tv ?? 0) + 1;
    return glad();
  }
  if (f.a) {
    /* 아니라고 하지만 내 눈으로 봤다 */ if (f.not) {
      const o = me.mem.ev.find((v) => v.e.a === f.a && v.e.w === q && f.w === q && v.e.x === f.x && !v.src);
      if (o) {
        me.mem.liar[q] = (me.mem.liar[q] ?? 0) + 0.6;
        sway(me, { w: q, a: '말', d: [[P_(me.id), '마음', -18]] }, t);
      }
      return null;
    }
    /* 내가 한 일을 남이 했다고 한다. 정직하면 바로잡고, 아니면 입을 다문다 */ if (f.w !== me.id) {
      const mine = me.mem.did.find((d) => d.a === f.a && d.how === f.how && d.a !== TAKE && d.x === f.x && d.to === f.to && d.on === f.on && t - d.t < 14400);
      if (mine) {
        if (!mine.told && me.t.정직 < 0.5) return null;
        mine.told = 1;
        return say(feels(me.id, -1, { ...M.shape(mine), w: me.id }));
      }
    }
    if (trust <= 0.3) return c.pick(10) < 7 ? doubt() : null;
    const had = me.mem.ev.length,
      k = { ...f },
      knew = me.mem.ev.some((v) => v.eid !== undefined && v.eid === (k.rid ?? k.i));
    if (k.a === '문' && k.s === '나옴' && me.mem.out) delete me.mem.out[k.w];
    // 귀로 들은 것은 흐려진다: 많이는 더 많이, 모르는 사람은 짐작한 사람으로
    if (!k.big && c.pick(100) < 7 && k.n > 1 && (k.a === TAKE || k.a === HAND)) {
      k.n = Math.min(k.n * 2 + 1, k.n + 6);
      k.big = 1;
    }
    if (k.sly && k.w && !e.sure && c.pick(100) < 6) {
      const s = M.suspect(me, k.x, t);
      if (s && s.w !== q) k.w = s.w;
    }
    if (k.w && !named(me, k.w) && !e.no?.[k.w]) k.bn = 1;
    const v = M.remember(me, k, k.t ?? t, { src: q, hop: e.hop ?? 0, trust }),
      fresh = me.mem.ev.length > had;
    if (k.w !== me.id) learnOf(me, k, t, trust, k.at && k.at !== '길' ? k.at : null);
    if (feel(me, k) < -4) me.think = 1;
    if (k.a === '몸' && k.how === '먹음' && k.x && k.w !== me.id && !me.mem.tried[k.x]?.ill && (me.mem.tried[k.x]?.n ?? 0) < 4) {
      const T2 = (me.mem.tried[k.x] ??= { h: 0, d: 0, raw: 0, n: 0 });
      T2.ill = 40;
      T2.src = q;
      me.mem.tv = (me.mem.tv ?? 0) + 1;
    }
    if (v && fresh && !k.bn) M.swayBy(me, k, t, trust * 0.6);
    /* 까닭을 모르고 마음에 걸리면 묻는다 */ if (v && fresh && !k.push && !k.how && feel(me, k) < -6 && c.pick(3) < 2 && !k.sly)
      return say(ask(me.id, { ...M.shape(k), how: '?' }));
    const n = fresh ? nod(me, k, true, c) : knew ? nod(me, k, false, c) : null;
    return n && c.pick(10) < 7 ? say(n) : null;
  }
  if (f.low && HOMES[f.at] && f.at === (liveAt(me, q) ?? f.at)) {
    if (trust < 0.3) return doubt();
    if (f.at === me.home) {
      note(me, f.at, f.x, Math.min(f.n ?? 0, bel(me, f.at, f.x)), t, q);
      me.think = 1;
      return say(feels(me.id, -0.5, { w: q }));
    }
    const s = (me.mem.seen[q] ??= {});
    s.t = t;
    s.hun = Math.max(s.hun ?? 0, 62);
    s.at ??= null;
    return c.pick(2) ? say(feels(me.id, -0.6, { w: q, low: 1 })) : null;
  }
  if (f.at && f.x && f.at !== '?') {
    if (!me.mem.tried[f.x] && me.mem.quest && trust > 0.3) {
      const o = me.mem.tried[me.mem.quest];
      if (o) {
        heed(me, f.x, q, o.d > o.h);
        if (me.mem.tried[f.x]) me.mem.tried[f.x].ear = 1;
      }
    }
    if (trust < 0.3) return doubt();
    note(me, f.at, f.x, f.gone ? 0 : f.low ? (HOMES[f.at] ? Math.min(2, f.n ?? 2) : 20) : Math.max(f.n ?? 3, bel(me, f.at, f.x)), t, q);
    if (!f.low && !f.gone) ((me.mem.claim ??= {})[f.at] ??= {})[f.x] = { w: q, t };
    me.think = 1;
  }
  return null;
}
// ---- 들었다. 껍질(바람 · 뜻 · 앎 · 느낌)을 보고 그 사람의 마음을 알고, 속의 사실을 기억하고, 할 말과 할 일을 정한다
export function hear(me, e, c) {
  const q = e.w,
    k = e.c,
    who = k.w && (k.want || k.will || k.know || k.feel !== undefined) ? k.w : q,
    t = c.t,
    say = (c2, o) => ({ to: q, c: c2, ...o });
  sway(me, { w: q, a: '말', d: [[P_(me.id), '마음', 2]] }, t);
  M.swayBy(me, e, t);
  if (k.want) {
    const f = k.want,
      mine = me.wait && f.a === me.wait.c?.a && f.x === me.wait.c?.x && who === q;
    if (f.know) return fill(me, q, f.know, c, say);
    if (k.not) {
      if (mine) me.wait.done = false;
      if (me.mem.bade?.to === q && me.mem.bade.x === f.x) {
        (me.mem.nogo ??= {})[q] = t;
        delete me.mem.bade;
      }
      if (f.a === '엶') me.mem.pact = null;
      return null;
    }
    if (mine) {
      /* 내가 바란 대로 하기를 그 사람도 바란다. 허락이다 */ me.wait.done = true;
      me.mem.owe.push({ to: q, x: f.mk ?? f.x, n: f.mk ? 1 : f.n, t, ...(f.mk ? { mk: 1 } : {}) });
      return null;
    }
    if (!f.a) return f.w === me.id ? say(feels(me.id, 1, { a: '말', w: q, c: { want: 1 } })) : null; // 내가 낫기를 바란다는 말
    return f.w === me.id || (f.a === TAKE && f.w === q) ? bidden(me, q, f, c, say) : null;
  }
  if (k.will) {
    if (k.will.a === '엶' && me.aim) {
      /* 먼저 말을 꺼낸 사람의 약속이다 */ me.mem.pact = { day: k.will.day, by: me.mem.pact?.by ?? q };
      me.mem.say = me.mem.say.filter((s) => !(core(s.c)?.a === '엶' && s.to === q));
    }
    if (me.wait && k.will.x === me.wait.c?.x) me.wait.t = t + 14;
    return null;
  }
  if (k.feel !== undefined) {
    const f = core(k.of) ?? {},
      v = k.feel;
    if (Math.abs(v) < 1) {
      if (f.w && !f.a && v < 0 && f.w !== me.id && f.w !== who) return null;
      return null;
    }
    if (v > 0) return c.pick(3) ? say({ s: '괜찮음', w: me.id, none: true }) : null;
    if (f.w === who) {
      /* 제가 한 일이 싫다는 말 */ if (f.a === '떨어짐' && !e.src) M.owns(me, q, f, t);
      return say(feels(me.id, rel(me, q).sore < 25 ? 0 : -0.2, { s: '용서', w: q }));
    }
    if (f.w && f.w !== me.id) return f.a ? tell(me, e, f, c, say) : null; // 남이 한 일을 싫어한다는 말. 그런 일이 있었다고 듣는다
    return blamed(me, q, f, c, say);
  }
  if (k.know) return null;
  return tell(me, e, k, c, say);
}
// 곁에서 들었다. 나에게 한 말이 아니어도 귀에 들어온 사실은 내 것이 된다
export const overhear = (me, e, c) => {
  const f = core(e.c);
  /* 동료가 벌써 누구에게 붙들어 달라고 청하는 것을 들었다 */ if (me.aim && e.c.want?.a === '붙듦') me.mem.holder ??= -1;
  if (!f || isAsk(e.c) || e.c.want || e.c.will || e.c.know || (f.w === me.id && !f.a) || f.ans || f.nm !== undefined) return;
  if (f.a || f.at) tell(me, e, f, c);
};
// 들은 일을 어떻게 여기는지: 그 일이 누구에게 어떻게 되는 일인지에서 나온다
const nod = (me, k, fresh, c) => {
  const id = me.id;
  if (k.w === id) return null;
  if (!fresh) {
    const o = me.mem.ev.find((v) => v.eid === (k.rid ?? k.i));
    return c.pick(3) ? null : knows(id, { w: k.w }, o && !o.src ? { seen: 1 } : {});
  }
  const r = k.w ? rel(me, k.w).like : 20;
  if (k.sly) return r > 38 ? knows(id, { w: k.w }, { not: 1, soft: 1 }) : r < 12 ? knows(id, { w: k.w }, { wont: 1 }) : feels(id, -0.5, { w: k.w });
  let v = 0,
    good = 0,
    w0 = k.w;
  for (const [who, u, n] of k.d ?? []) {
    if (u === '몸' && /^p\d+$/.test(who)) w0 = +who.slice(1);
    if (n > 0 && who !== P_(k.w)) good = 1;
    v += n;
  }
  if (k.a === '몸' && v) return feels(id, v < 0 ? -0.6 : 0.6, { a: '몸', w: w0 });
  if (k.a === '말' && k.c?.feel < 0) return { ...feels(id, -0.4, { w: k.w }), again: 1 };
  if (k.a === '말' && k.c?.not) return r < 25 ? knows(id, { w: k.w }, { wont: 1 }) : null;
  if (k.ok === false || feel(me, k) < -4 || v < -5) return feels(id, -0.5, { w: k.w });
  return good ? feels(id, 0.5, { w: k.w }) : null;
};

// ---- 무엇을 꺼낼까: 할 말, 소식, 상대, 내 몸, 하늘
const sig = (c) => {
  const f = core(c) ?? {};
  return [head(c), f.a, f.w, f.x, f.to, f.s, f.p, f.at, f.nm, f.lore?.[0], f.day, f.who, f.ill].join('|');
};
// 마음에 담아 둔 말을 하러 갈 만큼인가. 제 잘못은 정직한 만큼, 남의 잘못은 성미만큼 마음을 민다
export const urge = (me, s) => {
  const f = core(s.c);
  return f?.day ? 16 : !(s.c.feel < 0) ? 7 : f?.w === me.id ? 6 + 12 * me.t.정직 : 5 + 12 * me.t.성미 + rel(me, s.to).sore * 0.12;
};
export function topic(me, q, c, chat) {
  const L = [],
    id = me.id,
    t = c.t,
    T = me.t,
    r = rel(me, q),
    old = me.age >= 50,
    vis = c.near.find((v) => v.id === q),
    tired = powi(0.42, me.news?.q === q && t - me.news.t < 40 ? me.news.n : 0),
    told = (me.told[q] ??= []),
    add = (v, k, o) => {
      if (!told.includes(sig(k))) L.push({ v, c: k, ...o });
    };
  for (const s of me.mem.say) {
    if (s.to === q) add(60, s.c, { src: s.src, done: s });
    else if (
      !s.via &&
      !core(s.c)?.day &&
      chat &&
      t - s.t > 60 &&
      !(s.c.feel < 0 && core(s.c)?.w === s.to) /* 싫은 소리는 남에게 맡기지 않는다 */ &&
      r.like > 30 &&
      ((liveAt(me, q) && liveAt(me, q) === liveAt(me, s.to)) || c.pick(9) === 0) &&
      !s.sent
    )
      add(30, bid(id, { a: '말', w: q, to: s.to, c: s.c, src: id }), { pass: s });
  }
  for (const v of me.mem.ev) {
    if (v.told[q] || (v.e.w === q && !(v.e.bn && !named(me, q))) || (v.seen ?? []).includes(q) || [v.e.to, v.e.on, v.e.x].includes(P_(q)) || v.e.to === q) continue;
    if (v.e.w === id && (v.e.sly || (v.e.ok === false && c.pick(3)))) continue;
    const age = (t - v.t) / 1440,
      s =
        v.sal *
        powi(0.86, Object.keys(v.told).length) *
        (age < 3 ? 1 - age * 0.25 : age > 10 ? (old ? 0.5 : 0.16) : 0.14) *
        (v.e.w && kin(id, v.e.w) && v.e.sly ? 0.1 : 1) *
        (0.6 + 0.7 * T.말수);
    add(s * 0.6 * tired, v.e, { src: v.src, hop: v.src ? v.hop + 1 : 0, ev: v });
  }
  if (vis) {
    if (vis.sick || vis.down) add(44, bid(id, { s: '나음', w: q }));
    if (vis.hungry) add(24, ask(id, { s: '배고픔', w: q, yn: '?' }));
    if (vis.tired) add(17, bid(id, { s: '쉬기', w: q }));
    if (vis.doing) add(13, ask(id, { a: '바꿈', w: q, p: vis.doing, yn: '?' }));
    if (vis.carry) add(9, ask(id, { a: HAND, w: q, x: vis.carry, to: '?' }));
    if (vis.carry && c.nameless?.(vis.carry)) add(16 + 10 * T.말수, ask(id, { x: vis.carry, nm: '?' }));
  }
  const top = most(me);
  if (me.g[top] > 50) add(12 + press(me.g[top]) * 0.2, { s: LACK[top], w: id });
  add(7 + (c.sky === '비' || c.sky === '안개' ? 7 : 0) + (c.fresh ? 8 : 0), { s: c.sky });
  const p = parch(me, 0.27);
  if (p && belT(me, p.s, p.x) > t - 2880) add(26, { x: p.x, at: p.s, low: true });
  // 앞으로 할 일, 집안 사정, 밭, 사람에 대한 마음
  const next = (me.plan ?? []).find((s) => s.b && !s.with),
    job = next && me.plan.find((s) => s.p)?.p;
  if (job && !vis?.doing) add(12, aye(id, { a: '바꿈', w: id, p: job }));
  if (liveAt(me, q) === me.home && HOMES[me.home] && me.age > 8) {
    /* 집에 떨어진 것은 식구에게 일러 준다 */ for (const x in me.mem.stock[me.home] ?? {})
      if (
        (target(me, x) > 1 || me.mem.tried[x]?.h) &&
        bel(me, me.home, x) < 1 &&
        t - belT(me, me.home, x) < 720 &&
        (me.mem.stock[me.home][x].top ?? 0) > 3
      ) {
        add(17, { x, at: me.home, low: true, n: 0 });
        break;
      }
  }
  if (liveAt(me, q) !== me.home && HOMES[me.home] && me.age > 10) {
    if (M.foodAt(me, me.home) < crew(me).length * 45) {
      const x = staple(me);
      if (x) add(20, { x, at: me.home, low: true });
    } else for (const x of foods(me)) if (X[x].trade && bel(me, me.home, x) > 12) add(9, { x, at: me.home, n: bel(me, me.home, x) });
  }
  if (me.mem.plots.length && me.age > 10) {
    const g = me.mem.plots.filter((k) => k.sown),
      ripe = g.filter((k) => k.g >= 100).length,
      dry = g.filter((k) => k.dry > 60).length;
    add(dry > 2 ? 20 : 10, { s: dry > 2 ? '밭마름' : ripe ? '밀익음' : '밀자람', w: id });
  }
  // 찾는 사람이 있으면 묻는다
  if (me.mem.sought && me.mem.sought.w !== q && t - me.mem.sought.t < 240 && !(me.mem.sought.asked ?? []).includes(q))
    add(58, ask(id, { w: me.mem.sought.w, at: '?' }), { seek: 1 });
  // 겪어서 배운 것을 일러 준다: 나보다 덜 해 본 사람, 지금 그 일을 하는 사람에게
  if (me.mem.craft && !vis?.sleep) {
    const C = me.mem.craft,
      near = vis?.doing || isChild(q) || kin(id, q) || Object.keys(me.mem.fr ?? {}).length;
    for (const key in C)
      if (['boolean', 'number'].includes(typeof C[key]) && C[key] && me.mem.taught?.key !== key && !(me.mem.told?.[q + key] >= C[key] * 0.8))
        add(8 + 14 * T.말수 + (near ? 6 : 0) + (vis?.doing ? 16 : 0) + 8 * (me.sk[JOIN?.key] ?? 0), { lore: [key, C[key]] });
  }
  // 앓거나 힘이 모자라 못 하는 일은 남이 해 주기를 바란다
  if (me.sick > 40 && r.like > 20 && HOMES[me.home])
    for (const w of ways())
      if (
        w.goods &&
        !X[w.out]?.joy &&
        (target(me, w.out) || X[w.out].fuel) &&
        bel(me, me.home, w.out) < 1 &&
        (me.tried?.[w.name] || (me.mem.watched[w.name] ?? 0) > 2)
      ) {
        add(34, bid(id, { a: '바꿈', w: q, p: w.name }));
        break;
      }
  // 혼자 못 드는 것은 내일 함께 하기를 바란다
  if (me.mem.pic && r.like > 25 && (c.h > 16 || c.rain))
    for (const k in me.mem.pic)
      if (me.mem.pic[k].next?.big && (me.mem.irk?.[k]?.n ?? 0) > 1) {
        add(22, bid(id, { a: '이동', w: q, to: k.split('|')[0], with: id, day: today(t) + 1 }));
        break;
      }
  if (me.mem.beast && t - me.mem.beast.t < 300) add(isChild(id) ? 24 : 6, { s: '짐승', x: me.mem.beast.x });
  if (r.like > 25) {
    let z = null,
      zv = 16;
    for (const k in me.mem.rel)
      if (+k !== q && face(me, +k) && !bond(me, q, +k, kin)) {
        const v = me.mem.rel[k].sore * 0.6 + Math.max(0, -me.mem.rel[k].like) * 0.4;
        if (v > zv) {
          zv = v;
          z = +k;
        }
      }
    if (z) add(Math.min(30, 8 + zv * 0.4), { w: id, feel: -0.9, of: { w: z, whole: 1 } });
    else {
      const k = Object.keys(me.mem.rel).filter((k) => +k !== q && !kin(id, +k) && face(me, +k) && me.mem.rel[k].like > 62);
      if (k.length) add(9, { w: id, feel: 0.9, of: { w: +k[c.pick(k.length)], whole: 1 } });
    }
  }
  if (me.aim && !PEOPLE[q].aim) add(me.mem.been ? 34 : 13, { s: me.mem.been ? (me.mem.won ? '끝냄' : '못이김') : '뜻', w: id });
  for (const w in me.mem.gone ?? {})
    if (+w !== q && t - me.mem.gone[w] < 7200)
      add(48 - (t - me.mem.gone[w]) / 240, { s: me.mem.body?.[w] || me.mem.tomb?.[w] ? '숨졌어' : '못돌아옴', who: +w });
  if (!together(id, q)) {
    // 처음 보는 사람: 누구인지 묻고, 제 이름을 대고, 잘 데가 없어 보이면 재워 준다
    const w = me.mem.who?.[q] ?? {},
      shy = T.겁;
    if (!w.nm) add(26 + 12 * T.말수 - 10 * shy + (old ? 5 : 0), ask(id, { w: q, nm: '?' }));
    if (!w.told) add(20 + 14 * T.말수 - 12 * shy, { w: id, nm: 1 });
    if (c.spare > 0 && !w.h && me.age > 25)
      add(
        6 + 18 * T.인정 + r.like * 0.3 - 8 * shy + (c.h > 15 ? 16 : 0) + (PEOPLE[q].age < 18 ? 8 : 0) + (w.out ? 16 : 0),
        bid(id, { a: '묵음', w: q, to: me.home }),
      );
  }
  for (const k in me.mem.who ?? {}) {
    const w = me.mem.who[k];
    if (
      +k !== q &&
      together(id, q) &&
      w.f &&
      t - w.f < 2880 &&
      !w.spread?.[q] &&
      Object.keys(w.spread ?? {}).length < 4 &&
      liveAt(me, q) !== liveAt(me, +k)
    )
      add(34 - (t - w.f) / 160, { s: '낯선이', w: +k });
  } // 못 보던 사람이 왔다
  add(9, ask(id, { w: q, s: '?' }));
  if (me.ate && t - me.ate.t < 90 && me.ate.by) {
    const f = { a: '바꿈', w: me.ate.by, p: me.ate.p, x: me.ate.x, good: true };
    add(11 + (me.ate.by === q ? 10 : 0), me.ate.by === q ? feels(id, 1, f) : f);
  }
  for (const k in me.sk)
    if (me.sk[k] > 0.6 && ((isChild(q) && kin(id, q)) || vis?.doing === k || c.near.some((v) => v.id === q && v.with)))
      add(isChild(q) ? 13 : 9, { p: k, need: true });
  if (c.h > 5 && c.h < 9) add(15, { s: '아침' });
  else if (c.h > 20) add(12, { s: '밤' });
  if (me.lost && me.grief > 55) add(10 + me.grief * 0.08, { s: '그리움', w: id, of: me.lost });
  if (isChild(id)) add(10, ask(id, { s: ['구름', '별', '섬 아래'][c.pick(3)], how: '?' }));
  if (T.믿음 > 0.6) add(9 * T.믿음, { s: '가호' });
  if (me.mem.mouse > t - 1440) add(17, { s: '쥐', w: id });
  for (const x in me.mem.tried) {
    const o = me.mem.tried[x];
    if (o.ill && !o.to?.[q] && o.src !== q && Object.keys(o.to ?? {}).length < 4) add(42 - (t - (me.mem.sour?.[x] ?? t)) / 220, { x, ill: 1 });
  }
  if (spot(me, me.at)?.see.view && isChild(q) && !isChild(id)) add(kin(id, q) ? 40 : 22, { s: '가장자리', w: q });
  for (const k of L) k.v += c.pick(12);
  L.sort((a, b) => b.v - a.v);
  return L[0] && L[0].v >= 10 ? L[0] : null;
}
// 말했다. 무엇을 누구에게 했는지 기억한다
export const spoke = (me, q, k) => {
  const f = core(k.c) ?? {};
  if (k.c.feel < 0 && f.rid) for (const v of me.mem.ev) if (v.eid === f.rid) v.scold = 1;
  const L = (me.told[q] ??= []);
  L.push(sig(k.c));
  while (L.length > 9) L.shift();
  if (k.c.want?.a === TAKE && k.c.want.w === q && k.re === undefined) me.mem.bade = { x: f.x, to: q, t: me.spokeAt }; // 함께 들어 달라고 했다. 올 때까지 기다린다
  if (f.lore) (me.mem.told ??= {})[q + f.lore[0]] = +f.lore[1];
  if (f.ill && me.mem.tried[f.x]) (me.mem.tried[f.x].to ??= {})[q] = 1;
  if (k.ev) {
    k.ev.told[q] = 1;
    me.news = me.news?.q === q && me.spokeAt - me.news.t < 40 ? { q, t: me.spokeAt, n: me.news.n + 1 } : { q, t: me.spokeAt, n: 1 };
  }
  if (f.s === '낯선이') (about(me, f.w).spread ??= {})[q] = 1;
  if (f.nm !== undefined && f.w === me.id && !together(me.id, q)) about(me, q).told = 1;
  if (k.seek && me.mem.sought) (me.mem.sought.asked ??= []).push(q);
  if (k.done) me.mem.say = me.mem.say.filter((s) => s !== k.done);
  if (k.pass) k.pass.sent = true;
};
// ---- 신에게. 바라는 것은 걱정에서, 감사는 받은 것에서, 뉘우침은 한 일에서
export function prayer(me, c) {
  const L = [],
    id = me.id,
    t = c.t,
    add = (v, k, o) => L.push({ v, c: k, ...o }),
    did = me.mem.did.find((d) => d.sly && !d.told && t - d.t > 60);
  if (did && me.mem.guilt > 0.25) add(40, feels(id, -1, { ...M.shape(did), w: id }), { did });
  const wet = drinks(me)
      .map((x) => [x, tap(me, x)])
      .find(([x, q]) => q && me.mem.stock[q][x].top < 2000),
    dry = wet && (parch(me, 0.33) || (me.mem.dry ?? 0) > 3);
  if (dry) add(26 - (bel(me, wet[1], wet[0]) / me.mem.stock[wet[1]][wet[0]].top) * 27 + (me.mem.dry ?? 0), bid(id, { s: '비' }));
  if ((me.mem.rain ?? -1e9) > t - 2000 && me.mem.askedRain > (me.mem.rain ?? 0) - 14400 && me.mem.askedRain < me.mem.rain)
    add(38, feels(id, 1, { s: '비' }), { thank: true });
  for (const q in me.mem.seen) {
    const s = me.mem.seen[q];
    if (t - s.t < 1440 && (s.sick || s.down || s.hun > 72) && +q !== id)
      add(16 + rel(me, +q).like * 0.15, bid(id, { s: s.sick || s.down ? '나음' : '배부름', w: +q }));
  }
  if (me.lost) add(8 + me.grief * 0.1, bid(id, { s: '평안', of: me.lost }));
  if (M.foodAt(me, me.home) < crew(me).length * 40) add(18, bid(id, { s: '배부름', w: id }));
  add(9 + c.pick(6), feels(id, 1, { x: staple(me) ?? foods(me)[0] }));
  add(7 + c.pick(6), feels(id, 1, { s: c.h < 12 ? '아침' : '하루' }));
  if (me.mem.plots.length) add(9 + c.pick(6), bid(id, { s: '풍년' }));
  L.sort((a, b) => b.v - a.v);
  return L.slice(0, 2);
}
