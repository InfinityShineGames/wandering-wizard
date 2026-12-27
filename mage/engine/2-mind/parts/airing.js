// 비가 오면 한데 둔 것을 걷어 들인다: 입는 것과 때는 것. 젖은 옷은 볕이나 불가에 넌다
import { BOTHER } from '../tools.js';
// 젖으면 아까운 값 · 집에서 이 안의 것만 챙긴다(m) · 젖은 옷이 거슬리는 값. 잠정
const LOSS = 11,
  FAR = 20,
  DAMP = 11,
  /* 집어 드는 동안(초) */ SNATCH = 10;
export const make = (C, M, W, X) => {
  const { T } = X;
  const look = (m, s) => (s.i !== undefined ? m.look[s.i] : m.more.find((o) => o.id === s.id)?.look),
    home = (m) => (m.bed === null || m.bed === undefined ? null : C.first[m.bed]?.p);
  const under = (m, p) => T.lid(m, [p[0], p[1] - 0.5, p[2]]);
  // 비를 맞고 있는 제 살림. 타고 있는 것은 살림이 아니라 불이다
  const out = (m, x) => {
    const b = home(m);
    return b
      ? x
          .stock()
          .filter((s) => !s.in && !s.shore && (C.can(s.like, 'wear') || C.can(s.like, 'burn')) && T.gap(s.p, b) < FAR && !under(m, s.p) && !look(m, s)?.lit && !X.sour(m, 'grip', s.p, s.like))
          .sort((p, q) => T.gap(m.self.p, p.p) - T.gap(m.self.p, q.p) || p.p[0] - q.p[0])
      : [];
  };
  const mine = (m) => m.self.hands.findIndex((o) => C.can(o.like, 'wear') || C.can(o.like, 'burn'));
  // 손에 든 것을 저 데에 놓는다
  const down = (m, i, P, q) => {
    const to = P.at(-1) ?? m.self.p;
    return [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: i }, to: { p: q ? [q[0], to[1] + 0.02, q[2]] : [to[0] + 0.35, to[1] + 0.02, to[2]] } } }];
  };
  const step = (m, x) => {
    const i = mine(m);
    if (i >= 0 && m.sky?.rain) {
      /* 지붕 밑이라고 믿는 바로 그 점에 둔다. 처마 끝에 두면 도로 비를 맞는다 */ for (const q of T.roofs(m, 24, 0.5)) {
        /* 자리가 찬 데는 건너뛴다 */ if (X.sour(m, 'lay', q)) continue;
        const P = W.near(m, q, 0.6);
        if (P) return { acts: down(m, i, P, q), aim: { in: 1 } };
      }
      return null;
    }
    const s = out(m, x)[0];
    if (!s) return {};
    const P = W.reach(m, s.p, s);
    return P ? { acts: [...X.free(m), ...X.go(m, P, 0.6), { act: { do: 'join', how: 'grip', what: { p: s.p, like: s.like }, n: Math.min(3, Math.floor(s.n)) } }], aim: { in: 1 } } : null;
  };
  const dear = (m, wet) => /* 벌써 젖은 것은 덜 아깝다 */ LOSS * (1 - Math.min(1, wet ?? 0)) * (0.6 + 0.7 * m.nature.부지런);
  const worth = (m, x) => {
    const s = m.sky?.rain && out(m, x)[0];
    return s ? dear(m, look(m, s)?.wet) - BOTHER - X.cost(m, x.far(s.p), x.dark) * 0.5 : 0;
  };
  // 젖은 옷을 넌다: 볕 드는 한데, 아니면 불가
  const hang = (m, x) => {
    const s = x.stock().filter((o) => C.can(o.like, 'wear') && look(m, o)?.wet > 0 && !(home(m) && T.gap(o.p, home(m)) > FAR)).sort((a, b) => T.gap(m.self.p, a.p) - T.gap(m.self.p, b.p))[0];
    if (!s || m.sky?.rain) return null;
    const sun = m.sky?.sun && !T.lid(m, [s.p[0], s.p[1] - 0.5, s.p[2]]);
    if (sun) return null;
    const f = m.sky?.sun ? null : T.fires(m).find((o) => o.lit < 3);
    if (!m.sky?.sun && (!f || T.gap(f.p, s.p) < 1.6)) return null;
    return { s, f };
  };
  return {
    cand: (m, x) => {
      /* 다른 일에 쓰려고 쥔 것이 있으면 그 일부터 한다 */ const v = mine(m) < 0 ? worth(m, x) : 0;
      if (v > 0) x.add('걷기', v, () => step(m, x), { rain: 1 }, out(m, x)[0]?.p, undefined, SNATCH);
      const h = hang(m, x);
      if (h)
        x.add('널기', DAMP * Math.min(1, look(m, h.s)?.wet ?? 0) * (0.3 + 0.7 * m.nature.부지런) - BOTHER - X.cost(m, x.far(h.s.p), x.dark), () => {
          const A = W.reach(m, h.s.p, h.s);
          return A && { acts: [...X.free(m), ...X.go(m, A), { act: { do: 'join', how: 'grip', what: { p: h.s.p, like: h.s.like }, n: Math.min(3, Math.floor(h.s.n)) } }], aim: { out: 1 } };
        }, { p: h.s.p.map(Math.round) }, h.s.p);
    },
    worth: (m, aim, x) => (!aim.in ? (mine(m) >= 0 ? 7 : 0) : mine(m) >= 0 ? (m.sky?.rain ? dear(m, m.self.hands[mine(m)].wet) : 0) : worth(m, x)),
    next: (m, aim) => {
      const x = { stock: () => X.stock(m) };
      if (aim.in) return step(m, x);
      const i = mine(m);
      if (i < 0) return {};
      const f = m.sky?.sun ? null : T.fires(m).find((o) => o.lit < 3),
        P = f ? W.near(m, f.p, 1.2) : W.off(m, 14, (a, y, z) => !T.lid(m, [a, y, z]));
      return P ? { acts: down(m, i, P) } : null;
    },
  };
};
