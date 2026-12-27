// 불이 난 것을 보고 끈다. 물 든 그릇을 들고 가 끼얹는다. 혼자 못 끌 만큼 크면 다가가지 않는다
// 불난 것을 두고 못 보는 값 · 이보다 가까이 가서 붓는다(m) · 한 번에 붓는 물(kg). 잠정
const FRIGHT = 46,
  NEAR = 0.95,
  THROW = 6;
export const make = (C, M, W, X) => {
  const { T } = X;
  // 화덕 밖에서 타는 것. 불을 담는 데의 불은 불이 난 것이 아니다
  const wild = (m) => T.fires(m).filter((f) => !f.pit && f.lit < 4 && m.t - f.t < 900 && !m.self.hands.some((o) => o.lit));
  const step = (m, aim) => {
    const f = wild(m).find((o) => T.gap(o.p, aim.p) < 1.2);
    if (!f) return null;
    const h = T.held(m);
    if (h && h.n >= 1) {
      const P = W.near(m, f.p, f.lit > 2 ? NEAR * 1.05 : NEAR);
      return P && { acts: [...X.go(m, P, 0.7), { act: { do: 'join', how: 'lay', what: { hand: h.i, in: h.of }, n: Math.min(THROW, h.n), to: { p: [f.p[0], f.p[1] + 0.1, f.p[2]] } } }, { act: { do: 'rest' }, for: 5 }], aim };
    }
    if (h) {
      const w = X.stock(m)
          .filter((s) => T.water(s.like) && s.n > 2)
          .sort((a, b) => T.gap(m.self.p, a.p) + T.gap(a.p, f.p) - T.gap(m.self.p, b.p) - T.gap(b.p, f.p))[0],
        P = w && W.reach(m, w.p, w);
      return P ? { acts: [...X.go(m, P, 0.7), { act: { do: 'join', how: 'lay', what: { p: w.p, like: w.like }, to: { in: { hand: h.i } } } }], aim } : null;
    }
    const v = T.vessels(m)
        .filter((o) => !C.can(o.like, 'relieve') && o.holds >= 3 && o.holds <= 15 && !o.other && T.tight(o.like) && !X.sour(m, 'grip', o.p, o.like))
        .sort((a, b) => T.gap(m.self.p, a.p) - 6 * (a.n > 2) - T.gap(m.self.p, b.p) + 6 * (b.n > 2))[0],
      P = v && W.reach(m, v.p, v);
    return P ? { acts: [...X.free(m), ...X.go(m, P, 0.7), { act: { do: 'join', how: 'grip', what: { p: v.p, like: v.like }, n: 1 } }], aim } : null;
  };
  const worth = (m, p, x) => FRIGHT * (1.2 - 0.5 * m.nature.겁) - X.cost(m, x.far(p), 0);
  return {
    // 못 보던 불이 눈에 들어오면 하던 일을 다시 따진다
    round: (m) => {
      const n = wild(m).length;
      const more = n > (m.blaze ?? 0);
      m.blaze = n;
      return more ? 1 : 0;
    },
    cand: (m, x) => {
      const f = wild(m)[0];
      if (f) x.add('불 끄기', worth(m, f.p, x), () => step(m, { p: f.p }), { p: f.p.map(Math.round) }, f.p);
    },
    worth: (m, aim, x) => (wild(m).some((f) => T.gap(f.p, aim.p) < 1.2) ? worth(m, aim.p, x) + 4 : 0),
    next: (m, aim) => step(m, aim),
  };
};
