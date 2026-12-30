// 붙이기. 물러진 것(젖은 흙, 데운 밀랍)을 저 점에 눌러 붙인다. 닿은 것마다 붙고, 굳으면서 버틴다. 굳은 것은 붙지 않고 떨어진다
import { nowOf } from '../0-kernel/force.js';
import { heap, spin } from '../0-kernel/shape.js';
import { toils } from '../0-kernel/toil.js';
export const needs = {
  read: ['things.of', 'things.dry', 'things.at', 'things.form', 'things.kg', 'bodies.of', 'time.now', 'from.find', 'from.can', 'from.touches', 'from.skin', 'things.near', 'things.still'],
  submit: ['things.move', 'joins.tie', 'bodies.feel', 'bodies.need'],
};
// 제 단단함의 이만큼 밑으로 물러져야 붙는다. 젖은 흙은 0.2, 녹은 밀랍은 0.05다. 잠정
const SOFT = 0.35,
  /* 1초에 붙이는 양(kg). 흙 한 줌을 눌러 펴는 데 몇 초. 잠정 */ PRESS = 0.25,
  /* 눌러 펴는 팔이 내는 일(W). 잠정 */ PUSH = 20,
  /* 겉에서 이 안에 있는 것에 붙는다(m) */ NEAR = 0.05;
export const make = (read, submit, truth, known) => {
  const { things, bodies, time, from } = read;
  const matOf = (o) => truth.mats[known.kinds[o.kind].mat];
  const look = (g, who) => {
    const f = from.find(who, g.what),
      o = f && things.of(f.k);
    if (!o || o.at.hand?.length !== 1 || o.at.hand[0] !== who || !g.to?.p) return null;
    const m = matOf(o),
      n = things.form(f.k).flows ? Math.min(o.n, g.n ?? o.n) : o.n,
      /* 젖거나 데워져 무른 것만 붙는다. 타고 썩어 줄어든 것은 푸석하지 끈적이지 않는다 */ tacky = nowOf(m, { wet: o.s.wet, heat: o.s.heat }).hard <= SOFT * (m.hard ?? 1e6);
    /* 닿을 것들 */ const L = things.near(g.to.p, 0.8, time.now()).filter((x) => x.k !== f.k && things.still(x.k) && !bodies.of(x.k) && !things.form(x.k).flows && x.at.hung === undefined && from.skin(x.k, g.to.p) < NEAR && from.can(who, g.to.p, { k: x.k }));
    return { k: f.k, o, m, n, tacky, L };
  };
  return {
    begin: () => {},
    due: (g, who) => {
      const w = look(g, who);
      return w ? Math.max(1, (things.kg(w.k) * (w.n / w.o.n)) / PRESS) : 1;
    },
    wants: (g, who) => {
      const w = look(g, who);
      return w ? [{ on: w.k, kind: 'use' }] : [];
    },
    done: (g, who) => {
      const w = look(g, who),
        t = time.now();
      if (!w) return false;
      if (!w.tacky || !w.L.length) {
        /* 눌러 봐도 도로 떨어진다 */ submit([['bodies.feel', who, { what: 'loose' }]], who);
        return false;
      }
      const near = w.L.map((x) => ({ k: x.k, d: from.skin(x.k, g.to.p), s: JSON.stringify([x.kind, things.at(x.k, t).p]) })).sort((a, b) => (Math.abs(a.d - b.d) > 1e-6 ? a.d - b.d : a.s < b.s ? -1 : 1)),
        a = things.at(near[0].k, t),
        back = (b, p) => spin([-b.q[0], -b.q[1], -b.q[2], b.q[3]], p.map((v, i) => v - b.p[i])).map((v) => Math.round(v * 1e4) / 1e4),
        /* 눌러 편 넓이: 덩이의 부피에서 나오는 밑넓이의 반 */ V = things.form(w.k).flows ? (known.kinds[w.o.kind].vol ?? 1 / w.m.dens) * w.n : (things.form(w.k).bulk / 1000) * w.n,
        h = heap(V).h,
        area = 2 * h[0] * h[2],
        ops = [['things.move', w.k, w.n, w.o.at, { on: near[0].k, p: back(a, g.to.p) }], ['bodies.need', who, toils((PUSH * things.kg(w.k) * (w.n / w.o.n)) / PRESS, bodies.of(who), things.dry(who))]];
      for (const x of near.slice(0, 3)) ops.push(['joins.tie', { a: { of: 0 }, pa: [0, Math.round(h[1] * 1e4) / 1e4, 0], b: x.k, pb: back(things.at(x.k, t), g.to.p), by: { glue: 1, area: Math.round(area * 1e5) / 1e5 }, firm: 1 }]);
      submit(ops, who);
    },
  };
};
