// 집 바닥에 든 물을 퍼내어 밖에 버린다
import { BOTHER } from '../tools.js';
// 물 든 방이 거슬리는 값 · 이만큼 고이면 그 값이 다 찬다(cm) · 바가지로 쓸 만한 그릇(L). 잠정
const IRK = 14,
  DEEP = 6,
  SCOOP = [0.8, 15];
export const make = (C, M, W, X) => {
  const { T } = X;
  // 제 집 바닥에서 물이 고인 데. 깊은 데부터
  const pools = (m) => {
    const b = m.bed === null || m.bed === undefined ? null : C.first[m.bed]?.p;
    if (!b) return [];
    return Object.keys(m.land ?? {})
      .map((c) => [+c, C.land.mid(+c), m.land[c][0]])
      .filter(([, p, w]) => w > 0 && Math.abs(p[0] - b[0]) < 3.5 && Math.abs(p[1] - b[2]) < 3.5 && T.lid(m, [p[0], C.y(...p), p[1]]))
      .map(([c, p, w]) => ({ c, p: [p[0], C.y(...p), p[1]], w }))
      .sort((a, q) => q.w - a.w || T.gap(m.self.p, a.p) - T.gap(m.self.p, q.p) || a.c - q.c);
  };
  const step = (m, aim) => {
    const h = T.held(m, 'bail'),
      rain = C.rain;
    if (h && h.n > h.holds * 0.4) {
      /* 집보다 낮은 한데에 버린다. 도로 들지 않게 */ const y = m.self.p[1],
        ok = (low) => (x, q, z) => !T.lid(m, [x, q, z]) && q < y - low,
        P = W.off(m, 9, ok(0.05)) ?? W.off(m, 9, ok(-9)),
        to = P?.at(-1);
      return P && { acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h.i, in: h.of }, to: { p: [to[0], to[1] + 0.2, to[2] + 0.4] } } }], aim: { trips: (aim.trips ?? 0) + 1 } };
    }
    const a = pools(m)[0];
    if (!a || (aim.trips ?? 0) > 12) return {};
    if (h) {
      const p = [a.p[0], a.p[1] + a.w / 100, a.p[2]],
        P = W.reach(m, p);
      return P && { acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { p, like: rain }, to: { in: { hand: h.i } } }, for: 6 }], aim };
    }
    const v = T.vessels(m)
        .filter((o) => !C.can(o.like, 'relieve') && o.holds >= SCOOP[0] && o.holds <= SCOOP[1] && o.n < 0.3 && !o.other && T.tight(o.like) && !X.sour(m, 'grip', o.p, o.like))
        .sort((q, z) => T.gap(m.self.p, q.p) - q.holds * 0.3 - T.gap(m.self.p, z.p) + z.holds * 0.3)[0],
      P = v && W.reach(m, v.p, v);
    return P ? { acts: [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: v.p, like: v.like }, n: 1 } }], aim } : null;
  };
  const worth = (m, x) => {
    const a = pools(m)[0];
    return a ? IRK * Math.min(1.6, a.w / DEEP) * (0.55 + 0.6 * m.nature.부지런) - BOTHER - X.cost(m, x.far(a.p), 0) : 0;
  };
  return {
    cand: (m, x) => {
      const v = worth(m, x);
      if (v > 0) x.add('물 퍼내기', v, () => step(m, {}), { home: 1 }, pools(m)[0].p);
    },
    worth: (m, aim, x) => (T.held(m, 'bail')?.n > 0.5 ? 12 : worth(m, x)),
    next: (m, aim) => step(m, aim),
  };
};
