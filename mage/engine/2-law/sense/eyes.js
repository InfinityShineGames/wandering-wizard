// 눈. 둘레의 바닥과 물건과 사람. 크기와 밝기와 막힌 것이 무엇이 보이는지를 정한다
import { soon } from '../../0-kernel/meet.js';
import { spin } from '../../0-kernel/shape.js';
import { girth, FLAIL } from '../../0-kernel/body.js';
import { catches, hides } from '../../0-kernel/sight.js';
import { r2, r3, pt, dist } from './marks.js';
// 이보다 멀면 움직임을 눈여겨보지 않는다(m) · 몇 초 앞까지 내다보나. 잠정
// · 이만큼 떨어져도 맞닿은 것(m)
const WATCH = 14,
  AHEAD = 3,
  TOUCH = 0.05,
  /* 이만큼 앞에 선 사람이 나를 보고 발을 떼려 하면 지나가려는 것인 줄 안다(m) */ CLOSE = 1.2;
// 몸이 향한 쪽
const ahead = (q) => {
  const v = spin(q, [0, 0, 1]);
  return [v[0], v[2]];
};
export const needs = { read: ['things.of', 'things.at', 'things.pose', 'things.held', 'things.worn', 'things.form', 'things.kg', 'bodies.of', 'bodies.all', 'from.see', 'from.first', 'from.find', 'from.mark', 'from.above', 'from.float', 'from.blood', 'ground.level', 'ground.y'] };
export const make = ({ things, bodies, ground, from }, truth, known, X) => {
  const { see, first } = from;
  // 물에 든 모습: 바닥에서 떠 있나, 입까지 잠겼나. 버티기 힘들면 허우적거린다
  const inWater = (q, p, t) => {
    const y = ground.level(p[0], p[2]),
      pose = things.pose(q.k);
    if (y === null || y <= p[1]) return {};
    if (pose === 'crawl' && p[1] > ground.y(p[0], p[2]) + 0.3) return { swims: 1, ...(q.g.tired > FLAIL ? { flails: 1 } : {}) };
    return from.float.under(q.k, t) ? { sunk: 1 } : {};
  };
  const body = (e, q, t) => {
    const w = things.at(q.k, t),
      p = [w.p[0], w.p[1] + 0.5 * q.tall * (things.pose(q.k) === 'stand' ? 1.4 : 0.5), w.p[2]];
    return see.sees(e, q.k, t) ? { d: dist(e, p), b: see.lit(p, t), w } : null;
  };
  // 이 사람이 k 에게 손을 내밀고 있나
  const offers = (q, k) => !!q.hands?.act.to?.hand && from.find(q.k, q.hands.act.to.hand)?.k === k;
  // 앞 초에서 지금까지 간 만큼. 앞으로 꺾을 것은 모른다
  const pace = (k, t) => {
    const a = things.at(k, t - 1).p,
      b = things.at(k, t).p;
    return things.of(k).at.way ? [b[0] - a[0], b[2] - a[2]] : [0, 0];
  };
  return {
    near: ({ k, t, w, e, sl }) => {
      const movers = [],
        my = pace(k, t),
        mine = girth(bodies.of(k).tall, things.kg(k));
      if (!sl)
        for (const q of bodies.all()) {
          if (q.k === k) continue;
          const at = things.at(q.k, t).p,
            d = dist(at, w.p);
          if (d > WATCH) continue;
          const v = pace(q.k, t),
            f = ahead(things.at(q.k, t).q),
            his = girth(q.tall, things.kg(q.k)),
            x = w.p[0] - at[0],
            z = w.p[2] - at[2],
            n = Math.sqrt(x * x + z * z),
            toward = x * f[0] + z * f[1] > 0.5 * n,
            step = Math.sqrt(v[0] * v[0] + v[1] * v[1]),
            /* 코앞에서 나를 보고 발을 떼려는데 못 나아가거나 비키기를 기다린다. 또는 몸이 맞닿은 채 그런다. 지나가려는 사람이다 */ face = Math.abs(w.p[1] - at[1]) < 1 && ((n < CLOSE && toward && step < 0.1 && (!!q.feet || !!q.hands?.list[q.hands.i].queue)) || (n < mine + his + TOUCH && (!!q.feet || toward))),
            s = face ? 0 : soon({ p: [w.p[0], w.p[2]], v: my, r: mine }, { p: [at[0], at[2]], v, r: his }, AHEAD);
          /* 움직이는 것과 내 길에 서 있는 것 */ if (s === null && !things.of(q.k).at.way) continue;
          const o = body(e, q, t);
          if (o) movers.push({ ...X.face(q, o.d, o.b), p: pt(at), v: v.map(r2), ...(face ? { dir: f.map(r2) } : {}), ...(s === null ? {} : { soon: Math.ceil(s) }), d });
        }
      return { movers: movers.sort((a, b) => a.d - b.d).map(({ d, ...o }) => o), light: r2(see.lit(e, t)) };
    },
    round: ({ k, t, w, e, bow }) => {
      const L = [],
        P = [],
        me = { e, t, bow },
        far = (p) => dist(p, w.p);
      for (const q of bodies.all()) {
        if (q.k === k) continue;
        const v = body(e, q, t);
        if (!v) continue;
        /* 얼굴빛과 떨림은 손 하나만 한 것을 알아볼 만큼 가깝고 밝아야 보인다 */ const fine = catches(v.d, 0.16, v.b);
        /* 손에 든 것도 저마다 크기만큼만 보인다 */ const near = (o) => catches(v.d, things.form(o.k).wide, v.b);
        P.push([
          far(v.w.p),
          {
            ...X.face(q, v.d, v.b),
            p: pt(v.w.p),
            pose: things.pose(q.k),
            still: things.of(q.k).at.way ? 0 : 1,
            hands: things.held(q.k).filter(near).map((o) => X.whole(o, me)),
            worn: things.worn(q.k).filter(near).map(X.like),
            /* 아이인지 어른인지는 키로 안다 */ tall: Math.round(q.tall * 10) / 10,
            ...(q.hands ? { act: q.hands.act.do } : {}),
            /* 손에 든 것을 나에게 내밀고 있다 */ ...(offers(q, k) ? { gives: 1 } : {}),
            ...inWater(q, v.w.p, t),
            ...(q.asleep && fine ? { shut: 1 } : {}),
            /* 백에 하나도 안 되는 상처는 겉에 안 보인다. 잠정 */ ...(fine && Object.values(q.wounds).some((v) => v > 1) ? { hurt: 1 } : {}),
            ...(q.g.hunger > 80 && fine ? { thin: 1 } : {}),
            ...(from.blood.cold(q.k) > 55 && fine ? { shivers: 1 } : {}),
            ...(q.sick > 45 && fine ? { ill: 1 } : {}),
          },
        ]);
      }
      /* 보이는 사람의 몸은 그 뒤의 것을 가린다 */ const B = P.map((x) => x[1]).filter((q) => Math.abs(q.p[0] - w.p[0]) + Math.abs(q.p[2] - w.p[2]) > 0.05),
        hid = (p) => hides(B, e, p);
      for (const [i, n] of see.still(e, t, hid)) {
        const l = X.look(things.of(i), me);
        L.push([far(things.at(i, t).p), Object.keys(l).length ? { i: n, look: l } : { i: n }]);
      }
      for (const i of first.rest()) {
        const o = things.of(i);
        if (!(o.at.p || o.at.way) || bodies.of(i)) continue;
        if (!see.sees(e, o.k, t, hid)) continue;
        const v = things.at(o.k, t),
          s = from.above(o.k);
        /* 묻힌 데는 안 보인다. 드러난 자리와 드러난 모양만 */ L.push([far(v.p), { ...X.like(o), ...(s ? { shape: s } : {}), p: pt(from.mark(o.k, t)), q: v.q.map(r3), look: X.look(o, me), /* 포기에 달려 있나 떨어져 있나는 눈에 보인다 */ ...(o.at.twig !== undefined ? { hung: 1 } : {}) }]);
      }
      const sort = (A) => A.sort((a, b) => a[0] - b[0] || (JSON.stringify(a[1]) < JSON.stringify(b[1]) ? -1 : 1)).map((x) => x[1]);
      return { floor: see.floor(e, t).map(([c, b, z]) => (z === 0 ? [c, r3(b), 0] : [c, r3(b)])), things: sort(L), people: sort(P) };
    },
  };
};
