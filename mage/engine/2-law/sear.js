// 살이 뜨겁거나 찬 것에 상한다. 닿은 데마다 살 겉이 몇 도가 되고 얼마나 그러고 있었나에서 죽은 깊이가 나온다. 산 몸도 숨진 몸도, 깬 이도 자는 이도 같다: 덜 데는 것은 몸을 뗀 만큼이다
// 온도는 읽기만 한다. 언제부터 닿았는지는 몸에 적어 두고, 닿고 떼는 초마다와 한 분마다 그때까지를 센다
import { HAND } from '../0-kernel/arm.js';
import { FATAL, illOf, partAt, vital } from '../0-kernel/harm.js';
import { depth, nearest } from '../0-kernel/heat.js';
import { exp } from '../0-kernel/num.js';
import { aches, deep, dies, face } from '../0-kernel/sear.js';
import { spin } from '../0-kernel/shape.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.form', 'things.boxes', 'things.gut', 'things.hot', 'bodies.all', 'bodies.of', 'fire.of', 'time.now', 'sky.air', 'from.burn', 'from.cloak', 'from.bonds', 'from.mantle', 'from.blood'],
  submit: ['bodies.hurt', 'bodies.ail', 'bodies.sear', 'bodies.die'],
  on: ['things.place'],
};
const /* 온몸의 겉에서 그 부위의 몫(아홉의 법칙, Wallace 1951) */ PARTS = { head: 0.09, body: 0.37, arm: 0.18, leg: 0.36 },
  /* 옷이 가리는 데. 팔과 손과 머리는 드러나 있다 */ CLAD = ['body', 'leg'],
  /* 불이 데우는 겉은 한쪽이다 */ SIDE = 0.5,
  /* 불이 나무의 겉을 따라 옆으로 번지는 빠르기(m/s). 0.1 ~ 0.5mm 사이를 기억으로 적음. 잠정 */ SPREAD = 3e-4,
  /* 몸의 막대를 열둘로 가른 토막마다 { h 발에서 잰 키의 몫, w 부위 }. 팔은 몸통 곁에 있다 */ CUTS = Array.from({ length: 12 }, (_, i) => ({ h: (i + 0.5) / 12, w: partAt((i + 0.5) / 12) })),
  mid = (w) => ((L) => L.reduce((s, c) => s + c.h, 0) / L.length)(CUTS.filter((c) => c.w === (w === 'arm' ? 'body' : w))),
  MID = Object.fromEntries(Object.keys(PARTS).map((w) => [w, mid(w)]));
