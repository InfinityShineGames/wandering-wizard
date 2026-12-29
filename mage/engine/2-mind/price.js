// 값(docs/BIG.md 의 ㄹ). 앞날에 견딜 것을 때로 쌓아 더한 것. 무엇을 할지는 말하지 않는다. 자는 worth.js 하나다
// 셈은 몸 하나를 읽는다. 나도 몸이고, 떠올린 남의 몸도 몸이다
import { DAY, LATE, GULP, BITES } from './recall.js';
import { toil, pile, press, brim, weight, ALL, tour } from './worth.js';
import { once } from './once.js';
import { MEND, HAND } from './ahead.js';
import { gap } from './memory.js';
import { FEEL } from './credit.js';
import { SPAN, REACH } from './trust.js';
import { STUFFED } from '../0-kernel/body.js';
import { ENDS } from '../0-kernel/blood.js';
export const /* 한 번에 할 수 있는 만큼 가운데 얼마나 할지 견주는 몫들 */ SHARE = [0.1, 0.2, 0.35, 0.5, 0.75, 1];
export const make = (C, X, R, B, F) => {
  const A = C.lore;
  const { sky, bare, best, rise, kept, later, mine, sleeps, DARK, LIGHT, lidded, under, eats, gaps, beside, laidOn, byMouth, belief, flows } = R;
  const { left, state, spots, rates, touch, world, sorted, ways, view, tried, moved, spot, mouths, due, still, taste } = F;
  const { felt, N, base, things, wide, search, borne, size, dim, bares } = B;
  /* 앞날을 얼마나 무겁게 보나(분). 성미가 급하면 가볍게 본다 */
  const ahead = (m) => DAY * (2 - 1.6 * m.nature.성미);
  const lazy = (m) => 6 - 4 * m.nature.부지런;
  /* 견디는 힘 -1 ~ 1. 같은 몸에서 느끼는 만큼이 사람마다 다르다(worth) */
  const will = (m) => 2 * m.nature.의지 - 1;
  /* 움직이는 1분에 드는 것. 걸으면 서 있을 때와 무엇이 다르더라는 것에서 온다: 더 지치는 만큼, 그리고 걸으면 앓거나 다친다고 여기면 그만큼 */
  const move = (m, tired, left) => {
    const s = sky(m),
      on = bare(m, 'go', s),
      off = bare(m, 'stand', s),
      up = (g) => ((on[g] ?? off[g] ?? 0) - (off[g] ?? 0)) / 60;
    return toil(tired, left, lazy(m), up('tired'), best(m, 'lie', 'tired'), will(m)) + harm(m, { sick: up('sick') * 60, hurt: up('hurt') * 60 }) / 60;
  };
  const now = (m) => once(m, 'now', () => move(m, m.self.g.tired, left(m)));
  const usual = (m) => once(m, 'usual', () => move(m, 25, 480));
  /* 그만큼 앓거나 다치면 다 나을 때까지 견디는 것. 하루에 낫는 만큼은 누워 있어 보니 그렇더라는 것에서 */
  const ail = (m, g, x) => {
    const r = Math.max(best(m, 'stand', g), best(m, 'sit', g), best(m, 'lie', g), MEND / DAY);
    return pile(x, -r, Math.max(0, x) / r, will(m));
  };
  /* 함께 오는 해 [[지금보다 더 앓고 다치는 만큼을 나을 때까지, 더 나빠질 데가 남은 만큼(분마다)], …]. 앓는 것도 다치는 것도 저마다 끝이 있다 */
  const toll = (m, e, n = 1) => {
    const G = state(m);
    return Object.keys(e)
      .filter((g) => e[g] > 0 && g !== 'sec' && (m.self.g[g] === undefined || rise(m, g) === 0))
      .map((g) => [ail(m, g, (G[g] ?? 0) + e[g] * n) - ail(m, g, G[g] ?? 0), Math.max(0, 100 - press(G[g] ?? 0, will(m)))]);
  };
  const harm = (m, e, n = 1) => toll(m, e, n).reduce((s, [q]) => s + q, 0);
  /* 느낌 g 가 끝까지 가 있으면 분마다 더 드는 것: 그대로 두면 앓거나 다친다고 아는 만큼 */
  const brink = (m, g) => kept(m, g, () => Object.values(later(m, 'x ' + g, mine(m, 'x ' + g, () => A.brink(g)) ?? {})).reduce((s, r) => s + Math.max(0, r), 0) * (DAY / 60), 'brink');
  /* 느낌 g 가 x 에서 분마다 r 씩 달라지는 것을 t 분 견디는 것. 끝이 가까울수록 앓을 만큼도 든다. 삼키기 · 있기 · 하루 셈이 모두 이것으로 잰다 */
  const bear = (m, g, x, r, t) => ((b, w) => pile(x, r, t, w) + (b ? b * brim(x, r, t, w) : 0))(brink(m, g), will(m));
  // 느낌 g 가 낮에는 분마다 d 씩, 밤에는 거기 누워 e 씩 달라지며 되풀이될 때 하루에 드는 것. 날마다 쌓이기만 하면 끝까지 간다
  const daily = (m, g, d, e, len) => {
    const UP = DAY - len;
    let x = 0,
      was = 0;
    for (let k = 0; k < 3; k++) {
      was = x;
      x = Math.max(0, Math.min(100, Math.max(0, Math.min(100, x + d * UP)) + e * len));
    }
    if (x > was + 0.5 || x >= 100) return (100 + brink(m, g)) * DAY;
    return bear(m, g, x, d, UP) + bear(m, g, x + d * UP, e, len);
  };
  /* 표의 줄과 물건마다 하나씩인 번호. 같은 것인지만 가린다 */ const NUM = new WeakMap();
  let last = 0;
  const num = (q) => (q ? (NUM.get(q) ?? NUM.set(q, ++last).get(q)) : 0);
  // 하룻밤을 보낼 만한 데마다 [수고, { 느낌: 거기서 날마다 자면 하루에 드는 것 }, 거기서 다치고 앓을 만큼]
  // was 믿는 그대로의 표에서 센 것 { heat 곁의 것들, S 데마다 }. 거기서 달라진 줄의 몫만 빼고 더한다. 안 미치는 데는 센 것 그대로다
  const beds = (m, T, from, was) => {
    const len = sleeps(DARK) || 480,
      G = felt(m),
      day = bare(m, 'stand', LIGHT),
      R = [],
      heat = sorted(m, T).heat,
      S = new Map(),
      odd = was && ((A0, A1) => [...heat.filter((h) => !A0.has(h.t)).map((h) => [h, 1]), ...was.heat.filter((h) => !A1.has(h.t)).map((h) => [h, -1])])(new Set(was.heat.map((h) => h.t)), new Set(heat.map((h) => h.t))),
      held = T.filter((t) => t.s.in && t.from === 0);
    for (const o of spots(m, T, from, 1)) {
      if (o.pose !== 'lie') continue;
      const key = [...o.p, num(o.bed), num(o.wrap), ...(o.wrap ? held.filter((t) => gap(t.p, o.wrap.p) < 0.05).map(num) : []), 'x', num(o.extra?.s), o.extra?.kin].join(),
        b = S.get(key) ?? was?.S.get(key),
        L = b && !S.has(key) ? odd.flatMap(([h, n]) => (h.t === o.wrap ? [] : ((q) => (q ? [[q, n]] : []))(touch(m, h, o.p)))) : [];
      let x = b;
      if (!b || L.length) {
        const e = b ? { ...b.e } : rates(m, T, o.p, 'lie', lidded(m, o.p) ? under(m, DARK) : DARK, { ...o, free: 1 });
        for (const [q, n] of L) for (const g in q) e[g] = (e[g] ?? 0) + (n * q[g]) / 60;
        x = { e, D: Object.fromEntries(G.map((g) => [g, daily(m, g, (day[g] ?? 0) / 60, e[g] ?? 0, len)])), h: harm(m, Object.fromEntries(Object.entries(e).filter(([g]) => !G.includes(g)).map(([g, k]) => [g, k * len]))) };
      }
      S.set(key, x);
      R.push([usual(m) * (o.min + (o.bed ? HAND * (X.odds(m, 'pose', o.p) - 1) : 0)), x.D, x.h]);
    }
    return Object.assign(R, { heat, S });
  };
  // 어디서 어떻게 자는 것이 가장 나은가에 따라 하루에 드는 것. M 느낌마다 삼키는 길로 풀 때 하루에 드는 것: 둘 가운데 싼 쪽으로 산다
  const night = (R, M) => {
    let best = Infinity;
    for (const [w, D, h] of R) {
      let v = w + h;
      for (const g in D) v += Math.min(M[g] ?? Infinity, D[g]);
      if (v < best) best = v;
    }
    return best;
  };
  // 믿는 그대로의 표와 달라진 줄들. 무엇을 옮겨 보아도 대개 한두 줄이라, 그 줄이 건드리지 않는 것은 다시 세지 않는다
  /* 무엇을 만드는 데 드나: 바탕 번호 → 만들어지는 것들 */
  const parts = (m) => kept(m, 'parts', () => {
      const P = new Map();
      for (const j of A.all()) for (const r of N.made(m, j)) for (const x of [r.a, r.b]) if (x !== undefined) (P.get(x) ?? P.set(x, new Set()).get(x)).add(j);
      return P;
    });
  /* 그것이 있고 없고가 느낌 g 를 푸는 길을 바꾸나 · 잠자리를 바꾸나 */
  const role = (m, i) => kept(m, 'role ' + i, () => {
    const J = [i, ...(parts(m).get(A.base(i)) ?? [])];
    return { g: new Set(felt(m).filter((g) => J.some((j) => eats(m, j)?.[g] < 0))), bed: J.some((j) => gaps(m, j).length || laidOn(m, j, 'under') || laidOn(m, j, 'over')) };
  });
  const OLD = new WeakMap();
  /* 표의 줄 하나를 글로: 무엇이 어디에 얼마나, 언제부터 언제까지 */ const MARK = new WeakMap(),
    mark = (q) => (MARK.get(q.s) ?? MARK.set(q.s, JSON.stringify({ ...q.s, since: 0, t: 0, was: 0 })).get(q.s)) + JSON.stringify({ ...q, s: 0 }) + q.from + '|' + q.to;
  // 앞으로 사는 데 드는 것. 때마다 쓸 수 있는 가장 싼 길로 산다고 본다. 아는 길이 없는 때는 찾아야 한다
  const living = (m, T, b = base(m)) => {
    const H = ahead(m),
      u = usual(m),
      crew = X.who.crew(m),
      all = weight(ALL, H),
      each = {},
      M = {},
      T0 = once(m, 'world', () => world(m, things(m))),
      /* 믿는 그대로에서 센 것. 같은 데에서 산다고 칠 때만 견줄 수 있다 */ was = T === T0 ? null : OLD.get(T0)?.get(b.join()),
      odd = was
        ? ((A0, A1) => [...T.filter((t) => !A0.has(t)), ...T0.filter((t) => !A1.has(t))])(was.set, new Set(T)).map((t) => ({ r: role(m, t.kin), t }))
        : null,
      /* 잠자리에 얹거나 걷는 것이면 무엇이든 잠자리가 달라진다 */ same = odd && !odd.some(({ r, t }) => r.bed || sorted(m, T0).bed.some((q) => gap(q.p, t.p) < wide(q.s) + wide(t.s)));
    for (const g of felt(m)) {
      const r = rise(m, g);
      if (!(r > 0) || !byMouth(m, g)) continue;
      if (odd && !odd.some((o) => o.r.g.has(g))) {
        M[g] = was.M[g];
        each[g] = was.each[g];
        continue;
      }
      /* 때와 드는 것이 같은 길은 한데 모아 센다 */ const same = new Map();
      for (const o of ways(m, T, g, b)) {
        const c = tour(Math.max(0, u * (2 * o.min - o.sec) + relish(m, o.t)), toll(m, o.e), r, will(m)).c,
          k = o.from + ' ' + o.to + ' ' + Math.round(c * 50),
          q = same.get(k);
        if (q) q.left += o.all;
        else same.set(k, { from: o.from, to: o.to, c, left: o.all });
      }
      const L = [...same.values()].sort((x, y) => x.c - y.c),
        none = tour(u * search(m, g), [], r, will(m)).c;
      let t = 0,
        sum = 0;
      while (t < ALL) {
        const o = L.find((q) => q.from <= t + 1e-9 && q.to > t + 1e-9 && q.left > 1e-6),
          c = o ? o.c : none;
        /* 이 길을 다 쓰거나, 없어지거나, 더 싼 길이 생길 때까지 */ let e = ALL;
        if (o) e = Math.min(e, o.to, t + o.left / (r * crew));
        for (const q of L) if (q.c < c && q.from > t && q.from < e && q.left > 0) e = q.from;
        if (o) o.left -= (e - t) * r * crew;
        sum += c * (1 + 0.6 * (crew - 1)) * (weight(e, H) - weight(t, H));
        t = e;
      }
      M[g] = (sum / all) * DAY;
      each[g] = { c: L.find((q) => q.from <= 0 && q.to > 0)?.c ?? none };
    }
    /* 밤마다: 곁에 있어 나은 것들이 있는 동안과 하나씩 없어진 뒤 [언제까지, 잠자리들] */ const nights = same
      ? was.nights
      : (() => {
          const F = [...new Set(T.filter((t) => gaps(m, t.kin).length && t.to < ALL).map((t) => t.to))].sort((a, c) => a - c),
            L = [];
          let t = 0;
          for (const e of [...F, ALL]) {
            if (weight(e, H) - weight(t, H) < 1e-6) continue;
            /* 가정한 세계가 달라도 그때 남아 있는 것들이 같으면 잠자리도 같다. 한 번 고르는 동안 한 번만 센다. 놓인 때(since)는 언제부터 언제까지 있나(from · to)에 벌써 들어 있다 */ const N = T.filter((q) => q.to > t + 1e-9).map((q) => (q.from > 0 && q.from <= t ? { ...q, from: 0 } : q));
            L.push([e, once(m, 'beds ' + b.join() + N.map(mark).join(), () => beds(m, N, b, was?.nights[0]?.[1]))]);
            t = e;
          }
          return L;
        })();
    let t = 0,
      sum = 0;
    for (const [e, R] of nights) {
      sum += (night(R, M) / DAY) * (weight(e, H) - weight(t, H));
      t = e;
    }
    if (T === T0) (OLD.get(T0) ?? OLD.set(T0, new Map()).get(T0)).set(b.join(), { set: new Set(T0), M, each, nights });
    return { sum, each };
  };
  // 역한 것은 그만큼 못 견딜 것이고 끌리는 것은 그 반대다. 분마다. 겪어 본 것이든 처음 보는 것이든 같다. w 끌리거나 역한 만큼 -1 ~ 1
  const savor = (m, w) => (w < 0 ? 1 : -1) * press(100 * Math.abs(w), will(m));
  // 그것을 하나(1kg) 삼키면 그 맛과 냄새가 마음에 남아 있는 동안 드는 것. 한 번 맛볼 때도, 그것으로 살 셈을 할 때도 같다
  const relish = (m, t) => (t ? savor(m, taste(m, t.s)) * LATE * 60 : 0);
  // 몸 m 하나가 드는 것을 세는 자. 한 번 고르는 동안 한 번만 만든다. 나에게도, 떠올린 남의 몸에도 같다
  const tally = (m) => once(m, 'tally', () => {
    const { G, p, T, sk, r0, F, ALL_G, cap, S, R0, AS, here, lasting, at } = view(m),
      v = now(m),
      /* 어디를 사는 데로 삼을까: 다니는 데와 자던 데와 여기 가운데 */ Z = (() => {
        if (m.den && m.t - m.den.t < SPAN) return living(m, T);
        const Q = [base(m), ...m.places.map((q) => q.p), p].map((q) => ({ q, z: living(m, T, q) })).reduce((a, c) => (c.z.sum < a.z.sum - 1e-6 ? c : a));
        m.den = { p: Q.q.map((v) => Math.round(v * 100) / 100), t: m.t };
        return living(m, T);
      })(),
      /* 그렇게 대면 딴 데서 잃는 것(잠자리에 불이 옮는다) */ spoil = (w) => once(m, 'spoil ' + JSON.stringify([w.a.p, w.b.p, w.r.a, w.r.b, w.r.put]), () => Math.max(0, living(m, world(m, tried(m, w, 0))).sum - Z.sum)),
      /* 한 몫의 값: 그것이 하나(1kg) 줄면 앞으로 사는 데 얼마나 더 드나 */ price = (t) =>
        t.s.shore
          ? 0
          : once(m, 'price ' + t.kin, () => {
              const n = Math.min(1, t.s.n);
              return Math.max(0, living(m, world(m, things(m).flatMap((s) => (s !== t.s ? [s] : s.n > n + 0.05 ? [{ ...s, n: s.n - n }] : [])))).sum - Z.sum) / n;
            }),
      /* 느낌이 그만큼인 채로 하루를 견디는 것. 한 일이 나아지게 했는지를 이것으로 안다 */ whole = (g, k) => bear(m, g, k, 0, DAY),
      /* 그 길로 삼키는 것의 이름 */ keyOf = (o) => (o.odd ? { try: o.odd } : o.self ? { self: 1 } : o.t?.s.hand !== undefined ? { hand: o.t.s.hand } : { at: spot((o.t ?? o.make.b).p) });
    /* 덮으려고 걷어 오면 거기서 잃는 것: 담겨 있던 것은 쏟아지고, 거기 있어 쓰이던 것은 딴 데로 간다 */ const lifted = (o) => once(m, 'lifted ' + JSON.stringify([o.wrap.p, spot(o.p), o.wrap.kin]), () => Math.max(0, living(m, world(m, moved(m, o.wrap.s, { p: o.p }, 0).filter((s) => !(s.in && gap(s.p, o.wrap.p) < 0.05)))).sum - Z.sum));
    /* 지닌 것을 가지고 거기 가면 거기 있는 것과 지닌 것이 서로 어떻게 되나(불붙은 것을 든 채 눕는 잠자리) */ const drag = (o) => {
      const B = borne(m).filter((c) => T.some((t) => t.from === 0 && !t.s.in && t.s.hand === undefined && gap(t.p, o.p) < wide(t.s) + REACH && (N.pair(m, t.kin, c.kin).some((r) => r.then) || N.pair(m, c.kin, t.kin).some((r) => r.then))));
      if (!B.length) return 0;
      return once(m, 'drag ' + JSON.stringify(spot(o.p)), () => Math.max(0, living(m, world(m, [...things(m).filter((s) => s.hand === undefined), ...B.map((c) => ({ ...c, hand: undefined, in: undefined, p: [o.p[0], o.p[1] + (o.bed ? size(o.bed.s).top : 0), o.p[2]], ...(o.bed ? { on: o.bed.s } : {}) }))])).sum - Z.sum));
    };
    /* 삼키거나 제 몸으로 하는 것 모두 */ const O = mouths(m, T, p, 1)
        .filter((o) => (o.self || m.self.belly < STUFFED) && o.from < o.to)
        .map((o) => ({ o, use: o.self ? 0 : price(o.make?.a ?? o.t) + relish(m, o.t) })),
      /* 한 번에 삼킬 수 있는 가장 많은 만큼 */ most = (o) => (o.self ? 1 : Math.min(o.make ? 1 : o.t.n, flows(o.t?.s ?? o.make.a.s) ? GULP : BITES)),
      /* 느낌 g 를 푸는 길들. 싼 것부터 { K 한 번 나서는 데 드는 것, k 하나 푸는 데 축나고 드는 것, s 한 분에 풀리는 만큼, lag 풀리기 시작하기까지, c 분마다 드는 것, at 이만큼이면 갈 때, none 아는 길이 없다 }. 풀고 있는 동안은 딴 일을 못 하므로 드는 것은 매이지 않은 분마다로 센다: 느리게 푸는 길일수록 비싸다. 모든 면에서 못한 길은 뺀다 */ roads = (g) =>
        once(m, 'roads ' + g, () => {
          const r = r0(g),
            u = usual(m),
            by = (K, k, s, lag, x) => ((n) => ((q) => ({ K, k, s, lag, c: q.c * n + k * Math.max(0, r), at: q.at, ...x }))(tour(K / n, [], r, will(m))))(1 + Math.max(0, r) / s),
            /* 함께 오는 해는 한 번에 삼킬 만큼에서 하나 푸는 데 드는 몫으로. 줄곧 앓는 것보다 더 잃지는 않는다 */ harm = (o, K) => ((at) => toll(m, o.e, o.self ? 1 : Math.min(most(o), Math.max(SHARE[0] * most(o), at / -o.e[g]))).reduce((s, [b, room]) => s + Math.min(b / at, r > 0 ? room / r : Infinity), 0))(tour(K, [], Math.max(1e-6, r), will(m)).at);
          return [
            ...O.filter(({ o }) => !o.odd && o.e[g] < 0 && o.from <= 0).map(({ o, use }) => ((K) => by(K, (use + u * o.sec) / -o.e[g] + harm(o, K), -o.e[g] / Math.max(HAND, o.sec), o.min - o.sec))(u * (o.min - o.sec))),
            ...S.filter(({ o, e }) => !o.odd && e[g] < 0).map(({ o, e }) => by(u * Math.max(HAND, o.min), 0, -e[g], o.min)),
            by(u * search(m, g), 0, 100 / HAND, search(m, g), { none: 1 }),
          ]
            .sort((a, b) => a.c - b.c)
            .filter((a, i, L) => !L.slice(0, i).some((b) => b.K <= a.K && b.k <= a.k && b.s >= a.s && b.lag <= a.lag));
        }),
      rule = (g) => roads(g)[0],
      /* 느낌 g 가 x 인데 아무것도 안 하고 두면 하루 동안 견디는 것. 저절로 풀리는 때가 오는 느낌도 있다 */ leave = (g, x) => {
        let s = 0;
        for (const [e, t] of once(m, 'leave', () => lasting(p, 'stand', R0, SPAN / 60, DAY))) {
          s += bear(m, g, x, e[g] ?? 0, t);
          x = cap(x + (e[g] ?? 0) * t);
        }
        return s;
      },
      /* 느낌 g 가 x 인 채로 남으면 0일 때보다 앞으로 더 드는 것. 그대로 두거나 아는 길로 푸는 것 가운데 가장 덜 드는 쪽: 갈 때가 되기 앞이면 갈 때가 가까워진 만큼, 지났으면 나서서 풀릴 때까지 */ owe = (g, x) => {
        if (!(x > 0)) return 0;
        if (m.self.g[g] === undefined) return ail(m, g, x);
        const r = r0(g);
        return roads(g).reduce((least, q) => {
          const /* 나서서 다 풀릴 때까지 견디는 것 */ out = (y) => ((z) => bear(m, g, y, r, q.lag) + bear(m, g, z, -q.s, z / q.s))(cap(y + r * q.lag)),
            to = q.at - x;
          return Math.min(least, q.k * x + (to > 0 ? ((q.K + out(q.at)) * x) / q.at + bear(m, g, x, r, to / r) - (bear(m, g, 0, r, q.at / r) * to) / q.at : q.K + out(x)));
        }, leave(g, x) - once(m, 'leave ' + g, () => leave(g, 0)));
      },
      /* 느낌은 100에서 멎지만 해(다침 · 앓음)는 멎지 않는다. 더 다치면 낫는 데 더 걸린다 */ top = (g, v) => (m.self.g[g] === undefined ? Math.max(0, v) : cap(v)),
      /* 그렇게 하면 느낌마다 { x 끝에 얼마인가, s 드는 것 }: 그 동안 견디는 것과, 그 뒤에 남은 느낌 때문에 앞으로 드는 것. 떠난 뒤에 마저 올 것과 앞서 한 일이 아직 덜 한 것은 끝에 더한다. 한 눈금의 두 끝인 느낌은 한 몸에 함께 오지 않는다: 언 몸은 다 녹은 뒤에야 더워지고, 둘 다 온다고 여기면 큰 쪽만 온다 */ bears = (L, add) => {
        const left = still(L.reduce((s, [, t]) => s + t, 0)),
          D = due(m),
          x = Object.fromEntries(ALL_G.map((g) => [g, G[g] ?? 0])),
          s = Object.fromEntries(ALL_G.map((g) => [g, 0])),
          rest = Object.fromEntries(ALL_G.map((g) => [g, (add?.[g] ?? 0) + (D[g] ?? 0) * left])),
          one = (y, e) => ENDS.reduce((a, g) => (y[g] - y[a] || (e?.[g] ?? 0) - (e?.[a] ?? 0)) > 0 ? g : a),
          only = (y) => ((a) => ENDS.forEach((g) => g !== a && (y[g] = 0)))(one(y));
        for (const [e, t, more, now] of L) {
          const on = one(x, e),
            wait = e[on] < 0 ? Math.min(t, x[on] / -e[on]) : t;
          for (const g of ALL_G) {
            const r = e[g] ?? 0,
              n = g !== on && ENDS.includes(g) ? t - wait : t;
            s[g] += m.self.g[g] === undefined ? pile(x[g], r, n, will(m)) : bear(m, g, x[g], r, n);
            x[g] = top(g, top(g, x[g] + r * n) + (now?.[g] ?? 0));
            rest[g] += more?.[g] ?? 0;
          }
          only(x);
        }
        for (const g of ALL_G) rest[g] = top(g, x[g] + rest[g]);
        only(rest);
        return Object.fromEntries(ALL_G.map((g) => [g, { x: x[g], s: s[g] + owe(g, rest[g]) }]));
      },
      /* 그것을 다 더한 것. L [[느낌마다 분마다, 몇 분, 떠난 뒤에 마저 올 만큼, 그 끝에 한꺼번에 달라지는 만큼], …], add 맨 끝에 한꺼번에 달라지는 만큼. 무엇을 하든 이것 하나로 견준다 */ cost = (L, add) => Object.values(bears(L, add)).reduce((u, o) => u + o.s, 0),
      /* 다 하면 한꺼번에 달라지는 만큼은 그 일의 끝에 온다 */ ends = (L, add) => L.map((q, i) => (i === L.length - 1 ? [q[0], q[1], q[2], add] : q)),
      idle = new Map(),
      /* 견줄 둘 { still 여기 이대로 있는 것, done 이것을 하고 남은 동안 여기 있는 것 }. 무엇을 하든 같은 때까지 센다: 돌아볼 때까지, 그보다 오래 걸리면 다 할 때까지. 금방 되는 일이라고 그동안만 견주면, 안 했을 때 견딜 것이 빠진다 */ pair = (L, add) => {
        const t = L.reduce((s, [, n]) => s + n, 0),
          T = Math.max(t, SPAN / 60);
        if (!idle.has(T)) idle.set(T, here(0, T));
        const M = ends(L, add);
        return { T, still: idle.get(T), done: T > t ? [...M, ...here(t, T - t)] : M };
      },
      stills = new Map(),
      /* 여기 이대로 있는 것과 견주어 { u 나은 만큼, g 무엇이 가장 많이 나아지나, share 느낌마다 }. L 하는 동안, add 다 하면 한꺼번에 달라지는 만큼. 다 하고도 어느 느낌 하나 달라진 줄 모를 만큼이면 하나 마나다. raw 는 모를 만큼인지를 안 따진 것 */ gain = (L, add) => {
        const { T, still, done } = pair(L, add);
        if (!stills.has(T)) stills.set(T, bears(still));
        const A = stills.get(T),
          B = bears(done),
          moot = ALL_G.every((g) => Math.abs(A[g].x - B[g].x) < FEEL),
          raw = Object.fromEntries(ALL_G.map((g) => [g, A[g].s - B[g].s])),
          share = moot ? Object.fromEntries(ALL_G.map((g) => [g, 0])) : raw;
        return { raw: ALL_G.reduce((s, g) => s + raw[g], 0), u: ALL_G.reduce((s, g) => s + share[g], 0), g: F.reduce((a, g) => (share[g] > (share[a] ?? 0) ? g : a), null), share };
      },
      /* t 분 늦게 하면 더 드는 것: 그동안 여기 있다가 하는 것과, 지금 하고 나서 그만큼 있는 것의 차이. 둘은 같은 때에 끝나므로 남는 느낌까지 하나의 셈으로 견준다. L(at) at 분 뒤에 할 때 그 하는 동안 */ late = (L, add) => (t) => (t > 0 ? ((M) => cost([...here(0, t), ...ends(L(t), add)]) - cost([...M, ...here(M.reduce((s, q) => s + q[1], 0), t)]))(ends(L(0), add)) : 0),
      /* 그 값을 때로 나눈 것. 돌아볼 때까지는 다 같은 때다 */ pace = (u, t) => u / Math.max(t, SPAN / 60),
      /* 그것을 min 분 쥐고 있으면 드는 것. 쥔 것은 몸에 닿아 있다 */ hold = (i, min) => ((e) => (Object.keys(e).length ? -gain(here(0, min), Object.fromEntries(Object.entries(e).map(([g, x]) => [g, (x * min) / 60]))).u : 0))(beside(m, i, 0) ?? {}),
      /* 어떨지 모르는 것(key)을 dose 만큼 해 보는 값. 훨씬 낫거나 그대로거나 훨씬 나쁘거나로 어림한다(여섯에 하나, 넷, 하나). 나으면 앞으로 그 길로 산다. 나을 쪽은 창의력만큼, 나쁠 쪽은 겁만큼 무겁게 친다. K 그 길로 한 번 나서는 수고, w 타고나기를 끌리거나 역한 만큼, h 몇 시간에 걸쳐, use 하나마다 축나는 것, stock 해 보고도 남는 것: 알게 된 길로 사는 것도 그것이 있는 동안만이다 */ luck = (key, dose, K, w, h, use = 0, stock = Infinity) => {
        const known = belief(m, key),
          /* 한 번에 K 가 들고 하나에 a 씩 풀리는 길로 살 때 분마다 드는 것. 하나에 1도 안 풀리면 푸는 길이 아니다 */ way = (a, r) => (a >= 1 ? tour(K, [], r, will(m)).c + ((use + K) * r) / a : Infinity);
        const
          good = (1 + w) * 2 * m.nature.창의력,
          bad = (1 - w) * 2 * m.nature.겁;
        return ALL_G.reduce((u, g) => {
          const wide = 1.732 * dim(m, key, g),
            d = wide * Math.min(1, dose),
            x = G[g] ?? 0,
            r = m.self.g[g] === undefined ? 0 : r0(g),
            here = owe(g, x),
            q = r > 0 ? rule(g) : null,
            /* 벌써 아는 만큼과, 이만큼 해 봐서 더 풀린다고 알게 될 만큼. 조금 맛보거나 많이 겪은 것이면 새로 알 것이 거의 없다. 나쁘게 하더라고 아는 것이면 그만큼을 넘어야 푸는 것이 된다 */ a = -(known?.[g] ?? 0),
            now = q ? Math.min(q.c, way(a, r)) : 0,
            more = a + wide * bares(m, key, g, dose, h),
            then = q ? way(more, r) : 0;
          /* 끝에 가 있어도 더 잃을 것이 없는 것은 아니다. 더 나빠지는 것을 못 느낄 뿐이라, 나아질 때 얻는 만큼은 잃는다 */ const up = here - owe(g, cap(x - d)),
            down = Math.max(owe(g, cap(x + d)) - here, x + d > 100 ? up : 0);
          return u + (good * up - bad * down) / 6 + (then < now ? (good * (now - then) * Math.min(ahead(m), (stock * more) / r)) / 6 : 0);
        }, 0);
      };
    return { G, v, p, T, Z, spoil, price, sk, r0, whole, keyOf, drag, lifted, S, R0, AS, here, lasting, at, F, ALL_G, cap, O, rule, owe, bears, cost, most, roads, gain, late, pace, hold, luck, ahead: ahead(m) };
  });
  return { will, savor, usual, bear, living, tally, role };
};
