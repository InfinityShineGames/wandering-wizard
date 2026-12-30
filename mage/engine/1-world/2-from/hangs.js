// 달리거나 걸린 것의 무게가 가는 데: 꼭지 · 줄기 · 못. 받치는지는 여기서 정하지 않는다. 얼마까지 버티고 어디로 넘기는지만 준다
import { neck, stand, arm } from '../../0-kernel/stalk.js';
import { nowOf } from '../../0-kernel/force.js';
/* 못의 반지름과 벽에서 나온 길이(m). 농기구를 거는 나무못은 굵기 2 ~ 3cm이다. 자료에 못이 없어 둔다. 잠정 */ const PEG = { r: 0.012, out: 0.05 },
  /* 이보다 떨어져 있으면 닿은 것이 아니다(m). 못이 나온 길이에 물건의 반 굵기쯤. 잠정 */ CLOSE = 0.15;
export const make = ({ things, growth, joins, ground, kinds, truth, time }) => {
  const matOf = (k) => truth.mats[things.form(k).parts[0].mat ?? kinds[things.of(k).kind].mat],
    hold = (k) => nowOf(matOf(k), things.of(k).s).hold ?? 0,
    /* 끈처럼 무엇을 두르고 있나 */ winds = (k, h) => joins.of(h).some((j) => j.by.k === k);
  // 매단 데에서 가장 가까운 조각이 줄기에서 뻗은 가지면 그 가지가 버티는 힘. 통째로 휘는 것은 받침의 법칙이 센다
  const branch = (k, p) => {
    const P = things.form(k).parts,
      L = things.boxes(k, time.now()).map((b, i) => ({ b, i })).filter(({ i }) => P[i].rod),
      /* 닿을 만한 것이 없으면 줄을 타고 바로 위의 것에 매단 것이다: 그때는 옆으로 벗어난 만큼만 센다 */ far = ({ b }, down) => {
        const d = p.map((v, i) => v - b.c[i]),
          s = Math.max(-b.h[1], Math.min(b.h[1], d[0] * b.v[0] + d[1] * b.v[1] + d[2] * b.v[2])),
          e = d.map((v, i) => v - s * b.v[i]);
        return e[0] * e[0] + (down && e[1] < 0 ? 0 : e[1] * e[1]) + e[2] * e[2];
      },
      least = (down) => L.reduce((a, x) => (!a || far(x, down) < far(a, down) ? x : a), null),
      by = least(),
      near = by && far(by) > (P[by.i].r + CLOSE) * (P[by.i].r + CLOSE) ? least(1) : by,
      trunk = L.reduce((a, x) => (!a || x.b.h[1] * P[x.i].r > a.b.h[1] * P[a.i].r ? x : a), null);
    if (!near || near === trunk) return Infinity;
    const flat = (x, y) => Math.sqrt((x[0] - y[0]) * (x[0] - y[0]) + (x[2] - y[2]) * (x[2] - y[2])),
      root = [1, -1].map((s) => near.b.c.map((v, i) => v + s * near.b.h[1] * near.b.v[i])).sort((x, y) => flat(x, trunk.b.c) - flat(y, trunk.b.c))[0];
    return arm({ r: P[near.i].r, out: flat(p, root), hold: hold(k) });
  };
  // { N 버티는 힘, to 그 힘을 넘겨받는 물건 }. 달리지도 걸리지도 않았으면 null
  const of = (k) => {
    const o = things.of(k),
      { hung, twig } = o.at;
    const at = () => things.at(k, time.now()).p;
    if (hung !== undefined) return { N: winds(k, hung) ? Infinity : Math.min(arm({ ...PEG, hold: hold(hung) }), branch(hung, at())), to: hung };
    if (twig === undefined) return null;
    const g = growth.of(twig),
      K = g && kinds[g.kind],
      m = K && truth.mats[K.mat];
    if (!m) return { N: 0 };
    /* 받치던 나무가 없어졌으면 버티는 것도 없다 */ if (g.of !== undefined) return !things.of(g.of) ? { N: 0 } : { N: Math.min(o.n * neck({ r: truth.kinds[o.kind]?.stalk ?? 0, hold: m.across.hold }), branch(g.of, at())), to: g.of };
    const f = things.formOf(g.kind),
      b = f.boxes[0],
      s = truth.kinds[g.kind]?.stem ?? { r: b.h[0], stiff: m.stiff },
      top = Math.max(...things.boxes(k, time.now()).map((x) => x.c[1] + x.e[1]));
    return { N: stand({ A: g.live * 4 * b.h[0] * b.h[2] * (f.parts[0].rod ? 0.785398 : (f.parts[0].fill ?? K.fill ?? 1)), r: s.r, h: top - (ground.y(g.p[0], g.p[2]) ?? g.p[1]), stiff: s.stiff ?? 0, hard: m.hard }) };
  };
  let seen = -1,
    TREE = new Map();
  // 이것에 달리고 걸린 것들
  const on = (k) => {
    const all = growth.all();
    if (all.length !== seen) {
      seen = all.length;
      TREE = new Map(all.filter((g) => g.of !== undefined).map((g) => [g.of, g.k]));
    }
    return [...things.kept(k).filter((o) => o.at.hung === k), ...(TREE.has(k) ? things.kept(TREE.get(k)) : [])];
  };
  return { of, on };
};
