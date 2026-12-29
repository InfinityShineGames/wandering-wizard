// 살이 뜨겁거나 찬 것에 상한다. 닿은 데마다 살 겉이 몇 도가 되고 얼마나 그러고 있었나에서 죽은 깊이가 나온다. 산 몸도 숨진 몸도, 깬 이도 자는 이도 같다: 덜 데는 것은 몸을 뗀 만큼이다
// 좁은 데에 실린 힘에도 상한다. 쥔 힘도 얹힌 무게도, 닿은 넓이에서 살이 버티는 만큼을 넘으면 넘는 동안 줄곧 든다(0-kernel/harm 의 sinks). 읽는 것은 닿은 데의 너비와 단단함과 힘뿐이다
// 온도는 읽기만 한다. 데우고 있는 살의 켜마다의 온도와 죽어 간 만큼을 몸에 적어 두고, 닿고 떼는 초마다와 한 분마다 앞에 센 데서 잇는다. 뗀 뒤에도 살에 남은 열이 마저 든다. 상한 만큼 앓고 숨지는 것은 맞은 것과 같이 harm 이 한다
import { HAND } from '../0-kernel/arm.js';
import { dent, keen, lowOf, partAt, sinks, soaks } from '../0-kernel/harm.js';
import { depth, nearest } from '../0-kernel/heat.js';
import { GIVE, press } from '../0-kernel/force.js';
import { STEP as PULL } from '../0-kernel/gist.js';
import { exp, ln, pow } from '../0-kernel/num.js';
import { aches, depth as dead, dies, fresh, rests, soak } from '../0-kernel/sear.js';
import { spin } from '../0-kernel/shape.js';
import { FULL, might } from '../1-world/2-from/pushes.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.form', 'things.boxes', 'things.gut', 'things.held', 'things.still', 'things.load', 'things.dry', 'bodies.all', 'bodies.of', 'fire.of', 'time.now', 'sky.air', 'from.burn', 'from.cloak', 'from.bonds', 'from.mantle', 'from.blood', 'from.works', 'from.hard', 'from.grips', 'from.bearing'],
  submit: ['bodies.hurt', 'bodies.sear'],
  on: ['things.place', 'feel'],
};
const /* 온몸의 겉에서 그 부위의 몫(아홉의 법칙, Wallace 1951) */ PARTS = { head: 0.09, body: 0.37, arm: 0.18, leg: 0.36 },
  /* 옷이 가리는 데. 팔과 손과 머리는 드러나 있다 */ CLAD = ['body', 'leg'],
  /* 불이 데우는 겉은 한쪽이다 */ SIDE = 0.5,
  /* 아픔이나 상한 만큼이 이만큼(끝까지의 몫) 달라지면 그 초에 다시 센다. 세상의 값이 아니라 셈의 눈금이다 */ STEP = 0.05,
  /* 몸의 막대를 열둘로 가른 토막. 막대의 어디인가 */ CUTS = Array.from({ length: 12 }, (_, i) => (i + 0.5) / 12),
  /* 그 부위의 가운데 토막이 있는 점. 접힌 다리는 막대의 밑끝에 있다 */ mid = (P, n) => ((L) => (L[Math.floor(L.length / 2)] ?? P[0])[1])(P.filter(([w]) => w === n));
