// 눈. 둘레의 바닥과 물건과 사람. 크기와 밝기와 막힌 것이 무엇이 보이는지를 정한다
import { strikes } from '../../0-kernel/meet.js';
import { spin } from '../../0-kernel/shape.js';
import { girth, FLAIL, SIGNS, heaves } from '../../0-kernel/body.js';
import { fit } from '../../0-kernel/might.js';
import { eyeOf } from '../../0-kernel/arm.js';
import { place } from '../../0-kernel/gist.js';
import { catches, gaze } from '../../0-kernel/sight.js';
import { r2, dist } from './marks.js';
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
export const needs = { read: ['things.of', 'things.at', 'things.ways', 'things.pose', 'things.held', 'things.worn', 'things.form', 'things.boxes', 'things.kg', 'bodies.of', 'bodies.all', 'from.see', 'from.first', 'from.find', 'from.mark', 'from.above', 'from.float', 'ground.level', 'ground.y'] };
export const make = ({ things, bodies, ground, from }, truth, known, X) => {
  const { see, first } = from;
  // 물에 든 모습: 바닥에서 떠 있나, 입까지 잠겼나. 버티기 힘들면 허우적거린다
  const inWater = (q, p, t) => {
    const y = ground.level(p[0], p[2]),
      pose = things.pose(q.k);
    if (y === null || y <= p[1]) return {};
    if (pose === 'crawl' && p[1] > ground.y(p[0], p[2]) + 0.3) return { swims: 1, /* 허우적거리려면 살이 힘을 내야 한다 */ ...(q.g.tired > FLAIL && fit(q) > 0 ? { flails: 1 } : {}) };
    return from.float.under(q.k, t) ? { sunk: 1 } : {};
  };
  const body = ({ e, to, t }, q, k) => {
    const w = things.at(q.k, t),
      p = [w.p[0], w.p[1] + 0.5 * q.tall * (things.pose(q.k) === 'stand' ? 1.4 : 0.5), w.p[2]];
    return see.falls(to, q.k, t) && see.sees(e, q.k, t, k) ? { d: dist(e, p), b: see.lit(p, t, q.k), w } : null;
  };
  // 가슴이 오르내리나 { breath 1 오르내린다, 0 그만큼 가깝고 밝은데 가만하다 }. 여느 숨도 안 보일 만큼 멀거나 어둡거나 몸이 물에 들었으면 모른다
  const chest = (q, d, b, wet, t) => {
    const a = X.airs(q, t),
      seen = (v) => catches(d, heaves(v, q.tall), b);
    return wet ? {} : seen(a.now) ? { breath: 1 } : seen(a.still) ? { breath: 0 } : {};
  };
  // 이 사람이 k 에게 손을 내밀고 있나
  const offers = (q, k) => !!q.hands?.act.to?.hand && from.find(q.k, q.hands.act.to.hand)?.k === k;
  // 앞 초에서 지금까지 간 만큼. 앞으로 꺾을 것은 모른다
  const pace = (k, t) => {
    const a = things.at(k, t - 1).p,
      b = things.at(k, t).p;
    return things.of(k).at.way ? [b[0] - a[0], b[1] - a[1], b[2] - a[2]] : [0, 0, 0];
  };
  // 어디쯤에서 어디까지 차지하나. 몸도 물건도 같다: 가운데와 옆으로 뻗은 만큼과 밑과 위
  const bulk = (k, t) => {
    const w = things.at(k, t),
      q = bodies.of(k),
      B = things.boxes(k, t);
    return { p: [w.p[0], w.p[2]], v: pace(k, t), r: q ? girth(q.tall, things.kg(k)) : things.form(k).wide / 2, span: [Math.min(...B.map((b) => b.c[1] - b.e[1])), Math.max(...B.map((b) => b.c[1] + b.e[1]))] };
  };
  return {
    near: ({ k, t, w, e, to, sl, bow, L: v0 }) => {
      const movers = [],
        me = { e, t, bow, k, L: v0 };
      let my = null;
      if (!sl)
        for (const i of new Set([...bodies.all().map((q) => q.k), ...things.ways()])) {
          if (i === k) continue;
          const a = things.at(i, t),
            at = a.p,
            d = dist(at, w.p);
          if (d > WATCH) continue;
          my ??= bulk(k, t);
          const q = bodies.of(i),
            his = bulk(i, t),
            v = [his.v[0], his.v[2]],
            f = ahead(a.q),
            x = w.p[0] - at[0],
            z = w.p[2] - at[2],
            n = Math.sqrt(x * x + z * z),
            toward = x * f[0] + z * f[1] > 0.5 * n,
            step = Math.sqrt(v[0] * v[0] + v[1] * v[1]),
            /* 코앞에서 나를 보고 발을 떼려는데 못 나아가거나 비키기를 기다린다. 또는 몸이 맞닿은 채 그런다. 지나가려는 사람이다 */ face = !!q && Math.abs(w.p[1] - at[1]) < 1 && ((n < CLOSE && toward && step < 0.1 && (!!q.feet || !!q.hands?.list[q.hands.i].queue)) || (n < my.r + his.r + TOUCH && (!!q.feet || toward))),
            s = face ? 0 : strikes(my, his, AHEAD);
          /* 움직이는 것과 내 길에 서 있는 것 */ if (s === null && !things.of(i).at.way) continue;
          const o = q ? body({ e, to, t }, q, k) : see.falls(to, i, t) && see.sees(e, i, t, k);
          if (o) movers.push({ ...(q ? X.face(q, o.d, o.b) : X.whole(things.of(i), me)), p: place(at, d), v: v.map(r2), ...(face ? { dir: f.map(r2) } : {}), ...(s === null ? {} : { soon: Math.ceil(s) }), d });
        }
      return { movers: movers.sort((a, b) => a.d - b.d).map(({ d, ...o }) => o), light: r2(see.lit(e, t, k)) };
    },
    // 한 초를 걷는 동안 새로 보이게 됐거나 더 곱게 보이게 된 것이 있는 바닥 칸들. 다가간 쪽이 나든 그것이든 같다. 멈춰 있고 다가오는 것도 없으면 없다. 감은 눈에는 없다
    // 몸을 돌려 새로 눈에 든 것도 그렇다. 막 걷기 시작한 이는 앞 초에 어느 쪽을 보았는지가 안 남아 있어, 가는 쪽에서 눈에 드는 것을 모두 새로 본 것으로 친다
    nearer: ({ k, t, e, sl, best }) => {
      if (sl) return [];
      const S = new Set(),
        w0 = things.at(k, t - 1),
        was = eyeOf(w0.p, things.pose(k), bodies.of(k).tall),
        still = dist(was, e) < 1e-6,
        way = things.of(k).at.way && things.of(k).at,
        starts = !!way && way.from >= t - 1 && !way.keep,
        to0 = starts ? () => false : gaze(was, w0.q, things.pose(k)),
        turned = starts || things.at(k, t).q.some((v, i) => Math.abs(v - w0.q[i]) > 1e-6),
        /* 얼마나 곱게 보이나. 사람은 얼굴을 알아보게 되는 것도 */ sharp = (i, at, eye, to, u = t) => !see.falls(to, i, u, at.map((v, j) => v - things.at(i, u).p[j])) ? [false] : ((d, b, q) => [see.sees(eye, i, u, k), X.fine(see.broad(i), d, b), q && X.face(q, d, b).face])(dist(at, eye), see.lit(at, t, i), bodies.of(i));
      for (const i of still ? things.ways() : [...first.now().values(), ...first.rest()]) {
        const a = things.of(i).at,
          p = things.at(i, t).p,
          p0 = a.way ? things.at(i, t - 1).p : p;
        if (i === k || !(a.p || a.way)) continue;
        /* 지나치는 것은 끝에서는 멀어졌어도 사이에 더 가까웠다 */ const v = best(i),
          pv = v.t === t ? p : things.at(i, v.t).p;
        if (!turned && dist(pv, v.e) >= dist(p0, was)) continue;
        const now = sharp(i, pv, v.e, v.to, v.t);
        if (now[0] && ((o) => !o[0] || o[1] > now[1] || o[2] !== now[2])(sharp(i, p0, was, to0))) S.add(see.cell(i, t));
      }
      return S;
    },
    // only 를 주면 눈길이 간 그 칸들의 바닥과 물건만. 사람은 향한 쪽이면 어디 있든 눈에 든다
    round: ({ k, t, w, e, bow, L: v0, only, tiles, best }) => {
      const L = [],
        P = [],
        /* 가장 잘 들었던 때의 눈으로 본다 */ me = (u) => ({ e: u.e, t: u.t, bow, k, L: v0 }),
        seen = (i) => ((u) => (see.falls(u.to, i, u.t) && see.sees(u.e, i, u.t, k) ? u : null))(best(i)),
        far = (p) => dist(p, w.p);
      for (const q of bodies.all()) {
        if (q.k === k) continue;
        const u = best(q.k),
          v = body(u, q, k);
        if (!v) continue;
        /* 얼굴빛과 떨림은 손 하나만 한 것을 알아볼 만큼 가깝고 밝아야 보인다 */ const fine = catches(v.d, 0.16, v.b);
        const wet = inWater(q, v.w.p, t);
        /* 손에 든 것도 저마다 크기만큼만 보인다 */ const near = (o) => catches(v.d, see.broad(o.k), v.b);
        P.push([
          far(v.w.p),
          {
            ...X.face(q, v.d, v.b),
            p: place(v.w.p, v.d),
            pose: things.pose(q.k),
            /* 어느 쪽을 향했나 */ dir: ahead(v.w.q).map(r2),
            still: things.of(q.k).at.way ? 0 : 1,
            hands: things.held(q.k).filter(near).map((o) => X.whole(o, me(u))),
            worn: things.worn(q.k).filter(near).map(X.like),
            /* 아이인지 어른인지는 키로 안다 */ tall: Math.round(q.tall * 10) / 10,
            /* 손이 하는 일이 없는 몸은 쉬는 것으로 보인다 */ act: q.hands?.act.do ?? 'rest',
            /* 손에 든 것을 나에게 내밀고 있다 */ ...(offers(q, k) ? { gives: 1 } : {}),
            ...wet,
            ...chest(q, v.d, v.b, Object.keys(wet).length > 0, t),
            ...(q.asleep && fine ? { shut: 1 } : {}),
            /* 백에 하나도 안 되는 상처는 겉에 안 보인다. 잠정 */ ...(fine && Object.values(q.wounds).some((v) => v > 1) ? { hurt: 1 } : {}),
            ...(q.g.hunger > SIGNS.thin[1] && fine ? { thin: 1 } : {}),
            /* 떨림은 살이 힘을 내는 것이라 숨진 몸은 차가워도 안 떤다 */ ...(q.alive && q.g.cold > 55 && fine ? { shivers: 1 } : {}),
            ...(q.sick > SIGNS.ill[1] && fine ? { ill: 1 } : {}),
          },
        ]);
      }
      const taken = new Set();
      for (const [i, n, u] of only ? [...first.now()].flatMap(([n, i]) => ((u) => (u ? [[i, n, u]] : []))(only.has(see.cell(i, t)) && seen(i))) : see.still(e, t, k)) {
        taken.add(n);
        const l = X.look(things.of(i), me(u ?? best(i)));
        L.push([far(things.at(i, t).p), Object.keys(l).length ? { i: n, look: l } : { i: n }]);
      }
      /* 가까운 것부터. 번호의 차례로 보면 어느 것이 그 자리의 것인지가 번호를 따라 갈린다 */ const loose = [...first.rest()].filter((i) => things.of(i).at.p || things.of(i).at.way).map((i) => [i, things.at(i, t).p]).sort(([, a], [, b]) => far(a) - far(b) || a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
      for (const [i] of loose) {
        const o = things.of(i);
        if (bodies.of(i) || (only && !only.has(see.cell(i, t)))) continue;
        const u = seen(i);
        if (!u) continue;
        const v = things.at(o.k, u.t),
          s = from.above(o.k),
          n = first.near(i, dist(v.p, u.e), taken);
        /* 조금 밀린 것은 그 자리의 그것이다 */ if (n >= 0) {
          const l = X.look(o, me(u));
          taken.add(n);
          L.push([far(v.p), Object.keys(l).length ? { i: n, look: l } : { i: n }]);
          continue;
        }
        /* 묻힌 데는 안 보인다. 드러난 자리와 드러난 모양만 */ L.push([far(v.p), { ...X.like(o), ...(s ? { shape: s } : {}), p: place(from.mark(o.k, u.t), dist(v.p, u.e)), /* 어느 쪽으로 얼마나 기울었나. 2도쯤까지 가른다 */ q: v.q.map((x) => Math.round(x * 64) / 64), look: X.look(o, me(u)), /* 포기에 달려 있나 떨어져 있나는 눈에 보인다 */ ...(o.at.twig !== undefined ? { hung: 1 } : {}) }]);
      }
      const sort = (A) => A.sort((a, b) => a[0] - b[0] || (JSON.stringify(a[1]) < JSON.stringify(b[1]) ? -1 : 1)).map((x) => x[1]);
      return { floor: see.floor(e, t, k, tiles).map(([c, b, z]) => (z === 0 ? [c, b, 0] : [c, b])), things: sort(L), people: sort(P) };
    },
  };
};
