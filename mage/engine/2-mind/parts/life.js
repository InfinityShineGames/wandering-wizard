// 사는 일. 몸의 느낌마다 그것을 줄이는 아는 길들을 견주고, 앞으로 사는 데 드는 것이 줄어들 일을 찾는다(docs/MIND.md 5절)
// 무엇을 할지의 목록이 없다. 겪은 줄(lore)에서 느낌을 줄이는 것을 찾아 거기 닿는 몸짓을 거꾸로 잇는다
import { press, pile, cycle, toil, weight, ALL } from '../worth.js';
import { once } from '../once.js';
import { darkAt } from '../../0-kernel/day.js';
import { STUFFED } from '../../0-kernel/body.js';
import { gap } from '../memory.js';
const PACE = 81 /* 걷는 빠르기(m/분) */,
  BEND = 1.25 /* 길은 곧은 거리보다 이만큼 길다고 어림한다 */,
  DAY = 1440,
  /* 어디 있는지 모르는 것을 찾는 데 드는 분. 잠정 */ SEEK = 90,
  /* 집었다 놓고 삼키는 데 드는 분. 잠정 */ HAND = 0.4,
  /* 이만큼은 닮아야 그것으로 친다. 잠정 */ SURE = 0.6,
  NEAR = 4,
  /* 이 안이면 대어 있는 것으로 본다(m) · 이 안이면 덮은 것으로 본다 · 걷은 것을 이만큼 옆에 놓는다. 잠정 */ TOUCH = 0.45,
  COVER = 0.2,
  ASIDE = 0.7;
