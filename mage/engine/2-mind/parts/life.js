// 사는 일. 앞으로 사는 데 드는 것이 가장 많이 주는 다음 걸음을 찾는다(docs/MIND.md 5절)
// 할 일의 이름이 없다. 하는 것은 둘뿐이다: 내 몸을 무엇에 대거나(삼키기 · 곁에 있기 · 눕기), 무엇을 무엇에 댄다(곁에 · 위에 · 내 곁으로)
// 무엇을 하면 어떻게 되는지는 겪은 줄(lore)에서만 온다. 긷기 · 굽기 · 쬐기 · 불씨 덮기는 여기에 적혀 있지 않다
import { press, pile, cycle, toil, weight, ALL } from '../worth.js';
import { once } from '../once.js';
import { darkAt } from '../../0-kernel/day.js';
import { STUFFED } from '../../0-kernel/body.js';
import { gap } from '../memory.js';
const PACE = 81 /* 걷는 빠르기(m/분) */,
  BEND = 1.25 /* 길은 곧은 거리보다 이만큼 길다고 어림한다 */,
  DAY = 1440,
  /* 아는 것이 없을 때 찾는 데 드는 분. 잠정 */ SEEK = 90,
  /* 집거나 놓는 데 드는 분. 잠정 */ HAND = 0.2,
  /* 이만큼은 닮아야 그것으로 친다. 잠정 */ SURE = 0.6,
  /* 이 안이면 대어 있는 것 · 덮은 것으로 본다. 걷은 것을 이만큼 옆에 놓는다(m). 잠정 */ TOUCH = 0.45,
  COVER = 0.2,
  ASIDE = 0.7,
  LAY = 1.2,
  /* 지금 하나, 조금 뒤에 하나를 견줄 때들(분). 잠정 */ WHEN = [0, 30, 120, 480],
  /* 한 번에 삼키는 가장 많은 만큼(흐르는 것 kg, 온전한 것 개). 잠정 */ GULP = 1.2,
  BITES = 3;
