// 살이 뜨겁거나 찬 것에 상한다. 닿은 데마다 살 겉이 몇 도가 되고 얼마나 그러고 있었나에서 죽은 깊이가 나온다. 산 몸도 숨진 몸도, 깬 이도 자는 이도 같다: 덜 데는 것은 몸을 뗀 만큼이다
// 온도는 읽기만 한다. 언제부터 닿았는지는 몸에 적어 두고, 닿고 떼는 초마다와 한 분마다 그때까지를 센다. 상한 만큼 앓고 숨지는 것은 맞은 것과 같이 harm 이 한다
import { HAND } from '../0-kernel/arm.js';
import { partAt } from '../0-kernel/harm.js';
import { depth, nearest } from '../0-kernel/heat.js';
import { exp } from '../0-kernel/num.js';
import { aches, deep, dies, face } from '../0-kernel/sear.js';
import { spin } from '../0-kernel/shape.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.form', 'things.boxes', 'things.gut', 'bodies.all', 'bodies.of', 'fire.of', 'time.now', 'sky.air', 'from.burn', 'from.cloak', 'from.bonds', 'from.mantle', 'from.blood'],
  submit: ['bodies.hurt', 'bodies.sear'],
  on: ['things.place'],
};
const /* 온몸의 겉에서 그 부위의 몫(아홉의 법칙, Wallace 1951) */ PARTS = { head: 0.09, body: 0.37, arm: 0.18, leg: 0.36 },
  /* 옷이 가리는 데. 팔과 손과 머리는 드러나 있다 */ CLAD = ['body', 'leg'],
  /* 불이 데우는 겉은 한쪽이다 */ SIDE = 0.5,
  /* 불이 나무의 겉을 따라 옆으로 번지는 빠르기(m/s). 0.1 ~ 0.5mm 사이를 기억으로 적음. 잠정 */ SPREAD = 3e-4,
  /* 몸의 막대를 열둘로 가른 토막마다 { h 발에서 잰 키의 몫, w 부위 }. 팔은 몸통 곁에 있다 */ CUTS = Array.from({ length: 12 }, (_, i) => ({ h: (i + 0.5) / 12, w: partAt((i + 0.5) / 12) })),
  /* 부위마다 그 가운데 토막 */ MID = Object.keys(PARTS).map((n) => ((L) => L[Math.floor(L.length / 2)])(CUTS.flatMap((c, i) => (c.w === (n === 'arm' ? 'body' : n) ? [i] : []))));
