// 누구 것인가를 두고 벌어지는 일: 없어진 것을 알아채고, 식구에게 묻고, 의심하고, 따지고, 인정하거나 아니라고 한다
// 주인은 세계에 없다. 누가 거기 두는 것을 보았나, 누구 집에 있던 것인가 하는 제 기억뿐이라 틀릴 수 있다
import { BOTHER } from '../tools.js';
import { ask, feels, secs } from '../../0-kernel/say.js';
const DAY = 86400,
  /* 제집 둘레(m) · 이 동안 집 둘레에서 본 사람을 의심한다(초). 옛 엔진(mind.suspect)의 1200분 */ ROUND = 8,
  LATELY = 72000,
  /* 손에 들고 갈 만한 크기(m). 잠정 */ SMALL = 0.9;
export const make = (C, M, W, X) => {
  const P = X.who;
  const near = (m) => m.home !== null && m.homes[m.home] && P.flat(m.homes[m.home].p, m.self.p) < ROUND;
  const inside = (m, p) => m.home !== null && P.flat(m.homes[m.home].p, p) < m.homes[m.home].r;
  // 식구가 그동안 썼을 만큼을 빼고 모자란 것. 옛 엔진(feel.unaccounted)의 식
  const short = (m, x, was, n, since) => {
    const day = Math.max(0, m.t - since) / DAY,
      folk = P.crew(m),
      eaten = m.eats[x] || C.kinds[x].flows || C.kinds[x].use?.length;
    return was - n - (eaten ? 9 : 1) * folk * day * (C.kinds[x].holds ? 0 : 1) - (folk > 1 ? 1 : 0);
  };
  // 누구일까: 그 무렵 우리 집 둘레에서 본 사람, 가져가는 것을 본 적 있는 사람, 미운 사람. 틀릴 수 있다. 옛 엔진(mind.suspect)의 식
  const suspect = (m, x) => {
    const e = m.ev.find((k) => k.f.took && k.f.x === x && k.f.own === 'h' + m.home && typeof k.f.w === 'number' && !k.f.guess && m.t - k.t < 2 * DAY);
    if (e) return { w: e.f.w, sure: 1 };
    let b = null,
      bv = 26;
    for (const k of Object.keys(m.who).map(Number)) {
      if (P.kin(m, k) || m.who[k].home === m.home) continue;
      const v = (m.t - (m.deeds.by[k] ?? -1e9) < LATELY ? 34 : 0) + (30 - P.rel(m, k).like) * 0.3 + (m.ev.some((o) => o.f.took && o.f.w === k) ? 40 : 0) + (P.young(m, k) ? 4 : 0);
      if (v > bv || (b !== null && v === bv && (m.deeds.by[k] ?? 0) > (m.deeds.by[b] ?? 0))) {
        bv = v;
        b = k;
      }
    }
    return b === null ? null : { w: b };
  };
  const accuse = (m, o) => {
    const s = suspect(m, o.x),
      f = { do: 'join', how: 'grip', w: s ? s.w : '?', x: o.x, n: o.n, p: o.p, t: m.t, own: 'h' + m.home, took: 1, ...(s?.sure ? {} : { guess: 1 }) };
    P.note(m, f, { trust: s?.sure ? 1 : 0.6 });
    if (s && (s.sure || m.nature.성미 + 0.27 > 0.5)) m.talk.say.push({ to: s.w, c: feels(-1, f), t: m.t });
  };
  // 없어졌다. 식구가 있으면 식구에게 먼저 묻는다
  const miss = (m, x, n, p) => {
    /* 써도 된다고 한 것이 없어졌으면 그 사람에게 가져갔느냐고 묻는다. 안 가져갔을 수도 있다 */ const f = Object.keys(m.let)
      .map(Number)
      .find((k) => m.let[k].x === x && m.let[k].n > 0 && m.t - m.let[k].t < 2 * DAY);
    if (f !== undefined) {
      if (m.deeds.asked[x] > m.t - DAY) return;
      m.deeds.asked[x] = m.t;
      m.talk.say.push({ to: f, c: ask({ do: 'join', how: 'grip', w: '?', x, n, p: p.map((v) => Math.round(v * 10) / 10) }), t: m.t });
      return;
    }
    if (!((C.kinds[x]?.worth ?? 0) > 0) || m.deeds.asked[x] > m.t - DAY) return;
    m.deeds.asked[x] = m.t;
    const F = P.dwell(m, m.home).filter((f) => !P.young(m, f));
    if (!F.length) return accuse(m, { x, n, p });
    X.plant(m, { part: 'own', what: '찾기', key: { x }, aim: { x, n, p, left: F }, v: 12 });
  };
  // 제 것의 자국이 난 것을 남의 손이나 남의 집에서 보았다. 내가 주거나 빌려주거나 거기 둔 것이 아니면 가져간 것으로 여긴다
  const finds = (m, v) => {
    const D = m.deeds;
    let n = 0;
    const find = (o, w, p, sure) => {
      if (w === undefined || P.kin(m, w) || m.who[w]?.home === m.home || m.t - (D.found[o.like] ?? -1e9) < DAY) return;
      if (m.goods.lent.some((q) => q.to === w && q.x === o.like) || (m.let[w]?.x === o.like && m.t - m.let[w].t < 2 * DAY) || m.laid.some((q) => q.like === o.like && q.w === 'me' && P.flat(q.p, p) < 0.4)) return;
      D.found[o.like] = m.t;
      n = 1;
      for (const a of m.aims.filter((a) => a.part === 'own' && a.aim.x === o.like)) X.uproot(m, a);
      const f = { do: 'join', how: 'grip', w, x: o.like, n: 1, p, t: m.t, own: m.home === null ? 'me' : 'h' + m.home, took: 1, ...(sure ? {} : { guess: 1 }) };
      P.note(m, f, { trust: sure ? 1 : 0.6 });
      m.talk.say.push({ to: w, c: feels(-1, f), t: m.t });
    };
    for (const o of v.things) {
      const s = o.i === undefined ? o : { like: C.first[o.i].kind, marks: C.first[o.i].marks, p: C.first[o.i].p };
      if (!s.marks) continue;
      if (!P.marked(m, s)) {
        /* 내 것에 새로 난 자국을 외운다. 어디서 났는지 모르는 것은 제집에 있어도 외우지 않는다 */ if ((o.i !== undefined || P.laid(m, s)) && ((w) => w && P.ours(m, w))(P.owner(m, { ...s, i: o.i }))) P.tag(m, s);
        continue;
      }
      const h = Object.keys(m.homes).find((h) => +h !== m.home && P.flat(m.homes[h].p, s.p) < m.homes[h].r);
      if (h === undefined) continue;
      /* 가져가는 것을 본 사람이 있으면 그 사람이고, 아니면 누구인지 모른다. 그 집에 물어본다 */ const F = P.dwell(m, +h).filter((f) => !P.young(m, f)),
        e = m.ev.find((k) => k.f.took && k.f.x === s.like && F.includes(k.f.w) && !k.f.guess);
      if (e) find(s, e.f.w, s.p, 0);
      else if (F.length) wonder(m, s, F);
    }
    for (const q of v.people) if (q.face !== undefined) for (const o of q.hands ?? []) if (P.marked(m, o)) find(o, q.face, q.p, 1);
    return n;
  };
  // 남의 집에 내 것이 있다. 거기 사는 이에게 누가 가져왔느냐고 묻는다
  const wonder = (m, s, F) => {
    if (m.t - (m.deeds.found[s.like] ?? -1e9) < DAY || m.goods.lent.some((q) => q.x === s.like) || F.some((f) => m.let[f]?.x === s.like && m.t - m.let[f].t < 2 * DAY) || P.laid(m, s)?.w === 'me') return;
    m.deeds.found[s.like] = m.t;
    for (const a of m.aims.filter((a) => a.part === 'own' && a.aim.x === s.like)) X.uproot(m, a);
    const p = s.p.map((v) => Math.round(v * 10) / 10);
    m.talk.say.push({ to: P.first(m, F, (f) => (P.here(m, f, 8) ? 50 : 0) + P.rel(m, f).like), c: ask({ do: 'join', how: 'grip', w: '?', x: s.like, n: 1, p, own: m.home === null ? 'me' : 'h' + m.home }), t: m.t });
  };
  return {
    born: (m) => {
      m.deeds = { did: [], took: {}, guilt: 0, inn: {}, asked: {}, found: {}, by: {}, seen: [], t: m.t };
    },
    near: (m, v) => {
      const D = m.deeds,
        k = (m.t - D.t) / DAY;
      if (k > 1 / 24) {
        D.t = m.t;
        D.guilt *= 1 - 0.07 * k;
        D.did = D.did.filter((d) => m.t - d.t < 12 * DAY);
        D.seen = D.seen.filter((d) => m.t - d.t < DAY);
        /* 남의 것을 내가 갖다 둔 것은 오래 지나도 남의 것이다 */ const odd = (o) => !P.ours(m, o.own);
        m.laid = [...m.laid.filter(odd).slice(-60), ...m.laid.filter((o) => !odd(o) && m.t - o.t < 3 * DAY).slice(-60)];
      }
      let think = 0;
      // 눈앞에서 놓이고 들린 것
      for (const f of m.saw) {
        if (f.x === '?') continue;
        /* 남끼리 건넨 것. 나에게 온 것은 give 가 적는다 */ if (f.how === 'lay' && !f.touch && !f.offer && typeof f.w === 'number' && typeof f.to === 'number') P.hands(m, f.w, f.to, f.x);
        if (!f.p) continue;
        if (f.how === 'drop' && typeof f.w === 'number') P.lays(m, f.w, f.x, f.p);
        if (f.how !== 'grip') continue;
        D.seen.push({ x: f.x, p: f.p, w: f.w, t: m.t });
        if (typeof f.w === 'number') P.lifts(m, f.w, f.x, f.p);
        /* 우리 것을 가져가는 것을 보면 그 자리에서 따지거나, 벼르다가 따진다. 옛 엔진(world.witness)의 식에서 던지던 것을 가운데 값으로 */ if (f.took && f.own === 'h' + m.home && typeof f.w === 'number' && !P.kin(m, f.w) && m.who[f.w]?.home !== m.home && m.age > 8) {
          if (m.nature.성미 + 0.27 - 0.3 * m.nature.겁 > 0.3) X.reply(m, f.w, feels(-1, f), 15);
          else m.talk.say.push({ to: f.w, c: feels(-1, f), t: m.t });
          think = 'lips';
        }
      }
      // 제 손이 한 것. 허락 없이 가져온 것은 마음에 걸린다
      for (const d of v.did) {
        const g = d.act,
          p = g.what?.p,
          to = g.to?.p ?? g.to?.in?.p;
        if (g.how === 'lay' && to) for (const o of d.left) P.lays(m, 'me', o.like, d.at && P.flat(to, d.at) < 2 ? to : d.at);
        if (g.how === 'lay' && g.to?.hand) for (const o of d.left) P.hands(m, 'me', g.to.hand.face, o.like, m.aims.find((a) => a.id === d.tag)?.aim.asked && !P.spent(m, o.like));
        if (g.how === 'drop') for (const o of d.left) P.lays(m, 'me', o.like, d.at);
        const n = g.how === 'grip' && p ? d.got.reduce((s, o) => s + o.n, 0) : g.do === 'gulp' && p ? (d.n ?? 0) : 0;
        /* 남이 건넨 것은 가져온 것이 아니다 */ if (!(n > 0) || (m.goods.got?.x === g.what.like && m.t - m.goods.got.t < 5)) continue;
        const s = { like: g.what.like, p },
          o = P.lifts(m, 'me', s.like, p);
        if (P.ours(m, o)) {
          D.took[s.like] = { n: (m.t - (D.took[s.like]?.t ?? -1e9) < 36000 ? D.took[s.like].n : 0) + n, t: m.t };
          continue;
        }
        if (m.goods.owe.some((q) => q.x === s.like && q.t === m.t)) {
          /* 허락받고 가져왔다. 먹어 없앨 것은 내 것이 되고 빚이 남는다 */ if (P.spent(m, s.like)) P.holds(m, 'me', s.like, P.of(m, 'me'));
          continue;
        }
        D.did.push({ x: s.like, n: Math.round(n * 100) / 100, p, own: o.h !== undefined ? 'h' + o.h : o.w, t: m.t });
        D.guilt = Math.min(2, D.guilt + (m.nature.정직 ?? 0.5));
      }
      /* 손을 떠난 것은 잊는다 */ for (const x in m.carry.me ?? {}) if (![...m.self.hands, ...(m.self.back ?? []), ...(m.self.worn ?? [])].some((o) => o.like === x)) delete m.carry.me[x];
      for (const f in m.carry) for (const x in m.carry[f]) if (f !== 'me' && m.t - m.carry[f][x].t > DAY) delete m.carry[f][x];
      for (const { by, me, c } of m.heard) {
        if (by === null) continue;
        const f = c.want?.know ?? (c.feel < 0 ? c.of : c);
        if (f?.do !== 'join' || f.how !== 'grip') continue;
        if (c.want?.know && f.w === '?' && me) {
          /* 이것을 누가 가져갔느냐고 묻는다. 내가 꺼내 썼으면 그렇다고, 남이 가져가는 것을 보았으면 누구라고 한다 */ const a = D.took[f.x],
            s = D.seen.findLast((q) => q.x === f.x),
            /* 허락 없이 가져온 것이면 정직한 만큼 털어놓는다. 따질 때와 같은 자다 */ d = !a && D.did.find((o) => o.x === f.x && m.t - o.t < 10 * DAY && 0.9 * (m.nature.정직 ?? 0.5) + 0.2 * D.guilt - P.worthOf(o.x, o.n) / 200 > 0.5);
          /* 허락받고 가져온 것이면 그렇다고 한다 */ const o = !a && m.goods.owe.find((q) => q.to === by && q.x === f.x);
          if (o) {
            X.reply(m, by, { do: f.do, how: f.how, w: 'me', x: f.x, n: o.n });
            think = 'lips';
            continue;
          }
          if (d) {
            X.reply(m, by, feels(-1, { do: f.do, how: f.how, w: 'me', x: d.x, n: d.n, took: 1 }), 12);
            if (!d.told) m.goods.owe.push({ to: by, x: d.x, n: d.n, t: m.t - 78000 });
            d.told = 1;
            D.guilt *= 0.5;
            think = 'lips';
            continue;
          }
          X.reply(m, by, a && m.t - a.t < 2 * DAY ? { ...f, w: 'me', n: Math.round(a.n * 10) / 10 } : s ? { ...f, w: s.w } : { ...f, w: '?', none: 1 });
          think = 'lips';
          continue;
        }
        const q = m.aims.find((a) => a.part === 'own' && a.aim.x === f.x);
        if (me && q && !c.want && c.feel === undefined) {
          /* 물은 것의 답이 왔다 */ if (f.none) {
            q.aim = { ...q.aim, left: q.aim.left.filter((i) => i !== by) };
            if (!q.aim.left.length) {
              X.uproot(m, q);
              accuse(m, q.aim);
            }
          } else X.uproot(m, q);
          think = 'lips';
          continue;
        }
        if (me && c.feel <= -1 && f.w === 'me' && f.took) {
          /* 가져갔다고 나무란다. 한 적이 있으면 정직한 만큼 인정하고, 값진 것일수록 숨기고 싶다. 옛 엔진(talk.blamed)의 90과 20 */ const d = D.did.find((o) => o.x === f.x && m.t - o.t < 10 * DAY);
          if (d && (d.told || 0.9 * (m.nature.정직 ?? 0.5) + 0.2 * D.guilt - P.worthOf(d.x, d.n) / 200 > 0.5)) {
            if (!d.told) m.goods.owe.push({ to: by, x: d.x, n: d.n, t: m.t - 78000 });
            d.told = 1;
            D.guilt *= 0.5;
            X.reply(m, by, feels(-1, { do: f.do, how: f.how, w: 'me', x: d.x, n: d.n, took: 1 }), 12);
          } else if (m.t - (D.took[f.x]?.t ?? -1e9) < 2 * DAY) {
            /* 우리 집 것이라고 알고 꺼내 썼다. 이 집에 묵는 줄 모르는 사람이면 누구네에 있는지 말한다 */ const L = P.dwell(m, m.home);
            X.reply(m, by, L.length && !L.includes(by) ? { w: 'me', own: P.first(m, L), ...(m.bed !== null && C.first[m.bed].p ? { p: C.first[m.bed].p } : {}) } : { do: f.do, how: f.how, w: 'me', x: f.x, n: f.n }, 12);
          } else X.reply(m, by, { do: f.do, how: f.how, w: 'me', x: f.x, n: f.n, not: 1 }, 12);
          think = 'lips';
          continue;
        }
        if (f.not && f.w === by) {
          /* 아니라고 하지만 내 눈으로 봤다 */ const e = m.ev.find((o) => o.f.took && o.f.w === by && o.f.x === f.x && o.src === undefined && !o.f.guess);
          if (e) {
            m.liar[by] = (m.liar[by] ?? 0) + 0.6;
            P.sway(m, { w: by }, [['me', '마음', -18]]);
          } else for (const o of m.ev) if (o.f.guess && o.f.w === by && o.f.x === f.x) o.f = { ...o.f, w: '?' };
        }
        if (c.feel <= -1 && f.w === by && f.took) m.goods.lent.push({ to: by, x: f.x, n: f.n ?? 1, t: m.t });
      }
      return think;
    },
    round: (m, v) => {
      const found = finds(m, v);
      if (!near(m)) return found;
      const D = m.deeds,
        t = v.t,
        H = m.homes[m.home],
        was = m.aims.length + m.ev.length;
      for (const q of v.people) if (q.face !== undefined && !P.kin(m, q.face)) D.by[q.face] = t;
      const seen = (x, p) => D.seen.some((o) => o.x === x && P.flat(o.p, p) < 1),
        held = (x) => v.people.some((q) => q.hands?.some((o) => o.like === x)) || m.self.hands.some((o) => o.like === x),
        moved = (x) => m.more.some((o) => o.like === x && o.n > 0 && o.t === t && inside(m, o.p)),
        gone = (x, was, n, p, since) => {
          const k = short(m, x, was, n, since);
          if (k >= Math.max(1, was * 0.34) && !seen(x, p) && !held(x) && !moved(x) && !(m.t - (D.took[x]?.t ?? -1e9) < DAY)) miss(m, x, Math.round(k), p);
        };
      for (let i = H.from; i <= H.to; i++) {
        const o = C.first[i];
        if (!o?.p) continue;
        if (m.gone[i] === t) {
          if (o.wide < SMALL) gone(o.kind, o.n, 0, o.p, D.inn[i]?.t ?? D.t);
          continue;
        }
        if (m.on[i] !== 1) continue;
        const l = m.look[i];
        if (l && l.t === t) {
          const L = l.in ?? [],
            K = (D.inn[i] ??= { t, n: Object.fromEntries((C.holds.get(i) ?? []).map((c) => [c.like, c.n])) });
          for (const x in K.n) gone(x, K.n[x], L.find((c) => c.like === x)?.n ?? 0, o.p, K.t);
          K.t = t;
          K.n = Object.fromEntries(L.map((c) => [c.like, c.n]));
        } else if (D.inn[i]) D.inn[i].t = t;
      }
      for (const o of m.more) if (o.n === 0 && o.t === t && o.said === undefined && C.form(o).wide < SMALL && inside(m, o.p)) gone(o.like, 1, 0, o.p, t - 3600);
      return found || m.aims.length + m.ev.length > was ? 1 : 0;
    },
    // 남의 집에서 본 내 것을 도로 가져온다. 내 것이라 꺼릴 것이 없다. 값은 살림의 식에 맞춘 잠정
    cand: (m, x) => {
      if (!m.tags.length || x.late || m.self.hands.length) return;
      for (const s of x.stock()) {
        if (s.in || !P.marked(m, s) || X.sour(m, 'grip', s.p, s.like) || inside(m, s.p) || !Object.keys(m.homes).some((h) => +h !== m.home && P.flat(m.homes[h].p, s.p) < m.homes[h].r)) continue;
        if (m.goods.lent.some((q) => q.x === s.like)) continue;
        x.add('되찾기', 6 + P.worthOf(s.like) * 0.5 - X.cost(m, x.far(s.p), x.dark), () => ((R) => R && [...X.go(m, R), { act: { do: 'join', how: 'grip', what: { p: s.p, like: s.like }, n: 1 } }])(W.reach(m, s.p, s)), { x: s.like }, s.p);
      }
    },
    lips: (m, x) => {
      for (const a of m.aims) {
        if (a.part !== 'own') continue;
        const w = a.aim.left.find((f) => P.here(m, f, 6) && P.awake(m, f));
        if (w === undefined) continue;
        x.say(
          '찾기',
          24 * P.heeds(m, w) - BOTHER,
          () => {
            const say = P.call(m, w, ask({ do: 'join', how: 'grip', w: '?', x: a.aim.x, n: a.aim.n, p: a.aim.p.map((n) => Math.round(n * 10) / 10) }));
            m.talk.until = m.t + secs(say.c);
            P.asked(m, w);
            return { say, aim: a.aim, mind: m.t + 1800 };
          },
          a.key,
        );
      }
    },
    // 하루가 지나도록 답이 없으면 묻지 않은 사람이 있어도 스스로 짐작한다
    next: (m, a) => ({ aim: a, mind: m.t + 3600 }),
    worth: (m, a) => {
      const q = m.aims.find((o) => o.aim === a);
      if (q && m.t - q.since > DAY) {
        accuse(m, a);
        return 0;
      }
      return 0.01;
    },
  };
};
