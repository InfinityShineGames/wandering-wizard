// 길. 제가 믿는 땅에서 지날 점들을 찾는다. 모르는 벽은 없는 줄로 알고 간다
import { route, lengthOf, cellOf, midOf } from '../0-kernel/path.js';
import { armOf, shoulderOf, under } from '../0-kernel/arm.js';
import { between } from '../0-kernel/sight.js';
export const make = (C, M) => {
  const N = C.grid.map.N,
    O = new WeakMap() /* 마음 → [판, 다르게 믿는 칸]. 외운 것이라 저장하지 않는다 */;
  const over = (m) => {
    const c = O.get(m);
    if (c && c[0] === m.rev) return c[1];
    const gone = new Set();
    for (const o of C.first) if (o.p && m.on[o.i] !== 1) gone.add(o.i);
    const more = m.more.filter((o) => o.n > 0 && !C.form(o).flows).map((o) => [C.placed(o, o.p, o.q), C.form(o).wide <= C.FOOT]),
      D = C.grid.other(gone, more);
    /* 전에 막혔던 데 */ for (const f of m.fails)
      if (f.do === 'go') {
        const q = cellOf(C.grid.map, f.p[0], f.p[1]);
        for (const d of [0, 1, -1, N, -N]) if (q + d >= 0) D.set(q + d, null);
      }
    O.set(m, [m.rev, D]);
    return D;
  };
  // 사람들이 서 있다고 믿는 데도 막는 것으로 넣는다
  const shut = (m, folk) => {
    const D = over(m);
    if (!folk.length) return D;
    const E = new Map(D);
    for (const q of folk) {
      const c = cellOf(C.grid.map, q.p[0], q.p[2]);
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j <= 5) E.set(c + j * N + i, null);
    }
    return E;
  };
  return {
    // p 에 손이 닿는 데까지. self 는 집으려는 그것(처음 표의 몇째나 따로 적은 것)
    reach: (m, p, self = {}) => {
      const B = M.blocks(m),
        may = (x, z, h) => {
          const s = shoulderOf([x, h, z], 'stand', m.tall);
          const no = (b) => b && !under(b, p) && (self.i === undefined || b.i !== self.i) && (self.id === undefined || b.of !== self.id);
          return p[1] <= s[1] + armOf(m.tall) && p[1] >= h - 0.6 && !no(between(C.see, s, p, B.skip)) && !(B.more && no(between(B.more, s, p)));
        };
      return route(C.grid.map, [m.self.p[0], m.self.p[2]], [p[0], p[2]], over(m), armOf(m.tall) - 0.12, may);
    },
    // 그 점까지. 못 가면 null
    to: (m, x, z, folk = []) => route(C.grid.map, [m.self.p[0], m.self.p[2]], [x, z], shut(m, folk)),
    near: (m, x, z, d) => route(C.grid.map, [m.self.p[0], m.self.p[2]], [x, z], over(m), d),
    len: (m, P) => lengthOf([m.self.p[0], m.self.p[2]], P),
    open: (m, x, z) => {
      const c = cellOf(C.grid.map, x, z),
        D = over(m);
      return c >= 0 && (D.has(c) ? D.get(c) !== null : !C.grid.map.wall[c]);
    },
    mid: (c) => midOf(C.grid.map, c),
  };
};