export const make = (read, submit) => {
  const { things, bodies, fire, time, sky, from } = read;
  const pull = (o) => ((m) => Math.sqrt(m.lead * m.dens * m.c))(from.cloak.of(o)),
    /* 살을 상하게 할 수 있는 온도인가 */ bites = (T) => dies(T) > 0;
  // 그것의 살에 닿는 데의 온도. 한 온도로 적힌 것은 온통 그 온도다. 한쪽에서 붙은 불은 겉을 따라 번져 오므로, 쥔 손은 거기까지 스며 온 만큼만 뜨겁다
  const hot = (o, t, air) => {
    const T = o.s.heat ?? air,
      f = fire.of(o.k);
    if (!f) return bites(T) || bites(T + (o.s.spot ?? 0)) ? from.mantle.spot(o.k).T : T;
    const m = from.cloak.of(o),
      R = depth(m.lead, m.dens, m.c);
    return air + ((T - air) * R) / (R + (o.at.hand ? Math.max(0, things.form(o.k).wide - HAND - SPREAD * (t - f.t)) : 0));
  };
  // 몸 k 의 토막마다 [부위, 그 가운데의 점]
  const spine = (k, t) => {
    const w = things.at(k, t),
      [a, b] = things.form(k).parts[0].rod;
    return CUTS.map(({ h, w: part }) => [part, spin(w.q, a.map((v, n) => v + (b[n] - v) * h)).map((v, n) => v + w.p[n])]);
  };
  // 몸 k 의 어디가 j 에 닿았나 [[부위, 몫], …]. 가장 가까운 토막들이다
  const where = (k, j, t) => {
    const B = things.boxes(j, t),
      L = spine(k, t).map(([w, p]) => [w, Math.min(...B.map((b) => nearest(b, p).reduce((s, v, i) => s + (v - p[i]) * (v - p[i]), 0)))]),
      on = L.filter((x) => x[1] <= Math.min(...L.map((y) => y[1])) + 1e-6);
    return Object.keys(PARTS).map((n) => [n, on.filter((x) => x[0] === n).length / on.length]);
  };
  // 이 몸의 살이 지금 받고 있는 것들. 무엇이 어디에 { w 부위, a 그 부위의 겉에서 닿은 몫, T · e · R · q }. 이대로 두면 상할 것만 있다
  const touches = (b, S, t, air) => {
    const last = (x) => bites(face(x, S, Infinity)),
      /* 삼킨 것은 입과 목을 지난다. 그 겉은 손 하나 너비쯤 된다 */ on = [...from.bonds.of(b.k), ...things.gut(b.k).map(({ k }) => ({ k, C: Math.min(from.bonds.skin(k) / 2, HAND * HAND) }))].map((x) => ({ ...x, o: things.of(x.k), T: hot(things.of(x.k), t, air) })).filter((x) => bites(x.T)),
      /* 멀리서 쬐는 열과 둘레의 공기. 부위마다 제 높이에서 받는다 */ w = from.mantle.around(b.k),
      h = w.hc + from.bonds.SHINE,
      P = spine(b.k, t),
      sees = [...new Set(MID)].map((i) => from.burn.warmth(P[i][1], things.form(b.k).parts[0].r, b.k).q),
      far = Object.keys(PARTS).map((n, i) => [n, sees[[...new Set(MID)].indexOf(MID[i])]]).filter(([, q]) => last({ T: w.air, R: 1 / h, q }));
    if (!on.length && !far.length) return {};
    const L = {},
      A = from.burn.rind(b.k).A,
      put = (key, n, C, x) => {
        if (C > 1e-6 && last(x)) L[`${key}:${n}`] = { w: n, a: Math.min(1, C / (A * PARTS[n])), ...x };
      },
      /* 입은 것마다 그 안쪽까지가 막는 만큼 */ under = {};
    let R = 0;
    for (const o of from.cloak.layers(b.k)) {
      under[o.k] = R += from.cloak.LAYER * (1 - (o.s.wet ?? 0));
      R += 2 * from.bonds.half(o.k);
    }
    for (const { k, C, o, T } of on) {
      const x = (n) => ({ T, e: pull(o), R: CLAD.includes(n) ? (under[k] ?? R) : 0 });
      if (o.at.worn === b.k) for (const n of CLAD) put(k, n, A * PARTS[n], x(n));
      else for (const [n, s] of o.at.gut !== undefined ? [['head', 1]] : o.at.back === b.k ? [['body', 1]] : o.at.hand?.includes(b.k) ? [['arm', 1]] : where(b.k, k, t)) put(k, n, C * s, x(n));
    }
    /* 옷은 막는 만큼 덜 들인다 */ for (const [n, q] of far) ((c) => put(0, n, A * PARTS[n] * (q ? SIDE : 1), { T: w.air, R: 1 / h + c, q: q / (1 + h * c) }))(CLAD.includes(n) ? R : 0);
    return L;
  };
  const one = (O, b, t, air) => {
    const o = things.of(b.k),
      S = { T: from.blood.now(b.k).T[0], e: pull(o), lead: from.cloak.of(o).lead },
      was = b.sear ?? {},
      now = touches(b, S, t, air),
      dose = {},
      next = {};
    for (const key in was) {
      const { t: since, u, w, a, ...x } = was[key],
        y = now[key] ?? { ...x, q: 0 },
        /* 쬐는 열은 그사이에 고르게 달라진 것으로 센다. 스친 것도 1초는 닿은 것이다 */ v = deep({ ...x, T: (x.T + y.T) / 2, q: ((x.q ?? 0) + (y.q ?? 0)) / 2 }, S, Math.max(1, t - since)),
        /* 만분의 일도 안 되는 것은 모아 둔다 */ big = a * (v - u) > 1e-4;
      if (big) dose[w] = (dose[w] ?? 0) + a * (v - u);
      if (now[key]) next[key] = { ...now[key], t: since, u: big ? v : u };
    }
    for (const key in now) (next[key] ??= { ...now[key], t, u: 0 }).p = aches(face(now[key], S, Math.max(1, t - next[key].t)));
    if (Object.keys(was).length || Object.keys(next).length) O.push(['bodies.sear', b.k, next]);
    /* 벌써 상한 살은 또 상하지 않는다. 아픔은 닿아 있는 동안 따로 센다 */ for (const w in dose) O.push(['bodies.hurt', b.k, w, (100 - (b.wounds[w] ?? 0)) * (1 - exp(-dose[w])), 0]);
  };
  return {
    run: (moved, names) => {
      const t = time.now(),
        air = sky.air(t),
        L = new Set(names ? bodies.all().flatMap((b) => (Object.keys(b.sear ?? {}).length ? [b.k] : [])) : bodies.all().map((b) => b.k)),
        O = [];
      /* 옮겨진 몸과, 옮겨진 뜨거운 것이 닿은 몸 */ if (names)
        for (const { k } of moved) {
          const o = things.of(k);
          if (bodies.of(k)) L.add(k);
          else if (o && bites(hot(o, t, air))) for (const j of o.at.gut !== undefined ? [o.at.gut] : from.bonds.of(k).map((x) => x.k)) if (bodies.of(j)) L.add(j);
        }
      for (const k of [...L].sort((a, b) => a - b)) one(O, bodies.of(k), t, air);
      if (O.length) submit(O, 0);
    },
  };
};
