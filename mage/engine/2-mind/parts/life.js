// 사는 일. 몸의 느낌마다 그것을 줄이는 아는 길들을 견주고, 앞으로 사는 데 드는 것이 줄어들 일을 찾는다(docs/MIND.md 5절)
// 무엇을 할지의 목록이 없다. 겪은 줄(lore)에서 느낌을 줄이는 것을 찾아 거기 닿는 몸짓을 거꾸로 잇는다
import { press, pile, cycle, toil } from '../worth.js';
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
  NEAR = 4;
export const make = (C, M, W, X) => {
  const A = C.lore;
  if (!A) return {};
  const walk = (a, b) => (gap(a, b) * BEND) / PACE,
    // 믿는 것들. 지금의 모습과 겪은 것 가운데 무엇을 닮았는지를 붙인다
    things = (m) => once(m, 'things', () => X.stock(m).map((s) => {
        const o = s.i !== undefined ? m.look[s.i] : m.more.find((q) => q.id === s.id)?.look,
          l = s.in ? o?.in?.find((c) => c.like === s.like) : o,
          k = A.kin({ like: s.like, n: s.n, look: l });
        return { ...s, look: l, kin: k.sure >= SURE ? k.i : -1 };
      })),
    base = (m) => (m.bed !== null && m.bed !== undefined ? C.first[m.bed].p : (m.places[0]?.p ?? m.self.p)),
    /* 앞날을 얼마나 내다보나(분) */ ahead = (m) => DAY * (0.4 + 1.6 * m.nature.부지런),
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
  // 가장 싼 길부터 다 쓸 때까지 쓰고 다음 길로 간다고 볼 때, 앞으로 사는 데 드는 것. L [{ K, a 한 번에 주는 만큼, all 다 하면 주는 만큼 }]
  // 먼 앞날일수록 가볍다: 무게 1 / (1 + 때/H)². 사람은 이렇게 깎아 본다(쌍곡선 할인)
  const cost = (m, r, L) => {
    const H = ahead(m),
      sum = (t) => (t === Infinity ? H : t / (1 + t / H));
    let t = 0,
      s = 0,
      first = null;
    for (const o of [...L].sort((a, b) => a.K - b.K)) {
      const c = cycle(o.K, r).c,
        e = t + o.all / r;
      first ??= c;
      s += c * (sum(e) - sum(t));
      t = e;
      if (t > 20 * H) return { c: first, sum: s };
    }
    const c = cycle(usual(m) * SEEK, r).c;
    return { c: first ?? c, sum: s + c * (H - sum(t)) };
  };
  // 삼키는 것들. 느낌 g 를 줄이는 길마다 { s, a 하나에 주는 만큼, K 한 번에 드는 것, all }
  const meals = (m, g) => {
    const b = base(m),
      u = usual(m);
    return things(m)
      .filter((s) => A.eats(s.kin)?.[g] < 0 && !X.sour(m, C.kinds[s.like].flows ? 'gulp' : 'grip', s.p, s.like))
      .map((s) => ({ s, a: -A.eats(s.kin)[g], K: u * (2 * walk(b, s.p) + HAND), all: s.shore ? Infinity : -A.eats(s.kin)[g] * s.n }));
  };
  const grams = (m) => 1 + 0.6 * (X.who.crew(m) - 1);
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
      H = ahead(m),
      out = [],
      /* q 미루면 분마다 잃는 만큼, D 걸리는 분 */ add = (what, q, D, plan, key, at) => {
        if (q > 0) x.add(what, q / Math.max(0.2, D), plan, key, at);
      };
    const wait = [];
    for (const g of ['thirst', 'hunger']) {
      const r = rise(m, g),
        L = meals(m, g),
        C0 = cost(m, r, L);
      /* 지금 줄이기: 길마다 여기서 들렀다 가는 데 드는 것으로 견준다 */ let best = null;
      if (m.self.belly < STUFFED)
        for (const o of L) {
          const D = walk(p, o.s.p) + HAND,
            K = usual(m) * Math.max(HAND, walk(p, o.s.p) + walk(o.s.p, b) - walk(p, b) + HAND),
            n = C.kinds[o.s.like].flows ? Math.min(o.s.n, Math.max(0.1, Math.min(1.2, G[g] / o.a))) : Math.max(1, Math.min(3, Math.floor(o.s.n), Math.round(G[g] / o.a))),
            y = Math.max(0, G[g] + r * D - o.a * n),
            T = v * D + pile(G[g], r, D) + C0.c * (y / r),
            c = cycle(K, r).c;
          if (!best || T < best.T) best = { T, o, n, D, c, K };
        }
      if (best) {
        add(g, press(G[g]) - best.c, best.D, () => eat(m, best.o.s, best.n), { like: best.o.s.like, p: best.o.s.p.map((e) => Math.round(e * 2)) }, best.o.s.p);
        wait.push((cycle(best.K, r).at - G[g]) / r);
      }
      /* 가까이 가져다 두기: 흐르는 것을 속 빈 것에 담아 온다. 그만큼 앞으로 드는 것이 준다 */ for (const o of L) {
        if (!C.kinds[o.s.like].flows || (!o.s.shore && o.s.n < 5) || gap(o.s.p, b) < NEAR) continue;
        const h = m.self.hands.findIndex((q) => A.keeps(o.s.kin, A.kin({ like: q.like, look: q }).i)?.later > 0.9),
          V = h >= 0 ? null : things(m).filter((s) => !s.in && A.keeps(o.s.kin, s.kin)?.later > 0.9 && !X.sour(m, 'grip', s.p, s.like)).sort((c, d) => walk(p, c.p) + walk(c.p, o.s.p) - walk(p, d.p) - walk(d.p, o.s.p))[0];
        if (h < 0 && !V) continue;
        const like = h >= 0 ? m.self.hands[h].like : V.like,
          full = h >= 0 ? (m.self.hands[h].in ?? []).reduce((s, c) => s + c.n, 0) : 0,
          room = C.kinds[like].holds,
          D = (full > 0.5 * room ? walk(p, b) : h >= 0 ? walk(p, o.s.p) + walk(o.s.p, b) + HAND : walk(p, V.p) + walk(V.p, o.s.p) + walk(o.s.p, b) + 2 * HAND) + HAND,
          one = { K: usual(m) * (2 * (2 / PACE) + HAND), all: o.a * room },
          gain = grams(m) * (C0.sum - cost(m, r * grams(m), [...L, one]).sum) - (C0.sum - cost(m, r * grams(m), L).sum) * grams(m);
        if (gain - v * D <= 0) continue;
        add(g, gain / H, D, () => {
          if (h >= 0 && full > 0.5 * room) {
            const P = W.near(m, b, 1.2);
            return P && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: [P.at(-1)?.[0] ?? p[0], b[1], (P.at(-1)?.[2] ?? p[2]) + 0.5] } } }];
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
    /* 눕고 앉아 푸는 것 */ for (const pose of ['lie', 'sit']) {
      const e = A.bare(pose, sky(m)),
        L = Object.keys(e).filter((g) => e[g] < 0 && G[g] > 0 && g !== 'cold');
      if (!L.length) continue;
      const D = Math.max(...L.map((g) => (G[g] / -e[g]) * 60)),
        q = L.reduce((s, g) => s + press(G[g]), 0);
      add(L.sort((a, c) => press(G[c]) - press(G[a]))[0], q, Math.max(10, D), () => [...(m.self.pose === pose ? [] : [{ act: { do: 'pose', pose } }]), { act: { do: 'rest' }, for: pose === 'lie' ? 28800 : 600 }], { pose });
    }
    /* 할 것이 없으면 다음에 무엇이 아쉬워질 때까지 있는다 */ x.add('rest', 1e-6, () => [...(m.self.pose === 'stand' ? [{ act: { do: 'pose', pose: 'sit' } }] : []), { act: { do: 'rest' }, for: Math.round(60 * Math.max(1, Math.min(60, ...wait.filter((n) => n > 0)))) }], {});
  };
  return { cand };
};
