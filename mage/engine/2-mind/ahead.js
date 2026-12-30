// 앞날(docs/BIG.md 의 ㄷ). 지금 믿는 것들이 겪은 대로 흘러가면 몇 분 뒤에 무엇이 어디에 어떻게 있고, 내가 거기 그렇게 있으면 느낌이 얼마나 달라지나
// 분과 느낌까지만 센다. 그것이 얼마나 못 견딜 것인지는 price.js 다
import { DULL } from '../0-kernel/gist.js';
import { gap } from './memory.js';
import { darkAt } from '../0-kernel/day.js';
import { AWAY, LATE, GULP, BITES } from './recall.js';
import { once } from './once.js';
import { FEEL, WORST } from './credit.js';
import { REACH, SLACK } from './trust.js';
import { meets } from '../0-kernel/shape.js';
import { wafts } from '../0-kernel/nose.js';
import { exp } from '../0-kernel/num.js';
const /* 걷는 빠르기(m/분) */ PACE = 81;
const /* 길은 곧은 거리보다 이만큼 길다고 어림한다 */ BEND = 1.25;
export const /* 집거나 놓는 데 드는 분. 잠정 */ HAND = 0.2;
const /* 앞날을 이 때들(분)로 끊어 그린다 */ CUTS = [60, 180, 360];
export const ASIDE = 0.7;
export const LAY = 1.2;
export const /* 떼어 놓을 때 몸에서 이만큼 옆에(m). 앞의 것이 차 있으면 뒤의 것 */ SPARE = [0.5, 0.8];
export const /* 한 번 앓거나 다치면 하루에 이만큼 낫는 줄로 여긴다. 겪은 것이 있으면 그것으로 바뀐다. 잠정 */ MEND = 30;
const /* 둘레 여덟 쪽 [cos, sin]. 바로 앞부터 좌우로 */ D = 0.70710678;
export const ROUND = [[1, 0], [D, D], [D, -D], [0, 1], [0, -1], [-D, D], [-D, -D], [-1, 0]];
export const make = (C, X, R, B) => {
  const A = C.lore;
  const { bareLate, after, sky, akin, kept, kept2, keys, rowOf, pull, beside, clad, usual, gaps, reach, laidOn, soggy, steeped, belief, eats, bare, later, pool, flows, self, mean, lidded, onward, under, band } = R;
  const { all, things, wide, over, N, laid, shut, minus, borne, size, boxes, dim, watch, felt, between, off, lain } = B;
  const walk = (m, a, b) => (gap(a, b) * BEND) / (m.pace ?? PACE);
  /* 다시 자기까지 남은 분: 어두워질 때까지 */
  const left = (m) => {
    const h = (m.t % 86400) / 3600;
    let n = 0;
    while (n < 15 && darkAt((h + n) % 24) < 0.7) n++;
    return Math.max(45, n * 60);
  };
  /* 벌써 한 일이 앞으로 마저 할 만큼 { 느낌: 다 합쳐 }: 마음에 남은 것마다. 지금 다 온 것이 아니다. 남은 만큼 옅어지며 온다(still). 몸에 지닌 것은 늘 그만큼이라 여기서 빼고 rates 에 다 들어 있다 */
  const due = (m) =>
    once(m, 'due', () => {
      const on = new Set(borne(m).map((s) => (s.on ? 'c ' + A.same(s.kin) : 'n ' + A.same(s.kin) + ' 0'))),
        o = {};
      for (const key in m.trace) if (!on.has(key)) for (const [g, v] of Object.entries(after(m, key) ?? {})) o[g] = (o[g] ?? 0) + v * m.trace[key] * LATE;
      return o;
    });
  /* 마음에 남은 것이 t 분 뒤에 옅어지고 남은 몫. 배울 때 옅어지는 것과 같다 */
  const still = (t) => exp(-t / (LATE * 60)),
    /* a 부터 b 분까지 고르면 */ faint = (a, b) => (LATE * 60 * (still(a) - still(b))) / (b - a);
  /* 지금의 몸. 느끼는 그대로다. 삼키기 · 있기 · 앞날 셈이 모두 이것에서 시작한다 */
  const state = (m) =>
    once(m, 'state', () => all(m.self));
  /* 믿는 그대로의 표 */ const believed = (m) => once(m, 'world', () => world(m, things(m))),
    believedSet = (m) => once(m, 'worldset', () => new Set(believed(m)));
  // 있는 것들의 목록 S 에 앞날을 붙인 표 [{ s, kin, p, n, from 몇 분 뒤부터, to 몇 분 뒤까지, hid 덮였나, grown 딴것이 된 것인가 }]
  // S 는 믿는 것들이거나, 무엇을 옮겼다고 그려 본 것이다. since 는 그 자리에 있게 된 때라 앞날일 수도 있다. 대어 있는 것들이 서로를 어떻게 바꾸는지는 겪은 줄에서 읽는다
  // 믿는 그대로의 표는 한 번만 센다. 옮겨 본 목록이면, 바뀐 것에서 먼 것은 그 표의 줄을 그대로 쓴다
  const alike = (a, b) => a.s === b.s && a.kin === b.kin && a.n === b.n && a.from === b.from && a.to === b.to && a.till === b.till && a.hid === b.hid && a.lid === b.lid && a.grown === b.grown;
  const world = (m, S) => {
    const B = once(m, 'base', () => ({ set: new Set(things(m)), N: new Map(), E: new Map() })),
      here = new Set(S),
      odd = [...S.filter((s) => !B.set.has(s)), ...[...B.set].filter((s) => !here.has(s))],
      fresh = odd.filter((s) => here.has(s)),
      mixes = (s) => !s.in && s.hand === undefined,
      near = (s, q) => q !== s && mixes(q) && gap(s.p, q.p) < wide(s) + wide(q) + REACH,
      /* 닿을 만한 데 있는 것들 */ round = (s) => {
        const N = B.N.get(s) ?? [...B.set].filter((q) => near(s, q));
        if (B.set.has(s)) B.N.set(s, N);
        return odd.length ? [...N.filter((q) => here.has(q)), ...fresh.filter((q) => near(s, q))] : N;
      },
      age = (s) => (m.t - s.since) / 60,
      lids = new Map(),
      /* 덮어 두면 오래가더라는 것으로 덮였나. 적어도 그만큼 간 것을 봤으므로 그 갑절쯤 갈 줄로 여긴다 */ lid = (f) => {
        if (lids.has(f)) return lids.get(f);
        let u = null;
        if (mixes(f))
          for (const q of round(f)) {
            const r = A.pair(f.kin, q.kin).find((o) => o.back);
            if (r && over(q, f)) u = { s: q, keep: r.back.at / 30 };
          }
        lids.set(f, u);
        return u;
      },
      /* 이대로 두면 몇 분 뒤에 그 보람이 없어지나 */ till = (s) => {
        /* 흐르는 물가는 마르지 않고, 새지 않더라는 것에 담긴 것은 그대로 있다 */ if (s.shore || s.in) return Infinity;
        const u = lid(s),
          own = Math.max(0, A.ends(s.kin, sky(m, s.p)[0][0]) - (m.t - s.was) / 60);
        return u && own + age(u.s) >= 0 ? Math.max(0, u.keep - age(u.s)) : own;
      },
      rows = (s) => {
        const L = [];
        let turn = Infinity,
          rest = 0;
        if (mixes(s))
          for (const b of round(s)) {
            /* 덮여서 안 보이는 것(back)은 딴것이 된 것이 아니다 */ const r = N.pair(m, s.kin, b.kin).find((o) => o.then && !o.back && laid(m, s, b, o));
            if (!r || lid(b) || !(till(b) > 0)) continue;
            /* 벌써 됐어야 하는데 본 때까지 그대로였으면 여기서는 안 되는 것이다 */ if (N.slow(r) < s.t - Math.max(s.since, b.since)) {
              if (!odd.length) once(m, 'duds', () => []).push({ r, s });
              continue;
            }
            for (const [at, j] of r.then) {
              /* 본 때까지 아직이었으면 벌써 됐을 리 없다. 늦는 것이므로 가장 늦은 때까지 본다 */ const from = Math.max(0, (at < s.t - Math.max(s.since, b.since) ? N.slow(r) : at) / 60 - Math.min(age(s), age(b)));
              if (from >= till(b)) break;
              if (j === A.base(s.kin)) continue;
              /* 겪어 본 것과 닮은 만큼만 그렇게 될 줄로 여긴다 */ const k = akin(m, s.kin) * akin(m, b.kin) * N.sure(m, r);
              if (from < turn) {
                L.push({ s, kin: j, p: s.p, n: (s.all ?? s.n) * k, from, to: from + A.ends(j), grown: 1 });
                rest = (s.all ?? s.n) * (1 - k);
              }
              turn = Math.min(turn, from);
            }
          }
        const to = Math.min(till(s), turn),
          from = Math.max(0, -age(s)),
          u = lid(s);
        if (to > from) L.push({ s, kin: s.kin, p: s.p, n: s.shore ? Infinity : (s.all ?? s.n), from, to, till: till(s), ...(u ? { hid: 1, lid: u.s } : {}) });
        if (rest > 0.01 * (s.all ?? s.n) && till(s) > to) L.push({ s, kin: s.kin, p: s.p, n: rest, from: Math.max(from, to), to: till(s), ...(u ? { hid: 1, lid: u.s } : {}) });
        return L;
      };
    /* 달라진 것이 그것에 닿을 만한 데 있고 서로 무엇을 하는 줄로 아는 사이면 다시 센다. 그것을 달라지게 하던 것이 덮이거나 드러날 때도 그렇다 */ const stirs = (s, back) => odd.some((c) => near(s, c) && ((L) => (back ? L.some((r) => r.back) : L.length))(N.pair(m, s.kin, c.kin))),
      lidded1 = new Map(),
      opens = (b) => lidded1.get(b) ?? lidded1.set(b, stirs(b, 1)).get(b);
    return S.flatMap((s) => {
      if (!B.set.has(s)) return rows(s);
      if (!B.E.has(s)) B.E.set(s, odd.length ? null : rows(s));
      const E = B.E.get(s);
      if (!E) return rows(s);
      if (!odd.length || !mixes(s) || !odd.some((c) => gap(s.p, c.p) < wide(s) + wide(c) + 2 * REACH)) return E;
      const calm = !stirs(s) && !B.N.get(s)?.some((b) => N.pair(m, s.kin, b.kin).length && opens(b));
      return calm ? E : ((L) => (E.length === L.length && L.every((q, i) => alike(q, E[i])) ? E : L))(rows(s));
    });
  };
  // 표 하나를 쓰임마다 갈라 둔 것: 닮은 것마다 · 곁에 있으면 달라지는 것 · 깔고 눕는 것 · 덮는 것 · 삼키는 것
  const SORT = new WeakMap(),
    /* 줄마다 어디에 드나. 앎이 그대로면 그대로다 */ SORTS = new WeakMap();
  const sorts = (m, t) => {
    let c = SORTS.get(t);
    if (c && c.v === m.kv) return c;
    const near = kept(m, t.kin, () => ({ far: reach(m, t.kin), good: gaps(m, t.kin).some((g) => Object.values(beside(m, t.kin, g) ?? {}).some((v) => v < 0)) }), 'reach'),
      out = !t.s.in,
      heat = near.far >= 0 && out && t.s.hand === undefined;
    c = { v: m.kv, h: heat ? { t, far: near.far } : null, good: heat && near.good, bed: !!(out && t.s.hand === undefined && laidOn(m, t.kin, 'under')), wrap: !!(out && laidOn(m, t.kin, 'over')), food: !!eats(m, t.kin) };
    SORTS.set(t, c);
    return c;
  };
  const group = (T, of) => {
    const G = new Map();
    for (const t of T) {
      const k = of(t),
        L = G.get(k);
      if (L) L.push(t);
      else G.set(k, [t]);
    }
    return G;
  };
  const sorted = (m, T) => {
    if (SORT.has(T)) return SORT.get(T);
    let kin, base;
    const I = {
      get kin() { return (kin ??= group(T, (t) => t.kin)); },
      get base() { return (base ??= group(T, (t) => A.base(t.kin))); },
      heat: [],
      /* 곁에 있어서 나은 것이 하나라도 있는 것. 그 곁으로 갈 까닭이 되는 것은 이것뿐이다 */ good: [],
      bed: [],
      wrap: [],
      food: [],
    };
    for (const t of T) {
      const c = sorts(m, t);
      if (c.h) I.heat.push(c.h);
      if (c.good) I.good.push(t);
      if (c.bed) I.bed.push(t);
      if (c.wrap) I.wrap.push(t);
      if (c.food) I.food.push(t);
    }
    /* 곁의 것마다 [x, z, 이보다 멀면 안 미치는 거리의 제곱] */ I.spread = new Float64Array(I.heat.length * 3);
    I.heat.forEach(({ t, far }, k) => I.spread.set([t.p[0], t.p[2], (far + wide(t.s) + 1.001) * (far + wide(t.s) + 1.001)], 3 * k));
    SORT.set(T, I);
    return I;
  };
  // 옮겼다고 그려 본 목록. was 를 빼고(여럿이면 하나만) 그것을 min 분 뒤부터 거기 둔다
  /* 표의 줄 t 에서 한 번에 손이 가는 하나의 양. 뭉친 것도 손은 하나에만 간다 */ const piece = (t) => (t.s.all === undefined ? t.n : Math.min(t.s.n, t.n));
  const moved = (m, was, now, min, n) => [...things(m).flatMap((s) => (s !== was ? [s] : n !== undefined || s.all !== undefined ? minus(s, n ?? s.n) : [])), { ...was, all: undefined, hand: undefined, ...now, since: m.t + min * 60, t: m.t, was: was.was ?? m.t, ...(n !== undefined ? { n } : {}) }];
  // 거기 가서(min 분) 손이나 몸으로 하는 데 드는 분. 거기서 안 됐던 것이면 몇 번쯤 해야 될 것 같은 만큼 더 든다
  const hard = (m, what, t, min) => (min + HAND) * (t.s.hand === undefined ? X.odds(m, what, t.p, t.s.like) : 1);
  // 이런 것(j)이 되게 하는 가장 싼 길. from 에서 나설 때 { r 그 줄, a 댈 것, b 거기 있는 것, min 손 가는 분, wait 되기까지의 분 }
  const GROWN = new WeakMap(),
    NONE = [],
    /* r 처럼 대면 이 둘(i 에 k)에서 맨 먼저 무엇이 되나. 같은 만큼 대어 겪은 줄이 여럿이면 앞날을 그릴 때(world) 앞의 줄이 이기고, 그 줄에서도 맨 처음 되는 것까지만 내다본다. 무엇과 무엇인지만 보므로 같은 것끼리는 하나만 물으면 된다. 줄(m.lines)이 바뀌면 다시 센다 */ TURNS = new WeakMap(),
    turns = (m, r, i, k) => {
      const at = (M, q) => M.get(q) ?? M.set(q, new Map()).get(q),
        K = at(at(TURNS.get(m.lines) ?? TURNS.set(m.lines, new Map()).get(m.lines), r), i);
      if (!K.has(k)) K.set(k, N.pair(m, i, k).find((o) => o.then && !o.back && (r.put.over ? o.put.over : !o.put.over && r.put.gap <= o.put.gap + SLACK))?.then.find(([, q]) => q !== A.base(i))?.[1]);
      return K.get(k);
    },
    /* 딴것이 되어 가는 것들 */ grown = (T) => GROWN.get(T) ?? GROWN.set(T, new Set(T.flatMap((q) => (q.grown ? [q.s] : [])))).get(T);
  // 댈 것과 거기 있는 것이 그대로면 되게 하는 길도 그대로다. 표에서 딴것이 달라졌으면 앞에 센 답을 쓴다
  const makes = (m, T, j, from) => {
    const I = sorted(m, T).base,
      G = grown(T),
      M = once(m, 'makes ' + from.join(), () => new Map()),
      was = M.get(j) ?? M.set(j, { K: [...new Set(N.made(m, j).flatMap((r) => (r.b === undefined || !(r.put.gap <= 0.5) || !A.grips(r.a) ? [] : [r.a, r.b])))], L: [] }).get(j),
      now = was.K.map((k) => I.get(k) ?? NONE),
      same = (o) => o.now.every((Q, n) => Q === now[n] || (Q.length === now[n].length && Q.every((t, i) => t === now[n][i] && (o.G === G || o.G.has(t.s) === G.has(t.s))))),
      o = was.L.find(same);
    if (o) return o.w;
    const w = making(m, T, j, from);
    was.L.push({ now, G, w });
    return w;
  };
  const making = (m, T, j, from) => {
    const L = [],
      I = sorted(m, T).base,
      far = new Map(),
      /* 가서 집기까지 */ get = (a) => far.get(a) ?? far.set(a, hard(m, 'grip', a, walk(m, from, a.p))).get(a);
    for (const r of N.made(m, j)) {
      if (r.b === undefined || !(r.put.gap <= 0.5) || !A.grips(r.a)) continue;
      const sure = N.sure(m, r);
      for (const b of I.get(r.b) ?? [])
        if (b.from === 0 && b.s.hand === undefined)
          for (const a of I.get(r.a) ?? []) {
            /* 둘 다 멀어 뭉친 것이면 짝을 맞춰 보지 않는다. 거기 가서 따진다 */ if (a.s.by && b.s.by) continue;
            if (a.s === b.s || a.s.in || a.from > 0 || a.n < 0.95 || (!b.s.shore && turns(m, r, a.kin, b.kin) !== j)) continue;
            const min = get(a) + walk(m, a.p, b.p) + (a.s.hand === undefined && from === m.self.p && m.self.hands.length ? 2 : 1) * HAND + (b.lid ? 2 * HAND : 0);
            /* 닮은 만큼만 될 것 같으니, 그만큼 여러 번 해야 될 것 같다 */ const most = min / (akin(m, a.kin) * akin(m, b.kin) * sure);
            /* 댈 것이 되기 앞에 없어질 것이면 안 된다 */ if (most + r.at / 60 < b.till) L.push({ r, a, b, min: most });
          }
    }
    /* 싼 것부터 보아 되는 것 하나를 만나면 그친다 */ L.sort((x, y) => x.min - y.min);
    for (const { r, a, b, min } of L) {
      if (a.s.hand === undefined && (shut(m, a.p) || grown(T).has(a.s) || /* 벌써 대어 있는데 안 된 것이거나, 딴것이 되어 가는 것이다 */ laid(m, a.s, b.s, r))) continue;
      const w = { r, a, b, min, wait: r.at / 60, lid: b.lid ?? null };
      /* 그렇게 놓았다고 그려 본 앞날에서도 그것이 되어야 한다. 되는 줄로 치는 데와 앞날을 그리는 데가 다르면 놓았다 집었다 한다 */ if (once(m, 'comes ' + JSON.stringify([a.s.id, a.s.i, a.s.hand, b.s.id, b.s.i, b.p, r.a, r.b, r.put, j]), () => (world(m, tried(m, w, 0)).some((q) => q.grown && A.base(q.kin) === j && gap(q.p, b.p) < wide(a.s) + wide(b.s) + REACH) ? 1 : 0))) return w;
    }
    return null;
  };
  const /* 있기 시작하고 얼마 안에 다 달라지고 멎는 것 [[몇째 느낌, 모두 얼마, 몇 분], …] */ SOON = new WeakMap(),
    LAG = new WeakMap(),
    /* 분마다 달라지는 만큼을 수열로 한 것. 앞자리는 ALL_G 의 차례다 */ ROW = new WeakMap();
  /* 표의 줄 하나가 p 에 있는 몸에 미치면 그 사이의 틈(m). 안 미치면 -1 */
  const touch = ({ t, far }, p) => {
    if (t.hid || t.from !== 0 || gap(t.p, p) > far + wide(t.s) + 1) return -1;
    const d = off(t.s, p);
    return d < far ? d : -1;
  };
  const add = (m, E, o, w = 1) => {
    if (!o) return;
    const r = rowOf(m, o);
    for (let j = 0; j < E.length; j++) E[j] += r[j] * w;
  };
  /* 새로 가 있을 데서 e 를 w 만큼: 겪은 동안(til 분)에 다 달라지고 멎는다 */
  const onset = (m, soon, e, w, til) => {
    for (const [j, v] of rowOf(m, e).entries()) if (v) soon.push([j, v * w, Math.max(1, til?.[keys(m).K[j]] ?? 60)]);
  };
  /* 물 i 속에 그 자세로 d 깊이로 들어가 있으면 한 시간에 */
  const soak = (m, E, i, pose, d, Q, soon) => {
    for (const [key, w] of steeped(i, pose, d)) {
      const til = A.sinks(i, pose, +key.split(' ')[3]),
        /* 겪은 빠르기는 멎을 때까지의 것이다. 한 시간에 그 동안만큼만 달라진다 */ e = kept2(m, 'in', key, () => Object.fromEntries(Object.entries(later(m, key, belief(m, key) ?? {})).map(([g, v]) => [g, (v * (til[g] ?? 60)) / 60])), 'lies');
      if (soon) onset(m, soon, e, w, til);
      else add(m, E, e, w);
      const l = Q && after(m, key);
      if (l) for (const [j, v] of rowOf(m, l).entries()) Q[j] += v * LATE * w;
    }
  };
  /* 누운 몸에 K(덮는 것과 거기 담긴 것)를 덮으면 한 시간에 더 달라지는 것을 E 에 보탠다 */
  const atop = (m, E, K) => {
    for (const i of K) if (reach(m, i) > 0) pull(m, i, 0, E, 1);
    add(m, E, kept2(m, 'overat', K[0], () => later(m, 'o ' + A.same(K[0]), laidOn(m, K[0], 'over') ?? {}), 'lies'));
  };
  /* 그 데를 떠올리게 하는 것이 저 혼자 한 시간에 하는 것(수열). own 은 u · o 깔고 덮을 것, n 곁에 있을 것과 그 틈, c 입을 것, lid 덮인 데. 곁의 딴것들은 가서 따져 볼 때 센다 */
  const hint = (m, own) => kept2(m, 'hint', own, () => {
    const E = new Float64Array(keys(m).K.length);
    for (const [k, a, g, d] of own.split(',').map((q) => q.split(' ')))
      if (d !== undefined) soak(m, E, +a, g, +d);
      else if (k === 'n') pull(m, +a, +g, E, 1);
      /* 깔거나 덮은 것은 몸에 닿아 있기도 하다. 그것이 닿은 몸에 하는 것도 그것의 덕이다 */ else if ((k === 'u' || k === 'o') && (pull(m, +a, 0, E, 1), 1)) add(m, E, later(m, k + ' ' + A.same(+a), laidOn(m, +a, k === 'u' ? 'under' : 'over') ?? {}));
      else if (k === 'c') add(m, E, clad(m, +a));
    return E;
  }, 'lies');
  // 거기 그 자세로 있으면 느낌마다 분마다 얼마나 달라지나. raw 면 한 시간에 얼마인지 수열 그대로(위에 덮는 것을 마저 보탤 것이다)
  const rates = (m, T, p, pose, sk, { bed, wrap, extra, free, shed, don, raw, dry } = {}) => {
    const E = rowOf(m, bare(m, pose, sk)).slice(),
      lids = pose === 'lie' && wrap ? [wrap].flat() : [],
      sunk = bed ? null : pool(m, p),
      /* 그 가운데 나중에 오는 몫. 있기 시작한 뒤로 차차 온다(lasting) */ Q = raw ? null : rowOf(m, bareLate(m, pose, sk)).slice(),
      by = (i, d, mine, far = reach(m, i)) => {
        if (!(d < far)) return;
        const l = pull(m, i, d, E, 1);
        if (!mine && Q && l) for (let j = 0; j < Q.length; j++) Q[j] += l[j];
      },
      on = (i, how) => {
        add(m, E, kept2(m, how + 'at', i, () => later(m, how[0] + ' ' + A.same(i), laidOn(m, i, how) ?? {}), 'lies'));
        const l = Q && kept2(m, how, i, () => after(m, how[0] + ' ' + A.same(i)), 'slow');
        if (l) for (const [j, v] of rowOf(m, l).entries()) Q[j] += v * LATE;
      };
    const { heat, spread } = sorted(m, T);
    for (let k = 0, j = 0; k < heat.length; k++, j += 3) {
      /* 멀어서 안 미치는 것은 자리로 바로 거른다 */ const x = spread[j] - p[0],
        z = spread[j + 1] - p[2];
      if (x * x + z * z > spread[j + 2]) continue;
      const h = heat[k],
        /* 들어가 있는 물은 곁의 것이 아니다 */ d = h.t.s.shore && sunk !== null ? -1 : touch(h, p);
      if (d >= 0 && !lids.some((w) => w === h.t || w === h.t.s)) by(h.t.kin, d, 0, h.far);
    }
    /* 지닌 것은 함께 간다. 놓고 있을 데를 그려 볼 때(free)는 그것이 지금 선 데에 떨어져 있고, 떼어 놓은 것(shed)은 곁에 있다 */ for (const s of borne(m)) {
      const off1 = shed?.includes(s);
      if (off1) by(s.kin, off({ ...s, p: [p[0] + SPARE[0], p[1], p[2]] }, p));
      else if (s.on) add(m, E, clad(m, s.kin));
      else by(s.kin, free ? off(s, p) : 0, !free);
    }
    if (don) add(m, E, clad(m, don.kin));
    for (const i of usual) add(m, E, kept2(m, 'unclad', i, () => Object.fromEntries(Object.entries(clad(m, i) ?? {}).map(([g, x]) => [g, -x])), 'lies'));
    if (extra) by(extra.kin, off(extra.s, p));
    /* 젖은 몸은 젖은 만큼 더 식고 닿은 땅의 것이 묻는다. 무엇을 깔았으면 땅에 안 닿아 선 것과 같다. 물속의 줄에는 젖은 것이 벌써 들어 있다 */ const base = bed ? 'stand' : pose,
      wet = sunk !== null || dry ? 0 : (m.self.wet ?? 0),
      /* 새로 가 있을 데면 겪은 동안에 다 달라지고 멎는다(흙은 닿자마자 묻고 때는 두 분에 다 진다). 벌써 그러고 있으면 남은 만큼을 모르니 고르게 친다 */ soon = p !== m.self.p || pose !== m.self.pose ? [] : null;
    /* 물속이면 그 자세로 그 깊이에 들어가 있는 것이다 */ if (sunk !== null) soak(m, E, sunk, pose, C.land.deep(m, p[0], p[2]), Q, soon);
    if (wet && !soon) add(m, E, soggy(m, base), wet);
    else if (wet) onset(m, soon, soggy(m, base), wet, A.damp(base)?.til);
    if (pose === 'lie') {
      if (bed) on(bed.kin, 'under');
      /* 덮은 것은 몸에 닿아 있다. 있던 데에는 없다. 담긴 채 가져다 덮으면 담긴 것도 닿는다 */ for (const w of lids) {
        for (const q of w.s ? [w, ...T.filter((c) => c.s.in && c.from === 0 && gap(c.p, w.p) < 0.05)] : [w]) by(q.kin, 0);
        on(w.kin, 'over');
      }
    }
    if (raw) return E;
    const { K } = keys(m),
      e = {};
    let some = 0;
    for (let j = 0; j < E.length; j++) {
      E[j] /= 60;
      Q[j] /= 60;
      if (E[j] !== 0) e[K[j]] = E[j];
      if (Q[j] !== 0) some = 1;
    }
    ROW.set(e, E);
    LAG.set(e, some ? Q : null);
    if (soon?.length) SOON.set(e, soon);
    return e;
  };
  // 그 데에 있으면 코에 오는 것이 타고나기를 얼마나 끌리거나 역한가(-1 ~ 1). 진한 것일수록 멀리 온다. 눈앞에서 난 것도, 전에 맡아 둔 것도 같다
  const scent = (m, T, q) => cut(once(m, 'smells', () => T.filter((t) => t.from === 0 && t.s.hand === undefined && t.s.look?.smell)).reduce((a, t) => a + Object.entries(t.s.look.smell).reduce((b, [w, v]) => b + ((m.lure[w] ?? 0) / 100) * v * Math.max(0, 1 - gap(t.p, q) / wafts(v)), 0), 0) * 2 * m.nature.끌림),
    /* 입에 넣으면 */ taste = (m, s) => cut(Object.entries(s?.look?.smell ?? {}).reduce((a, [w, v]) => a + ((m.lure[w] ?? 0) / 100) * v, 0) * 2 * m.nature.끌림),
    cut = (x) => Math.round(100 * Math.max(-1, Math.min(1, x))) / 100;
  // 그 위에 딴것이 얹혀 있나. 얹혔으면 거기 누워도 그것 위에 눕는 것이다
  const LOOSE = new WeakMap(),
    TOPS = new WeakMap();
  // 견줄 표(처음 것)에서 센 답. 얹혔던 것이 그대로 있고 새로 놓인 것이 거기 안 얹히면 그대로다
  const TOPPED = new WeakMap(),
    FRESH = new WeakMap(),
    /* 표 T 가 T0 와 다른 줄들 { all T 의 줄들, more 새로 든 줄, gone 없어진 줄 } */ differs = (T, T0, set) => ((D) => (D?.T0 === T0 ? D : FRESH.set(T, ((all) => ({ T0, all, more: T.filter((q) => !set.has(q)), gone: T0.filter((q) => !all.has(q)) }))(new Set(T))).get(T)))(FRESH.get(T)),
    change = (m, T) => differs(T, believed(m), believedSet(m)),
    covers = (q, t) => {
      const s = t.s,
        K = TOPS.get(s) ?? TOPS.set(s, new Map()).get(s);
      if (q.s.in || q.s.hand !== undefined || q.from !== 0 || flows(q.s) || q === t || !(q.p[1] > t.p[1] + size(s).top * 0.5) || !(gap(q.p, t.p) < wide(s))) return false;
      if (!K.has(q.s)) K.set(q.s, boxes(q.s).some((x) => boxes(s).some((y) => meets(x, y))));
      return K.get(q.s);
    };
  const topped = (T, t, T0) => {
    if (!T0 || T0 === T) return laden(T, t);
    const O = TOPPED.get(T0) ?? TOPPED.set(T0, { set: new Set(T0), top: new Map() }).get(T0),
      D = differs(T, T0, O.set);
    if (!O.set.has(t)) return laden(T, t);
    if (!O.top.has(t)) O.top.set(t, laden(T0, t));
    const q = O.top.get(t);
    return (q && !D.all.has(q)) || D.more.some((x) => covers(x, t)) ? laden(T, t) : q;
  };
  const laden = (T, t) => {
    /* 옆으로 그 너비 안에 있는 것만 본다. x 차례로 늘어놓아 바로 골라낸다 */ let L = LOOSE.get(T);
    if (!L) LOOSE.set(T, (L = T.map((q, i) => ({ q, i, x: q.p[0] })).filter(({ q }) => !q.s.in && q.s.hand === undefined && q.from === 0 && !flows(q.s)).sort((a, b) => a.x - b.x)));
    const s = t.s,
      w = wide(s),
      y = t.p[1] + size(s).top * 0.5,
      K = TOPS.get(s) ?? TOPS.set(s, new Map()).get(s);
    let a = 0,
      b = L.length,
      best;
    while (a < b) {
      const c = (a + b) >> 1;
      if (L[c].x <= t.p[0] - w) a = c + 1;
      else b = c;
    }
    for (; a < L.length && L[a].x < t.p[0] + w; a++) {
      const { q, i } = L[a];
      if ((best && best.i < i) || q === t || !(q.p[1] > y) || !(gap(q.p, t.p) < w)) continue;
      if (!K.has(q.s)) K.set(q.s, boxes(q.s).some((x) => boxes(s).some((y) => meets(x, y))));
      if (K.get(q.s)) best = L[a];
    }
    return best?.q;
  };
  // 잠자리나 앉을 데가 될 만한 데들. 묶음마다 [{ p, x 어떻게(bed 깔 것 · extra 먼저 만들 것 · make · wait), min 거기까지의 손과 걸음 }, …]. 자세는 아직 안 정한 것이다
  // 놓여 있는 것 하나에서 나오는 데는 그것이 그대로면 그대로라, 표가 달라져도 한 번 센 묶음을 쓴다
  const SITE = new WeakMap();
  // 놓여 있는 것 t 하나에서 나오는 데들. 거기 눕기(bed)도 되면 그것이 맨 앞이다
  const site = (m, t, from, bed) => {
    const K = SITE.get(t) ?? SITE.set(t, new Map()).get(t),
      F = K.get(from) ?? K.set(from, []).get(from);
    return (F[bed ? 1 : 0] ??= [...(bed ? [{ p: t.p, x: { bed: t }, min: walk(m, from, t.p), own: 'u ' + t.kin }] : []), ...gaps(m, t.kin).map((g) => ({ p: next(t.s, from, g), x: {}, min: walk(m, from, t.p), own: 'n ' + t.kin + ' ' + g }))]);
  };
  const lies = (t) => t.from === 0 && !t.s.in && !t.hid;
  // 그 물가에서 들어가 있을 만한 데들. 들어가 겪은 깊이마다 그만큼 깊은 줄로 아는 가장 가까운 데
  const wades = (m, t, from) => {
    const Q = [t.p, ...ROUND.flatMap(([c, s]) => [0.5, 1, 1.5, 2].map((r) => [t.p[0] + r * c, 0, t.p[2] + r * s]))].map((p) => ({ p, d: C.land.deep(m, p[0], p[2]) })).filter((q) => q.d > 0.02),
      off = (q, d) => Math.round(Math.abs(q.d - d) * 100),
      D = [...new Set(['stand', 'sit', 'lie'].flatMap((pose) => A.deeps(t.kin, pose)))],
      S = new Set(D.map((d) => Q.reduce((a, q) => (off(q, d) - off(a, d) || gap(q.p, from) - gap(a.p, from)) < 0 ? q : a, Q[0])).filter(Boolean));
    return [...S].map(({ p }) => ({ p: [p[0], C.y(p[0], p[2]) ?? t.p[1], p[2]], x: {}, min: walk(m, from, p), own: 'u ' + t.kin + ' lie ' + Math.round(C.land.deep(m, p[0], p[2]) * 100) / 100 }));
  };
  // 곧 될 것 t 곁에서 기다릴 데들
  const waits = (m, t, from) => (t.from > 0 && t.grown && t.from < 60 && !t.s.in && !t.hid ? gaps(m, t.kin).map((g) => ({ p: next(t.s, from, g), x: { extra: t, wait: t.from }, min: walk(m, from, t.p), own: 'n ' + t.kin + ' ' + g })) : []);
  // w 처럼 j 를 만들면 그 곁이 될 데들. 잠자리(S)에 누워서도 그 곁이면 거기도 [{ o, t 그 잠자리 }]
  const madeAt = (m, j, w, from) => {
      const x = { extra: { kin: j, p: w.b.p, s: w.b.s }, make: w, wait: w.wait };
      return gaps(m, j).map((g) => ({ o: { p: next(w.b.s, from, g), x, min: w.min, own: 'n ' + j + ' ' + g } }));
    },
    madeBy = (m, j, w, S) =>
      S.flatMap((t) => (t.from === 0 && !t.hid && beside(m, j, off(w.b.s, t.p)) ? [{ o: { p: t.p, x: { extra: { kin: j, p: w.b.p, s: w.b.s }, make: w, wait: w.wait, bed: t }, min: w.min + walk(m, w.b.p, t.p), own: 'u ' + t.kin + ',n ' + j + ' ' + band(j, off(w.b.s, t.p)) }, t }] : [])),
    /* 곁에 있으면 달라지는 것들 */ sways = (m) => once(m, 'sways', () => A.all().filter((j) => gaps(m, j).length)),
    /* 덮인 데 */ roofed = (m, from) => once(m, 'roofed ' + from.join(), () => X.T.roofs(m, 3).map((p) => ({ o: { p, x: {}, min: walk(m, from, p), own: 'lid' } })));
  const sites = (m, T, from) => {
    const I = sorted(m, T),
      T0 = believed(m),
      S = [...new Set([...I.good, ...I.bed])],
      B = I.bed.filter((t) => !t.s.shore && !topped(T, t, T0));
    return [...S.filter(lies).map((t) => t.s.shore ? wades(m, t, from) : site(m, t, from, laidOn(m, t.kin, 'under') && !topped(T, t, T0))), [...S.flatMap((t) => waits(m, t, from)), ...sways(m).flatMap((j) => ((w) => (w ? [...madeAt(m, j, w, from), ...madeBy(m, j, w, B)] : []))(makes(m, T, j, from)).map((q) => q.o)), ...roofed(m, from).map((q) => q.o)]];
  };
  // 같은 데들을 떠올리게 하는 것(own)마다 가까운 차례로 늘어놓은 것 [{ own, Q 늘어놓은 데들, on(q) 이 표에도 있나 }, …]. 믿는 그대로의 표에서 한 번만 늘어놓고, 가정한 표에서는 없어진 것을 건너뛰고 새로 생긴 것만 따로 늘어놓는다
  // 같은 것이 떠올리게 하는 데들은 먼 만큼만 다르므로, 그 가운데 다음에 떠오를 것은 늘 아직 안 따진 가장 가까운 데다
  const ranks = (L) => {
      const G = new Map();
      for (const q of L) (G.get(q.o.own) ?? G.set(q.o.own, []).get(q.o.own)).push(q);
      for (const Q of G.values()) Q.sort((a, b) => a.o.min - b.o.min);
      return G;
    },
    /* 놓인 것들 S 에서 나오는 데 */ rooms = (m, S, from) => S.flatMap((t) => [...(lies(t) ? (t.s.shore ? wades(m, t, from) : site(m, t, from, laidOn(m, t.kin, 'under'))).map((o) => ({ o, t })) : []), ...waits(m, t, from).map((o) => ({ o, t }))]),
    plots = (m, T, from) => {
      const T0 = believed(m),
        good = (Q) => ((I) => [...new Set([...I.good, ...I.bed])])(sorted(m, Q)),
        base = once(m, 'plots ' + from.join(), () => {
          const W = new Map(),
            /* 바탕 번호 → 그것을 대거나 거기 대어 만드는 것들 */ uses = new Map(),
            L = rooms(m, good(T0), from);
          for (const j of sways(m)) {
            for (const r of N.made(m, j)) for (const k of [r.a, r.b]) (uses.get(k) ?? uses.set(k, new Set()).get(k)).add(j);
            const w = makes(m, T0, j, from);
            W.set(j, w);
            if (w) for (const q of [...madeAt(m, j, w, from), ...madeBy(m, j, w, sorted(m, T0).bed)]) L.push({ ...q, j });
          }
          return { W, uses, G: ranks([...L, ...roofed(m, from)]) };
        });
      if (T === T0) return [...base.G].map(([own, Q]) => ({ own, Q: [Q], on: ({ o, t }) => o.x.bed === undefined || o.x.bed !== t || !topped(T0, t) }));
      const { all, more, gone } = change(m, T),
        /* 달라진 줄이 드는 것만 다시 묻는다 */ asks = new Set([...more, ...gone].flatMap((t) => [A.base(t.kin), A.base(t.s.kin)]).flatMap((k) => [...(base.uses.get(k) ?? [])])),
        /* 이 표에서는 길이 다른 것들 */ W = new Map([...asks].map((j) => [j, makes(m, T, j, from)]).filter(([j, w]) => w !== base.W.get(j))),
        S = more.length ? good(T) : [],
        fresh = S.filter((t) => more.includes(t)),
        beds = fresh.filter((t) => laidOn(m, t.kin, 'under') && !t.s.in && t.s.hand === undefined),
        L = rooms(m, fresh, from);
      for (const [j, w] of W) if (w) L.push(...madeAt(m, j, w, from), ...madeBy(m, j, w, sorted(m, T).bed));
      if (beds.length) for (const [j, w] of base.W) if (w && !W.has(j)) L.push(...madeBy(m, j, w, beds));
      const F = ranks(L),
        on = ({ o, t, j }) => (j === undefined || !W.has(j)) && (!t || (all.has(t) && (o.x.bed !== t || !topped(T, t, T0))));
      return [...new Set([...base.G.keys(), ...F.keys()])].map((own) => ({ own, Q: [base.G.get(own), F.get(own)].filter(Boolean), on }));
    };
  // 누워서 덮을 만한 것들 { t, k 가서 쥐기까지 }. 쉬운 것부터
  const wraps = (m, T, from) => sorted(m, T).wrap.filter((t) => t.from === 0 && A.grips(t.kin) && Object.values(laidOn(m, t.kin, 'over') ?? {}).some((v) => v < 0)).map((t) => ({ t, k: hard(m, 'grip', t, walk(m, from, t.p)) })).sort((a, b) => a.k - b.k);
  // 거기 누워 그것을 덮기까지
  const cover = (m, w, from, p, min) => min - walk(m, from, p) + w.k + walk(m, w.t.p, p) + HAND;
  // 앉거나 누울 만한 데들 { p, pose, bed 깔 것, wrap 덮을 것, extra 먼저 만들 것, make, min 거기까지의 손과 걸음 }
  const spots = (m, T, from, guess) => {
    const L = [],
      I = sorted(m, T),
      over = wraps(m, T, from)[0],
      put = (p, x, min, own = '') => {
        const w = x.bed ? null : pool(m, p),
          deep = w === null ? 0 : Math.round(C.land.deep(m, p[0], p[2]) * 100) / 100;
        if (w !== null && !laidOn(m, w, 'under')) x = { ...x, odd: 'u ' + A.same(w) };
        for (const pose of ['stand', 'sit', 'lie']) {
          if (x.bed && pose !== 'lie') continue;
          /* 물속이면 떠올리게 하는 것은 그 물이다 */ if (w !== null) own = 'u ' + w + ' ' + pose + ' ' + deep;
          L.push({ p, pose, ...x, min, own });
          if (pose === 'lie' && over) L.push({ p, pose, ...x, wrap: over.t, min: cover(m, over, from, p, min), own: (own ? own + ',' : '') + 'o ' + over.t.kin });
        }
      };
    put(from, {}, 0);
    /* 있을 만한 데는 어디든이다. 곁의 것이 미치는 데면 둘레 여덟 쪽의 가깝고 먼 데도 같은 자로 견준다(아무것도 안 미치면 어디나 같다) */ if (pool(m, from) !== null || (from === m.self.p && X.dread?.at(m, from)[1] > 0.25) || I.heat.some(({ t }) => t.from === 0 && !t.hid && beside(m, t.kin, off(t.s, from))))
      for (const r of [1.5, 3, 6])
        for (const [c, s] of ROUND) {
          const x = from[0] + r * c,
            z = from[2] + r * s,
            y = C.y(x, z);
          /* 갈 길이 없는 데는 따져 볼 때 빠진다 */ if (y === null || y === undefined) continue;
          const w = pool(m, [x, y, z]);
          for (const pose of ['stand', 'sit', 'lie']) L.push({ p: [x, y, z], pose, own: w === null ? '' : 'u ' + w + ' ' + pose + ' ' + Math.round(C.land.deep(m, x, z) * 100) / 100, min: walk(m, from, [x, y, z]), ...(w !== null && !laidOn(m, w, 'under') ? { odd: 'u ' + A.same(w) } : {}) });
        }
    for (const G of sites(m, T, from)) for (const { p, x, min, own } of G) put(p, x, min, own);
    /* 곁에 있거나 깔거나 덮으면 어떨지 모르는 것들. 저마다 가장 가까운 것 하나 */ if (guess)
      for (const [i, Q] of I.kin) {
        const t = Q.filter((t) => t.from === 0 && !t.hid && !t.s.in && t.s.hand === undefined && !shut(m, t.p)).sort((a, b) => walk(m, from, a.p) - walk(m, from, b.p))[0],
          k = A.same(i);
        if (!t) continue;
        const go = walk(m, from, t.p);
        if (!gaps(m, i).length) L.push({ p: next(t.s, from, AWAY[0]), pose: 'sit', min: go, own: '', odd: 'n ' + k + ' ' + AWAY[0] });
        if (flows(t.s) || t.s.shore) continue;
        if (!laidOn(m, i, 'under') && !topped(T, t)) L.push({ p: t.p, pose: 'lie', bed: t, min: go, own: '', odd: 'u ' + k });
        if (!laidOn(m, i, 'over') && A.grips(i)) L.push({ p: from, pose: 'lie', wrap: t, min: hard(m, 'grip', t, go) + HAND, own: '', odd: 'o ' + k });
      }
    return L;
  };
  const aside = (p, from, d) => {
    const n = gap(p, from);
    return n < 0.05 ? [p[0] + d, p[1], p[2]] : [p[0] + ((from[0] - p[0]) / n) * d, C.y(p[0], p[2]) ?? p[1], p[2] + ((from[2] - p[2]) / n) * d];
  };
  // 그것의 겉에서 내 겉까지 g 만큼 떨어진 데. from 있는 쪽이다
  const NEXT = new WeakMap();
  const next = (s, from, g) => {
    const K = NEXT.get(s) ?? NEXT.set(s, new Map()).get(s),
      F = K.get(from) ?? K.set(from, new Map()).get(from);
    if (F.has(g)) return F.get(g);
    let d = g + wide(s);
    for (let k = 0; k < 4; k++) d = Math.max(0.05, d + g - off(s, aside(s.p, from, d)));
    F.set(g, aside(s.p, from, d));
    return F.get(g);
  };
  // 삼키거나 제 몸으로 하는 것들. 있는 것과, 있는 것으로 만들 수 있는 것. from 에서 나설 때. guess 면 어떨지 모르는 것(odd)까지
  // { t 표의 줄, make 만들 길, self 제 몸으로, min 손 가는 분, sec 삼키는 분, e 하나마다 달라지는 것, n 얼마나 있나, from, to, odd }
  const mouths = (m, T, from, guess) => {
    const I = sorted(m, T),
      key = (guess ? 1 : 0) + JSON.stringify(from);
    I.mouth ??= new Map();
    if (I.mouth.has(key)) return I.mouth.get(key);
    const L = [],
      put = (t, j, w, odd) => {
        const e = eats(m, j) ?? {},
          n = w ? piece(w.a) : t.n,
          most = Math.min(w ? n : piece(t), flows(w ? w.a.s : t.s) ? GULP : BITES);
        /* 다 삼켜도 달라진 줄 모를 만큼이면 삼킬 것이 못 된다 */ if (!odd && !Object.entries(e).some(([g, v]) => g !== 'sec' && Math.abs(v) * most >= FEEL)) return;
        const sec = (e.sec ?? 0) / 60;
        L.push({ t, kin: j, make: w, min: (w ? w.min + HAND : hard(m, flows(t.s) ? 'gulp' : 'grip', t, walk(m, from, t.p)) * X.odds(m, 'gulp', null, t.s.like)) + sec, sec, e, n, from: w ? w.wait : t.from, to: w ? Math.min(w.a.to, w.b.to) : t.to, ...(odd ? { odd } : {}) });
      };
    for (const t of I.food) if (t.s.hand !== undefined || !shut(m, t.p)) put(t, t.kin, null);
    for (const j of A.all()) if (eats(m, j)) ((w) => w && put(null, j, w))(makes(m, T, j, from));
    for (const o of self(m)) L.push({ self: o.do, min: HAND, sec: 0, e: o.e, n: Infinity, from: 0, to: Infinity });
    if (guess)
      for (const [i, Q] of I.kin) {
        /* 가장 나빠 봐야(price 의 luck 과 같은 폭) 느껴지지 않을 만큼 겪은 것은 모르는 것이 아니다 */ if (!(flows(Q[0].s) || A.grips(i)) || WORST * dim(m, 'e ' + A.same(i), 'sick') < DULL) continue;
        const t = Q.filter((t) => t.from === 0 && !t.hid && (t.s.hand !== undefined || !shut(m, t.p))).sort((a, b) => walk(m, from, a.p) - walk(m, from, b.p))[0];
        if (t) put(t, i, null, 'e ' + A.same(i));
      }
    I.mouth.set(key, L);
    return L;
  };
  // 그 가운데 느낌 g 를 줄이는 것들. a 하나에 주는 만큼, all 다 하면
  const ways = (m, T, g, from) => mouths(m, T, from).flatMap((o) => (o.e[g] < 0 ? [{ ...o, a: -o.e[g], all: -o.e[g] * o.n }] : []));
  // 저것 b 에서 겉끼리 그 틈만큼 떨어진 데. 나 있는 쪽에서 [c, s] 만큼 돈 쪽이다. 그려 볼 때도, 정말 놓을 때도 이 자리다
  const flush = (m, like, b, space, c = 1, s = 0) => {
    const u = aside(b.p, m.self.p, 1).map((v, i) => v - b.p[i]),
      at = (d) => [b.p[0] + (u[0] * c - u[2] * s) * d, C.y(b.p[0], b.p[2]) ?? b.p[1], b.p[2] + (u[0] * s + u[2] * c) * d];
    let d = wide({ like }) + wide(b) + space,
      to = at(d);
    for (let k = 0; k < 6; k++) {
      const more = between({ like, p: to }, b) - space;
      if (more < 0.01) break;
      d -= more;
      to = at(d);
    }
    return to;
  };
  // 그렇게 대어 놓은 뒤의 목록. 덮었던 것은 걷는다
  const tried = (m, w, t) => moved(m, w.a.s, { p: w.r.put.over ? w.b.p : flush(m, w.a.s.like, w.b.s, w.r.put.gap) }, t + w.min, 1).filter((s) => s !== w.lid);
  const home = (b) => [b[0] + LAY, b[1], b[2]];
  const spot = (p) => p.map((v) => Math.round(v * 2));
  /* 거기의 하늘(s)과 거기 있으면 분마다 달라질 만큼(e)은 정말 따져 볼 때 센다 */ class Spot {
    #s;
    #e;
    constructor(o, sky, rate) {
      this.o = o;
      this.sky = sky;
      this.rate = rate;
    }
    get s() {
      return (this.#s ??= this.sky());
    }
    get e() {
      return (this.#e ??= this.rate(this.s));
    }
  }
  // 몸 m 하나의 앞날: 지금의 몸과 곁의 것이 그대로 흘러가면. 한 번 고르는 동안 한 번만 만든다. 값은 여기에 없다
  const view = (m) => once(m, 'view', () => {
    const G = state(m),
      p = m.self.p,
      T = once(m, 'world', () => ((T) => (watch(m), T))(world(m, things(m)))),
      sk = sky(m, p),
      r0 = (g) => mean(m, g),
      F = felt(m),
      ALL_G = [...F, 'sick', 'hurt'],
      cap = (v) => Math.max(0, Math.min(100, v)),
      /* 있을 데와 그렇게 있는 법 { o, s, e } */ S = spots(m, T, p, 1).map((o) => new Spot(o, () => sky(m, o.p), (s) => rates(m, T, o.p, o.pose, s, o))),
      R0 = rates(m, T, p, 'stand', sk),
      /* 느낌마다의 만큼을 ALL_G 차례의 수열로 */ line = (o) => Float64Array.from(ALL_G, (g) => o[g] ?? 0),
      D = Object.keys(due(m)).length ? line(due(m)) : null,
      HOUR = {},
      /* 그 자세로 n 시간 뒤의 하늘 아래에서 한 시간에. n 이 -1 이면 지금 하늘 */ hour = (pose, lid, n) => {
        const L = (HOUR[pose + (lid ? '+' : '')] ??= []);
        return (L[n + 1] ??= line(bare(m, pose, n < 0 ? (lid ? under(m, sky(m)) : sky(m)) : onward(m, n, lid))));
      },
      /* 거기 그렇게 n 분을 at 분 뒤부터 있으면 [[느낌마다 분마다(ALL_G 차례), 몇 분, 떠난 뒤에 마저 올 만큼(맨 끝에만)], …]. 하늘은 겪은 날들에서 그 시각의 지금 같은 하늘 뒤에 이어지던 대로다. e 지금 하늘에서의 빠르기 */ lasting = (q, pose, e, at, n) => {
        const lid = lidded(m, q),
          late = LAG.get(e),
          soon = SOON.get(e) ?? [],
          ends = soon.map((o) => at + o[2]),
          E = ROW.get(e),
          L = [];
        const cuts = ends.length ? [...CUTS, ...ends].sort((x, y) => x - y) : CUTS;
        for (let a = at, k = 0; a < at + n - 1e-9; k++) {
          const b = Math.min(at + n, Math.max(a + 1e-9, cuts[k] ?? Infinity));
          if (b > a + 1e-8) {
            const t = (a + b) / 120,
              h = Math.floor(t),
              /* 하늘이 달라지는 만큼. 어디서든 그 자세면 같다 */ X0 = hour(pose, lid, -1),
              X1 = hour(pose, lid, h),
              X2 = hour(pose, lid, h + 1),
              r = new Float64Array(ALL_G.length),
              /* 여기 있어서 나중에 올 것은 있기 시작한 뒤로 차차 오고, 앞서 한 일이 마저 할 것은 옅어지며 온다 */ f = late ? faint(a - at, b - at) : 0,
              d = D ? faint(a, b) : 0;
            for (let i = 0; i < r.length; i++) {
              let v = E[i] + ((1 - t + h) * X1[i] + (t - h) * X2[i] - X0[i]) / 60;
              if (late) v -= late[i] * f;
              if (D) v += (D[i] * d) / (LATE * 60);
              r[i] = v;
            }
            for (const [i, v, til] of soon) r[i] += (v * Math.max(0, Math.min(b, at + til) - a)) / til / (b - a);
            L.push([r, b - a]);
          }
          a = b;
        }
        /* 떠난 뒤에도 마저 올 만큼 */ if (late && L.length) {
          const k = 1 - still(n);
          L.at(-1).push(late.map((v) => v * LATE * 60 * k));
        }
        return L;
      },
      /* 지금 이대로 at 분 뒤부터 n 분: 여기 이 자세로, 깔고 덮은 것도 그대로. 무엇을 하는 것이 나은지는 이것과 견준다. 선 것과 견주면 누운 사람에게는 누워 있는 덕이 하는 일의 덕이 된다 */ AS = ((pose, { under, over }) => ({ pose, e: pose === 'stand' ? R0 : rates(m, T, p, pose, sk, { bed: under[0], wrap: over }) }))(['sit', 'lie'].includes(m.self.pose) ? m.self.pose : 'stand', lain(m, m.self)),
      here = (at, n) => lasting(p, AS.pose, AS.e, at, n),
      /* 그 데에 서 있으면 느낌이 분마다 얼마나 달라지나. 여기와 다를 것이 없는 데면 여기의 것 그대로다 */ same = (a, b) => ((K) => K.every((g) => Math.abs((a?.[g] ?? 0) - (b?.[g] ?? 0)) < 1e-12))([...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])]),
      at = (q) => once(m, 'at ' + q.map((v) => Math.round(v * 20)).join(), () => ((e) => (same(e, R0) && same(LAG.get(e), LAG.get(R0)) && lidded(m, q) === lidded(m, p) ? R0 : e))(rates(m, T, q, 'stand', sky(m, q))));
    /* 몸에 지닌 것이 어디서나 하는 만큼 */ const worn = () => once(m, 'dressed', () => ((e, b) => Float64Array.from(ALL_G, (_, i) => e[i] - b[i] / 60))(ROW.get(rates(m, [], p, 'stand', sk, { dry: 1 })), rowOf(m, bare(m, 'stand', sk))));
    /* 거기 그렇게 있으면 분마다 얼마나 달라질 것 같은가(ALL_G 차례). 떠올리게 한 것(own) 하나만 치고, 곁에 딴것은 없는 줄로 친 어림이다. now 지금 여기 이대로는 */ const guess = (pose, own) => once(m, 'guess ' + pose + own, () => {
        const lid = own.startsWith('lid') || own.includes(',lid'),
          b = rowOf(m, bare(m, pose, lid ? under(m, sk) : sk)),
          h = own ? hint(m, own) : null,
          /* 깔 것이나 물이 아니면 젖은 몸이 땅에 닿는다 */ w = m.self.wet > 0 && !own.startsWith('u ') ? rowOf(m, soggy(m, pose)) : null;
        return Float64Array.from(ALL_G, (_, i) => (b[i] + (w ? w[i] * m.self.wet : 0) + (h ? h[i] : 0)) / 60 + worn()[i]);
      }),
      now = ROW.get(AS.e);
    return { G, p, T, sk, r0, F, ALL_G, cap, S, R0, AS, here, lasting, at, guess, now };
  });
  return { walk, left, state, due, still, world, sorted, moved, piece, hard, makes, rates, hint, atop, touch, topped, spots, sites, plots, wraps, cover, aside, next, mouths, ways, tried, home, spot, flush, view, scent, taste };
};
