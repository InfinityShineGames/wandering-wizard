// 몸가짐. 볼일을 보고, 씻고, 젖은 옷을 넌다
import { press } from '../tools.js';
import { make as house } from '../house.js';
// 마려운 만큼(0 ~ 100)이 이만큼 되면 데를 찾고, 이만큼이면 한데서라도 본다 · 때가 이만큼 되면 씻고 싶다. 옛 mind 의 값
const FULL = 52,
  BURST = 70,
  GRIME = 55,
  /* 한 번 씻는 물(kg) */ WASH = 3;
export const make = (C, M, W, X) => {
  const H = house(C, M, W, X),
    { gap, go, sour } = X;
  // 앉는 데: 뒷간의 앉는 널. 몸이 앉을 면은 덮개 밑의 것이다
  const seat = (o) => {
    const B = o.boxes.filter((b) => b.h[0] > 0.3 && b.e[1] < 0.06 && b.c[1] - o.p[1] < 0.8 && b.c[1] - o.p[1] > 0.2)[0];
    return B ? [B.c[0], B.c[1] + B.e[1], B.c[2]] : null;
  };
  const let_ = { act: { do: 'part', how: 'drop', what: { self: 1 } } };
  const relieve = (m, o) => {
    if (o.priv) {
      const s = seat(o),
        P = s && W.reach(m, [s[0], s[1] + 0.05, s[2]], {}),
        e = P?.at(-1);
      return P && [...H.drop(m), ...go(m, P), { act: { do: 'pose', pose: 'sit', at: s, dir: [e[0] - s[0], e[2] - s[2]] } }, let_];
    }
    /* 요강 곁에 쪼그려 앉는다 */ const P = W.near(m, o.p, 0.42);
    return P && [...go(m, P), { act: { do: 'pose', pose: 'kneel' } }, let_];
  };
  const outdoors = (m) => {
    /* 사람 눈을 피해 집과 밭에서 떨어진 데 */ const P = W.off(m, 14, (x, y, z) => !C.spots.some((o) => (o.p[0] - x) * (o.p[0] - x) + (o.p[2] - z) * (o.p[2] - z) < 16) && !C.deep(x, z));
    return [...(P ? go(m, P) : []), { act: { do: 'pose', pose: 'kneel' } }, let_];
  };
  const cand = (m, x) => {
    const g = m.self.g;
    if (g.full > FULL) {
      const v = press(g.full) * 0.9 + (m.woke ? 4 : 0);
      for (const o of C.first) {
        if (!o.p || m.on[o.i] !== 1 || !C.can(o.kind, 'dung') || C.kinds[o.kind].flows) continue;
        const priv = C.can(o.kind, 'sit'),
          mine = H.inside(m, o.p);
        /* 남의 집의 요강은 쓰지 않는다. 뒷간 밑의 통은 앉아서 쓰는 것이다 */ if ((!priv && !mine) || sour(m, 'pose', o.p)) continue;
        if (Object.values(m.folk).some((q) => m.t - q.t < 60 && !q.gone && gap(q.p, o.p) < 0.8)) continue;
        x.add('볼일', v + (priv ? 1 : x.late ? 3 : -3) - X.cost(m, x.far(o.p), x.dark) * 1.2, () => relieve(m, { ...o, priv }), { i: o.i }, o.p);
      }
      if (g.full > BURST) x.add('볼일', v - 11 - 5 * Object.values(m.folk).filter((q) => m.t - q.t < 60 && !q.gone).length, () => outdoors(m), { here: 1 });
    }
    if (g.dirt > GRIME && !x.late && x.dark < 0.6)
      for (const s of x.stock()) {
        if (!C.can(s.like, 'wash') || !H.flows(s.like) || s.marks?.soil || s.n < WASH || (!s.shore && !H.inside(m, s.p))) continue;
        /* 마실 물보다 흐르는 물에서 씻는 것이 낫다 */ x.add('씻기', (g.dirt - 50) * 0.22 + (m.woke ? 3 : 0) + (s.shore ? 2 : 0) - X.cost(m, x.far(s.p), x.dark), () => ((P) => P && [...H.drop(m), ...go(m, P), { act: { do: 'join', how: 'lay', what: { p: s.p, like: s.like }, to: { self: 1 }, n: WASH } }])(W.reach(m, s.p, s)), { p: Math.round(s.p[0] * 10) }, s.p);
      }
  };
  return { cand };
};
