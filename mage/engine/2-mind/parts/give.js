// 부탁하고, 주고, 받고, 갚는다. 건네기는 말로 정하지 않는다: 내민 손을 저 손이 쥐어야 간다. 줄지도 받을지도 저마다 정한다
import { press, cl } from '../tools.js';
import { aye, bid, nay, secs } from '../../0-kernel/say.js';
// 대답을 기다리는 동안 · 손을 내밀고 있는 동안 · 돌려받지 못한 것을 빚으로 여기기까지 · 갚으러 가기까지(초). 뒤의 둘은 옛 엔진(willing · consider 빚)의 이틀과 1300분
const WAIT = 12,
  HOLD = 25,
  LATE = 172800,
  DUE = 78000,
  DAY = 86400;
export const make = (C, M, W, X) => {
  const P = X.who;
  const hold = (m, x) => m.self.hands.findIndex((o) => o.like === x);
  const amount = (o) => o.n ?? 1;
  // 보이거나 말한 배고픔. 속은 모른다
  const hungry = (m, f) => {
    const q = m.folk[f],
      s = m.said[f];
    return Math.max(q?.thin && m.t - q.t < 43200 ? 85 : 0, s?.s === 'hunger' && m.t - s.t < 9000 ? 66 : 0);
  };
  // 그 사람을 위하는 마음. 옛 엔진(talk.willing)의 식
  const warm = (m, f) => {
    const r = P.rel(m, f);
    return (r.like / 100) * 9 + m.nature.인정 * 8 + (m.nature.믿음 ?? 0.5) * 1.5 - r.sore * 0.2 - (m.t - r.no < 10 * DAY ? 7 * (0.5 + m.nature.성미) : 0) - 4.5;
  };
  // 내 것을 n 개까지 줄까. 몇 개를. 빚이 밀린 사람에게는 덜 준다
  const spare = (m, f, x, n, L) => {
    const have = L.reduce((s, o) => s + (o.like === x && P.ours(m, P.owner(m, o)) ? o.n : 0), 0) + m.self.hands.reduce((s, o) => s + (o.like === x ? amount(o) : 0), 0),
      e = m.eats[x],
      hun = hungry(m, f),
      debt = m.goods.lent.filter((o) => o.to === f && m.t - o.t > LATE).length,
      flows = C.kinds[x]?.flows;
    let k = flows ? Math.min(n, have) : Math.min(Math.ceil(n), Math.floor(have));
    if (k <= 0) return 0;
    const v = (k) => warm(m, f) + (hun > 55 ? press(hun) * 0.16 * (0.5 + m.nature.인정) : 0) + (!(e?.h > 2) && have > 6 ? 4 : 0) - (flows ? 0.5 : X.lose(m, x, L, k)) - debt * 5;
    while (k > 1 && v(k) <= 0) k--;
    return v(k) > 0 ? k : 0;
  };
  // 이 부탁을 들어줄까. 물건이 아니면 그 사람을 위하는 마음에서 드는 것을 뺀다
  const willing = (m, f) => warm(m, f) + 2 + m.nature.부지런 * 3 - m.self.g.tired * 0.05 - (m.self.sick > 40 ? 20 : 0) > 0;
  const give = (m, w, x, n, more = {}) => X.plant(m, { part: 'give', what: more.owe ? '빚' : more.care ? '걱정' : '건네기', key: { w }, aim: { w, x, n, miss: 0, ...more }, v: 16 });
  const forget = (L, f, x, n) => {
    /* 그것이나 그만한 값어치면 갚은 것이다. 옛 엔진(hands.give)의 넷에 셋 */ const o = L.find((q) => q.to === f && (q.x === x || P.worthOf(x, n) >= 0.75 * P.worthOf(q.x, q.n)));
    return o ? L.filter((q) => q !== o) : L;
  };
  // 남의 것을 써도 되느냐고 묻는다. 허기와 목마름이 부르는 만큼에서, 들어줄 만함을 곱하고 어려움을 뺀다. 옛 엔진(mind.reach 의 부탁)의 식
  const wish = (m, x) => {
    const t = m.t,
      g = m.self.g,
      T = m.nature,
      G = m.goods,
      L = x.stock();
    let best = null;
    const fed = m.self.hands.some((o) => m.eats[o.like]?.h > 2) || m.may.some((a) => m.eats[a.x]?.h > 2);
    if (!m.aims.some((a) => a.part === 'give' && a.what === '부탁') && m.age >= 7 && ((g.hunger > 41 && !fed) || g.thirst > 24))
      for (const s of L) {
        const e = m.eats[s.like];
        if (!e || e.ill || s.shore) continue;
        const wet = C.kinds[s.like]?.flows && e.d > e.h;
        if (wet ? g.thirst <= 24 : g.hunger <= 41 || fed || e.h < 2) continue;
        const o = P.owner(m, s);
        if (P.ours(m, o) || P.may(m, s, o) || !(s.n >= (wet ? 0.3 : 1))) continue;
        const F = (o.h !== undefined ? P.dwell(m, o.h) : [o.w]).filter((f) => !P.young(m, f) && t - P.rel(m, f).no > 64800 && !(t - (m.lost[f] ?? -1e9) < 10200));
        if (!F.length) continue;
        const up = P.up(m, F),
          w = F.sort((a, b) => (P.here(m, b, 8) ? 50 : 0) + P.rel(m, b).like - (P.here(m, a, 8) ? 50 : 0) - P.rel(m, a).like || a - b)[0],
          r = P.rel(m, w),
          n = wet ? 0.5 : cl(Math.round((g.hunger - 6) / e.h), 1, Math.min(3, Math.floor(s.n))),
          gain = wet ? press(g.thirst) - press(g.thirst - n * e.d) : press(g.hunger) - press(g.hunger - n * e.h),
          ok = cl(0.45 + r.like / 160 - (t - r.no < 5 * DAY ? 0.3 : 0), 0.1, 0.92) * (0.05 + 0.95 * up),
          p = P.where(m, w);
        if (!p) continue;
        const v = gain * ok - X.cost(m, x.far(p.p) + X.gap(p.p, s.p), x.dark) - 4 - 4 * T.겁 - 2 * G.owe.length - 16 * (1 - up) - (P.named(m, w) ? 0 : 14 * T.겁),
          aim = { w, x: s.like, n, p: s.p, miss: 0 };
        /* 몰래 집을 마음이 더 크면 묻지 않는다 */ if (gain - X.cost(m, x.far(s.p), x.dark) - P.shy(m, s) > v) continue;
        if (v > 0 && (!best || v > best.v)) best = { v, aim };
      }
    return best;
  };
  // ---- 들었다: 무엇을 달라는 말, 써도 된다는 말, 싫다는 말
  const hear = (m, by, c) => {
    const f = c.want ?? c.will;
    if (!f?.do) return 0;
    const mine = m.aims.find((a) => a.part === 'give' && a.what === '부탁' && a.aim.w === by && a.aim.x === f.x);
    if (c.will) {
      /* 묵고 가겠다고 했다. 이제 우리 집 사람이다. 식구에게도 말해 둔다 */ if (f.do === 'pose' && m.home !== null && P.meet(m, by).home === undefined) {
        for (const q of P.dwell(m, m.home)) m.talk.say.push({ to: q, c: { w: by, own: 'h' + m.home }, t: m.t });
        P.lives(m, by, m.home);
      }
      /* 주겠다고 했다. 올 때까지 기다린다 */ if (mine && f.to === 'me') mine.aim = { ...mine.aim, t0: m.t + 120 };
      return 0;
    }
    if (c.not) {
      P.rel(m, by).no = m.t;
      if (!mine) return 0;
      X.uproot(m, mine);
      return 1;
    }
    /* 내가 바란 대로 하기를 그 사람도 바란다. 허락이다 */ if (f.how === 'grip' && f.w === 'me' && mine) {
      m.may.push({ x: f.x, n: f.n ?? mine.aim.n, w: by, t: m.t });
      X.uproot(m, mine);
      return 1;
    }
    const L = X.stock(m);
    if (f.how === 'grip' && f.w === by && f.x !== undefined) {
      const n = spare(m, by, f.x, f.n ?? 1, L);
      if (!(n > 0)) return X.reply(m, by, nay(f)) && 1;
      m.let[by] = { x: f.x, t: m.t };
      m.goods.lent.push({ to: by, x: f.x, n, t: m.t });
      return X.reply(m, by, bid({ ...f, n })) && 1;
    }
    if (f.w !== 'me') return 0;
    if (f.how === 'lay' && f.to === by && f.x !== undefined) {
      const n = spare(m, by, f.x, f.n ?? 1, L);
      if (!(n > 0)) return X.reply(m, by, nay(f)) && 1;
      give(m, by, f.x, n, { asked: 1 });
      return X.reply(m, by, aye({ ...f, n })) && 1;
    }
    if (f.do === 'say' && f.c) {
      if (!willing(m, by)) return X.reply(m, by, nay({ do: 'say', w: 'me', to: f.to })) && 1;
      m.talk.say.push({ to: f.to, c: f.c, t: m.t, via: by });
      return X.reply(m, by, aye({ do: 'say', w: 'me', to: f.to })) && 1;
    }
    if (f.do === 'pose' && f.p) {
      /* 묵고 가라고 한다. 집이 있으면 마다하고, 없으면 믿는 만큼 따른다. 옛 엔진(talk.willing 묵음)의 식 */ const h = (m.t % DAY) / 3600;
      if (m.home !== null || !(warm(m, by) + 4 + m.self.g.tired / 15 + (h > 16 || h < 5 ? 3.5 : 0) + (m.age < 18 ? 1 : 0) - 5 * m.nature.겁 > 0)) return X.reply(m, by, nay(f)) && 1;
      const k = P.meet(m, by).home ?? 1000 + by,
        i = C.first.findIndex((o) => o.p && C.can(o.kind, 'lie') && P.flat(o.p, f.p) < 0.5);
      m.homes[k] ??= { p: f.p, r: 2.7, from: 0, to: -1 };
      P.lives(m, by, k);
      m.home = k;
      if (i >= 0) {
        m.on[i] = 1;
        m.bed = i;
      }
      return X.reply(m, by, aye(f)) && 1;
    }
    if (f.do === 'go' && f.p) {
      if (!willing(m, by)) return X.reply(m, by, nay(f)) && 1;
      X.plant(m, { part: 'give', what: '함께', key: { w: by }, aim: { w: by, go: f.p }, v: 14 });
      return X.reply(m, by, aye(f)) && 1;
    }
    return 0;
  };
  // 다음 차례. 물건이 손에 없으면 가지러 가고, 있으면 그 사람 곁으로 가서 내민다
  const pass = (m, a, did) => {
    const last = did.findLast((d) => d.act.to?.hand || d.act.to?.worn);
    if (last) {
      const n = last.left.find((o) => o.like === a.x)?.n ?? 0;
      if (n > 0) {
        m.goods.gave[a.w] = m.t;
        if (a.owe) m.goods.owe = forget(m.goods.owe, a.w, a.x, n);
        else if (a.asked) m.goods.lent.push({ to: a.w, x: a.x, n, t: m.t });
        P.note(m, { do: 'join', how: 'lay', w: 'me', to: a.w, x: a.x, n, t: m.t });
        return null;
      }
      /* 안 받는다. 한 번 더 내밀어 보고 그만둔다. 됐다는 것으로 알고 한동안 다시 권하지 않는다 */ if (a.miss >= 1) {
        m.goods.gave[a.w] = m.t;
        return null;
      }
      a = { ...a, miss: a.miss + 1 };
    }
    const i = hold(m, a.x);
    if (i < 0) {
      if (did.some((d) => d.how === 'grip')) return null;
      const s = X.mine(m, X.stock(m))
        .filter((o) => o.like === a.x && o.n >= (C.kinds[a.x]?.flows ? 0.1 : 1) && !o.shore)
        .sort((p, q) => X.gap(m.self.p, p.p) - X.gap(m.self.p, q.p) || p.p[0] - q.p[0] || p.p[2] - q.p[2])[0];
      const R = s && W.reach(m, s.p, s);
      if (!R) return null;
      return { acts: [...X.free(m), ...X.go(m, R), { act: { do: 'join', how: 'grip', what: { p: s.p, like: s.like }, n: Math.min(a.n, Math.floor(s.n)) } }], aim: a };
    }
    /* 덮어 주는 것은 자는 사람에게도 한다 */ if (a.worn && P.here(m, a.w, 1.1)) return { acts: [{ act: { do: 'join', how: 'lay', what: { hand: i }, to: { worn: { p: m.spot[a.w][0], face: a.w } }, n: 1 } }], aim: a };
    if (P.here(m, a.w, 1.1) && P.awake(m, a.w)) return { acts: [{ act: { do: 'join', how: 'lay', what: { hand: i }, to: { hand: { p: m.spot[a.w][0], face: a.w } }, n: Math.min(a.n, amount(m.self.hands[i])) }, for: HOLD }], aim: a };
    /* 가 봤는데 없으면 그만둔다 */ if (a.tries && did.some((d) => d.do === 'go' && !d.cut) && !P.here(m, a.w, 6)) {
      m.lost[a.w] = m.t;
      return null;
    }
    const A = X.visit(m, a.w, 0.8);
    return A && { acts: A.length ? A : [{ act: { do: 'rest' }, for: 5 }], aim: { ...a, tries: (a.tries ?? 0) + 1 } };
  };
  // 떠는 사람에게 우리 옷을 걸쳐 준다. 옛 엔진(needs.tending 추움)의 식. 떠는 것은 겉에서 70쯤으로 본다. 잠정
  const cover = (m, x, f, L) => {
    const q = m.folk[f],
      t = m.t,
      p = P.where(m, f);
    if (!q?.shivers || t - q.t > 3600 || t - (m.goods.gave[f] ?? -1e9) < 12000 || !p || P.caring(m, f) < 0.22) return;
    for (const s of X.mine(m, L)) {
      if (!C.can(s.like, 'wear') || s.n < 1) continue;
      const aim = { w: f, x: s.like, n: 1, worn: 1, care: 1, miss: 0 },
        v = press(70) * 0.75 * P.caring(m, f) - X.lose(m, s.like, L, 1) * 0.3 - X.cost(m, x.far(s.p) + X.gap(s.p, p.p), x.dark) - 2;
      x.add('걱정', v, () => pass(m, aim, []), { w: f }, s.p, aim);
    }
  };
  return {
    born: (m) => {
      m.goods = { owe: [], lent: [], gave: {} };
    },
    near: (m, v) => {
      let think = 0;
      m.may = m.may.filter((a) => a.n > 0.05 && m.t - a.t < 7200);
      for (const { by, me, c } of m.heard) if (me && by !== null && hear(m, by, c)) think = 1;
      for (const f of m.saw) {
        if (f.do !== 'join' || typeof f.w !== 'number') continue;
        if (f.offer && f.to === 'me') {
          m.goods.offer = { w: f.w, x: f.x, n: f.n, t: m.t, p: v.happened.find((h) => h.offer && h.who?.face === f.w)?.p };
          think = 1;
        } else if (f.how === 'lay' && f.to === 'me' && !f.touch) {
          /* 받았다. 빌려준 것이 돌아온 것이면 갚은 것이고, 내가 달라고 한 것이면 빚이다 */ const was = m.goods.lent.length;
          m.goods.lent = forget(m.goods.lent, f.w, f.x, f.n);
          const a = m.aims.find((q) => q.part === 'give' && q.what === '부탁' && q.aim.w === f.w && q.aim.x === f.x);
          if (a) {
            X.uproot(m, a);
            if (was === m.goods.lent.length) m.goods.owe.push({ to: f.w, x: f.x, n: f.n, t: m.t });
          }
          m.goods.offer = null;
          m.goods.got = { x: f.x, t: m.t };
          think = 1;
        } else if (f.how === 'grip' && f.from === 'me' && f.both) {
          /* 내가 쥔 것에 남이 손을 댔다 */ m.goods.tug = { w: f.w, x: f.x, t: m.t };
          think = 1;
        }
      }
      if (v.felt.some((f) => f.what === 'tug')) think = 1;
      /* 허락받은 것을 가져왔으면 그만큼 빚이다 */ for (const d of v.did) {
        const g = d.act,
          p = g.what?.p,
          n = g.how === 'grip' ? d.got.reduce((s, o) => s + o.n, 0) : g.do === 'gulp' && p ? (d.n ?? 0) : 0;
        if (!p || !(n > 0)) continue;
        const s = { like: g.what.like, p, marks: P.marks(m, g.what.like, p) },
          o = P.owner(m, s),
          a = m.may.find((q) => q.x === s.like && (q.w === o?.w || m.who[q.w]?.home === o?.h));
        if (!P.ours(m, o) && a) {
          a.n -= n;
          m.goods.owe.push({ to: a.w, x: s.like, n: Math.round(n * 100) / 100, t: m.t });
        }
      }
      return think;
    },
    cand: (m, x) => {
      if (m.self.asleep) return;
      const t = m.t,
        g = m.self.g,
        G = m.goods,
        L = x.stock(),
        T = m.nature;
      G.owe = G.owe.filter((o) => t - o.t < 25 * DAY);
      G.lent = G.lent.filter((o) => t - o.t < 25 * DAY);
      // 내민 것을 받는다. 미운 사람 것은 굶지 않는 한 받지 않는다. 옛 엔진(mind.takes)의 문턱
      const o = G.offer;
      if (o && t - o.t < HOLD && o.p && P.here(m, o.w, 6) && !(P.rel(m, o.w).like < -45 && press(g.hunger) < 30)) {
        const e = m.eats[o.x];
        x.add('받기', 12 + P.worthOf(o.x, o.n) * 0.3 + P.rel(m, o.w).like * 0.05 + (e?.h > 2 ? press(g.hunger) * 0.6 : 0), () => ((A) => A && [...A, { act: { do: 'join', how: 'grip', what: { p: o.p, like: o.x }, n: o.n } }])(P.here(m, o.w, 1.2) ? [] : X.visit(m, o.w, 0.8)), { w: o.w });
      } else if (o && t - o.t >= HOLD) G.offer = null;
      // 내가 쥔 것을 남이 잡았다. 좋아하는 사람이면 놓아 주고, 아니면 버틴다. 옛 엔진(mind.lets)의 문턱
      const u = G.tug,
        i = u ? hold(m, u.x) : -1;
      if (u && t - u.t < 60 && i >= 0 && m.self.hands[i].with) {
        const r = P.rel(m, u.w);
        if (r.like > 0 && r.sore < 40) x.add('놓아 줌', 25, () => [{ act: { do: 'part', how: 'drop', what: { hand: i } } }], { x: u.x });
        else x.add('버팀', 20 + P.worthOf(u.x, amount(m.self.hands[i])) + press(g.hunger) * 0.5, () => [{ act: { do: 'force', with: null, on: { hand: i }, dir: [0, 0, -1], size: 1 } }], { x: u.x });
      } else if (u) G.tug = null;
      const q = wish(m, x);
      if (q && !P.here(m, q.aim.w, 5)) x.add('부탁', q.v, () => asking(m, q.aim, []), { w: q.aim.w }, P.where(m, q.aim.w).p, q.aim);
      // 남의 배고픔. 보이거나 들은 만큼만 안다. 옛 엔진(needs.tending)의 식
      if (m.age >= 5)
        for (const k in m.who) {
          const f = +k,
            hun = hungry(m, f);
          cover(m, x, f, L);
          if (hun < 50 || t - (G.gave[f] ?? -1e9) < 12000 || t - (m.lost[f] ?? -1e9) < 10200 || !P.awake(m, f)) continue;
          const care = P.caring(m, f),
            p = P.where(m, f),
            same = m.who[f].home !== undefined && m.who[f].home === m.home,
            u = press(hun) * 0.75 + (m.folk[f]?.ill ? 18 : 0);
          if (care < 0.22 || !p || (same && !m.folk[f]?.ill && !P.here(m, f, 8))) continue;
          let b = null,
            bv = 0;
          for (const s of L) {
            const e = m.eats[s.like];
            if (!(e?.h > 2) || e.ill || e.raw || s.n < 1 || C.kinds[s.like].flows || P.shy(m, s) !== 0) continue;
            const v = u * care - X.lose(m, s.like, L, 1) * (same ? 0 : 0.7) - X.cost(m, x.far(s.p) + X.gap(s.p, p.p), x.dark) - 2;
            if (v > bv) {
              bv = v;
              b = s;
            }
          }
          if (b) {
            const aim = { w: f, x: b.like, n: P.young(m, f) || b.n < 2 ? 1 : 2, care: 1, miss: 0 };
            x.add('걱정', bv, () => pass(m, aim, []), { w: f }, b.p, aim);
          }
        }
      // 쓸데없이 들고 있는 것은 집에 갖다 둔다. 같은 것이 있는 데, 없으면 늘 그런 것을 두던 데. 옛 엔진(mind.consider 살림)의 다섯
      if (m.home !== null && m.homes[m.home] && !x.late)
        m.self.hands.forEach((o, i) => {
          if (m.aims.some((a) => a.part === 'give' && a.aim.x === o.like) || (m.eats[o.like]?.h > 2 && g.hunger > 30)) return;
          const s = [...L.filter((s) => s.like === o.like && P.flat(s.p, m.homes[m.home].p) < m.homes[m.home].r), shelf(m, o.like), { p: m.homes[m.home].p }].find((s) => s && !X.sour(m, 'lay', s.p));
          if (!s) return;
          /* 그릇에 든 것과 한데 두려면 그 그릇의 속에 넣는다 */ const to = s.in ? { in: { p: s.p, like: s.i !== undefined ? C.first[s.i].kind : m.more.find((q) => q.id === s.id)?.like } } : { p: s.p };
          x.add('살림', 5 + P.worthOf(o.like, amount(o)) * 0.2 - X.cost(m, x.far(s.p), x.dark) * 0.4, () => ((R) => R && [...X.go(m, R), { act: { do: 'join', how: 'lay', what: { hand: i }, to } }])(W.reach(m, s.p, s)), { x: o.like }, s.p);
        });
      // 빚
      for (const o of G.owe) {
        if (t - o.t < DUE || t - (o.tried ?? -1e9) < 14400 || !P.where(m, o.to)) continue;
        const n = Math.ceil(o.n),
          s = X.mine(m, L).find((s) => s.like === o.x && !C.kinds[s.like].flows && s.n >= n + 1 && !s.shore);
        if (!s) continue;
        const aim = { w: o.to, x: o.x, n, owe: 1, miss: 0 };
        x.add('빚', 6 + 12 * (T.정직 ?? 0.5) - X.lose(m, o.x, L, n) * 0.4 - X.cost(m, x.far(s.p) + X.gap(s.p, P.where(m, o.to).p), x.dark), () => ((o.tried = t), pass(m, aim, [])), { w: o.to }, s.p, aim);
      }
    },
    // 곁에 있는 사람에게 묻고, 대답이 없으면 한 번 더 묻는다. 손발은 하던 일을 한다
    lips: (m, x) => {
      const a = m.aims.find((q) => q.part === 'give' && q.what === '부탁');
      if (a && !a.lips) return;
      if (a) {
        const q = a.aim,
          due = (m.talk.until ?? 0) + WAIT;
        if (m.t < q.t0 + WAIT) a.when = Math.max(m.t + 1, due);
        else if (q.miss >= 1 || !P.here(m, q.w, 8)) X.uproot(m, a);
        else x.say('부탁', 20, () => asks(m, { ...q, miss: q.miss + 1 }), a.key);
        return;
      }
      const q = wish(m, x);
      if (q && P.here(m, q.aim.w, 5)) x.say('부탁', q.v, () => asks(m, q.aim), { w: q.aim.w });
    },
    next: (m, a, did) => (a.go ? along(m, a, did) : a.p ? asking(m, a, did) : pass(m, a, did)),
    worth: (m, a, x) => {
      const r = P.rel(m, a.w);
      if (a.p) return a.t0 ? 0.01 : Math.max(2, press(Math.max(m.self.g.hunger, m.self.g.thirst)) * 0.6);
      if (a.worn) return press(70) * 0.75 * P.caring(m, a.w);
      if (a.care) return press(hungry(m, a.w)) * 0.75 * P.caring(m, a.w) + 1 - (x.late ? 10 : 0);
      return 8 + 9 * (m.nature.정직 ?? 0.5) + r.like * 0.05;
    },
  };
  // 집에서 이런 것을 두던 데: 처음에 같은 것이나 먹을 것이 놓여 있던 자리
  function shelf(m, like) {
    const H = m.homes[m.home],
      eat = (x) => m.eats[x]?.h > 2;
    let b = null;
    for (let i = H.from; i <= H.to; i++) {
      const o = C.first[i];
      if (!o?.p) continue;
      if (o.kind === like) return { p: o.p };
      if (!b && eat(like) && eat(o.kind)) b = { p: o.p };
    }
    return b;
  }
  // 부탁의 말. 그 자리에서 대답을 기다린다. 손발은 하던 일을 해도 된다
  function asks(m, a) {
    const say = P.call(m, a.w, bid({ do: 'join', how: 'grip', w: 'me', x: a.x, n: a.n, p: a.p.map((v) => Math.round(v * 10) / 10) }));
    m.talk.until = m.t + secs(say.c);
    return { say, aim: { ...a, t0: m.t }, mind: m.talk.until + WAIT };
  }
  function asking(m, a, did) {
    if (a.t0) {
      if (m.t < a.t0 + WAIT) return { aim: a, mind: a.t0 + WAIT + 1 };
      /* 대답이 없다. 한 번 더 말해 보고 그만둔다 */ if (a.miss >= 1 || !P.here(m, a.w, 8)) return null;
      return { ...asks(m, { ...a, miss: a.miss + 1 }), acts: [{ act: { do: 'rest' }, for: WAIT }] };
    }
    if (P.here(m, a.w, 5) && P.awake(m, a.w)) return { ...asks(m, a), acts: [{ act: { do: 'rest' }, for: WAIT }] };
    if (did.length) {
      m.lost[a.w] = m.t;
      return null;
    }
    const A = X.visit(m, a.w, 2);
    return A && { acts: A.length ? A : [{ act: { do: 'rest' }, for: 5 }], aim: a };
  }
  function along(m, a, did) {
    if (did.length) return null;
    const R = W.near(m, a.go, 1.2);
    return R && { acts: [...X.go(m, R), { act: { do: 'rest' }, for: 600 }], aim: a };
  }
};
