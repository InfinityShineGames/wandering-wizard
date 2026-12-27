// 물을 긷는다. 집의 물독이 줄었으면 그릇을 들고 물가로 가서 채워 와 붓는다
import { cl, BOTHER } from '../tools.js';
// 이만큼 큰 그릇이 물독이다(L) · 들고 다닐 만한 그릇(L) · 이만큼 줄면 마음이 쓰인다. 옛 엔진의 값(독의 0.47)
const JAR = 30,
  PAIL = [4, 15],
  LOW = 0.47;
export const make = (C, M, W, X) => {
  const { T } = X;
  // 제 집의 물독: 잠자리 둘레의, 물이 들었거나 비어 있는 가장 큰 그릇
  const jar = (m) => {
    const b = m.bed === null || m.bed === undefined ? null : C.first[m.bed]?.p;
    return b ? (T.vessels(m).filter((o) => o.holds >= JAR && !o.other && T.tight(o.like) && T.gap(o.p, b) < 5 && (o.i === undefined || (C.holds.get(o.i) ?? []).some((c) => T.water(c.like)))).sort((x, y) => y.holds - x.holds || T.gap(x.p, b) - T.gap(y.p, b))[0] ?? null) : null;
  };
  /* 남의 잠자리 곁의 그릇은 남의 물이다 */ const { others } = T;
  const sources = (m, j) =>
    X.stock(m)
      .filter((s) => T.water(s.like) && !(s.in && T.gap(s.p, j.p) < 0.2) && s.n > 5 && !(s.in && others(m, s.p)) && !X.sour(m, 'grip', s.p, s.like) && !X.sour(m, 'way', s.p))
      .sort((a, b) => T.gap(j.p, a.p) - T.gap(j.p, b.p) || a.p[0] - b.p[0]);
  // 걸어서 닿는 가장 가까운 물 [물, 길]
  const source = (m, j) => {
    for (const w of sources(m, j)) {
      const P = W.reach(m, w.p, w);
      if (P) return [w, P];
    }
    return null;
  };
  const step = (m, aim) => {
    const j = jar(m),
      h = T.held(m, 'fetch');
    if (!j) return null;
    if (h && h.n >= Math.min(2, h.holds * 0.5)) {
      const P = W.reach(m, j.p, j);
      return P && { acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h.i, in: h.of }, to: { in: { p: j.p, like: j.like } } } }], aim: { ...aim, trips: (aim.trips ?? 0) + 1 } };
    }
    /* 독이 찼거나 몇 번 길어 왔으면 그릇을 제자리에 놓는다 */ if (j.n >= j.holds * 0.85 || (aim.trips ?? 0) >= 4) {
      if (!h || !aim.home) return {};
      const P = W.reach(m, aim.home);
      return P ? { acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h.i }, to: { p: aim.home } } }], aim: { ...aim, trips: 9, home: null } } : null;
    }
    if (h) {
      const [w, P] = source(m, j) ?? [];
      return P ? { acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { p: w.p, like: w.like }, to: { in: { hand: h.i } } } }], aim } : null;
    }
    /* 물까지 갈 길이 있는지부터 떠올려 본다 */ if (!source(m, j)) return null;
    const v = T.vessels(m)
        .filter((o) => !C.can(o.like, 'relieve') && !others(m, o.p) && o.holds >= PAIL[0] && o.holds <= PAIL[1] && !o.other && T.tight(o.like) && !X.sour(m, 'grip', o.p, o.like))
        .sort((a, b) => b.holds - a.holds - (T.gap(b.p, j.p) - T.gap(a.p, j.p)) * 0.5)[0],
      P = v && W.reach(m, v.p, v);
    return P ? { acts: [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: v.p, like: v.like }, n: 1 } }], aim: { ...aim, home: v.p } } : null;
  };
  const worth = (m, x) => {
    const j = jar(m);
    if (!j) return 0;
    return cl(1 - j.n / (j.holds * LOW), 0, 1) * 16 * (0.55 + 0.6 * m.nature.부지런) - BOTHER - X.cost(m, x.far(j.p), x.dark) * 0.5 - (x.late ? 8 : 0);
  };
  return {
    cand: (m, x) => {
      if (m.age !== undefined && m.age < 8) return;
      const j = jar(m),
        w = j && worth(m, x) > 0 ? sources(m, j)[0] : null;
      if (w) x.add('물 긷기', worth(m, x) - T.gap(j.p, w.p) * 0.05, () => step(m, {}), { jar: 1 }, w.p);
    },
    /* 벌인 일은 독이 차거나 그릇을 놓을 때까지 */ worth: (m, aim, x) => (aim.trips === 9 ? 0 : Math.max(5, worth(m, x))),
    next: (m, aim) => step(m, aim),
  };
};
