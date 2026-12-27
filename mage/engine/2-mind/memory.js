// 기억. 믿는 것은 늘 마지막으로 본 대로다. 보였어야 하는데 안 보인 것은 「없더라」로 고쳐 적고 지우지 않는다
// 마음 m 은 글로 적을 수 있는 값뿐이다
import { clear as open, catches, fivePoints, index, hides } from '../0-kernel/sight.js';
import { eyeOf } from '../0-kernel/arm.js';
// 같은 것으로 보는 거리(m) · 어긋난 일을 기억하는 동안(초). 잠정
const SAME = 0.3,
  SOUR = 7200;
const gap = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2]));
export const make = (C) => {
  // 믿는 벽들로 눈길이 막히나
  const blocks = (m) => {
    const add = m.more.filter((o) => o.n > 0 && C.form(o).wide > C.HIDES).flatMap((o) => C.placed(o, o.p, o.q).map((b) => Object.assign(b, { of: o.id })));
    return { skip: (b) => b.i !== undefined && m.on[b.i] !== 1, more: add.length ? index(add) : null };
  };
  // 믿는 것들 사이로 그 점이 보이나. L 은 보려는 그것의 상자들
  const clear = (m, B, eye, p, L) => open(C.see, eye, p, L, B.skip) && (!B.more || open(B.more, eye, p, L));
  return {
    blocks,
    clear,
    // 닿은 것: 제 몸, 끝난 몸짓의 결과
    near: (m, v) => {
      m.t = v.t;
      m.light = v.light;
      m.self = v.self;
      m.movers = v.movers;
      m.fails = m.fails.filter((f) => v.t - f.t < (f.sour ?? SOUR));
      for (const d of v.did) {
        const g = d.act;
        /* 길의 끝에 못 닿았다: 선 데 앞이 막힌 것이다(사람에게 막히면 끊긴 것으로 온다) */ if (g.do === 'go' && g.path && !d.cut) {
          const e = g.path.at(-1),
            x = e[0] - d.at[0],
            z = e[2] - d.at[2],
            n = Math.sqrt(x * x + z * z);
          if (n > 0.3) {
            const q = g.path.find((p) => (p[0] - d.at[0]) * (p[0] - d.at[0]) + (p[2] - d.at[2]) * (p[2] - d.at[2]) > 0.04) ?? e,
              u = [q[0] - d.at[0], q[2] - d.at[2]],
              l = Math.sqrt(u[0] * u[0] + u[1] * u[1]) || 1;
            m.fails.push({ do: 'go', p: [d.at[0] + (u[0] / l) * 0.35, d.at[1], d.at[2] + (u[1] / l) * 0.35], t: v.t });
          }
        }
        /* 손을 뻗었는데 빈손이다: 거기 그것이 없더라 */ if (g.how === 'grip' && !d.got.length && !d.cut) {
          m.fails.push({ do: 'grip', p: g.what.p, like: g.what.like, t: v.t });
          /* 닿았는데 못 든 것이면 거기 있는 것이다 */ if (!v.felt.some((f) => f.what === 'heavy')) less(m, g.what, Infinity, v.t);
        }
        if (g.how === 'grip') for (const x of d.got) less(m, { ...g.what, like: x.like }, x.n, v.t);
        if (g.do === 'gulp' && g.what.p && !d.left.length && d.sec < 2) m.fails.push({ do: 'gulp', p: g.what.p, like: g.what.like, t: v.t });
        if (g.do === 'pose' && g.pose !== v.self.pose && !d.cut) m.fails.push({ do: 'pose', p: g.at ?? v.self.p, t: v.t });
      }
    },
    // 둘러본 것
    round: (m, v) => {
      const eye = eyeOf(m.self.p, m.self.pose, m.tall),
        seen = new Set(),
        lit = new Map(v.floor),
        t = v.t;
      for (const o of v.things) {
        if (o.i !== undefined) {
          seen.add(o.i);
          if (m.on[o.i] !== 1) {
            m.on[o.i] = 1;
            delete m.gone[o.i];
          }
          if (o.look || m.look[o.i] || C.holds.has(o.i) || C.first[o.i].n !== 1) m.look[o.i] = { ...(o.look ?? {}), t };
          continue;
        }
        let k = m.more.find((x) => x.like === o.like && gap(x.p, o.p) < SAME && JSON.stringify(x.marks ?? 0) === JSON.stringify(o.marks ?? 0) && !seen.has('m' + x.id));
        /* 없어졌던 것 가운데 똑같은 것이 있으면 그것이 옮겨진 것으로 안다 */ k ??= m.more.find((x) => x.n === 0 && x.like === o.like && JSON.stringify(x.marks ?? 0) === JSON.stringify(o.marks ?? 0) && !seen.has('m' + x.id));
        if (!k) {
          k = { id: m.nid++ };
          m.more.push(k);
        }
        /* 모양과 자국도 볼 때마다 지금 것으로 */ delete k.shape;
        delete k.marks;
        Object.assign(k, { like: o.like, p: o.p, q: o.q, look: o.look, n: o.look.n ?? 1, t }, o.shape ? { shape: o.shape } : {}, o.marks ? { marks: o.marks } : {});
        seen.add('m' + k.id);
      }
      m.folk = m.folk ?? {};
      for (const q of v.people) if (q.face !== undefined) m.folk[q.face] = { ...q, t };
      /* 믿던 것 가운데 보였어야 하는데 안 보인 것 */ const B = blocks(m);
      /* 그 점 둘레의 밝기 가운데 가장 어두운 것. 처마 밑은 곁의 마당보다 어둡고, 상 위의 것은 그 밑의 바닥이 안 보여도 보인다. 의심스러우면 믿던 대로 둔다 */ const bright = (c) => {
          let b = lit.get(c);
          for (const d of [1, -1, C.rows, -C.rows, C.rows + 1, C.rows - 1, 1 - C.rows, -1 - C.rows]) if (lit.has(c + d)) b = Math.min(b ?? 1, lit.get(c + d));
          return b;
        },
        should = (o, self) => {
          const L = self.i !== undefined ? C.first[self.i].boxes : C.placed(o, o.p, o.q),
            w = C.form(self.i !== undefined ? C.first[self.i] : o).wide,
            p = fivePoints(L)[0],
            b = bright(C.cellAt(p[0], p[2]));
          return b !== undefined && catches(gap(eye, p) * 1.1, w, b) && !hides(v.people, eye, p) && clear(m, B, eye, p, L);
        },
        round = new Set();
      for (const [c] of v.floor) {
        m.when[c] = t;
        for (const d of [0, 1, -1, C.rows, -C.rows, C.rows + 1, C.rows - 1, 1 - C.rows, -1 - C.rows]) round.add(c + d);
      }
      for (const c of round)
        for (const i of C.cells.get(c) ?? [])
          if (m.on[i] === 1 && !seen.has(i) && should(null, { i })) {
            m.on[i] = 0;
            m.gone[i] = t;
            delete m.look[i];
          }
      for (const o of m.more)
        if (o.n > 0 && !seen.has('m' + o.id) && should(o, { id: o.id })) {
          o.n = 0;
          o.t = t;
        }
    },
  };
  // 거기 있던 그것이 n 만큼 줄었다고 고쳐 적는다
  function less(m, w, n, t) {
    if (!w.p || w.like === undefined) return;
    for (const o of m.more)
      if (o.n > 0 && gap(o.p, w.p) < SAME) {
        if (o.like === w.like) {
          o.n = Math.max(0, o.n - n);
          o.t = t;
          return;
        }
        const c = o.look?.in?.find((x) => x.like === w.like);
        if (c) {
          c.n = Math.max(0, c.n - n);
          return;
        }
      }
    for (const o of C.first) {
      if (!o.p || m.on[o.i] !== 1 || gap(o.p, w.p) > SAME) continue;
      if (o.kind === w.like) {
        const have = (m.look[o.i]?.n ?? (m.look[o.i] ? 1 : o.n)) - n;
        if (have > 0) m.look[o.i] = { ...(m.look[o.i] ?? {}), n: have, t };
        else {
          m.on[o.i] = 0;
          m.gone[o.i] = t;
        }
        return;
      }
      const L = m.look[o.i]?.in ?? C.holds.get(o.i),
        c = L?.find((x) => x.like === w.like);
      if (c) {
        m.look[o.i] = { ...(m.look[o.i] ?? {}), in: L.map((x) => (x === c ? { ...x, n: Math.max(0, x.n - n) } : x)), t };
        return;
      }
    }
  }
};
export { gap };
