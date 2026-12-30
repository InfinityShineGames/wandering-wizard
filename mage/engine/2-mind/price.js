// 값(docs/BIG.md 의 ㄹ). 앞날에 견딜 것을 때로 쌓아 더한 것. 무엇을 할지는 말하지 않는다. 자는 worth.js 하나다
// 셈은 몸 하나를 읽는다. 나도 몸이고, 떠올린 남의 몸도 몸이다
import { DAY, LATE, GULP, BITES } from './recall.js';
import { toil, pile, press, brim, weight, ALL, tour } from './worth.js';
import { once } from './once.js';
import { muse, THINK } from './muse.js';
import { MEND, HAND } from './ahead.js';
import { gap } from './memory.js';
import { FEEL, WORST } from './credit.js';
import { SPAN, REACH } from './trust.js';
import { STUFFED } from '../0-kernel/body.js';
import { ENDS } from '../0-kernel/blood.js';
export const /* 한 번에 할 수 있는 만큼 가운데 얼마나 할지 견주는 몫들 */ SHARE = [0.1, 0.2, 0.35, 0.5, 0.75, 1];
export const make = (C, X, R, B, F) => {
  const A = C.lore;
  const { sky, bare, best, rise, kept, kept2, keys, rowOf, pull, later, mine, sleeps, DARK, LIGHT, lidded, under, eats, gaps, beside, laidOn, byMouth, belief, flows } = R;
  const { left, state, plots, wraps, cover, rates, hint, atop, touch, world, sorted, ways, view, tried, moved, piece, spot, mouths, due, still, taste } = F;
  const { felt, N, base, things, minus, wide, search, borne, size, dim, bares } = B;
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
    const r = kept2(m, 'mend', g, () => Math.max(best(m, 'stand', g), best(m, 'sit', g), best(m, 'lie', g), MEND / DAY), 'lies');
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
  /* 지금 1분에 견디는 것 모두. 생각하는 동안에도 이만큼을 견딘다 */ const strain = (m) => once(m, 'strain', () => Object.values(state(m)).reduce((s, x) => s + press(Math.min(100, x), will(m)), 0));
  // 하룻밤을 보낼 만한 데들 { L [{ o 그 데, c 덮고인가, k 떠올리게 하는 것 }, …], real(q) { w 수고, v 거기서 자면 한 시간에 } }. 맨 앞은 여기 맨몸으로다. 데마다의 셈은 떠올려 따질 때(night) 한다
  // 믿는 그대로의 표에서 그 데에 있으면 달라지는 만큼은 데마다 한 번만 센다. 표가 달라지면 달라진 줄의 몫만 빼고 더한다
  const beds = (m, T, from) => {
    const ref = once(m, 'bed', () => ((T0) => ({ T: T0, set: new Set(T0), heat: sorted(m, T0).heat, E: new Map(), of: new WeakMap(), done: new Map(), fav: new Map() }))(once(m, 'world', () => world(m, things(m))))),
      T1 = new Set(T),
      b0 = from.join(),
      /* 지금 거기 있거나 거기서 될 것만 잠자리를 바꾼다. 나중에 올 것은 몇 분 뒤에 오든 같다 */ now = (t) => t.from === 0 || t.grown,
      key = b0 + '|' + ref.T.filter((t) => !T1.has(t) && now(t)).map(num) + '|' + T.filter((t) => !ref.set.has(t) && now(t)).map((t) => [num(t.s), t.kin, t.n, t.from, t.to, t.hid, num(t.lid), t.grown].join());
    if (ref.done.has(key)) return ref.done.get(key);
    const u = usual(m),
      heat = sorted(m, T).heat,
      odd = heat === ref.heat ? [] : ((A0, A1) => [...heat.filter((h) => !A0.has(h.t)).map((h) => [h, 1]), ...ref.heat.filter((h) => !A1.has(h.t)).map((h) => [h, -1])])(new Set(ref.heat.map((h) => h.t)), new Set(heat.map((h) => h.t))).filter(([h]) => !h.t.hid && h.t.from === 0),
      c = wraps(m, T, from)[0],
      /* 덮을 것과 거기 담긴 것 */ K = c ? [c.t.kin, ...T.filter((t) => t.s.in && t.from === 0 && gap(t.p, c.t.p) < 0.05).map((t) => t.kin)] : null,
      name = K?.join('.') ?? '',
      own = c ? heat.find((h) => h.t === c.t) : null,
      /* 표가 그대로일 때 그 데에 맨몸으로 누우면 한 시간에 */ plain = (o) => {
        const at = [...o.p, o.x.bed?.kin, o.x.extra ? num(o.x.extra.s) + ' ' + o.x.extra.kin : ''].join();
        if (!ref.E.has(at)) ref.E.set(at, { e: rates(m, ref.T, o.p, 'lie', lidded(m, o.p) ? under(m, DARK) : DARK, { bed: o.x.bed, extra: o.x.extra, free: 1, raw: 1 }), of: new Map(), more: o.x.bed ? HAND * (X.odds(m, 'pose', o.p) - 1) : 0 });
        return ref.E.get(at);
      },
      real = ({ o, c: on }) => {
        const b = ref.of.get(o) ?? ref.of.set(o, plain(o)).get(o),
          /* 달라진 것들과, 덮으려고 걷은 것이 거기 미치던 몫 */ L = odd.flatMap(([h, n]) => ((d) => (d >= 0 ? [[h.t.kin, d, n]] : []))(touch(h, o.p)));
        if (on && own) ((d) => d >= 0 && L.push([own.t.kin, d, -1]))(touch(own, o.p));
        const w = u * ((on ? cover(m, c, from, o.p, o.min) : o.min) + b.more),
          kind = on ? name : '';
        if (!L.length && b.of.has(kind)) return { w, v: b.of.get(kind) };
        const e = b.e.slice();
        for (const [i, d, n] of L) pull(m, i, d, e, n);
        if (on) atop(m, e, K);
        const v = { e: e.map((x) => x / 60) };
        if (!L.length) b.of.set(kind, v);
        return { w, v };
      },
      R = { here: { o: once(m, 'here ' + b0, () => ({ p: from, x: {}, min: 0, own: '' })), c: 0 }, P: plots(m, T, from), over: c ? [0, 1] : [0], real, K, u, ref, b0 };
    ref.done.set(key, R);
    return R;
  };
  /* 느낌마다 삼키는 길로 풀 때 하루에 드는 것과 그 번호. 같은 것으로 앞서 센 것은 그대로다 */ const purse = (m, M) => ((N) => [N, ((S, k) => S.get(k) ?? S.set(k, S.size).get(k))(once(m, 'nights', () => new Map()), N.join())])(felt(m).map((g) => M[g] ?? Infinity));
  // 밤마다의 셈. 분마다 e 인 데서 날마다 자면 { h 앓을 만큼, d 느낌마다 하루에 드는 것 }. 삼키는 길(N)로 푸는 것이 싸면 그리로 산다: 둘을 견주는 것은 worthy 다
  const sleep = (m) => once(m, 'sleep', () => {
    const G = felt(m),
      len = sleeps(DARK) || 480,
      day = bare(m, 'stand', LIGHT),
      names = G.map((g) => g + ' ' + will(m)),
      { K: ALL_K } = keys(m),
      live = (e) => {
        const o = {};
        for (let j = G.length; j < e.length; j++) if (e[j] > 0) o[ALL_K[j]] = e[j] * len;
        return { h: harm(m, o), d: G.map((g, i) => kept2(m, names[i], e[i], () => daily(m, g, (day[g] ?? 0) / 60, e[i], len), 'daily')) };
      },
      GUESS = new Map(),
      /* 떠올리게 하는 것과 덮을 것만 치고 어림한 것 */ guess = (own, K) => {
        const Q = ((k) => GUESS.get(k) ?? GUESS.set(k, new Map()).get(k))(K ? K.join('.') : '');
        let s = Q.get(own);
        if (s === undefined) {
          const e = rowOf(m, bare(m, 'lie', own === 'lid' ? under(m, DARK) : DARK)).slice(),
            h = own && hint(m, own);
          for (let j = 0; j < e.length; j++) e[j] += h ? h[j] : 0;
          if (K) atop(m, e, K);
          Q.set(own, (s = live(e.map((x) => x / 60))));
        }
        return s;
      };
    return { live, guess };
  });
  const worthy = ({ h, d }, N) => {
    let s = h;
    for (let i = 0; i < N.length; i++) s += Math.min(N[i], d[i]);
    return s;
  };
  const dream = (m, R, M, own) => worthy(sleep(m).guess(own, null), purse(m, M)[0]);
  // 어디서 어떻게 자느냐에 따라 하루에 드는 것. M 느낌마다 삼키는 길로 풀 때 하루에 드는 것: 둘 가운데 싼 쪽으로 산다
  // 데는 떠오르는 차례로 따진다(muse). 묶음마다 가장 가까운 데 하나씩만 떠올려 두고, 따지고 나면 그다음 것이 떠오른다: 그 데를 떠올리게 하는 것이 저 혼자 밤마다 덜어 줄 줄 아는 만큼에서 거기까지의 수고를 뺀 것이 큰 것부터. 믿는 그대로에서 고른 데는 늘 다시 견준다
  const night = (m, R, M) => {
    const [N, sig] = purse(m, M);
    if (R.sig === sig) return R.best;
    const { live, guess } = sleep(m),
      cost = (q) => {
        const { w, v } = R.real(q);
        return w + worthy((v.at ??= live(v.e)), N);
      },
      here = cost(R.here),
      fav = R.ref.fav.get(R.b0),
      hope = ({ o, c }) => here - R.u * o.min - worthy(guess(o.own, c ? R.K : null), N),
      /* 앞서 고른 데가 이 표에도 있으면 그것 */ still = fav && R.over.includes(fav.c) ? (fav.o === R.here.o ? fav : (({ Q, on } = { Q: [] }) => ((q) => q && { o: q.o, c: fav.c })(Q.flatMap((L) => L.filter((q) => (q.o === fav.o || gap(q.o.p, fav.o.p) < 0.05) && on(q)))[0]))(R.P.find((g) => g.own === fav.o.own))) : null,
      /* 묶음마다 아직 안 따진 가장 가까운 데 */ draw = ({ Q, on }, c) => {
        const at = Q.map(() => 0);
        return () => {
          let b = null,
            n = -1;
          Q.forEach((L, k) => {
            while (at[k] < L.length && (!on(L[at[k]]) || (still && L[at[k]].o === still.o && c === still.c))) at[k]++;
            if (at[k] < L.length && (!b || L[at[k]].o.min < b.o.min)) [b, n] = [L[at[k]], k];
          });
          if (n >= 0) at[n]++;
          return b && { o: b.o, c };
        };
      },
      S = [...(still ? [{ like: still.o.own, c: still.c, q: still, next: () => null }] : []), ...(R.over[1] && still?.o !== R.here.o ? [{ like: '', c: 1, q: { o: R.here.o, c: 1 }, next: () => null }] : []), ...R.P.flatMap((g) => R.over.map((c) => ((next) => ({ like: g.own, c, q: next(), next }))(draw(g, c))))].filter((s) => s.q);
    let won = null,
      top = 0;
    const r = muse(S.map((s) => hope(s.q)), (i) => {
        const v = here - cost(S[i].q);
        if (v > top) [won, top] = [S[i].q, v];
        return v;
      }, {
        /* 밤의 덕은 날마다 온다 */ least: (THINK * strain(m) * DAY) / weight(ALL, ahead(m)),
        like: S.map((s) => s.like + (s.c ? '+' : '')),
        first: still ? [0] : [],
        rest: (i) => ((q) => (S[i].q = q) && hope(q))(S[i].next()),
      });
    if (!fav && won) R.ref.fav.set(R.b0, won);
    R.sig = sig;
    return (R.best = here - r.v);
  };
  // 믿는 그대로의 표와 달라진 줄들. 무엇을 옮겨 보아도 대개 한두 줄이라, 그 줄이 건드리지 않는 것은 다시 세지 않는다
  /* 무엇을 만드는 데 드나: 바탕 번호 → 만들어지는 것들 */
  const parts = (m) => kept(m, 'parts', () => {
      const P = new Map();
      for (const j of A.all()) for (const r of N.made(m, j)) for (const x of [r.a, r.b]) if (x !== undefined) (P.get(x) ?? P.set(x, new Set()).get(x)).add(j);
      return P;
    });
  /* 그것이 있고 없고가 느낌 g 를 푸는 길을 바꾸나 · 잠자리를 바꾸나 */
  const role = (m, i) => kept2(m, 'role', i, () => {
    const J = [i, ...(parts(m).get(A.base(i)) ?? [])];
    return { g: new Set(felt(m).filter((g) => J.some((j) => eats(m, j)?.[g] < 0))), bed: J.some((j) => gaps(m, j).length || laidOn(m, j, 'under') || laidOn(m, j, 'over')) };
  }, 'lies');
  const OLD = new WeakMap();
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
            /* 가정한 세계가 달라도 그때 남아 있는 것들이 같으면 잠자리도 같다. 놓인 때(since)는 언제부터 언제까지 있나(from · to)에 벌써 들어 있다 */ const N = T.every((q) => q.to > t + 1e-9 && !(q.from > 0 && q.from <= t)) ? T : T.filter((q) => q.to > t + 1e-9).map((q) => (q.from > 0 && q.from <= t ? { ...q, from: 0 } : q));
            L.push([e, beds(m, N, b)]);
            t = e;
          }
          return L;
        })();
    let t = 0,
      sum = 0;
    for (const [e, R] of nights) {
      sum += (night(m, R, M) / DAY) * (weight(e, H) - weight(t, H));
      t = e;
    }
    if (T === T0) (OLD.get(T0) ?? OLD.set(T0, new Map()).get(T0)).set(b.join(), { set: new Set(T0), M, each, nights });
    /* 그런 데(own)가 바로 여기 있으면 밤마다 덜 들 것 같은 만큼 */ return { sum, each, eve: (own) => ((R) => night(m, R, M) - dream(m, R, M, own))(nights[0][1]) };
  };
  // 역한 것은 그만큼 못 견딜 것이고 끌리는 것은 그 반대다. 분마다. 겪어 본 것이든 처음 보는 것이든 같다. w 끌리거나 역한 만큼 -1 ~ 1
  const savor = (m, w) => (w < 0 ? 1 : -1) * press(100 * Math.abs(w), will(m));
  // 그것을 하나(1kg) 삼키면 그 맛과 냄새가 마음에 남아 있는 동안 드는 것. 한 번 맛볼 때도, 그것으로 살 셈을 할 때도 같다
  const relish = (m, t) => (t ? savor(m, taste(m, t.s)) * LATE * 60 : 0);
  // 몸 m 하나가 드는 것을 세는 자. 한 번 고르는 동안 한 번만 만든다. 나에게도, 떠올린 남의 몸에도 같다
  const tally = (m) => once(m, 'tally', () => {
    const { G, p, T, sk, r0, F, ALL_G, cap, S, R0, AS, here, lasting, at, guess, now: still0 } = view(m),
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
              return Math.max(0, living(m, world(m, things(m).flatMap((s) => (s !== t.s ? [s] : minus(s, n))))).sum - Z.sum) / n;
            }),
      /* 느낌이 그만큼인 채로 하루를 견디는 것. 한 일이 나아지게 했는지를 이것으로 안다 */ whole = (g, k) => bear(m, g, k, 0, DAY),
      /* 그 길로 삼키는 것의 이름 */ keyOf = (o) => (o.odd ? { try: o.odd } : o.self ? { self: 1 } : o.t?.s.hand !== undefined ? { hand: o.t.s.hand } : { at: spot((o.t ?? o.make.b).p) });
    /* 덮으려고 걷어 오면 거기서 잃는 것: 담겨 있던 것은 쏟아지고, 거기 있어 쓰이던 것은 딴 데로 간다 */ const lifted = (o) => once(m, 'lifted ' + JSON.stringify([o.wrap.p, spot(o.p), o.wrap.kin]), () => Math.max(0, living(m, world(m, moved(m, o.wrap.s, { p: o.p }, 0).filter((s) => !(s.in && gap(s.p, o.wrap.p) < 0.05)))).sum - Z.sum));
    /* 지닌 것을 가지고 거기 가면 거기 있는 것과 지닌 것이 서로 어떻게 되나(불붙은 것을 든 채 눕는 잠자리) */ const drag = (o) => {
      /* 지닌 것마다 그것과 서로 달라지게 하는 놓인 것들. 어디로 가든 같다 */ const B = once(m, 'mixes', () => borne(m).map((c) => ({ c, L: T.filter((t) => t.from === 0 && !t.s.in && t.s.hand === undefined && (N.pair(m, t.kin, c.kin).some((r) => r.then) || N.pair(m, c.kin, t.kin).some((r) => r.then))) })))
        .filter(({ L }) => L.some((t) => gap(t.p, o.p) < wide(t.s) + REACH))
        .map(({ c }) => c);
      if (!B.length) return 0;
      return once(m, 'drag ' + JSON.stringify(spot(o.p)), () => Math.max(0, living(m, world(m, [...things(m).filter((s) => s.hand === undefined), ...B.map((c) => ({ ...c, hand: undefined, in: undefined, p: [o.p[0], o.p[1] + (o.bed ? size(o.bed.s).top : 0), o.p[2]], ...(o.bed ? { on: o.bed.s } : {}) }))])).sum - Z.sum));
    };
    let REST;
    /* 삼키거나 제 몸으로 하는 것 모두 */ const O = mouths(m, T, p, 1)
        .filter((o) => (o.self || m.self.belly < STUFFED) && o.from < o.to)
        .map((o) => ({ o, /* 하나 삼킬 때마다 축나는 것과 그 맛. 정말 따져 볼 때 센다 */ get use() { return o.self ? 0 : price(o.make?.a ?? o.t) + relish(m, o.t); } })),
      all = weight(ALL, ahead(m)),
      /* 하나를 더 따지는 데 드는 것을 앞날의 분으로 나눈 것 */ least = (THINK * strain(m)) / all,
      /* 같은 것끼리는 가장 가까운 것 */ nearest = (L, key) => { const N = new Map(); for (const q of L) ((k) => (!N.has(k) || q.o.min < N.get(k).o.min) && N.set(k, q))(key(q.o)); return [...N.values()]; },
      eaten = once(m, 'eaten', () => nearest(O.filter(({ o }) => !o.odd && o.from <= 0), (o) => o.self ?? o.kin + (o.make ? ' make' : ''))),
      stays = once(m, 'stays', () => nearest(S.filter(({ o }) => !o.odd), (o) => o.pose + ' ' + o.own)),
      /* 한 번에 삼킬 수 있는 가장 많은 만큼 */ most = (o) => (o.self ? 1 : Math.min(o.make ? 1 : piece(o.t), flows(o.t?.s ?? o.make.a.s) ? GULP : BITES)),
      /* 느낌 g 를 푸는 길들. 싼 것부터 { K 한 번 나서는 데 드는 것, k 하나 푸는 데 축나고 드는 것, s 한 분에 풀리는 만큼, lag 풀리기 시작하기까지, c 분마다 드는 것, at 이만큼이면 갈 때, none 아는 길이 없다 }. 풀고 있는 동안은 딴 일을 못 하므로 드는 것은 매이지 않은 분마다로 센다: 느리게 푸는 길일수록 비싸다. 모든 면에서 못한 길은 뺀다 */ roads = (g) =>
        once(m, 'roads ' + g, () => {
          const r = r0(g),
            u = usual(m),
            by = (K, k, s, lag, x) => ((n) => ((q) => ({ K, k, s, lag, c: q.c * n + k * Math.max(0, r), at: q.at, ...x }))(tour(K / n, [], r, will(m))))(1 + Math.max(0, r) / s),
            /* 함께 오는 해는 한 번에 삼킬 만큼에서 하나 푸는 데 드는 몫으로. 줄곧 앓는 것보다 더 잃지는 않는다 */ harm = (o, K) => ((at) => toll(m, o.e, o.self ? 1 : Math.min(most(o), Math.max(SHARE[0] * most(o), at / -o.e[g]))).reduce((s, [b, room]) => s + Math.min(b / at, r > 0 ? room / r : Infinity), 0))(tour(K, [], Math.max(1e-6, r), will(m)).at);
          const none = by(u * search(m, g), 0, 100 / HAND, search(m, g), { none: 1 }),
            found = [],
            eat = ({ o }, use, bad) => ((K) => by(K, (use + u * o.sec) / -o.e[g] + bad(K), -o.e[g] / Math.max(HAND, o.sec), o.min - o.sec))(u * (o.min - o.sec)),
            sit = ({ o }, e) => (e < 0 ? by(u * Math.max(HAND, o.min), 0, -e, o.min) : null),
            /* 떠올릴 때는 축나는 것과 해를 안 치고, 있을 데는 떠올리게 한 것 하나만 친다 */ L = [...eaten.filter(({ o }) => o.e[g] < 0).map((q) => ({ q, c: eat(q, 0, () => 0) })), ...stays.map((q) => ({ s: q, c: sit(q, guess(q.o.pose, q.o.own)[ALL_G.indexOf(g)]) }))].filter((q) => q.c);
          muse(L.map((q) => none.c - q.c.c), (i) => {
            const { q, s } = L[i],
              c = q ? eat(q, q.use, (K) => harm(q.o, K)) : sit(s, s.e[g]);
            if (!c) return 0;
            found.push(c);
            return none.c - c.c;
          }, { least });
          return [...found, none]
            .sort((a, b) => a.c - b.c)
            .filter((a, i, L) => !L.slice(0, i).some((b) => b.K <= a.K && b.k <= a.k && b.s >= a.s && b.lag <= a.lag));
        }),
      rule = (g) => roads(g)[0],
      /* 느낌마다의 셈을 되풀이할 때 쓰는 것들. 차례는 ALL_G 다. 해(다침 · 앓음)는 느낌과 달리 끝이 없다 */ grit = will(m),
      EDGE = ALL_G.map((g) => brink(m, g)),
      HARM = ALL_G.map((g) => m.self.g[g] === undefined),
      G0 = Float64Array.from(ALL_G, (g) => G[g] ?? 0),
      [COLD, HOT] = ENDS.map((g) => ALL_G.indexOf(g)),
      pair2 = COLD >= 0 && HOT >= 0,
      DUE = ALL_G.map((g) => due(m)[g] ?? 0),
      endure = (i, x, r, t) => pile(x, r, t, grit) + (EDGE[i] ? EDGE[i] * brim(x, r, t, grit) : 0),
      /* 느낌 g 가 x 인데 아무것도 안 하고 두면 하루 동안 견디는 것. 저절로 풀리는 때가 오는 느낌도 있다 */ rests = () => (REST ??= lasting(p, 'stand', R0, SPAN / 60, DAY)),
      leave = (i, x) => {
        let s = 0;
        const L = rests();
        for (let k = 0; k < L.length; k++) {
          const r = L[k][0][i],
            t = L[k][1];
          s += endure(i, x, r, t);
          x = cap(x + r * t);
        }
        return s;
      },
      WAYS = [],
      /* 느낌 g 가 x 인 채로 남으면 0일 때보다 앞으로 더 드는 것. 그대로 두거나 아는 길로 푸는 것 가운데 가장 덜 드는 쪽: 갈 때가 되기 앞이면 갈 때가 가까워진 만큼, 지났으면 나서서 풀릴 때까지 */ owes = (i, x) => {
        if (!(x > 0)) return 0;
        if (HARM[i]) return ail(m, ALL_G[i], x);
        const W = (WAYS[i] ??= { r: r0(ALL_G[i]), zero: leave(i, 0), L: roads(ALL_G[i]).map(({ K, k, s, lag, at }) => ({ K, k, s, lag, at, due: NaN, from0: 0 })) }),
          { r, L } = W,
          /* 나서서 다 풀릴 때까지 견디는 것 */ out = (q, y) => {
            const z = cap(y + r * q.lag);
            return endure(i, y, r, q.lag) + endure(i, z, -q.s, z / q.s);
          };
        let least = leave(i, x) - W.zero;
        for (let j = 0; j < L.length; j++) {
          const q = L[j],
            to = q.at - x;
          if (to > 0 && q.due !== q.due) {
            q.due = q.K + out(q, q.at);
            q.from0 = endure(i, 0, r, q.at / r);
          }
          least = Math.min(least, q.k * x + (to > 0 ? (q.due * x) / q.at + endure(i, x, r, to / r) - (q.from0 * to) / q.at : q.K + out(q, x)));
        }
        return least;
      },
      owe = (g, x) => owes(ALL_G.indexOf(g), x),
      /* 한 눈금의 두 끝인 느낌은 한 몸에 함께 오지 않는다: 언 몸은 다 녹은 뒤에야 더워지고, 둘 다 온다고 여기면 큰 쪽만 온다 */ one = (y, e) => ((y[HOT] - y[COLD] || (e ? e[HOT] - e[COLD] : 0)) > 0 ? HOT : COLD),
      only = (y) => {
        if (pair2) y[one(y) === HOT ? COLD : HOT] = 0;
      },
      /* 느낌은 100에서 멎지만 해(다침 · 앓음)는 멎지 않는다. 더 다치면 낫는 데 더 걸린다 */ top = (i, v) => (HARM[i] ? Math.max(0, v) : cap(v)),
      /* 이름으로 적은 것도 수열로 */ rowed = (e) => (e instanceof Float64Array ? e : Float64Array.from(ALL_G, (g) => e[g] ?? 0)),
      named = (e) => Object.fromEntries(ALL_G.map((g, i) => [g, e[i]])),
      /* 밖에서 들여다볼 때는 이름으로 건넨다 */ shown = (f) => (...a) => f(...a).map(([e, n, ...x]) => [named(e), n, ...x.map(named)]),
      /* 지금의 몸. x 느낌마다 얼마, s 여태 견딘 것, t 지난 분, more 떠난 뒤에 마저 올 것들 */ START = { x: G0, s: new Float64Array(G0.length), t: 0, more: [] },
      /* 거기서 L 만큼 더 지내면 */ pass = (from, L) => {
        const x = from.x.slice(),
          s = from.s.slice();
        let T = from.t,
          mores = from.more;
        for (const [e0, t, more, now] of L) {
          const e = rowed(e0),
            on = pair2 ? one(x, e) : -1,
            wait = pair2 && e[on] < 0 ? Math.min(t, x[on] / -e[on]) : t;
          for (let i = 0; i < x.length; i++) {
            const r = e[i],
              n = pair2 && i !== on && (i === COLD || i === HOT) ? t - wait : t;
            s[i] += HARM[i] ? pile(x[i], r, n, grit) : endure(i, x[i], r, n);
            x[i] = top(i, top(i, x[i] + r * n) + (now?.[ALL_G[i]] ?? 0));
          }
          if (more) mores = [...mores, rowed(more)];
          only(x);
          T += t;
        }
        return { x, s, t: T, more: mores };
      },
      /* 그렇게 지낸 끝에 느낌마다 { x 끝에 얼마인가, s 드는 것 }: 그 동안 견디는 것과, 그 뒤에 남은 느낌 때문에 앞으로 드는 것. 떠난 뒤에 마저 올 것과 앞서 한 일이 아직 덜 한 것은 끝에 더한다 */ close = ({ x, s, t, more }, add) => {
        const left = still(t),
          S = s.slice(),
          rest = Float64Array.from(ALL_G, (g, i) => {
            let v = (add?.[g] ?? 0) + DUE[i] * left;
            for (const q of more) v += q[i];
            return top(i, x[i] + v);
          });
        only(rest);
        for (let i = 0; i < S.length; i++) S[i] += owes(i, rest[i]);
        return { x, s: S };
      },
      sum = ({ s }) => s.reduce((u, v) => u + v, 0),
      bears = (L, add) => (({ x, s }) => Object.fromEntries(ALL_G.map((g, i) => [g, { x: x[i], s: s[i] }])))(close(pass(START, L), add)),
      /* 그것을 다 더한 것. L [[느낌마다 분마다(ALL_G 차례), 몇 분, 떠난 뒤에 마저 올 만큼, 그 끝에 한꺼번에 달라지는 만큼], …], add 맨 끝에 한꺼번에 달라지는 만큼. 무엇을 하든 이것 하나로 견준다 */ cost = (L, add) => sum(close(pass(START, L), add)),
      /* 다 하면 한꺼번에 달라지는 만큼은 그 일의 끝에 온다 */ ends = (L, add) => L.map((q, i) => (i === L.length - 1 ? [q[0], q[1], q[2], add] : q)),
      /* 떠올릴 때 쓰는 싼 어림. 모두 1분에 덜 견디는 만큼이다. 돌아볼 때까지(HOUR) 견디는 것과, 그때 남은 느낌 때문에 앞으로 드는 것(owes)만 친다 */ HOUR = SPAN / 60,
      toll1 = (i, x, r) => (HARM[i] ? 0 : endure(i, x, r, HOUR)) + owes(i, top(i, x + r * HOUR)),
      BASE = ALL_G.map((_, i) => toll1(i, G0[i], still0[i])),
      /* 하나를 떠올려 따지는 동안 여기 이대로 견디는 것과, 그동안 나빠져서 앞으로 더 견딜 것. 다른 어림과 같은 자(1분에)다 */ linger = Math.max(0, cost(here(0, THINK)) - cost([])) / HOUR,
      /* 분마다 E 씩 달라지는 데 n 분 있다가 남은 동안 여기 이대로 있으면 */ ease = (E, n = HOUR) => {
        let s = 0;
        for (let i = 0; i < BASE.length; i++) s += BASE[i] - (n < HOUR ? (HARM[i] ? 0 : endure(i, G0[i], E[i], n)) + ((x) => (HARM[i] ? 0 : endure(i, x, still0[i], HOUR - n)) + owes(i, top(i, x + still0[i] * (HOUR - n))))(top(i, G0[i] + E[i] * n)) : toll1(i, G0[i], E[i]));
        return s / HOUR;
      },
      /* 거기서 풀릴 것이 다 풀리기까지(분). 돌아볼 때까지로 끊는다. 다 풀리면 떠날 것이라, 떠올릴 때도 그만큼만 있는 줄로 친다 */ eased = (E) => {
        let n = 0;
        for (let i = 0; i < F.length; i++) if (E[i] < 0 && G0[i] > 0) n = Math.max(n, G0[i] / -E[i]);
        return n > 0 ? Math.min(HOUR, n) : HOUR;
      },
      /* 한꺼번에 add 만큼 달라지면 */ sudden = (add) => {
        let s = 0;
        for (let i = 0; i < BASE.length; i++) {
          const d = add[ALL_G[i]];
          if (d) s += BASE[i] - toll1(i, top(i, G0[i] + d), still0[i]);
        }
        return s / HOUR;
      },
      /* 그것이 사는 데에 n 만큼 있으면 앞으로 내내 1분에 덜 드는 만큼 */ boon = (i, n) => once(m, 'boon ' + i + ' ' + Math.round(n * 10), () => {
        const e = eats(m, i) ?? {},
          food = F.reduce((s, g) => {
            const r = r0(g),
              c = Z.each[g]?.c;
            return e[g] < 0 && c > 0 ? s + (Math.max(0, c - tour((usual(m) * (e.sec ?? 0)) / 60, [], r, grit).c) * weight(Math.min(ALL, (n * -e[g]) / (r * X.who.crew(m))), ahead(m))) / all : s;
          }, 0),
          own = [...(laidOn(m, i, 'under') ? ['u ' + i] : []), ...gaps(m, i).map((g) => 'n ' + i + ' ' + g)];
        return food + Math.max(0, ...own.map((k) => Z.eve(k))) / DAY;
      }),
      /* 여기 이대로 t 분을 있은 뒤의 몸 */ waits = new Map(),
      waited = (t) => waits.get(t) ?? waits.set(t, pass(START, here(0, t))).get(t),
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
        if (!stills.has(T)) stills.set(T, close(pass(START, still)));
        const A = stills.get(T),
          B = close(pass(START, done)),
          moot = ALL_G.every((_, i) => Math.abs(A.x[i] - B.x[i]) < FEEL),
          raw = Object.fromEntries(ALL_G.map((g, i) => [g, A.s[i] - B.s[i]])),
          share = moot ? Object.fromEntries(ALL_G.map((g) => [g, 0])) : raw;
        return { raw: ALL_G.reduce((s, g) => s + raw[g], 0), u: ALL_G.reduce((s, g) => s + share[g], 0), g: F.reduce((a, g) => (share[g] > (share[a] ?? 0) ? g : a), null), share };
      },
      /* t 분 늦게 하면 더 드는 것: 그동안 여기 있다가 하는 것과, 지금 하고 나서 그만큼 있는 것의 차이. 둘은 같은 때에 끝나므로 남는 느낌까지 하나의 셈으로 견준다. L(at) at 분 뒤에 할 때 그 하는 동안 */ late = (L, add) => {
        let M;
        return (t) => (t > 0 ? ((M ??= pass(START, ends(L(0), add))), sum(close(pass(waited(t), ends(L(t), add)))) - sum(close(pass(M, here(M.t, t))))) : 0);
      },
      /* 그 값을 때로 나눈 것. 돌아볼 때까지는 다 같은 때다 */ pace = (u, t) => u / Math.max(t, SPAN / 60),
      /* 그것을 min 분 쥐고 있으면 드는 것. 쥔 것은 몸에 닿아 있다 */ hold = (i, min) => ((e) => (Object.keys(e).length ? -gain(here(0, min), Object.fromEntries(Object.entries(e).map(([g, x]) => [g, (x * min) / 60]))).u : 0))(beside(m, i, 0) ?? {}),
      /* 어떨지 모르는 것(key)을 dose 만큼 해 보는 값. 훨씬 낫거나 그대로거나 훨씬 나쁘거나로 어림한다(여섯에 하나, 넷, 하나). 나으면 앞으로 그 길로 산다. 나을 쪽은 창의력만큼, 나쁠 쪽은 겁만큼 무겁게 친다. K 그 길로 한 번 나서는 수고, w 타고나기를 끌리거나 역한 만큼, h 몇 시간에 걸쳐, use 하나마다 축나는 것, stock 해 보고도 남는 것: 알게 된 길로 사는 것도 그것이 있는 동안만이다 */ luck = (key, dose, K, w, h, use = 0, stock = Infinity) => {
        const known = belief(m, key),
          /* 한 번에 K 가 들고 하나에 a 씩 풀리는 길로 살 때 분마다 드는 것. 하나에 1도 안 풀리면 푸는 길이 아니다 */ way = (a, r) => (a >= 1 ? tour(K, [], r, will(m)).c + ((use + K) * r) / a : Infinity);
        const
          good = (1 + w) * 2 * m.nature.창의력,
          bad = (1 - w) * 2 * m.nature.겁;
        return ALL_G.reduce((u, g) => {
          const wide = WORST * dim(m, key, g),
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
    return { G, v, p, T, Z, spoil, price, sk, r0, whole, keyOf, drag, lifted, S, R0, AS, here: shown(here), lasting: shown(lasting), /* 견줄 때 쓰는 그대로 */ rows: { here, lasting }, at, F, ALL_G, cap, O, rule, owe, bears, cost, most, roads, gain, late, pace, hold, luck, ahead: ahead(m), guess, ease, eased, sudden, boon, all, HOUR, now: still0, linger };
  });
  return { will, savor, usual, bear, living, tally, role, num, strain };
};
