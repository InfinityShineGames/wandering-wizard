// 길. 제가 믿는 땅에서 지날 점들을 찾는다. 모르는 벽은 없는 줄로 알고 간다
import { route, lengthOf, cellOf, midOf, stepOn, floorsOf } from '../0-kernel/path.js';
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
        const q = cellOf(C.grid.map, f.p[0], f.p[2]);
        for (const d of [0, 1, -1, N, -N]) if (q + d >= 0) D.set(q + d, []);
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
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j <= 5) E.set(c + j * N + i, []);
    }
    return E;
  };
  // 어디서부터 걷나. 눕거나 앉아 있으면 먼저 곁에 내려선다. { p 걷기 시작할 데, off 내려설 데 }
  const start = (m) => {
    const p = m.self.p,
      g = C.grid.map,
      D = over(m);
    if (m.self.pose === 'stand' || m.self.pose === 'crawl') return { p };
    const c = cellOf(g, p[0], p[2]),
      R = 6,
      full = [...Object.values(m.folk).filter((q) => m.t - q.t < 60).map((q) => q.p), ...m.fails.filter((f) => f.do === 'pose' && m.t - f.t < 120).map((f) => f.p)];
    let b = null,
      bd = 1e9;
    for (let j = -R; j <= R; j++)
      for (let i = -R; i <= R; i++) {
        const q = c + j * N + i;
        if (q < 0 || q >= N * N) continue;
        const [x, z] = midOf(g, q),
          d = (x - p[0]) * (x - p[0]) + (z - p[2]) * (z - p[2]);
        /* 사람이 서 있는 데와 방금 안 됐던 데는 뺀다 */ if (d > 1 || d >= bd || full.some((s) => (x - s[0]) * (x - s[0]) + (z - s[2]) * (z - s[2]) < 0.18)) continue;
        /* 침대 위가 아니라 바닥으로 */ const F = floorsOf(g, D, q).filter((h) => h <= Math.max(p[1] - 0.1, C.y(x, z) + 0.12) && h > p[1] - 1);
        if (!F.length) continue;
        bd = d;
        b = [x, F.at(-1), z];
      }
    return b ? { p: b, off: b } : { p };
  };
  return {
    // p 에 손이 닿는 데까지. self 는 집으려는 그것(처음 표의 몇째나 따로 적은 것)
    reach: (m, p, self = {}) => {
      const B = M.blocks(m),
        may = (x, h, z) => {
          const s = shoulderOf([x, h, z], 'stand', m.tall);
          const no = (b) => b && !under(b, p) && (self.i === undefined || b.i !== self.i) && (self.id === undefined || b.of !== self.id);
          return p[1] <= s[1] + armOf(m.tall) && p[1] >= h - 0.6 && !no(between(C.see, s, p, B.skip)) && !(B.more && no(between(B.more, s, p)));
        };
      return route(C.grid.map, start(m).p, p, over(m), armOf(m.tall) - 0.12, may);
    },
    // 그 점까지. 못 가면 null
    start,
    to: (m, p, folk = []) => route(C.grid.map, start(m).p, p, shut(m, folk)),
    near: (m, p, d) => route(C.grid.map, start(m).p, p, over(m), d),
    len: (m, P) => lengthOf(m.self.p, P),
    // 지금 있는 데서 한 걸음에 디딜 수 있나
    open: (m, x, z) => {
      const c = cellOf(C.grid.map, x, z);
      return c >= 0 && stepOn(C.grid.map, over(m), c, m.self.p[1]) !== null;
    },
    mid: (c) => midOf(C.grid.map, c),
  };
};
