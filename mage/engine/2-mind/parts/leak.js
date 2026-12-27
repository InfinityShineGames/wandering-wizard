// 새는 데 밑에 그릇을 받친다. 그릇이 찼으면 밖에 비우고 도로 놓는다
import { BOTHER } from '../tools.js';
// 새는 것이 거슬리는 값. 옛 엔진의 값 · 받칠 만한 그릇(L) · 새는 점에서 이 안이면 받친 것이다(m)
const IRK = 10,
  SIZE = 2,
  UNDER = 0.3;
export const make = (C, M, W, X) => {
  const { T } = X;
  // 제 집에서 지금 새는 데들 [바닥의 점]
  const drips = (m) => {
    const b = m.bed === null || m.bed === undefined ? null : C.first[m.bed]?.p;
    if (!b || !m.sky?.rain) return [];
    return C.first
      .filter((o) => o.p && m.on[o.i] === 1 && m.look[o.i]?.drips && Math.abs(o.p[0] - b[0]) < 5 && Math.abs(o.p[2] - b[2]) < 5)
      .map((o) => [o.boxes[0].c[0], C.y(o.boxes[0].c[0], o.boxes[0].c[2]), o.boxes[0].c[2]]);
  };
  const under = (v, p) => Math.abs(v.p[0] - p[0]) < UNDER && Math.abs(v.p[2] - p[2]) < UNDER;
  // 아직 받치지 않은 데
  const open = (m) => {
    const V = T.vessels(m);
    return drips(m).filter((p) => !V.some((v) => under(v, p) && v.n < v.holds * 0.9) && !X.sour(m, 'lay', p));
  };
  const step = (m, aim) => {
    const h = T.held(m, 'leak');
    if (!h) {
      const v = T.vessels(m)
          .filter((o) => !C.can(o.like, 'relieve') && o.holds >= SIZE && o.holds < 30 && !o.other && T.tight(o.like) && (o.n < o.holds * 0.3 || under(o, aim.p)) && !drips(m).some((p) => p[0] !== aim.p[0] && under(o, p)) && !X.sour(m, 'grip', o.p, o.like))
          .sort((a, b) => under(b, aim.p) - under(a, aim.p) || T.gap(a.p, aim.p) - 0.3 * a.holds - T.gap(b.p, aim.p) + 0.3 * b.holds)[0],
        P = v && W.reach(m, v.p, v);
      return P ? { acts: [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: v.p, like: v.like }, n: 1 } }], aim } : null;
    }
    if (h.n > h.holds * 0.5) {
      const P = W.off(m, 12, (x, y, z) => !T.lid(m, [x, y, z])),
        to = P?.at(-1);
      if (!P) return null;
      return { acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h.i, in: h.of }, to: { p: [to[0] + 0.5, to[1] + 0.1, to[2]] } } }], aim };
    }
    const P = W.reach(m, aim.p);
    return P ? { acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h.i }, to: { p: aim.p } } }], aim: { ...aim, done: 1 } } : null;
  };
  const worth = (m, p, x) => IRK * (0.55 + 0.6 * m.nature.부지런) - BOTHER - X.cost(m, x.far(p), 0);
  return {
    cand: (m, x) => {
      const p = open(m)[0];
      if (p) x.add('불편', worth(m, p, x), () => step(m, { p }), { p: p.map(Math.round) }, p);
    },
    worth: (m, aim, x) => (aim.done ? 0 : m.sky?.rain ? worth(m, aim.p, x) + 3 : 0),
    next: (m, aim) => (aim.done ? {} : step(m, aim)),
  };
};
