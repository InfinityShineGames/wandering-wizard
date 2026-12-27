// 몸가짐. 볼일을 보고, 씻고, 젖은 옷을 넌다
import { press, BOTHER } from '../tools.js';
import { make as house } from '../house.js';
// 한데서 보기가 부끄러운 만큼 · 곁에 사람이 하나 있을 때마다 더 · 요강을 비우기 귀찮은 만큼(낮에). 필요와 같은 자로 잰 값. 잠정
const SHAME = 20,
  EYES = 5,
  CHORE = 3,
  /* 때가 거슬리는 만큼의 몫. 때 70에 옛 값(4.4)과 같다 */ ITCH = 0.12,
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
    const g = m.self.g,
      full = press(g.full) * 0.9,
      eyes = M.bodies(m);
    for (const o of full > BOTHER ? C.first : []) {
      if (!o.p || m.on[o.i] !== 1 || !C.can(o.kind, 'dung') || C.kinds[o.kind].flows) continue;
      const priv = C.can(o.kind, 'sit');
      /* 남의 집의 요강은 쓰지 않는다. 뒷간 밑의 통은 앉아서 쓰는 것이다 */ if ((!priv && !H.inside(m, o.p)) || sour(m, 'pose', o.p) || eyes.some((q) => gap(q.p, o.p) < 0.8)) continue;
      /* 밤에는 가까운 요강이, 낮에는 뒷간이 낫다 */ x.add('볼일', full - (priv ? 0 : CHORE * (1 - 2 * x.dark)) - BOTHER - X.cost(m, x.far(o.p), x.dark) * 1.2, () => relieve(m, { ...o, priv }), { i: o.i }, o.p);
    }
    x.add('볼일', full - SHAME - EYES * eyes.length - BOTHER, () => outdoors(m), { here: 1 });
    const itch = press(g.dirt) * ITCH * (1 - x.dark);
    for (const s of itch > BOTHER ? x.stock() : []) {
      if (!C.can(s.like, 'wash') || !H.flows(s.like) || s.marks?.soil || s.n < WASH || (!s.shore && !H.inside(m, s.p))) continue;
      /* 마실 물보다 흐르는 물에서 씻는 것이 낫다 */ x.add('씻기', itch - (s.shore ? 0 : 2) - BOTHER - X.cost(m, x.far(s.p), x.dark), () => ((P) => P && [...H.drop(m), ...go(m, P), { act: { do: 'join', how: 'lay', what: { p: s.p, like: s.like }, to: { self: 1 }, n: WASH } }])(W.reach(m, s.p, s)), { p: Math.round(s.p[0] * 10) }, s.p);
    }
  };
  return { cand };
};