export const make = (C, M, W, X) => {
  const A = C.lore;
  if (!A) return {};
  const walk = (a, b) => (gap(a, b) * BEND) / PACE,
    flows = (s) => !!C.kinds[s.like].flows,
    kin = (q) => A.kin({ like: q.like, n: q.n, look: q }).i,
    // 믿는 것들. 지금의 모습과 겪은 것 가운데 무엇을 닮았는지를 붙인다
    things = (m) => once(m, 'things', () => X.stock(m).map((s) => {
        const e = s.id === undefined ? null : m.more.find((q) => q.id === s.id),
          o = s.i !== undefined ? m.look[s.i] : e?.look,
          l = s.in ? o?.in?.find((c) => c.like === s.like) : o,
          k = A.kin({ like: s.like, n: s.n, look: l });
        return { ...s, look: l, kin: k.sure >= SURE ? k.i : -1, since: s.id === undefined ? m.born : (e?.from ?? m.t) };
      })),
    /* 가져온 것을 놓는 데: 사는 데의 바로 곁 */ beside = (b) => [b[0] + LAY, b[1], b[2]],
    base = (m) => (m.bed !== null && m.bed !== undefined ? C.first[m.bed].p : (m.places[0]?.p ?? m.self.p)),
    /* 앞날을 얼마나 무겁게 보나(분). 성미가 급하면 가볍게 본다 */ ahead = (m) => DAY * (2 - 1.6 * m.nature.성미),
    lazy = (m) => 6 - 4 * m.nature.부지런,
    /* 다시 자기까지 남은 분: 어두워질 때까지 */ left = (m) => {
      const h = (m.t % 86400) / 3600;
      let n = 0;
      while (n < 15 && darkAt((h + n) % 24) < 0.7) n++;
      return Math.max(45, n * 60);
    },
    now = (m) => toil(m.self.g.tired, left(m), lazy(m)),
    usual = (m) => toil(25, 480, lazy(m)),
    sky = (m) => (darkAt((m.t % 86400) / 3600) > 0.7 ? '밤' : '낮'),
    /* 아무것도 안 하면 분마다 오르는 만큼. 밤에만 오르는 것은 밤의 몫만 */ rise = (g) => Math.max(0, ((A.bare('stand', '낮')[g] ?? 0) + (A.bare('stand', '밤')[g] ?? 0)) / 120),
    /* 함께 오는 해. 하루를 앓는 것으로 친다 */ harm = (e, g) => Object.keys(e).reduce((s, n) => s + (n !== g && n !== 'sec' && n !== 'full' && e[n] > 0 ? press(e[n]) * DAY : 0), 0);
  // 그것을 덮은 것. 덮어 두면 오래가더라는 것으로 안다 { s 덮은 것, keep 덮은 뒤로 사는 분 }
  const lid = (m, f) => {
    for (const s of things(m)) {
      if (s === f || s.in || gap(s.p, f.p) > COVER) continue;
      const r = A.lines(f.kin).find((q) => q.b === s.kin && q.back);
      if (r) return { s, keep: r.back.at / 60 };
    }
    return null;
  };
  // 이대로 두면 몇 분 뒤에 그 보람이 없어지나
  const lasts = (m, f) => {
    /* 흐르는 물가는 마르지 않고, 새지 않더라는 것에 담긴 것은 그대로 있다 */ if (f.shore || f.in) return Infinity;
    const u = lid(m, f);
    return u ? Math.max(0, u.keep - (m.t - u.s.since) / 60) : Math.max(0, A.ends(f.kin) - (m.t - f.t) / 60);
  };
  // 믿는 것들에 앞날을 붙인 표 [{ s, kin, p, n, from 몇 분 뒤부터, to 몇 분 뒤까지 }]. 대어 놓은 것이 곧 딴것이 되면 그것도 든다
  const world = (m) => once(m, 'world', () => {
    const T = things(m),
      L = [];
    for (const s of T) {
      if (s.kin < 0) continue;
      const to = lasts(m, s);
      let turn = Infinity;
      for (const r of A.lines(s.kin)) {
        if (!r.then || r.b === undefined || r.put.over) continue;
        const b = T.find((q) => q !== s && q.kin === r.b && gap(q.p, s.p) < TOUCH + r.put.gap && lasts(m, q) > 0 && !lid(m, q));
        if (!b) continue;
        for (const [at, j] of r.then) {
          const from = Math.max(0, at / 60 - (m.t - Math.max(s.since, b.since)) / 60);
          if (from < turn) L.push({ s, kin: j, p: s.p, n: s.n, from, to: from + A.ends(j), grown: 1 });
          turn = Math.min(turn, from);
        }
        break;
      }
      if (to > 0) L.push({ s, kin: s.kin, p: s.p, n: s.shore ? Infinity : s.n, from: 0, to: Math.min(to, turn) });
    }
    return L;
  });
  // 이런 것(j)이 되게 하는 가장 싼 길. from 에서 나설 때 { r 그 줄, a 댈 것, b 거기 있는 것, min 손 가는 분, wait 되기까지의 분 }
  const makes = (m, T, j, from) => {
    let best = null;
    for (const r of A.made(j)) {
      if (r.b === undefined || r.put.gap > 0.5 || !A.grips(r.a)) continue;
      for (const b of T)
        if (b.kin === r.b && b.from === 0) {
          const u = lid(m, b.s);
          for (const a of T) {
            if (a.kin !== r.a || a.s === b.s || a.from > 0 || a.n < 0.95 || X.sour(m, 'grip', a.p, a.s.like)) continue;
            const min = walk(from, a.p) + walk(a.p, b.p) + 2 * HAND + (u ? 2 * HAND : 0);
            if (!best || min < best.min) best = { r, a, b, min, wait: r.at / 60, lid: u?.s ?? null };
          }
        }
    }
    return best;
  };
  // 느낌 g 를 줄이는 길들. 있는 것과, 있는 것으로 만들 수 있는 것. from 에서 나설 때
  // { t 표의 줄, make 만들 길, min 손 가는 분, sec 거기 드는 분, a 하나에(삼키기) 또는 rate 분마다(곁) 주는 만큼, bad 함께 오는 해, all, from, to }
  const ways = (m, T, g, from) => {
    const L = [],
      put = (t, j, w) => {
        const e = A.eats(j),
          go = w ? w.min : walk(from, t.p);
        if (e?.[g] < 0) L.push({ t, make: w, min: go + HAND + (e.sec ?? 0) / 60, eat: 1, gap: 0, a: -e[g], sec: (e.sec ?? 0) / 60, bad: harm(e, g), all: -e[g] * (w ? w.a.n : t.n), from: w ? w.wait : t.from, to: w ? Math.min(w.a.to, w.b.to) : t.to });
        if (!e || !(e[g] < 0))
          for (const o of A.by(j)) {
            if (o.gap === undefined || !(o.e[g] < 0)) continue;
            const rate = -(o.e[g] + (A.bare('sit', '밤')[g] ?? 0)) / 60;
            if (rate > 0) L.push({ t: t ?? w.b, make: w, min: go, gap: o.gap, rate, sec: 0, bad: harm(o.e, g), all: Infinity, from: w ? w.wait : t.from, to: w ? w.b.to : t.to });
          }
      };
    for (const t of T) if (!X.sour(m, flows(t.s) ? 'gulp' : 'grip', t.p, t.s.like)) put(t, t.kin, null);
    /* 제 몸으로 하는 것 */ for (const o of A.self()) if (o.e[g] < 0) L.push({ self: o.do, min: HAND, eat: 1, a: -o.e[g], sec: 0, bad: harm(o.e, g), all: Infinity, from: 0, to: Infinity });
    for (const j of A.all()) {
      if (!(A.eats(j)?.[g] < 0) && !A.by(j).some((o) => o.gap !== undefined && o.e[g] < 0)) continue;
      const w = makes(m, T, j, from);
      if (w) put(null, j, w);
    }
    return L;
  };
  // 앞으로 사는 데 드는 것. 때마다 쓸 수 있는 가장 싼 길로 산다고 본다. 아는 길이 없는 때는 찾아야 한다
  const needs = (m) => Object.keys(m.self.g).filter((g) => rise(g) > 0);
  const living = (m, T) => {
    const H = ahead(m),
      b = base(m),
      u = usual(m),
      crew = X.who.crew(m),
      share = 1 + 0.6 * (crew - 1);
    let sum = 0;
    const each = {};
    for (const g of needs(m)) {
      const r = rise(g),
        L = ways(m, T, g, b)
          .map((o) => ({ ...o, c: cycle(u * (2 * o.min - o.sec) + o.bad / 50, r).c, left: o.all }))
          .sort((x, y) => x.c - y.c),
        none = cycle(u * SEEK, r).c;
      let t = 0,
        s = 0;
      for (let k = 0; k < 60 && t < ALL; k++) {
        const o = L.find((q) => q.from <= t + 1e-9 && q.to > t + 1e-9 && q.left > 1e-6),
          c = o ? o.c : none;
        /* 이 길을 다 쓰거나, 없어지거나, 더 싼 길이 생길 때까지 */ let e = ALL;
        if (o) e = Math.min(e, o.to, t + o.left / (r * crew));
        for (const q of L) if (q.c < c && q.from > t && q.from < e && q.left > 0) e = q.from;
        if (o) o.left -= (e - t) * r * crew;
        s += c * (weight(e, H) - weight(t, H));
        t = e;
      }
      each[g] = { c: L.find((q) => q.from <= 0 && q.to > 0)?.c ?? none };
      sum += s * share;
    }
    return { sum, each };
  };
  const roomOf = (like, k, i) => Math.min(A.keeps(k, i)?.kept ?? 0, C.kinds[like].holds ?? Infinity);
  const load = (q) => (q.in ?? []).reduce((s, c) => s + c.n, 0);
  // 앞날을 바꾸는 걸음들: 무엇을 무엇에 대면 표가 어떻게 달라지나. { key, at, min, after(t 분 뒤에 했을 때의 표) , plan }
  const moves = (m, T) => {
    const p = m.self.p,
      b = base(m),
      L = [],
      /* 살림에 쓰이는 것들: 어느 느낌의 길에든 드는 것 */ use = new Set(needs(m).flatMap((g) => ways(m, T, g, b).flatMap((o) => [o.t, o.make?.a, o.make?.b])).filter((o) => o?.s)),
      hand = (i) => m.self.hands.findIndex((q) => kin(q) === i);
    const cost = (a, i, to) => {
      const h = hand(i);
      return h >= 0 ? { h, min: walk(p, to) + HAND } : { h, min: walk(p, a.p) + walk(a.p, to) + 2 * HAND };
    };
    for (const f of use) {
      if (f.s.in || f.grown) continue;
      /* 없어질 것 위에 무엇을 대면 오래가더라 */ if (f.to < ALL && !lid(m, f.s))
        for (const r of A.lines(f.kin)) {
          if (!r.back || !A.grips(r.b) || r.back.at / 60 <= f.to) continue;
          const a = T.filter((q) => q.kin === r.b && !q.s.in && !X.sour(m, 'grip', q.p, q.s.like)).sort((c, d) => walk(p, c.p) + walk(c.p, f.p) - walk(p, d.p) - walk(d.p, f.p))[0];
          if (!a && hand(r.b) < 0) continue;
          const { h, min } = cost(a, r.b, f.p);
          L.push({ key: { on: spot(f.p) }, at: f.p, min, after: (t) => (t + min > f.to ? null : T.map((q) => (q === f ? { ...q, to: t + min + r.back.at / 60 } : q))), plan: () => bring(m, h, a, f, 1) });
        }
      /* 먼 것을 사는 데 가까이. 손에 안 잡히는 것은 담기더라는 것에 담아서 */ if (gap(f.p, b) < 1.5 * LAY) continue;
      if (A.grips(f.kin) && !f.s.shore && A.eats(f.kin)) {
        const { h, min } = cost(f, f.kin, b);
        L.push({ key: { near: f.s.like }, at: f.p, min, after: (t) => [...T.filter((q) => q !== f), { ...f, p: beside(b), from: t + min }], plan: () => bring(m, h, f, null, 0) });
      } else if (flows(f.s) && A.eats(f.kin)) {
        const h = m.self.hands.findIndex((q) => A.keeps(f.kin, kin(q))?.later > 0.9),
          V = T.filter((q) => !q.s.in && A.grips(q.kin) && A.keeps(f.kin, q.kin)?.later > 0.9 && !X.sour(m, 'grip', q.p, q.s.like)).sort((c, d) => walk(p, c.p) + walk(c.p, f.p) - walk(p, d.p) - walk(d.p, f.p))[0];
        if (h < 0 && !V) continue;
        const v = h >= 0 ? m.self.hands[h] : { like: V.s.like, in: V.s.look?.in ?? (V.s.i !== undefined ? C.holds.get(V.s.i) : null) },
          room = roomOf(v.like, f.kin, h >= 0 ? kin(v) : V.kin),
          has = load(v),
          /* 떠 보니 더 안 들어가거나 거의 찼다 */ full = h >= 0 && (has > 0.85 * room || m.fails.some((q) => q.do === 'grip' && q.like === f.s.like && m.t - q.t < 600 && has > 0.05)),
          min = full ? walk(p, b) + HAND : h >= 0 ? walk(p, f.p) + walk(f.p, b) + 2 * HAND : walk(p, V.p) + walk(V.p, f.p) + walk(f.p, b) + 3 * HAND,
          R = needs(m).reduce((s, g) => s + (A.eats(f.kin)[g] < 0 ? (rise(g) * X.who.crew(m)) / -A.eats(f.kin)[g] : 0), 0),
          old = V && T.filter((q) => q.s.in && gap(q.p, V.p) < 0.05);
        L.push({ key: { near: f.s.like }, at: f.p, min, after: (t) => [...T.filter((q) => !old?.includes(q)).map((q) => (q.s.in && !q.s.shore && q.kin === f.kin ? { ...q, n: Math.max(0, q.n - R * t) } : q)), { s: { like: f.s.like, in: 1 }, kin: f.kin, p: beside(b), n: room, from: t + min, to: Infinity }], plan: () => draw(m, h, V, f, full) });
      }
    }
    /* 무엇을 무엇에 대면 쓰이는 딴것이 되더라 */ for (const j of A.all()) {
      if (!needs(m).some((g) => A.eats(j)?.[g] < 0)) continue;
      const w = makes(m, T, j, p);
      if (!w || T.some((q) => q.kin === j && q.grown)) continue;
      L.push({ key: { on: spot(w.b.p) }, at: w.b.p, min: w.min, after: (t) => (t + w.min > w.b.to ? null : [...T.map((q) => (q === w.a ? { ...q, n: q.n - 1 } : q)), { ...w.a, kin: j, p: w.b.p, n: 1, from: t + w.min + w.wait, to: Infinity }]), plan: () => join(m, w) });
    }
    return L;
  };
  const spot = (p) => p.map((v) => Math.round(v * 2));
  const toward = (m, p, d) => {
    const n = Math.max(0.05, gap(m.self.p, p));
    return [p[0] + ((m.self.p[0] - p[0]) / n) * d, C.y(p[0], p[2]) ?? p[1], p[2] + ((m.self.p[2] - p[2]) / n) * d];
  };
  const take = (m, s, n = 1) => {
    const P = W.reach(m, s.p, s);
    return P && [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: s.p, like: s.like }, n } }];
  };
  // 무엇을 거기로. f 위나 곁, 없으면 사는 데
  const bring = (m, h, a, f, over) => {
    const to = f ? f.p : base(m);
    if (h < 0) return W.near(m, to, 1.2) && take(m, a.s, flows(a.s) ? a.n : Math.min(a.n, BITES));
    const o = m.self.hands[h],
      q = over ? [to[0], to[1] + C.form({ like: f.s.like }).top, to[2]] : f ? to : null;
    if (q) {
      const P = W.reach(m, q);
      return P && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: q } } }];
    }
    const P = W.near(m, to, 1.2);
    if (!P) return null;
    const e = P.at(-1) ?? m.self.p,
      n = Math.max(0.1, gap(e, to));
    return [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: [e[0] - ((e[0] - to[0]) / n) * 0.5, e[1], e[2] - ((e[2] - to[2]) / n) * 0.5] }, ...(o.n > 1 ? { n: o.n } : {}) } }];
  };
  const draw = (m, h, V, f, full) => {
    if (full) return bring(m, h, null, null, 0);
    const P = W.reach(m, f.p, f.s);
    if (!P) return null;
    if (h < 0) return take(m, V.s);
    return [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { p: f.p, like: f.s.like }, to: { in: { hand: h } } } }];
  };
  // 무엇을 무엇 곁이나 위에. 덮여 있으면 먼저 걷는다
  const join = (m, w) => {
    const h = m.self.hands.findIndex((q) => kin(q) === w.r.a);
    if (w.lid) {
      const i = m.self.hands.findIndex((q) => q.like === w.lid.like);
      return i >= 0 ? [{ act: { do: 'join', how: 'lay', what: { hand: i }, to: { p: toward(m, w.b.p, ASIDE) } } }] : take(m, w.lid, w.lid.n);
    }
    if (h < 0) return W.reach(m, w.b.p) && take(m, w.a.s);
    const f = C.form({ like: m.self.hands[h].like }),
      g = C.form({ like: w.b.s.like }),
      to = w.r.put.over ? [w.b.p[0], w.b.p[1] + g.top, w.b.p[2]] : toward(m, w.b.p, (f.wide + g.wide) / 4 + (w.r.put.gap ?? 0)),
      P = W.reach(m, to);
    return P && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h }, n: 1, to: { p: to } } }];
  };
  const cand = (m, x) => {
    const G = m.self.g,
      v = now(m),
      p = m.self.p,
      T = world(m),
      Z = living(m, T),
      wait = [];
    /* 내 몸을 댄다: 지금 못 견디는 것마다 가장 나은 길 */ for (const g of Object.keys(G)) {
      const r0 = (A.bare('stand', sky(m))[g] ?? 0) / 60,
        c = Z.each[g]?.c ?? 0;
      let best = null;
      for (const o of [...m.self.hands.map((q, i) => ({ q, i, e: A.eats(kin(q)) })).filter((q) => q.e?.[g] < 0).map(({ q, i, e }) => ({ hand: i, t: { s: { like: q.like, n: q.n ?? 1 }, n: q.n ?? 1, p }, min: HAND + (e.sec ?? 0) / 60, sec: (e.sec ?? 0) / 60, eat: 1, a: -e[g], bad: harm(e, g), from: 0, to: Infinity })), ...ways(m, T, g, p)]) {
        if (o.eat && !o.self && m.self.belly >= STUFFED) continue;
        if (o.from >= o.to) continue;
        const D = o.min + (o.make ? o.make.wait + walk(o.make.b.p, p) : o.from),
          at = Math.max(0, G[g] + r0 * D),
          /* 삼키는 만큼 */ n = o.self ? 1 : o.eat ? (flows(o.t?.s ?? o.make.a.s) ? Math.min(o.t.n, Math.max(0.1, Math.min(GULP, at / o.a))) : Math.max(1, Math.min(BITES, Math.floor(o.make ? 1 : o.t.n), Math.round(at / o.a)))) : 0,
          y = o.eat ? Math.max(0, at - o.a * n) : 0,
          cool = o.eat ? o.sec * (n - 1) : at / o.rate,
          all = v * (o.min + (o.eat ? o.sec * (n - 1) : 0)) + pile(G[g], r0, D) + (o.eat ? 0 : pile(at, -o.rate, cool)) + (r0 > 0 ? c * (y / r0) : 0) + o.bad;
        if (!best || all < best.all) best = { all, o, n, D: D + cool, K: usual(m) * o.min + o.bad / 50 };
      }
      if (!best) {
        /* 줄일 길을 하나도 모르면 찾아 나선다: 오래 안 가 본 데와 안 본 데 */ if (Z.each[g] && press(G[g]) > c && [...A.all()].some((j) => A.eats(j)?.[g] < 0 || A.by(j).some((o) => o.e[g] < 0))) seek(m, x, g, r0);
        continue;
      }
      const { o, n } = best,
        due = r0 > 0 ? cycle(best.K, r0) : null;
      if (due) wait.push(o.from > 0 && !o.make ? o.from : (due.at - G[g]) / r0);
      if (due ? press(G[g]) <= due.c : pile(G[g], r0, DAY / 4) <= best.all) continue;
      /* 곧 될 것을 기다린다 */ if (!o.make && o.from > 0) continue;
      x.need(g, { D: best.D, loss: (t) => pile(G[g], r0, t) }, () => (o.self ? [{ act: { do: 'part', how: 'drop', what: { gut: 1 } } }] : o.make ? join(m, o.make) : o.eat ? eat(m, o, n) : stay(m, o)), o.self ? { self: 1 } : o.hand !== undefined ? { hand: o.hand } : { at: spot((o.t ?? o.make.b).p) }, o.self ? undefined : (o.t ?? o.make.b).p);
    }
    /* 무엇을 무엇에 댄다: 앞으로 드는 것이 주는 만큼. 조금 뒤가 더 나으면 그때까지 둔다 */ const best = new Map();
    for (const o of moves(m, T)) {
      const gain = WHEN.map((t) => {
          const N = o.after(t);
          return N ? Z.sum - living(m, N).sum - (t ? usual(m) : v) * o.min : 0;
        }),
        top = Math.max(...gain);
      if (!(gain[0] > 0)) continue;
      if (gain[0] < top - 1e-6) {
        wait.push(WHEN[gain.indexOf(top)]);
        continue;
      }
      const k = JSON.stringify(o.key);
      if (!best.has(k) || best.get(k).gain[0] < gain[0]) best.set(k, { ...o, gain });
    }
    for (const o of best.values())
      x.need('for', {
        D: o.min,
        loss: (t) => {
          const i = Math.max(0, WHEN.findLastIndex((n) => n <= t - o.min + 1e-9)),
            a = o.gain[i],
            b = o.gain[Math.min(i + 1, WHEN.length - 1)],
            w = i + 1 < WHEN.length ? Math.max(0, Math.min(1, (t - o.min - WHEN[i]) / (WHEN[i + 1] - WHEN[i]))) : 0;
          return o.gain[0] - Math.max(0, a + (b - a) * w);
        },
      }, o.plan, o.key, o.at);
    /* 눕거나 앉는다 */ for (const pose of ['lie', 'sit']) {
      const e = A.bare(pose, sky(m)),
        L = Object.keys(e).filter((g) => e[g] < 0 && G[g] > 0);
      if (!L.length || harm(Object.fromEntries(Object.entries(e).filter(([g]) => g === 'hurt' || g === 'sick')), '')) continue;
      const D = pose === 'lie' && A.sleeps(sky(m)) ? A.sleeps(sky(m)) : Math.max(10, ...L.map((g) => (G[g] / -e[g]) * 60)),
        q = L.reduce((s, g) => s + pile(G[g], (A.bare('stand', sky(m))[g] ?? 0) / 60, 60), 0);
      if (q > lazy(m) * HAND) x.need(L.sort((a, c) => press(G[c]) - press(G[a]))[0], { D, loss: (t) => L.reduce((s, g) => s + pile(G[g], (A.bare('stand', sky(m))[g] ?? 0) / 60, t), 0) }, () => [...(m.self.pose === pose ? [] : [{ act: { do: 'pose', pose } }]), { act: { do: 'rest' }, for: pose === 'lie' ? 28800 : 600 }], { pose });
    }
    /* 할 것이 없으면 다음에 무엇이 아쉬워질 때까지 있는다 */ if (!x.L.length) x.need('rest', { D: 1, loss: () => 0 }, () => [...(m.self.pose === 'stand' ? [{ act: { do: 'pose', pose: 'sit' } }] : []), { act: { do: 'rest' }, for: Math.round(60 * Math.max(1, Math.min(60, ...wait.filter((n) => n > 0)))) }], {});
  };
  const eat = (m, o, n) => {
    const s = o.t.s;
    if (o.hand !== undefined) return [{ act: { do: 'gulp', what: { hand: o.hand, like: s.like }, n } }];
    const P = W.reach(m, s.p, s),
      what = { p: s.p, like: s.like };
    if (!P) return null;
    if (flows(s)) return [...X.go(m, P), { act: { do: 'gulp', what, n } }];
    return [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what, n } }, { act: { do: 'gulp', what: { hand: 0, like: s.like }, n } }];
  };
  const stay = (m, o) => {
    const p = o.t.p;
    if (Math.abs(gap(m.self.p, p) - o.gap) < 0.35 && m.self.pose === 'sit') return [{ act: { do: 'rest' }, for: 600 }];
    const P = W.near(m, p, o.gap + 0.3, (a, y, z) => gap([a, y, z], p) > o.gap - 0.35);
    return P && [...X.go(m, P), { act: { do: 'pose', pose: 'sit' } }, { act: { do: 'rest' }, for: 600 }];
  };
  const seek = (m, x, g, r) => {
    const p = m.self.p,
      E = X.edge(m).filter((q) => !X.sour(m, 'way', q.p)),
      Q = m.places.map((q, k) => ({ k, p: q.p, old: m.t - (m.been[k] ?? -1e6) })).filter((q) => q.old > 3600 && !X.sour(m, 'way', q.p)).sort((a, c) => walk(p, a.p) - a.old / 7200 - (walk(p, c.p) - c.old / 7200))[0],
      o = { loss: (t) => pile(m.self.g[g], r, t) };
    if (Q) x.need(g, { ...o, D: walk(p, Q.p) + 1 }, () => ((P) => P && [...X.go(m, P), { act: { do: 'rest' }, for: 5 }])(W.near(m, Q.p, 1.2)), { place: Q.k }, Q.p);
    else if (E.length) x.need(g, { ...o, D: walk(p, E[0].p) + 1 }, () => X.roam(m, E, 5), { edge: 1 });
  };
  return {
    cand,
    // 눈으로 둘러본 데는 가 본 데다. 고르기만 하고 못 간 데는 아니다
    round: (m, v) => {
      for (const [k, q] of m.places.entries()) if ((q.p[0] - m.self.p[0]) * (q.p[0] - m.self.p[0]) + (q.p[2] - m.self.p[2]) * (q.p[2] - m.self.p[2]) < Math.max(1.5, q.r * 0.8) * Math.max(1.5, q.r * 0.8)) m.been[k] = v.t;
      /* 곁까지 와서 둘러보았는데도 안 보이는 데는 볼 것이 없는 데다 */ for (const q of X.edge(m)) if (gap(m.self.p, [q.p[0], m.self.p[1], q.p[2]]) < 2.2) m.when[q.cell] = v.t;
      return 0;
    },
  };
};