export const make = (read, submit) => {
  const { things, bodies, fire, time, sky, from } = read;
  const pull = (o) => ((m) => Math.sqrt(m.lead * m.dens * m.c))(from.cloak.of(o)),
    /* 살을 상하게 할 수 있는 온도인가 */ bites = (T) => dies(T) > 0;
  // 그것의 살에 닿는 데마다 [온도, 닿은 넓이의 몫, 열쇠]. 살은 겉을 만난다: 불이 번지는 것이면 붙은 데는 불의 온도이고 나머지는 통째의 온도다. 쥔 손은 안 붙은 쪽에 있어, 불이 거기까지 스며 온 만큼만 뜨겁다
  const faces = (o, air) => {
    const T = o.s.heat ?? air,
      f = fire.of(o.k);
    if (!f) return [[bites(T) || bites(T + (o.s.spot ?? 0)) ? from.mantle.spot(o.k).T : T, 1, '']];
    const lit = from.burn.flare(f);
    if (!o.at.hand) return [[lit.T, lit.on, ':불'], [T, 1 - lit.on, '']].filter((x) => x[1] > 0);
    const m = from.cloak.of(o),
      R = depth(m.lead, m.dens, m.c);
    return [[T + ((lit.T - T) * R) / (R + Math.max(0, things.form(o.k).wide * (1 - lit.on) - HAND)), 1, '']];
  };
  // 몸 k 의 토막마다 [부위, 그 가운데의 점]
  const spine = (k, t) => {
    const w = things.at(k, t),
      [a, b] = things.form(k).parts[0].rod,
      low = lowOf([a, b], bodies.of(k).tall);
    return CUTS.map((s) => [partAt(1 - (1 - s) * (1 - low)), spin(w.q, a.map((v, n) => v + (b[n] - v) * s)).map((v, n) => v + w.p[n])]);
  };
  // 몸 k 의 어디가 j 에 닿았나 [[부위, 몫], …]. 가장 가까운 토막들이다
  const where = (k, j, t) => {
    const B = things.boxes(j, t),
      L = spine(k, t).map(([w, p]) => [w, Math.min(...B.map((b) => nearest(b, p).reduce((s, v, i) => s + (v - p[i]) * (v - p[i]), 0)))]),
      on = L.filter((x) => x[1] <= Math.min(...L.map((y) => y[1])) + 1e-6);
    return Object.keys(PARTS).map((n) => [n, on.filter((x) => x[0] === n).length / on.length]);
  };
  // 이 몸의 살이 지금 받고 있는 것들. 무엇이 어디에 { w 부위, a 그 부위의 겉에서 닿은 몫, x 닿은 것(0-kernel/sear) } · 부위마다 둘레의 공기와 쬐는 열. 이대로 두면 상할 것만 있다
  const touches = (b, S, t, air) => {
    const at = things.of(b.k).at,
      last = (x) => bites(rests(x, S)),
      /* 삼킨 것은 입과 목을 지난다. 그 겉은 손 하나 너비쯤 된다 */ on = [...from.bonds.of(b.k), ...things.gut(b.k).map(({ k }) => ({ k, C: Math.min(from.bonds.skin(k) / 2, HAND * HAND) }))].flatMap((x) => faces(things.of(x.k), air).map(([T, part, face]) => ({ ...x, o: things.of(x.k), T, part, face }))).filter((x) => bites(x.T)),
      /* 멀리서 쬐는 열과 둘레의 공기. 부위마다 제 높이에서 받는다. 가는 몸은 가는 길의 초마다 그 자리의 것을 받는다 */ w = from.mantle.around(b.k),
      h = w.hc + from.bonds.SHINE,
      ways = Array.from({ length: at.way ? Math.max(1, Math.min(60, Math.ceil(at.end - t))) : 1 }, (_, i) => spine(b.k, at.way ? Math.min(at.end, t + i + 0.5) : t)),
      sees = Object.fromEntries(['head', 'body', 'leg'].map((n) => [n, ways.map((P) => from.burn.warmth(mid(P, n), things.form(b.k).parts[0].r, b.k).q)])),
      /* 팔은 몸통 곁에 있다 */ Q = Object.keys(PARTS).map((n) => [n, sees[n] ?? sees.body]),
      /* 쬐는 열이 q 인 데의 둘레 */ round = (q) => w.air + q / h;
    if (!on.length && !Object.keys(b.sear ?? {}).length && !Q.some(([, L]) => last({ T: round(Math.max(...L)), R: 1 / h }))) return [{}, {}];
    const L = {},
      A = from.burn.rind(b.k).A,
      put = (key, n, C, x) => {
        if (C > 1e-6 && last(x)) L[`${key}:${n}`] = { w: n, a: Math.min(1, C / (A * PARTS[n])), x };
      },
      /* 입은 것마다 그 안쪽까지가 막는 만큼 */ under = {};
    let R = 0;
    for (const o of from.cloak.layers(b.k)) {
      under[o.k] = R += from.cloak.LAYER * (1 - (o.s.wet ?? 0));
      R += 2 * from.bonds.half(o.k);
    }
    for (const { k, C, o, T, part, face } of on) {
      /* 입은 것과 삼킨 것 말고는 살을 누른다 */ const press = o.at.worn === b.k || o.at.gut !== undefined ? 0 : 1,
        x = (n) => ({ T, e: pull(o), h: from.bonds.half(k), R: CLAD.includes(n) ? (under[k] ?? R) : 0, press });
      if (o.at.worn === b.k) for (const n of CLAD) put(k + face, n, A * PARTS[n] * part, x(n));
      else for (const [n, s] of o.at.gut !== undefined ? [['head', 1]] : o.at.back === b.k ? [['body', 1]] : o.at.hand?.includes(b.k) ? [['arm', 1]] : where(b.k, k, t)) put(k + face, n, C * s * part, x(n));
    }
    /* 옷은 막는 만큼 덜 들인다 */ const bare = Object.fromEntries(Q.map(([n, L]) => [n, { /* 가장 뜨거운 때 */ T: round(Math.max(...L)), R: 1 / h + (CLAD.includes(n) ? R : 0), ...(L.length > 1 ? { way: L.map(round), at: t } : {}) }]));
    for (const [n, L] of Q) put(0, n, A * PARTS[n] * (Math.max(...L) ? SIDE : 1), bare[n]);
    return [L, bare];
  };
  // 살이 k 의 어디에 닿나. P 살의 점들, R 거기서 살이 닿는 데까지, to 그쪽을 본 겉만. 가장 불거진 겉들이다 [{ d 쪽, A 넓이, hard 단단함, deep 불거진 만큼, under 덮은 딴 조각이 버티는 압력 }]
  const nibs = (k, P, R, t, to) => {
    const B = things.boxes(k, t),
      dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      from2 = (q) => Math.min(...P.map((p) => q.reduce((z, x, i) => z + (x - p[i]) * (x - p[i]), 0)));
    return B.flatMap((b, i) => {
      const X = [b.u, b.v, b.w];
      return X.flatMap((v, n) => [1, -1].flatMap((s) => {
        const d = v.map((x) => x * s);
        if (to && dot(d, to) < 0.7) return [];
        /* 그 겉에서 살에 가장 가까운 점 */ const q = P.map((p) => ((e) => X.reduce((c, a, m) => ((l) => c.map((x, y) => x + a[y] * l))(m === n ? s * b.h[n] : Math.max(-b.h[m], Math.min(b.h[m], dot(a, e)))), b.c))(p.map((x, y) => x - b.c[y]))).reduce((a, c) => (from2(c) < from2(a) - 1e-12 ? c : a));
        if (from2(q) > R * R) return [];
        const out = q.map((x, y) => x + d[y] * GIVE),
          has = (c) => nearest(c, q).every((x, y) => Math.abs(x - q[y]) < 1e-6),
          over = B.map((c, m) => (m !== i && has(c) ? m : -1)).filter((m) => m >= 0);
        /* 곁의 딴 조각이 더 불거졌으면 살은 거기에 닿는다 */ if (B.some((c, m) => m !== i && !over.includes(m) && ((z) => dot(z, d) - dot(q, d) > 1e-3 && z.reduce((a, x, y) => a + (x - q[y]) * (x - q[y]), 0) <= R * R)(nearest(c, out)))) return [];
        return [{ d, /* 뾰족한 것도 들어가며 이만큼은 벌린다 */ A: Math.max(from.works.foot(k, q, d), press({ th: 2 * Math.min(...b.h.filter((_, m) => m !== n)), wd: 0, tip: 1 })), hard: from.hard(k, i), deep: 2 * b.h[n], under: over.reduce((z, m) => z + from.hard(k, m), 0) }];
      }));
    });
  };
  // 이 몸이 k 를 쥔 힘(N). 몸짓이 준 힘과, 안 미끄러질 만큼 가운데 큰 쪽이다
  const clutch = (b, k) => {
    const g = b.hands?.act,
      H = things.held(b.k),
      mine = g?.do === 'force' ? [g.on?.hand, g.with?.hand].some((i) => i !== undefined && H[i]?.k === k) : g?.how === 'grip' && b.hands.on === k;
    return Math.max((9.8 * from.bearing(b.k)) / H.length / Math.max(0.05, from.grips(k, b.k)), mine ? FULL * might(b) * Math.max(0, Math.min(1, g.size ?? (g.do === 'force' ? 0.5 : 0))) : 0);
  };
  // 좁은 데에 실린 힘이 이 몸을 상하게 하는 데마다 { 열쇠: { w 부위, S 이 1초에 상하는 몫, u 거기까지 살을 누른 일(J) } }. was 앞 초의 것
  const pricks = (b, t, was) => {
    const L = {},
      /* 온 힘을 주면 베일 데를 쥐고 있나. 그러면 힘이 달라지는 초를 놓치지 않게 초마다 본다 */ full = FULL * might(b),
      mine = from.hard(b.k),
      kg = things.dry(b.k),
      put = (k, N, w, F, clad = 0) => {
        const key = `${k}:힘:${w}`,
          u = was[key]?.u ?? 0;
        let best = null;
        for (const x of F) {
          /* 한쪽을 본 여럿이 힘을 나눠 받는다. 불거진 만큼 다 들면 그 바닥이 받친다 */ const n = F.filter((y) => y.d.reduce((z, v, i) => z + v * x.d[i], 0) > 0.9).length,
            J = sinks({ N: N / n, A: x.A, mine, under: x.under + clad, deep: x.deep, step: GIVE, done: u }),
            S = J && 1 - pow(1 - dent(w, J * soaks(mine, x.hard) * keen(x.A), kg), n);
          if (S > (best?.S ?? 0)) best = { w, S, u: u + J };
        }
        /* 다 든 것도 누르고 있는 동안은 든 만큼을 지닌다 */ if (best || u) L[key] = best ?? { w, S: 0, u };
      };
    let near = 0;
    for (const o of things.held(b.k)) {
      const g = o.at.g?.find(([h]) => h === b.k)?.[1];
      if (!g) continue;
      const w = things.at(o.k, t),
        F = nibs(o.k, [spin(w.q, g).map((v, i) => v + w.p[i])], HAND / 2, t);
      if (F.some((x) => full > x.A * (mine + x.under))) near = 1;
      put(o.k, clutch(b, o.k), 'arm', F);
    }
    /* 딛거나 누운 것은 제 무게로, 얹힌 것은 그 무게로 살을 누른다. 여럿에 닿았으면 닿은 만큼 나눠 실린다 */ if (things.of(b.k).at.p && things.still(b.k)) {
      const T = from.bonds.of(b.k).filter((x) => x.C > 0 && things.of(x.k).at.p && !bodies.of(x.k)),
        up = (k) => things.of(k).at.on === b.k,
        all = T.reduce((z, x) => z + (up(x.k) ? 0 : x.C), from.bonds.view(b.k).soil.S);
      for (const { k, C } of T) {
        const N = 9.8 * (up(k) ? things.load(k) : (things.load(b.k) * C) / all),
          F = nibs(k, spine(b.k, t).map((x) => x[1]), things.form(b.k).parts[0].r + GIVE, t, [0, up(k) ? -1 : 1, 0]);
        if (F.length) for (const [w, s] of where(b.k, k, t)) if (s > 0) /* 옷 위로 눌리면 옷을 먼저 뚫어야 한다 */ put(k, N * s, w, F, CLAD.includes(w) ? from.cloak.layers(b.k).reduce((z, o) => z + from.hard(o.k), 0) : 0);
      }
    }
    return [L, near];
  };
  // 살 v 가 from 초부터 to 초까지 x 에 닿아 있은 뒤. x 가 가는 길의 둘레이면 초마다의 온도(way)를 차례로 지난다
  const pass = (v, x, S, from, to) => {
    if (!x.way) return soak(v, x, S, Math.max(0, to - from));
    for (let s = from; s < to; s++) v = soak(v, { ...x, T: x.way[Math.min(s - x.at, x.way.length - 1)] }, S, 1);
    return v;
  };
  // 이대로 닿아 있으면 언제 눈에 띄게 더 아프거나 더 상하나(초). 다음 정각까지 그럴 일이 없으면 없다
  const due = (L, S, t) => {
    let end = (Math.floor(t / 60) + 1) * 60,
      at;
    for (const q of L) {
      let v = q;
      for (let s = q.t + 1; s < end; s++) {
        v = pass(v, q.x, S, s - 1, s);
        if (aches(v.F) > q.p + STEP || q.a * (dead(v, S) - q.u) > STEP) end = at = s;
      }
    }
    return at;
  };
  const one = (O, b, t, air) => {
    const o = things.of(b.k),
      /* 살의 바탕은 살갗의 온도이고, 피는 속의 온도로 온다. 살갗이 속보다 뜨거우면 여기서 셀 바로 그 열이 벌써 든 것이라 두 번 치지 않는다 */ S = { T: Math.min(...from.blood.now(b.k).T), e: pull(o), lead: from.cloak.of(o).lead },
      /* 힘에 눌린 데와 데인 데를 가른다 */ [push, was] = [1, 0].map((n) => Object.fromEntries(Object.entries(b.sear ?? {}).filter(([, x]) => (x.S === undefined ? 0 : 1) === n))),
      [cuts, near] = pricks(b, t, push),
      [now, bare] = touches(b, S, t, air),
      dose = {},
      next = {},
      /* 부위마다 무엇이 닿았거나 닿았던 몫. 둘레의 열은 그 나머지에만 든다. 같은 살을 두 번 데우지 않는다 */ held = {},
      free = (key) => key.startsWith('0:');
    for (const key of [...new Set([...Object.keys(was), ...Object.keys(now)])].sort((a, b) => free(a) - free(b))) {
      /* 스친 것도 1초는 닿은 것이다. 그 1초는 닿은 초에 미리 센다 */ const q = was[key] ?? { ...fresh(S), ...now[key], ...S, t, u: 0 },
        /* 거기까지 센 동안의 살. 먹고 태워 살이 달라져도 지난 일은 그때의 살로 센다 */ Q = { T: q.T, e: q.e, lead: q.lead },
        end = was[key] ? t : t + 1,
        /* 그 끝의 1초 앞. 닿기 앞의 살은 닿기 앞 그대로다 */ ago = Math.min(end, Math.max(q.t, end - 1)),
        v0 = was[key] && ago > q.t ? pass(q, q.x, Q, q.t, ago) : q,
        v = pass(v0, q.x, Q, ago, end),
        u = dead(v, Q),
        /* 만분의 일도 안 되는 것은 모아 둔다 */ big = q.a * (u - q.u) > 1e-4,
        /* 뗀 살은 드러난 살이 된다. 둘레가 뜨거우면 그쪽을 본 데만 더 덴다 */ to = now[key] ?? { w: q.w, a: bites(rests(bare[q.w], S)) ? Math.min(q.a, SIDE) : q.a, x: bare[q.w] },
        a = free(key) ? Math.min(to.a, 1 - (held[q.w] ?? 0)) : to.a;
      if (big) dose[q.w] = (dose[q.w] ?? 0) + q.a * (u - q.u);
      /* 다 식었고 죽다 만 데도 없으면 여느 살이다 */ if (a > 1e-6 && (now[key] || v.L.some(bites) || v.D.some((d) => d > 0 && d < 1))) {
        if (!free(key)) held[q.w] = Math.min(1, (held[q.w] ?? 0) + a);
        next[key] = { ...to, a, ...v, A: now[key] ? v.A : [], ...S, t: Math.max(q.t, end), /* 죽은 깊이는 이제의 살로 다시 잰다. 살이 달라진 것은 더 덴 것이 아니다 */ u: ((big ? u : q.u) * S.lead * Q.e) / (S.e * Q.lead), p: aches(v.F), /* 닿아 있는 살의 아픔이 그 1초에 오른 만큼. 확 오른 것은 떼거나 덜 아파질 때까지 남는다: 못 물러난 살은 다음 초에도 물러나려 한다. 한 초에 한 번만 낸다(s 낸 초) */ ...((J) => ({ J, j: was[key]?.s === t ? 0 : J, s: t }))(now[key] ? Math.max(0, aches(v.F) - aches(v0.F), Math.min(was[key]?.J ?? 0, aches(v.F))) : 0) };
      }
    }
    const heat = Object.values(next);
    for (const [key, { w, S: s, u }] of Object.entries(cuts)) {
      /* 한 초에 한 번만 든다 */ if (push[key]?.t === t) next[key] = push[key];
      else {
        next[key] = { w, S: s, u, t, p: s, j: s };
        if (s > 1e-4) dose[w] = (dose[w] ?? 0) - ln(1 - Math.min(0.999, s));
      }
    }
    /* 이 초에 베인 데는 손을 떼었어도 그 초에는 아프다. 데인 데와 같다. 뗀 뒤라 더 밀어내지는 않는다 */ const just = Object.keys(push).filter((key) => !next[key] && push[key].t === t && push[key].p > 0);
    for (const key of just) next[key] = { ...push[key], j: 0 };
    if (Object.keys(b.sear ?? {}).length || Object.keys(next).length || near || b.due) O.push(['bodies.sear', b.k, next, near || just.length || Object.keys(cuts).length || heat.some((x) => 100 * x.J > PULL) ? t + 1 : due(heat, S, t)]);
    /* 벌써 상한 살은 또 상하지 않는다. 아픔은 닿아 있는 동안 따로 센다 */ for (const w in dose) O.push(['bodies.hurt', b.k, w, (100 - (b.wounds[w] ?? 0)) * (1 - exp(-dose[w])), 0]);
  };
  return {
    run: (moved, names) => {
      const t = time.now(),
        air = sky.air(t),
        L = new Set(names ? [] : bodies.all().map((b) => b.k)),
        O = [];
      /* 데고 있는 몸이 느낌을 내놓을 때. 한 분을 몰아 적으면 마지막 1초에 한 일이 탓을 쓴다 */ for (const k of names?.get('feel') ?? []) if (bodies.of(k)?.due || Object.keys(bodies.of(k)?.sear ?? {}).length) L.add(k);
      /* 옮겨진 몸과, 옮겨진 뜨거운 것이 닿았거나 닿아 있던 몸. 딴 일로는 다시 세지 않는다 */ if (names)
        for (const { k } of moved) {
          const o = things.of(k);
          for (const b of bodies.all()) if (Object.keys(b.sear ?? {}).some((key) => key.startsWith(k + ':'))) L.add(b.k);
          if (bodies.of(k)) L.add(k);
          else if (o?.at.on && bodies.of(o.at.on)) L.add(o.at.on);
          else if (o?.at.g) for (const j of o.at.hand) L.add(j);
          if (!bodies.of(k) && o && faces(o, air).some(([T]) => bites(T))) for (const j of o.at.gut !== undefined ? [o.at.gut] : from.bonds.of(k).map((x) => x.k)) if (bodies.of(j)) L.add(j);
        }
      for (const k of [...L].sort((a, b) => a - b)) one(O, bodies.of(k), t, air);
      if (O.length) submit(O, 0);
    },
  };
};