export const make = (read, submit) => {
  const { things, bodies, fire, time, sky, from } = read;
  const pull = (o) => ((m) => Math.sqrt(m.lead * m.dens * m.c))(from.cloak.of(o)),
    /* 살을 상하게 할 수 있는 온도인가. 물건이면 그 한 데라도 */ bites = (T) => dies(T) > 0,
    harms = (o, air) => ((T) => !!fire.of(o.k) || bites(T) || bites(T + (o.s.spot ?? 0)))(o.s.heat ?? air);
  // 그것의 살에 닿는 데의 온도. 한 온도로 적힌 것은 온통 그 온도다. 한쪽에서 붙은 불은 겉을 따라 번져 오므로, 쥔 손은 거기까지 스며 온 만큼만 뜨겁다
  const hot = (o, t, air) => {
    if (fire.of(o.k)) {
      const T = o.s.heat ?? air,
        d = o.at.hand ? Math.max(0, things.form(o.k).wide - HAND - SPREAD * (t - fire.of(o.k).t)) : 0,
        m = from.cloak.of(o),
        R = depth(m.lead, m.dens, m.c);
      return air + ((T - air) * R) / (R + d);
    }
    return o.s.heat !== undefined && harms(o, air) ? from.mantle.spot(o.k).T : (o.s.heat ?? air);
  };
  // 몸 k 의 발에서 h(키의 몫)만큼 간 데
  const along = (k, h, t) => {
    const w = things.at(k, t),
      [a, b] = things.form(k).parts[0].rod;
    return spin(w.q, a.map((v, n) => v + (b[n] - v) * h)).map((v, n) => v + w.p[n]);
  };
  // 몸 k 의 어디가 j 에 닿았나 [[부위, 몫], …]
  const where = (k, j, t) => {
    const B = things.boxes(j, t),
      L = CUTS.map(({ h, w }) => {
        const p = along(k, h, t);
        return [w, Math.min(...B.map((b) => ((c) => (c[0] - p[0]) * (c[0] - p[0]) + (c[1] - p[1]) * (c[1] - p[1]) + (c[2] - p[2]) * (c[2] - p[2]))(nearest(b, p))))];
      }),
      least = Math.min(...L.map((x) => x[1])),
      /* 가장 가까운 토막들이 닿은 데다 */ on = L.filter((x) => x[1] <= least + 1e-6),
      n = {};
    for (const [w] of on) n[w] = (n[w] ?? 0) + 1 / on.length;
    return Object.entries(n);
  };
  // 닿을 만큼 가까운가. 쥐고 입고 진 것도 든다
  const close = (k, j, t) => {
    const [p, q] = [things.at(k, t).p, things.at(j, t).p],
      r = things.form(k).reach + things.form(j).reach + 0.2;
    return (p[0] - q[0]) * (p[0] - q[0]) + (p[2] - q[2]) * (p[2] - q[2]) < r * r;
  };
  // 이 몸의 살이 지금 받고 있는 것들. 무엇이 어디에 { w 부위, a 그 부위의 겉에서 닿은 몫, T · e · R · q }. 이대로 두면 상할 것만 있다
  const touches = (b, S, t, air, H) => {
    const L = {},
      gets = (h) => from.burn.warmth(along(b.k, h, t), things.form(b.k).parts[0].r, b.k).q,
      half = gets(MID.body),
      Q = half > 0 && Object.fromEntries(Object.keys(PARTS).map((n) => [n, MID[n] === MID.body ? half : gets(MID[n])])),
      cold = bites(air),
      near = cold || H.some((k) => close(b.k, k, t)),
      w = (Q || cold) && from.mantle.around(b.k),
      h = w && w.hc + from.bonds.SHINE,
      last = (x) => bites(face(x, S, Infinity)),
      /* 옷은 덜 들일 뿐이다. 맨살도 안 상할 열이면 더 볼 것이 없다 */ far = w && (cold || last({ T: w.air, R: 1 / h, q: Math.max(...Object.values(Q)) }));
    if (!near && !far) return L;
    const A = from.burn.rind(b.k).A,
      put = (key, w, a, x) => {
        if (a > 1e-6 && last(x)) L[`${key}:${w}`] = { w, a: Math.min(1, a), ...x };
      },
      /* 살에서 바깥으로 입은 것들. 저마다 { k, R 그 안쪽까지가 막는 만큼 } */ on = [];
    let R = 0;
    for (const o of from.cloak.layers(b.k)) {
      R += from.cloak.LAYER * (1 - (o.s.wet ?? 0));
      on.push({ k: o.k, R });
      R += 2 * from.bonds.half(o.k);
    }
    for (const x of near ? from.bonds.of(b.k) : []) {
      const o = things.of(x.k),
        T = hot(o, t, air);
      if (!bites(T)) continue;
      const e = pull(o),
        wear = on.find((c) => c.k === o.k);
      if (wear) for (const w of CLAD) put(o.k, w, 1, { T, e, R: wear.R });
      else if (o.at.hand?.includes(b.k)) put(o.k, 'arm', x.C / (A * PARTS.arm), { T, e, R: 0 });
      else if (o.at.back === b.k) put(o.k, 'body', x.C / (A * PARTS.body), { T, e, R });
      else for (const [w, s] of where(b.k, o.k, t)) put(o.k, w, (x.C * s) / (A * PARTS[w]), { T, e, R: CLAD.includes(w) ? R : 0 });
    }
    /* 삼킨 것은 입과 목을 지난다. 그 겉은 손 하나 너비쯤 된다 */ for (const o of things.gut(b.k)) {
      const T = hot(o, t, air);
      if (bites(T)) put(o.k, 'head', Math.min(from.bonds.skin(o.k) / 2, HAND * HAND) / (A * PARTS.head), { T, e: pull(o), R: 0 });
    }
    /* 멀리서 쬐는 열과 둘레의 공기. 부위마다 제 높이에서 받고, 옷은 막는 만큼 덜 들인다 */ for (const n in far ? PARTS : {}) {
      const q = Q ? Q[n] : 0,
        c = CLAD.includes(n) ? R : 0;
      put(0, n, q ? SIDE : 1, { T: w.air, R: 1 / h + c, q: q / (1 + h * c) });
    }
    return L;
  };
  const one = (O, b, t, air, H) => {
    const o = things.of(b.k),
      m = from.cloak.of(o),
      S = { T: from.blood.now(b.k).T[0], e: pull(o), lead: m.lead },
      was = b.sear ?? {},
      now = touches(b, S, t, air, H),
      dose = {},
      next = {};
    for (const key in was) {
      const { t: from, u, w, a, ...x } = was[key],
        /* 쬐는 열은 그사이에 고르게 달라진 것으로 센다. 멀어졌으면 없는 것까지 */ y = now[key] ?? (x.q === undefined ? x : { ...x, q: 0 }),
        /* 스친 것도 1초는 닿은 것이다 */ v = deep({ ...x, T: (x.T + y.T) / 2, ...(x.q === undefined ? {} : { q: (x.q + (y.q ?? 0)) / 2 }) }, S, Math.max(1, t - from)),
        d = a * (v - u),
        /* 만분의 일도 안 되는 것은 모아 둔다 */ big = d > 1e-4;
      if (big) dose[w] = (dose[w] ?? 0) + d;
      if (now[key]) next[key] = { ...now[key], t: from, u: big ? v : u };
    }
    for (const key in now) {
      next[key] ??= { ...now[key], t, u: 0 };
      next[key].p = aches(face(now[key], S, Math.max(1, t - next[key].t)));
    }
    if (Object.keys(was).length || Object.keys(next).length) O.push(['bodies.sear', b.k, next]);
    /* 덴 것도 맞은 것과 같은 상처다: 넓게 데면 앓고, 온몸이 데면 숨진다. 벌써 상한 살은 또 상하지 않는다 */ const W = Object.fromEntries(Object.entries(b.wounds).map(([n, v]) => [n, v / 100]));
    for (const w in dose) {
      const v = 1 - (1 - (W[w] ?? 0)) * exp(-dose[w]);
      O.push(['bodies.hurt', b.k, w, (v - (W[w] ?? 0)) * 100, 0]);
      W[w] = v;
    }
    if (!b.alive || !Object.keys(dose).length) return;
    if (vital(W) > FATAL) return void O.push(['bodies.die', b.k, t, 'body']);
    if (illOf(W) > b.sick) O.push(['bodies.ail', b.k, illOf(W) - b.sick]);
  };
  return {
    run: (moved) => {
      const t = time.now(),
        air = sky.air(t),
        /* 상하게 할 수 있는 것들. 하나도 없고 공기도 그렇지 않으면 셀 것이 없다 */ H = [...new Set([...from.burn.fires().map((f) => f.k), ...things.hot()])].filter((k) => harms(things.of(k), air)),
        any = bites(air) || H.length,
        slow = !Array.isArray(moved),
        L = new Set(bodies.all().filter((b) => (any && slow) || Object.keys(b.sear ?? {}).length).map((b) => b.k)),
        O = [];
      /* 옮겨진 몸과, 옮겨진 뜨거운 것이 닿은 몸 */ if (any && !slow)
        for (const { k } of moved) {
          const o = things.of(k);
          if (!o) continue;
          if (bodies.of(k)) L.add(k);
          else if (harms(o, air)) for (const h of o.at.gut !== undefined ? [o.at.gut] : from.bonds.of(k).map((x) => x.k)) if (bodies.of(h)) L.add(h);
        }
      for (const k of [...L].sort((a, b) => a - b)) one(O, bodies.of(k), t, air, H);
      if (O.length) submit(O, 0);
    },
  };
};