export const make = (C, M, W, X) => {
  const A = C.lore;
  if (!A) return {};
  const walk = (a, b) => (gap(a, b) * BEND) / PACE,
    // 믿는 것들. 지금의 모습과 겪은 것 가운데 무엇을 닮았는지를 붙인다
    things = (m) => once(m, 'things', () => X.stock(m).map((s) => {
        const o = s.i !== undefined ? m.look[s.i] : m.more.find((q) => q.id === s.id)?.look,
          l = s.in ? o?.in?.find((c) => c.like === s.like) : o,
          k = A.kin({ like: s.like, n: s.n, look: l });
        return { ...s, look: l, kin: k.sure >= SURE ? k.i : -1, from: s.id === undefined ? m.born : (m.more.find((q) => q.id === s.id)?.from ?? m.t) };
      })),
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
    sky = (m) => (darkAt((m.t % 86400) / 3600) > 0.7 ? '밤' : '낮');
  // 아무것도 안 하면 분마다 오르는 만큼
  const rise = (m, g) => Math.max(0, (A.bare('stand', sky(m))[g] ?? 0) / 60);
  // 가장 싼 길부터 다 쓸 때까지 쓰고 다음 길로 간다고 볼 때, 앞으로 사는 데 드는 것. L [{ K, all 다 하면 주는 만큼 }]
  const cost = (m, r, L) => {
    const H = ahead(m);
    let t = 0,
      s = 0,
      first = null;
    for (const o of [...L].sort((a, b) => a.K - b.K)) {
      const c = cycle(o.K, r).c,
        e = Math.min(ALL, t + o.all / r);
      first ??= c;
      s += c * (weight(e, H) - weight(t, H));
      t = e;
      if (t >= ALL) return { c: first, sum: s };
    }
    const c = cycle(usual(m) * SEEK, r).c;
    return { c: first ?? c, sum: s + c * (weight(ALL, H) - weight(t, H)) };
  };
  // 삼키는 것들. 느낌 g 를 줄이는 길마다 { s, a 하나에 주는 만큼, K 한 번에 드는 것, all }
  const meals = (m, g) => {
    const b = base(m),
      u = usual(m);
    return things(m)
      .filter((s) => A.eats(s.kin)?.[g] < 0 && !X.sour(m, C.kinds[s.like].flows ? 'gulp' : 'grip', s.p, s.like))
      .map((s) => {
        const e = A.eats(s.kin);
        return { s, a: -e[g], /* 하나 삼키는 데 드는 분 */ min: (e.sec ?? 0) / 60, K: u * (2 * walk(b, s.p) + HAND), all: s.shore ? Infinity : -e[g] * s.n };
      });
  };
  // 그것을 덮은 것. 덮어 두면 오래가더라는 것으로 안다 { s 덮은 것, keep 덮은 뒤로 사는 분 }
  const under = (m, f) => {
    for (const s of things(m)) {
      if (s === f || s.in || gap(s.p, f.p) > COVER) continue;
      const r = A.lines(f.kin).find((q) => q.b === s.kin && q.back);
      if (r) return { s, keep: r.back.at / 60 };
    }
    return null;
  };
  // 이대로 두면 몇 분 뒤에 없어지거나 꺼지나
  const lasts = (m, f) => {
    const u = under(m, f);
    if (u) return Math.max(0, u.keep - (m.t - u.s.from) / 60);
    return Math.max(0, A.ends(f.kin) - (m.t - f.t) / 60);
  };
  // 이런 것이 되게 하는 가장 싼 길: 무엇을 무엇 곁에 대면 되더라. { r 그 줄, a 댈 것, b 거기 있는 것, min 손 가는 분, wait 되기까지의 분, held 벌써 손에 있나, laid 벌써 대어 있나 }
  const makes = (m, j) => {
    const T = things(m),
      p = m.self.p;
    let best = null;
    for (const r of A.made(j)) {
      if (r.b === undefined || r.put.gap > 0.5 || !A.grips(r.a)) continue;
      const near = r.put.gap ?? 0;
      for (const b of T.filter((s) => s.kin === r.b && lasts(m, s) > 0)) {
        const lid = under(m, b)?.s,
          h = m.self.hands.findIndex((q) => A.kin({ like: q.like, look: q }).i === r.a),
          on = T.find((s) => s.kin === r.a && s !== b && gap(s.p, b.p) < TOUCH + near),
          a = on ?? (h >= 0 ? { p } : T.filter((s) => s.kin === r.a && s.n >= 0.95 && !X.sour(m, 'grip', s.p, s.like)).sort((c, d) => walk(p, c.p) + walk(c.p, b.p) - walk(p, d.p) - walk(d.p, b.p))[0]);
        if (!a) continue;
        const min = on ? 0 : walk(p, a.p) + walk(a.p, b.p) + (h >= 0 ? HAND : 2 * HAND) + (lid ? 2 * HAND : 0);
        if (!best || min < best.min) best = { r, a, b, min, wait: r.at / 60, held: h, laid: on ? 1 : 0, lid };
      }
    }
    return best;
  };
  // 그 길의 첫 걸음
  const lay = (m, w) => {
    /* 덮여 있으면 걷고 나서 댄다 */ if (w.lid) {
      const i = m.self.hands.findIndex((q) => q.like === w.lid.like && !q.lit);
      if (i >= 0) {
        const n = Math.max(0.05, gap(m.self.p, w.b.p)),
          to = [w.b.p[0] + ((m.self.p[0] - w.b.p[0]) / n) * ASIDE, C.y(w.b.p[0], w.b.p[2]) ?? w.b.p[1], w.b.p[2] + ((m.self.p[2] - w.b.p[2]) / n) * ASIDE];
        return [{ act: { do: 'join', how: 'lay', what: { hand: i }, to: { p: to } } }];
      }
      const P = W.reach(m, w.lid.p, w.lid);
      return P && [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: w.lid.p, like: w.lid.like }, n: w.lid.n } }];
    }
    if (w.held < 0) {
      const P = W.reach(m, w.a.p, w.a);
      return P && [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: w.a.p, like: w.a.like }, n: 1 } }];
    }
    const o = m.self.hands[w.held],
      f = C.form({ like: o.like }),
      g = C.form({ like: w.b.like }),
      n = Math.max(0.05, gap(m.self.p, w.b.p)),
      d = w.r.put.over ? 0 : (f.wide + g.wide) / 2 / 2 + (w.r.put.gap ?? 0),
      to = [w.b.p[0] + ((m.self.p[0] - w.b.p[0]) / n) * d, w.b.p[1] + (w.r.put.over ? g.top : 0), w.b.p[2] + ((m.self.p[2] - w.b.p[2]) / n) * d],
      P = W.reach(m, to);
    return P && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: w.held }, n: 1, to: { p: to } } }];
  };
  // 곁에 있으면 느낌 g 가 주는 데들 { p 거기, gap, e 분마다의 달라짐, make 먼저 만들 것 }
  const beside = (m, g) => {
    const L = [];
    for (const s of things(m)) for (const o of A.by(s.kin)) if (o.gap !== undefined && o.e[g] < 0) L.push({ p: s.p, gap: o.gap, e: o.e });
    for (const j of A.all()) {
      const by = A.by(j).filter((o) => o.gap !== undefined && o.e[g] < 0);
      if (!by.length) continue;
      const w = makes(m, j);
      if (w) for (const o of by) L.push({ p: w.b.p, gap: o.gap, e: o.e, make: w });
    }
    return L;
  };
  const eat = (m, s, n) => {
    const P = W.reach(m, s.p, s),
      what = { p: s.p, like: s.like };
    if (!P) return null;
    if (C.kinds[s.like].flows) return [...X.go(m, P), { act: { do: 'gulp', what, n } }];
    return [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what, n } }, { act: { do: 'gulp', what: { hand: 0, like: s.like }, n } }];
  };
  const cand = (m, x) => {
    const G = m.self.g,
      v = now(m),
      b = base(m),
      p = m.self.p,
      wait = [];
    for (const g of ['thirst', 'hunger']) {
      const r = rise(m, g),
        L = meals(m, g),
        C0 = cost(m, r, L);
      /* 지금 줄이기: 길마다 여기서 들렀다 가는 데 드는 것으로 견준다 */ let best = null;
      if (m.self.belly < STUFFED)
        for (const o of L) {
          const flows = C.kinds[o.s.like].flows,
            n = flows ? Math.min(o.s.n, Math.max(0.1, Math.min(1.2, G[g] / o.a))) : Math.max(1, Math.min(3, Math.floor(o.s.n), Math.round(G[g] / o.a))),
            D = walk(p, o.s.p) + HAND + o.min * n,
            K = usual(m) * (Math.max(0, walk(p, o.s.p) + walk(o.s.p, b) - walk(p, b)) + HAND + o.min * n),
            y = Math.max(0, G[g] + r * D - o.a * n),
            T = v * D + pile(G[g], r, D) + C0.c * (y / r),
            q = cycle(K, r);
          if (!best || T < best.T) best = { T, o, n, D, q };
        }
      if (best) {
        if (press(G[g]) > best.q.c) x.need(g, { D: best.D, loss: (t) => pile(G[g], r, t) }, () => eat(m, best.o.s, best.n), { like: best.o.s.like, p: best.o.s.p.map((e) => Math.round(e * 2)) }, best.o.s.p);
        wait.push((best.q.at - G[g]) / r);
      }
      /* 줄일 길을 하나도 모르면 찾아 나선다: 오래 안 가 본 데와 안 본 데 */ if (!best && !m.self.hands.some((q) => A.eats(A.kin({ like: q.like, look: q }).i)?.[g] < 0) && press(G[g]) > C0.c) {
        const E = X.edge(m).filter((q) => !X.sour(m, 'way', q.p)),
          Q = m.places.map((q, k) => ({ k, p: q.p, old: m.t - (m.been[k] ?? -1e6) })).filter((q) => q.old > 3600 && !X.sour(m, 'way', q.p)).sort((a, c) => walk(p, a.p) - a.old / 7200 - (walk(p, c.p) - c.old / 7200))[0];
        if (Q) x.need(g, { D: walk(p, Q.p) + 1, loss: (t) => pile(G[g], r, t) }, () => ((P) => P && [...X.go(m, P), { act: { do: 'rest' }, for: 5 }])(W.near(m, Q.p, 1.2)), { place: Q.k }, Q.p);
        else if (E.length) x.need(g, { D: walk(p, E[0].p) + 1, loss: (t) => pile(G[g], r, t) }, () => X.roam(m, E, 5), { edge: 1 });
      }
      /* 가까이 가져다 두기: 흐르는 것을 속 빈 것에 담아 온다. 그만큼 앞으로 드는 것이 준다 */ for (const o of L) {
        if (!C.kinds[o.s.like].flows || (!o.s.shore && o.s.n < 5) || gap(o.s.p, b) < NEAR) continue;
        const h = m.self.hands.findIndex((q) => A.keeps(o.s.kin, A.kin({ like: q.like, look: q }).i)?.later > 0.9),
          V = h >= 0 ? null : things(m).filter((s) => !s.in && A.keeps(o.s.kin, s.kin)?.later > 0.9 && !X.sour(m, 'grip', s.p, s.like)).sort((c, d) => walk(p, c.p) + walk(c.p, o.s.p) - walk(p, d.p) - walk(d.p, o.s.p))[0];
        if (h < 0 && !V) continue;
        const crew = X.who.crew(m),
          like = h >= 0 ? m.self.hands[h].like : V.like,
          room = A.keeps(o.s.kin, h >= 0 ? A.kin({ like, look: m.self.hands[h] }).i : V.kin).kept,
          full = h >= 0 ? (m.self.hands[h].in ?? []).reduce((s, c) => s + c.n, 0) : 0,
          have = L.filter((q) => q !== o && gap(q.s.p, b) < NEAR).reduce((s, q) => s + q.s.n, 0),
          D = (full > 0.5 * room ? walk(p, b) : h >= 0 ? walk(p, o.s.p) + walk(o.s.p, b) + HAND : walk(p, V.p) + walk(V.p, o.s.p) + walk(o.s.p, b) + 2 * HAND) + HAND,
          one = { K: usual(m) * (2 * (2 / PACE) + HAND), all: o.a * room },
          /* 식구의 몫은 가까운 만큼 */ R = r * crew,
          gain = (1 + 0.6 * (crew - 1)) * (cost(m, R, L).sum - cost(m, R, [...L, one]).sum),
          last = (have * o.a) / R,
          slow = (cycle(o.K, r).c - cycle(one.K, r).c) * (1 + 0.6 * (crew - 1));
        if (gain <= v * D) continue;
        /* 아직 남았으면 다 쓰고 한 번에 길어 오는 것이 낫다. 지금이 나중보다 덜 힘들 때만 앞당긴다 */ if (h < 0 && last > D && v / usual(m) > 1 - have / room) {
          wait.push(last - D);
          continue;
        }
        x.need(g, { D, loss: (t) => slow * Math.max(0, t - last) }, () => {
          if (h >= 0 && full > 0.5 * room) {
            const P = W.near(m, b, 1.2);
            if (!P) return null;
            const e = P.at(-1) ?? p,
              n = Math.max(0.1, gap(e, b));
            return [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: [e[0] + ((e[0] - b[0]) / n) * 0.5, e[1], e[2] + ((e[2] - b[2]) / n) * 0.5] } } }];
          }
          if (h >= 0) {
            const P = W.reach(m, o.s.p, o.s);
            return P && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { p: o.s.p, like: o.s.like }, to: { in: { hand: h } } } }];
          }
          const P = W.reach(m, V.p, V);
          return P && [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: V.p, like: V.like }, n: 1 } }];
        }, { bring: o.s.like }, o.s.p);
      }
    }
    /* 곁에 있으면 풀리는 것. 지금 있는 것 곁으로 가거나, 더 나은 것을 만들어 그 곁으로 간다 */ for (const g of ['cold']) {
      if (!(G[g] > 0)) continue;
      const r = (A.bare('sit', sky(m))[g] ?? 0) / 60;
      let best = null;
      for (const o of beside(m, g)) {
        const k = r + o.e[g] / 60;
        if (k >= 0) continue;
        const a = o.make?.min ?? 0,
          w = o.make?.wait ?? 0,
          go = o.make ? 0 : Math.max(0, walk(p, o.p) - o.gap / PACE),
          far = G[g] + r * (a + w + go),
          D = a + w + go + far / -k,
          /* 데고 다치는 만큼은 그대로 남는다 */ hurt = Object.keys(o.e).reduce((s, n) => s + (o.e[n] > 0 ? press((o.e[n] / 60) * (far / -k)) * DAY : 0), 0),
          T = v * (a + go) + pile(G[g], r, a + w + go) + pile(far, k, far / -k) + hurt;
        if (!best || T < best.T) best = { T, o, D, go: a + go };
      }
      if (best && pile(G[g], r, DAY / 4) > best.T) {
        const { o } = best,
          w = o.make;
        x.need(g, { D: best.D, loss: (t) => pile(G[g], r, t) }, () => {
          if (w && !w.laid) return lay(m, w);
          const n = gap(p, o.p);
          if (Math.abs(n - o.gap) < 0.35 && m.self.pose === 'sit') return [{ act: { do: 'rest' }, for: 600 }];
          const P = W.near(m, o.p, o.gap + 0.3, (a, y, z) => Math.abs(gap([a, y, z], o.p) - o.gap) < 0.35 || gap([a, y, z], o.p) > o.gap);
          return P && [...X.go(m, P), { act: { do: 'pose', pose: 'sit' } }, { act: { do: 'rest' }, for: 600 }];
        }, { by: o.p.map((e) => Math.round(e * 2)), ...(w && !w.laid ? { make: 1 } : {}) }, o.p);
      }
    }
    /* 쓰이는 것이 없어지지 않게: 없어지면 다시 얻는 데 드는 만큼 잃는다. 덮어 두거나, 새것으로 이어 준다 */ for (const f of things(m)) {
      if (!A.lines(f.kin).some((r) => r.back) || !A.by(f.kin).length) continue;
      const T = lasts(m, f);
      if (T === Infinity || T <= 0) continue;
      const H = ahead(m),
        /* 다시 얻는 길: 같은 것이 있는 다른 데 */ far = things(m).filter((s) => s !== f && s.kin === f.kin && lasts(m, s) > 0).map((s) => 2 * walk(f.p, s.p) + 4 * HAND),
        V = (usual(m) * Math.min(SEEK, ...far)) / (1 + T / H);
      let best = null;
      const put = (min, more, plan) => {
        const c = (v * min) / more;
        if (more > T && v * min < V && (!best || c < best.c)) best = { c, min, plan };
      };
      if (!under(m, f))
        for (const r of A.lines(f.kin)) {
          if (!r.back) continue;
          const h = m.self.hands.findIndex((q) => A.kin({ like: q.like, n: q.n, look: q }).i === r.b),
            s = h >= 0 ? null : things(m).filter((q) => q.kin === r.b && !q.in && A.grips(r.b) && !X.sour(m, 'grip', q.p, q.like)).sort((a, c) => walk(p, a.p) - walk(p, c.p))[0];
          if (h < 0 && !s) continue;
          const w = { r: { put: { over: 1 } }, a: s, b: f, held: h };
          put((s ? walk(p, s.p) + walk(s.p, f.p) + HAND : walk(p, f.p)) + HAND, r.back.at / 60, () => lay(m, w));
        }
      const j = makes(m, f.kin);
      if (j && j.b === f && !j.laid) put(j.min, T + j.wait + lasts(m, { ...f, t: m.t }), () => lay(m, j));
      if (best) x.need('keep', { D: best.min, loss: (t) => (t > T ? V : 0) }, best.plan, { of: f.p.map((e) => Math.round(e * 2)) }, f.p);
    }
    /* 눕고 앉아 푸는 것 */ for (const pose of ['lie', 'sit']) {
      const e = A.bare(pose, sky(m)),
        L = Object.keys(e).filter((g) => e[g] < 0 && G[g] > 0 && g !== 'cold');
      if (!L.length) continue;
      const D = pose === 'lie' && A.sleeps(sky(m)) ? A.sleeps(sky(m)) : Math.max(...L.map((g) => (G[g] / -e[g]) * 60)),
        q = L.reduce((s, g) => s + press(G[g]), 0);
      if (q > v * 0.02) x.need(L.sort((a, c) => press(G[c]) - press(G[a]))[0], { D: Math.max(10, D), loss: (t) => L.reduce((s, g) => s + pile(G[g], (A.bare('stand', sky(m))[g] ?? 0) / 60, t), 0) }, () => [...(m.self.pose === pose ? [] : [{ act: { do: 'pose', pose } }]), { act: { do: 'rest' }, for: pose === 'lie' ? 28800 : 600 }], { pose });
    }
    /* 할 것이 없으면 다음에 무엇이 아쉬워질 때까지 있는다 */ x.need('rest', { D: 1, loss: () => 0 }, () => [...(m.self.pose === 'stand' ? [{ act: { do: 'pose', pose: 'sit' } }] : []), { act: { do: 'rest' }, for: Math.round(60 * Math.max(1, Math.min(60, ...wait.filter((n) => n > 0)))) }], {});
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
