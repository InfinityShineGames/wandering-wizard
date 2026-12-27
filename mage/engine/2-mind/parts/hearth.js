// 제 화덕의 불을 살리고 지킨다. 불씨가 다하기 앞에 땔감을 넣고 재로 덮어 두고, 죽었으면 다른 불에서 옮겨 온다
import { press, cl, BOTHER } from '../tools.js';
// 땔감 하나가 타는 동안과 재에 묻은 불씨가 사는 동안을 이만큼으로 안다(초). 살아 본 사람의 어림. 잠정
const BURNS = 5400,
  KEEPS = 32000,
  BARE = 6000,
  /* 다하기 이만큼 앞에 마음이 쓰인다 · 불이 붙었는지 보며 기다리는 동안 */ EARLY = 7200,
  WAIT = 150;
export const make = (C, M, W, X) => {
  const { T } = X;
  const fuel = (m) => m.self.hands.findIndex((o) => C.can(o.like, 'burn') && !(o.wet > 0.3)),
    /* 마른 땔감. 화덕 속에 든 것은 빼고, 젖은 것도 뺀다 */ logs = (m, x) => {
      const P = T.pits(m);
      return x.stock().filter((s) => C.can(s.like, 'burn') && s.n >= 0.95 && !P.some((h) => T.gap(h.p, s.p) < 0.6) && !(look(m, s)?.wet > 0.3) && !look(m, s)?.lit && !X.sour(m, 'grip', s.p, s.like)).sort((a, b) => T.gap(m.self.p, a.p) - T.gap(m.self.p, b.p) || a.p[0] - b.p[0]);
    },
    look = (m, s) => (s.i !== undefined ? m.look[s.i] : m.more.find((o) => o.id === s.id)?.look);
  // 불을 얻어 올 데: 타는 것이 보였거나 불씨가 묻혀 있다고 아는 다른 화덕
  const source = (m, h) => {
    const F = T.fires(m).filter((f) => f.pit?.i !== h.i && f.lit < 4).map((f) => ({ p: f.p, pit: f.pit })),
      E = T.pits(m).filter((q) => q.i !== h.i && T.alive(m, q)).map((q) => ({ p: q.p, pit: q }));
    return [...F, ...E].sort((a, b) => T.gap(h.p, a.p) - T.gap(h.p, b.p) || a.p[0] - b.p[0])[0] ?? null;
  };
  // 저 불 놓는 데 앞에 서서 손에 든 땔감을 넣는다
  const put = (m, h, i) => {
    const like = m.self.hands[i].like,
      to = T.feed(h, like),
      /* 화덕의 돌이 팔을 가리지 않는 데에 선다 */ P = W.reach(m, to.p);
    return P && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: i }, n: 1, to } }];
  };
  const step = (m, aim, x) => {
    const h = T.pits(m).find((q) => q.i === aim.h);
    if (!h) return null;
    const i = fuel(m),
      live = T.alive(m, h);
    if (aim.wait) {
      /* 넣고 기다려 보았다. 불꽃이 보이면 된 것이고, 아니면 그 불씨는 죽은 것이다 */ if (T.fires(m).some((f) => f.pit?.i === h.i)) return cover(m, h, x);
      m.embers = { ...m.embers, [h.i]: { t: m.t, until: 0 } };
      if (aim.tries > 1) return null;
      return step(m, { h: aim.h, tries: (aim.tries ?? 0) + 1 }, x);
    }
    if (i < 0) {
      if (live && aim.fed) return null;
      const s = logs(m, x)[0],
        P = s && W.reach(m, s.p, s);
      return P ? { acts: [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: s.p, like: s.like }, n: 1 } }], aim } : null;
    }
    if (live || m.self.hands[i].lit) {
      const acts = put(m, h, i);
      if (!acts) return null;
      m.embers = { ...m.embers, [h.i]: { t: m.t, until: m.t + BURNS } };
      return { acts: [...acts, { act: { do: 'rest' }, for: WAIT }], aim: { ...aim, wait: 1, fed: 1 } };
    }
    // 다른 불에 대어 붙여 온다
    const f = source(m, h);
    if (!f) return null;
    const like = m.self.hands[i].like,
      to = f.pit ? T.feed(f.pit, like) : { p: [f.p[0] + 0.12, f.p[1], f.p[2]] },
      P = W.reach(m, to.p);
    return P && { acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: i }, n: 1, to } }, { act: { do: 'rest' }, for: WAIT }, { act: { do: 'join', how: 'grip', what: { p: to.p, like }, n: 1 } }], aim: { ...aim, tries: (aim.tries ?? 0) + 1 } };
  };
  // 자러 가기 앞에는 재로 덮어 둔다
  const cover = (m, h, x) => {
    const s = x.stock().filter((o) => o.like === C.cinder && o.n > 0.2 && !X.sour(m, 'grip', o.p, o.like)).sort((a, b) => T.gap(h.p, a.p) - T.gap(h.p, b.p))[0];
    m.embers = { ...m.embers, [h.i]: { t: m.t, until: m.t + BURNS + (s ? KEEPS : BARE) } };
    if (!s || T.gap(s.p, h.p) > 4) return null;
    const A = W.reach(m, s.p, s),
      B = W.reach(m, h.p);
    return A && B && T.gap(s.p, h.p) > 0.3 ? { acts: [...X.free(m), ...X.go(m, A), { act: { do: 'join', how: 'grip', what: { p: s.p, like: s.like }, n: 0.4 } }, ...X.go(m, B), { act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p: h.p } } }] } : null;
  };
  const worth = (m, x) => {
    const g = m.self.g,
      cold = press(g.cold) - press(Math.max(0, g.cold - 30));
    return Math.max(cold, 6 + 7 * m.nature.부지런) - BOTHER;
  };
  return {
    // 어느 화덕에 간밤의 불씨가 묻혀 있는지는 그 집에 산 사람이 안다
    born: (m, o) => {
      m.embers = o.embers ?? {};
    },
    round: (m) => {
      /* 타는 것을 본 화덕은 그만큼 더 살아 있다 */ for (const f of T.fires(m)) if (f.pit && f.t === m.t) m.embers[f.pit.i] = { t: m.t, until: Math.max(m.embers[f.pit.i]?.until ?? 0, m.t + (f.lit > 1 ? BURNS : BARE)) };
      return 0;
    },
    cand: (m, x) => {
      const h = T.hearth(m);
      if (!h) return;
      const e = m.embers[h.i],
        /* 다할 때가 다가올수록 마음이 쓰인다 */ need = e ? cl(1 - (e.until - m.t) / EARLY, 0, 1) : 1;
      if (!need || (!T.alive(m, h) && !source(m, h)) || (fuel(m) < 0 && !logs(m, x).length)) return;
      x.add('불씨', worth(m, x) * need - X.cost(m, x.far(h.p), x.dark), () => step(m, { h: h.i }, x), { h: h.i }, h.p);
    },
    worth: (m, aim, x) => (aim ? worth(m, x) + 2 : 0),
    next: (m, aim, did) => {
      if (did.some((d) => d.no || (d.how === 'grip' && !d.got.length)) && (aim.tries ?? 0) > 2) return null;
      return step(m, aim, { stock: () => X.stock(m) });
    },
  };
};
