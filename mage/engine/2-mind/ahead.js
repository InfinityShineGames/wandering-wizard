// 앞날(docs/BIG.md 의 ㄷ). 지금 믿는 것들이 겪은 대로 흘러가면 몇 분 뒤에 무엇이 어디에 어떻게 있고, 내가 거기 그렇게 있으면 느낌이 얼마나 달라지나
// 분과 느낌까지만 센다. 그것이 얼마나 못 견딜 것인지는 price.js 다
import { gap } from './memory.js';
import { darkAt } from '../0-kernel/day.js';
import { AWAY, LATE, GULP, BITES } from './recall.js';
import { once } from './once.js';
import { FEEL } from './credit.js';
import { REACH } from './trust.js';
import { overlap } from '../0-kernel/shape.js';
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
  const { bareLate, after, sky, akin, kept, beside, clad, usual, gaps, reach, laidOn, eats, bare, later, band, pool, flows, self, mean, lidded, onward } = R;
  const { all, things, wide, over, N, laid, shut, borne, size, boxes, dim, watch, felt, between, off, lain } = B;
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
  // 있는 것들의 목록 S 에 앞날을 붙인 표 [{ s, kin, p, n, from 몇 분 뒤부터, to 몇 분 뒤까지, hid 덮였나, grown 딴것이 된 것인가 }]
  // S 는 믿는 것들이거나, 무엇을 옮겼다고 그려 본 것이다. since 는 그 자리에 있게 된 때라 앞날일 수도 있다. 대어 있는 것들이 서로를 어떻게 바꾸는지는 겪은 줄에서 읽는다
  // 믿는 그대로의 표는 한 번만 센다. 옮겨 본 목록이면, 바뀐 것에서 먼 것은 그 표의 줄을 그대로 쓴다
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
                L.push({ s, kin: j, p: s.p, n: s.n * k, from, to: from + A.ends(j), grown: 1 });
                rest = s.n * (1 - k);
              }
              turn = Math.min(turn, from);
            }
          }
        const to = Math.min(till(s), turn),
          from = Math.max(0, -age(s)),
          u = lid(s);
        if (to > from) L.push({ s, kin: s.kin, p: s.p, n: s.shore ? Infinity : s.n, from, to, ...(u ? { hid: 1, lid: u.s } : {}) });
        if (rest > 0.01 * s.n && till(s) > to) L.push({ s, kin: s.kin, p: s.p, n: rest, from: Math.max(from, to), to: till(s), ...(u ? { hid: 1, lid: u.s } : {}) });
        return L;
      };
    return S.flatMap((s) => {
      const calm = B.set.has(s) && !odd.some((c) => gap(s.p, c.p) < wide(s) + wide(c) + 2 * REACH);
      if (!calm) return rows(s);
      if (!B.E.has(s)) B.E.set(s, rows(s));
      return B.E.get(s);
    });
  };
  // 표 하나를 쓰임마다 갈라 둔 것: 닮은 것마다 · 곁에 있으면 달라지는 것 · 깔고 눕는 것 · 덮는 것 · 삼키는 것
  const SORT = new WeakMap();
  const sorted = (m, T) => {
    if (SORT.has(T)) return SORT.get(T);
    const kin = new Map(),
      base = new Map(),
      I = { kin, base, heat: [], /* 곁에 있어서 나은 것이 하나라도 있는 것. 그 곁으로 갈 까닭이 되는 것은 이것뿐이다 */ good: [], bed: [], wrap: [], food: [] };
    for (const t of T) {
      (kin.get(t.kin) ?? kin.set(t.kin, []).get(t.kin)).push(t);
      ((b) => (base.get(b) ?? base.set(b, []).get(b)).push(t))(A.base(t.kin));
      const near = kept(m, t.kin, () => ({ far: reach(m, t.kin), good: gaps(m, t.kin).some((g) => Object.values(beside(m, t.kin, g) ?? {}).some((v) => v < 0)) }), 'reach');
      if (near.far >= 0 && !t.s.in && t.s.hand === undefined) {
        I.heat.push({ t, far: near.far });
        if (near.good) I.good.push(t);
      }
      if (!t.s.in) {
        if (t.s.hand === undefined && laidOn(m, t.kin, 'under')) I.bed.push(t);
        if (laidOn(m, t.kin, 'over')) I.wrap.push(t);
      }
      if (eats(m, t.kin)) I.food.push(t);
    }
    SORT.set(T, I);
    return I;
  };
  // 옮겼다고 그려 본 목록. was 를 빼고(여럿이면 하나만) 그것을 min 분 뒤부터 거기 둔다
  const moved = (m, was, now, min, n) => [...things(m).flatMap((s) => (s !== was ? [s] : n !== undefined && s.n > n + 0.05 ? [{ ...s, n: s.n - n }] : [])), { ...was, hand: undefined, ...now, since: m.t + min * 60, t: m.t, was: was.was ?? m.t, ...(n !== undefined ? { n } : {}) }];
  // 거기 가서(min 분) 손이나 몸으로 하는 데 드는 분. 거기서 안 됐던 것이면 몇 번쯤 해야 될 것 같은 만큼 더 든다
  const hard = (m, what, t, min) => (min + HAND) * (t.s.hand === undefined ? X.odds(m, what, t.p, t.s.like) : 1);
  // 이런 것(j)이 되게 하는 가장 싼 길. from 에서 나설 때 { r 그 줄, a 댈 것, b 거기 있는 것, min 손 가는 분, wait 되기까지의 분 }
  const makes = (m, T, j, from) => {
    let best = null;
    for (const r of N.made(m, j)) {
      if (r.b === undefined || !(r.put.gap <= 0.5) || !A.grips(r.a)) continue;
      const I = sorted(m, T).base;
      for (const b of I.get(r.b) ?? [])
        if (b.from === 0 && b.s.hand === undefined) {
          for (const a of I.get(r.a) ?? []) {
            if (a.s === b.s || a.s.in || a.from > 0 || a.n < 0.95) continue;
            if (a.s.hand === undefined && (shut(m, a.p) || /* 벌써 대어 있는데 안 된 것이거나, 딴것이 되어 가는 것이다 */ laid(m, a.s, b.s, r) || T.some((q) => q.grown && q.s === a.s))) continue;
            let min = hard(m, 'grip', a, walk(m, from, a.p)) + walk(m, a.p, b.p) + (a.s.hand === undefined && from === m.self.p && m.self.hands.length ? 2 : 1) * HAND + (b.lid ? 2 * HAND : 0);
            /* 닮은 만큼만 될 것 같으니, 그만큼 여러 번 해야 될 것 같다 */ min /= akin(m, a.kin) * akin(m, b.kin) * N.sure(m, r);
            if (best && min >= best.min) continue;
            const w = { r, a, b, min, wait: r.at / 60, lid: b.lid ?? null };
            /* 그렇게 놓았다고 그려 본 앞날에서도 그것이 되어야 한다. 되는 줄로 치는 데와 앞날을 그리는 데가 다르면 놓았다 집었다 한다 */ if (once(m, 'comes ' + JSON.stringify([a.s.id, a.s.i, a.s.hand, b.s.id, b.s.i, b.p, r.a, r.b, r.put, j]), () => (world(m, tried(m, w, 0)).some((q) => q.grown && A.base(q.kin) === j && gap(q.p, b.p) < wide(a.s) + wide(b.s) + REACH) ? 1 : 0))) best = w;
          }
        }
    }
    return best;
  };
  const LAG = new WeakMap();
  /* 그것 하나가 d 만큼 떨어진 몸에 한 시간에 보태는 몫 */
  const part = (m, i, d) => kept(m, i * 1e6 + Math.round(d * 1e4), () => later(m, 'n ' + A.same(i) + ' ' + band(i, d), beside(m, i, d) ?? {}), 'by');
  /* 표의 줄 하나가 p 에 있는 몸에 한 시간에 보태는 몫. 안 미치면 null */
  const touch = (m, { t, far }, p) => {
    if (t.hid || t.from !== 0 || gap(t.p, p) > far + wide(t.s) + 1) return null;
    const d = off(t.s, p);
    return d < far ? part(m, t.kin, d) : null;
  };
  const rates = (m, T, p, pose, sk, { bed, wrap, extra, free, shed, don } = {}) => {
    const e = { ...bare(m, pose, sk) },
      lids = pose === 'lie' && wrap ? [wrap].flat() : [],
      add = (q) => {
        for (const n in q ?? {}) e[n] = (e[n] ?? 0) + q[n];
      };
    /* 그 가운데 나중에 오는 몫. 있기 시작한 뒤로 차차 온다(lasting) */ const q = bareLate(m, pose, sk),
      lag = (key) => {
        const l = after(m, key);
        for (const n in l ?? {}) q[n] = (q[n] ?? 0) + l[n] * LATE;
      };
    const by = (i, d, mine) => {
        if (!(d < reach(m, i))) return;
        const key = 'n ' + A.same(i) + ' ' + band(i, d);
        add(part(m, i, d));
        if (!mine) lag(key);
      },
      on = (i, how) => {
        add(kept(m, how + i, () => later(m, how[0] + ' ' + A.same(i), laidOn(m, i, how) ?? {}), 'at'));
        lag(how[0] + ' ' + A.same(i));
      };
    for (const { t, far } of sorted(m, T).heat) {
      if (t.hid || t.from !== 0 || lids.some((w) => w === t || w === t.s)) continue;
      if (gap(t.p, p) > far + wide(t.s) + 1) continue;
      const d = off(t.s, p);
      if (d < far) by(t.kin, d);
    }
    /* 지닌 것은 함께 간다. 놓고 있을 데를 그려 볼 때(free)는 그것이 지금 선 데에 떨어져 있고, 떼어 놓은 것(shed)은 곁에 있다 */ for (const s of borne(m)) {
      const off1 = shed?.includes(s);
      if (off1) by(s.kin, off({ ...s, p: [p[0] + SPARE[0], p[1], p[2]] }, p));
      else if (s.on) add(clad(m, s.kin));
      else by(s.kin, free ? off(s, p) : 0, !free);
    }
    if (don) add(clad(m, don.kin));
    for (const i of usual) add(Object.fromEntries(Object.entries(clad(m, i) ?? {}).map(([g, x]) => [g, -x])));
    if (extra) by(extra.kin, off(extra.s, p));
    if (!bed && pool(m, p) !== null) on(pool(m, p), 'under');
    if (pose === 'lie') {
      if (bed) on(bed.kin, 'under');
      /* 덮은 것은 몸에 닿아 있다. 있던 데에는 없다. 담긴 채 가져다 덮으면 담긴 것도 닿는다 */ for (const w of lids) {
        for (const q of w.s ? [w, ...T.filter((c) => c.s.in && c.from === 0 && gap(c.p, w.p) < 0.05)] : [w]) by(q.kin, 0);
        on(w.kin, 'over');
      }
    }
    for (const n in e) e[n] /= 60;
    for (const n in q) q[n] /= 60;
    LAG.set(e, q);
    return e;
  };
  // 그 데에 있으면 코에 오는 것이 타고나기를 얼마나 끌리거나 역한가(-1 ~ 1). 진한 것일수록 멀리 온다. 눈앞에서 난 것도, 전에 맡아 둔 것도 같다
  const scent = (m, T, q) => cut(once(m, 'smells', () => T.filter((t) => t.from === 0 && t.s.hand === undefined && t.s.look?.smell)).reduce((a, t) => a + Object.entries(t.s.look.smell).reduce((b, [w, v]) => b + ((m.lure[w] ?? 0) / 100) * v * Math.max(0, 1 - gap(t.p, q) / wafts(v)), 0), 0) * 2 * m.nature.끌림),
    /* 입에 넣으면 */ taste = (m, s) => cut(Object.entries(s?.look?.smell ?? {}).reduce((a, [w, v]) => a + ((m.lure[w] ?? 0) / 100) * v, 0) * 2 * m.nature.끌림),
    cut = (x) => Math.round(100 * Math.max(-1, Math.min(1, x))) / 100;
  // 그 위에 딴것이 얹혀 있나. 얹혔으면 거기 누워도 그것 위에 눕는 것이다
  const topped = (T, t) => T.find((q) => q !== t && q.p[1] > t.p[1] + size(t.s).top * 0.5 && !q.s.in && q.s.hand === undefined && q.from === 0 && gap(q.p, t.p) < wide(t.s) && !flows(q.s) && boxes(q.s).some((x) => boxes(t.s).some((y) => overlap({ ...x, c: [x.c[0], y.c[1], x.c[2]] }, y) > 0)));
  // 앉거나 누울 만한 데들 { p, pose, bed 깔 것, wrap 덮을 것, extra 먼저 만들 것, make, min 거기까지의 손과 걸음 }
  const spots = (m, T, from, night, guess) => {
    const L = [],
      I = sorted(m, T),
      wraps = I.wrap.filter((t) => t.from === 0 && A.grips(t.kin) && Object.values(laidOn(m, t.kin, 'over') ?? {}).some((v) => v < 0)).map((t) => ({ t, k: hard(m, 'grip', t, walk(m, from, t.p)) })).sort((a, b) => a.k - b.k),
      put = (p, x, min) => {
        const w = x.bed ? null : pool(m, p);
        if (w !== null && !laidOn(m, w, 'under')) x = { ...x, odd: 'u ' + A.same(w) };
        for (const pose of ['sit', 'lie']) {
          if (x.bed && pose !== 'lie') continue;
          L.push({ p, pose, ...x, min });
          if (pose === 'lie' && wraps[0]) L.push({ p, pose, ...x, wrap: wraps[0].t, min: min - walk(m, from, p) + wraps[0].k + walk(m, wraps[0].t.p, p) + HAND });
        }
      };
    put(from, {}, 0);
    /* 있을 만한 데는 어디든이다. 곁의 것이 미치는 데면 둘레 여덟 쪽의 가깝고 먼 데도 같은 자로 견준다(아무것도 안 미치면 어디나 같다) */ if (!night && I.heat.some(({ t }) => t.from === 0 && !t.hid && beside(m, t.kin, off(t.s, from))))
      for (const r of [1.5, 3, 6])
        for (const [c, s] of ROUND) {
          const x = from[0] + r * c,
            z = from[2] + r * s,
            y = C.y(x, z);
          if (y === null || y === undefined || y > from[1] + 0.5) continue;
          const w = pool(m, [x, y, z]);
          for (const pose of ['stand', 'sit', 'lie']) L.push({ p: [x, y, z], pose, min: walk(m, from, [x, y, z]), ...(w !== null && !laidOn(m, w, 'under') ? { odd: 'u ' + A.same(w) } : {}) });
        }
    for (const t of new Set([...I.good, ...I.bed])) {
      if (t.s.in || t.hid) continue;
      if (t.from > 0) {
        /* 곧 될 것 곁에서 기다린다 */ if (t.grown && t.from < 60) for (const g of gaps(m, t.kin)) put(next(t.s, from, g), { extra: t, wait: t.from }, walk(m, from, t.p));
        continue;
      }
      if (laidOn(m, t.kin, 'under') && !topped(T, t)) put(t.p, { bed: t }, (walk(m, from, t.p) + HAND) * X.odds(m, 'pose', t.p) - HAND);
      for (const g of gaps(m, t.kin)) put(next(t.s, from, g), {}, walk(m, from, t.p));
    }
    for (const j of A.all()) {
      if (!gaps(m, j).length) continue;
      const w = makes(m, T, j, from);
      if (!w) continue;
      const x = { extra: { kin: j, p: w.b.p, s: w.b.s }, make: w, wait: w.wait };
      for (const g of gaps(m, j)) put(next(w.b.s, from, g), x, w.min);
      /* 잠자리에 누워서도 그 곁이면 */ for (const t of I.bed) if (t.from === 0 && !t.hid && !topped(T, t) && beside(m, j, off(w.b.s, t.p))) put(t.p, { ...x, bed: t }, w.min + walk(m, w.b.p, t.p));
    }
    /* 덮인 데 */ for (const p of X.T.roofs(m, 3)) put(p, {}, walk(m, from, p));
    /* 곁에 있거나 깔거나 덮으면 어떨지 모르는 것들. 저마다 가장 가까운 것 하나 */ if (guess)
      for (const [i, Q] of I.kin) {
        const t = Q.filter((t) => t.from === 0 && !t.hid && !t.s.in && t.s.hand === undefined && !shut(m, t.p)).sort((a, b) => walk(m, from, a.p) - walk(m, from, b.p))[0],
          k = A.same(i);
        if (!t) continue;
        const go = walk(m, from, t.p);
        if (!gaps(m, i).length) L.push({ p: next(t.s, from, AWAY[0]), pose: 'sit', min: go, odd: 'n ' + k + ' ' + AWAY[0] });
        if (flows(t.s) || t.s.shore) continue;
        if (!laidOn(m, i, 'under') && !topped(T, t)) L.push({ p: t.p, pose: 'lie', bed: t, min: (go + HAND) * X.odds(m, 'pose', t.p) - HAND, odd: 'u ' + k });
        if (!laidOn(m, i, 'over') && A.grips(i)) L.push({ p: from, pose: 'lie', wrap: t, min: hard(m, 'grip', t, go) + HAND, odd: 'o ' + k });
      }
    return L;
  };
  const aside = (p, from, d) => {
    const n = gap(p, from);
    return n < 0.05 ? [p[0] + d, p[1], p[2]] : [p[0] + ((from[0] - p[0]) / n) * d, C.y(p[0], p[2]) ?? p[1], p[2] + ((from[2] - p[2]) / n) * d];
  };
  // 그것의 겉에서 내 겉까지 g 만큼 떨어진 데. from 있는 쪽이다
  const next = (s, from, g) => {
    let d = g + wide(s);
    for (let k = 0; k < 4; k++) d = Math.max(0.05, d + g - off(s, aside(s.p, from, d)));
    return aside(s.p, from, d);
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
          n = w ? w.a.n : t.n,
          most = Math.min(n, flows(w ? w.a.s : t.s) ? GULP : BITES);
        /* 다 삼켜도 달라진 줄 모를 만큼이면 삼킬 것이 못 된다 */ if (!odd && !Object.entries(e).some(([g, v]) => g !== 'sec' && Math.abs(v) * most >= FEEL)) return;
        const sec = (e.sec ?? 0) / 60;
        L.push({ t, kin: j, make: w, min: (w ? w.min + HAND : hard(m, flows(t.s) ? 'gulp' : 'grip', t, walk(m, from, t.p)) * X.odds(m, 'gulp', null, t.s.like)) + sec, sec, e, n, from: w ? w.wait : t.from, to: w ? Math.min(w.a.to, w.b.to) : t.to, ...(odd ? { odd } : {}) });
      };
    for (const t of I.food) if (t.s.hand !== undefined || !shut(m, t.p)) put(t, t.kin, null);
    for (const j of A.all()) if (eats(m, j)) ((w) => w && put(null, j, w))(makes(m, T, j, from));
    for (const o of self(m)) L.push({ self: o.do, min: HAND, sec: 0, e: o.e, n: Infinity, from: 0, to: Infinity });
    if (guess)
      for (const [i, Q] of I.kin) {
        /* 겪어 볼 만큼 겪은 것은 모르는 것이 아니다 */ if (!(flows(Q[0].s) || A.grips(i)) || dim(m, 'e ' + A.same(i), 'sick') < 1) continue;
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
      /* 있을 데와 그렇게 있는 법. 저마다 느낌이 분마다 얼마나 달라지나 */ S = spots(m, T, p, 0, 1).map((o) => ((s) => ({ o, s, e: rates(m, T, o.p, o.pose, s, o) }))(sky(m, o.p))),
      R0 = rates(m, T, p, 'stand', sk),
      /* 거기 그렇게 n 분을 at 분 뒤부터 있으면 [[느낌마다 분마다, 몇 분, 떠난 뒤에 마저 올 만큼(맨 끝에만)], …]. 하늘은 겪은 날들에서 그 시각의 지금 같은 하늘 뒤에 이어지던 대로다. e 지금 하늘에서의 빠르기 */ lasting = (q, pose, e, at, n) => {
        const lid = lidded(m, q),
          lag = LAG.get(e) ?? {},
          D = due(m),
          L = [];
        for (let a = at, k = 0; a < at + n - 1e-9; k++) {
          const b = Math.min(at + n, Math.max(a + 1e-9, CUTS[k] ?? Infinity));
          if (b > a + 1e-8) {
            const t = (a + b) / 120,
              k = Math.floor(t),
              x = bare(m, pose, sky(m, q)),
              Y = [[k, 1 - t + k], [k + 1, t - k]].map(([n, w]) => [bare(m, pose, onward(m, n, lid)), w]),
              r = { ...e };
            for (const g of new Set([x, ...Y.map(([y]) => y)].flatMap(Object.keys))) r[g] = (r[g] ?? 0) + (Y.reduce((u, [y, w]) => u + w * (y[g] ?? 0), 0) - (x[g] ?? 0)) / 60;
            /* 여기 있어서 나중에 올 것은 있기 시작한 뒤로 차차 오고, 앞서 한 일이 마저 할 것은 옅어지며 온다 */ for (const g in lag) r[g] -= lag[g] * faint(a - at, b - at);
            for (const g in D) r[g] = (r[g] ?? 0) + (D[g] * faint(a, b)) / (LATE * 60);
            L.push([r, b - a]);
          }
          a = b;
        }
        /* 떠난 뒤에도 마저 올 만큼 */ if (L.length) L.at(-1).push(Object.fromEntries(Object.entries(lag).map(([g, v]) => [g, v * LATE * 60 * (1 - still(n))])));
        return L;
      },
      /* 지금 이대로 at 분 뒤부터 n 분: 여기 이 자세로, 깔고 덮은 것도 그대로. 무엇을 하는 것이 나은지는 이것과 견준다. 선 것과 견주면 누운 사람에게는 누워 있는 덕이 하는 일의 덕이 된다 */ AS = ((pose, { under, over }) => ({ pose, e: pose === 'stand' ? R0 : rates(m, T, p, pose, sk, { bed: under[0], wrap: over }) }))(['sit', 'lie'].includes(m.self.pose) ? m.self.pose : 'stand', lain(m, m.self)),
      here = (at, n) => lasting(p, AS.pose, AS.e, at, n),
      /* 그 데에 서 있으면 느낌이 분마다 얼마나 달라지나. 여기와 다를 것이 없는 데면 여기의 것 그대로다 */ same = (a, b) => ((K) => K.every((g) => Math.abs((a?.[g] ?? 0) - (b?.[g] ?? 0)) < 1e-12))([...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])]),
      at = (q) => once(m, 'at ' + q.map((v) => Math.round(v * 20)).join(), () => ((e) => (same(e, R0) && same(LAG.get(e), LAG.get(R0)) && lidded(m, q) === lidded(m, p) ? R0 : e))(rates(m, T, q, 'stand', sky(m, q))));
    return { G, p, T, sk, r0, F, ALL_G, cap, S, R0, AS, here, lasting, at };
  });
  return { walk, left, state, due, still, world, sorted, moved, hard, makes, rates, touch, topped, spots, aside, next, mouths, ways, tried, home, spot, flush, view, scent, taste };
};
