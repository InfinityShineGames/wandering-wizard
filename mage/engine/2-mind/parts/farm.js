// 밭과 들. 여문 것을 거두어 오고, 심고, 물 주고, 매고, 거름을 준다. 무엇이 어떤지는 제가 본 포기에서 안다
import { cl } from '../tools.js';
import { make as house } from '../house.js';
// 한 번에 도는 둘레(m) · 하루에 한 번 보면 되는 밭일의 값. 옛 worry 의 크기(0 ~ 8)를 따랐다. 잠정
const ROUND = 9,
  CARE = 7,
  /* 한 자리에 주는 물 · 거름 · 씨(kg). 옛 한 번치를 포기 하나로 나눈 것 */ DRINK = 3,
  FEED = 0.4,
  SEED = 0.4,
  /* 밭의 형편을 본 것은 이만큼 지나면 믿지 않는다(초) */ STALE = 172800,
  /* 하루를 넘긴 뜻은 잊는다(초) */ OLD = 28800;
const at = (p) => p[0] + ' ' + p[2];
export const make = (C, M, W, X) => {
  const H = house(C, M, W, X, 'farm'),
    { gap } = X,
    /* 그 포기에서 나는 것 */ bears = (like) => C.plants.find((o) => o.kind === like)?.bears ?? [];
  const spread = (a, b) => (a[0] - b[0]) * (a[0] - b[0]) + (a[2] - b[2]) * (a[2] - b[2]);
  // 베거나 훑어야 떨어지는 줄 아는 것
  const tight = (m, like) => !!m.tight[like] || Object.keys(m.craft ?? {}).some((i) => m.craft[i].off && C.ways[i].to.some((o) => o.kind === like));
  const weedy = (k) => C.can(k, 'trash');
  // 포기에서 나는 것이 우리 집에 얼마나 아쉬운가 0 ~ 1
  const want = (m, x, like) => cl(Math.max(0, ...bears(like).map((k) => H.crave(m, x, k))) / 2, 0, 1);
  // 이 둘레에 베어 떨어뜨려 놓고 아직 안 들인 것
  const cut = (m, x, like, p) => x.stock().reduce((n, s) => (s.like === like && !s.twig && !s.in && !H.inside(m, s.p) && spread(s.p, p) < ROUND * ROUND ? n + s.n : n), 0);
  const cand = (m, x) => {
    if (!m.house) return;
    const z = H.zeal(m, x),
      S = x.stock().filter((s) => s.twig && s.n >= 0.1),
      by = {};
    for (const s of S) if (!X.sour(m, 'grip', s.p, s.like)) (by[s.like] ??= []).push(s);
    for (const like in by) {
      const L = by[like].map((s) => [gap(m.self.p, s.p), s]).sort((a, b) => a[0] - b[0] || (at(a[1].p) < at(b[1].p) ? -1 : 1)),
        c = L[0][1],
        P = L.filter(([, s]) => spread(s.p, c.p) < ROUND * ROUND),
        all = P.reduce((n, [, s]) => n + s.n, 0);
      if (weedy(like)) {
        /* 김매기: 아쉬운 것이 나는 포기 곁의 풀 */ const host = Object.values(m.field).filter((o) => P.some(([, s]) => spread(s.p, o.p) < 0.1)).map((o) => want(m, x, o.like));
        const v = CARE * Math.max(0, ...host) * cl(all / 8, 0.2, 1) * z - X.cost(m, L[0][0] + all * 1.5, x.dark) - H.BOTHER;
        x.add('김매기', v, () => next(m, { do: 'weed', like, p: c.p, t: m.t, g: v }, []), { like }, c.p, { do: 'weed', like, p: c.p, t: m.t, g: v });
        continue;
      }
      if (tight(m, like)) {
        /* 거두기: 할 줄 아는 사람만 */ const i = Object.keys(m.craft).find((j) => m.craft[j].off && C.ways[j].to[0].kind === like);
        if (i === undefined) continue;
        const k = m.craft[i],
          n = Math.min(c.n, 20),
          A = H.arm(m, x, k, c.p, like, n),
          gain = H.sum(m, x, like, n, cut(m, x, like, c.p)) * k.ok;
        if (!A) continue;
        const min = (k.J * n) / A.v / 60,
          v = gain * z + k.sk * 5 * cl(0.5 + gain / 14, 0, 1) - X.cost(m, L[0][0] + gap(c.p, m.house.p) + min, x.dark) - min * 0.015 - H.BOTHER,
          aim = { do: 'reap', w: i, like, p: c.p, t: m.t, g: gain };
        x.add('거두기', v, () => next(m, aim, []), { like, p: at(c.p) }, c.p, aim);
        continue;
      }
      if (H.flows(like)) {
        /* 낟알은 그릇에 훑어 담는다. 집의 자루까지 */ const n = Math.min(all, 6),
          gain = H.sum(m, x, like, n);
        haul(m, x, like, c, gain, z, L[0][0], n);
        continue;
      }
      const n = Math.min(all, H.fist(like)),
        gain = H.sum(m, x, like, n);
      haul(m, x, like, c, gain, z, L[0][0], n);
    }
    // 밭의 형편. 본 지 오래된 것은 모른다
    const F = Object.values(m.field).filter((o) => m.t - o.t < STALE);
    for (const [need, what, kg, ok] of [
      ['dry', '물주기', DRINK, (k) => C.can(k, 'drink') && H.flows(k)],
      ['pale', '거름주기', FEED, (k) => C.can(k, 'feed')],
      ['bare', '씨뿌리기', SEED, null],
    ]) {
      const L = F.filter((o) => o[need] && want(m, x, o.like) > 0 && !(o['did ' + need] > m.t - 43200))
        .map((o) => [gap(m.self.p, o.p), o])
        .sort((a, b) => a[0] - b[0] || (at(a[1].p) < at(b[1].p) ? -1 : 1));
      if (!L.length) continue;
      const o = L[0][1],
        kind = ok ? Object.keys(C.kinds).filter(ok).map((k) => H.from(m, x, k, (q) => !C.can(q.like, 'dung'))[0]).filter(Boolean).sort((a, b) => gap(o.p, a.p) - gap(o.p, b.p))[0]?.like : bears(o.like).find((k) => H.flows(k) && H.from(m, x, k, (q) => !q.twig).length);
      if (!kind) continue;
      const v = CARE * (need === 'bare' ? 1.6 : 1) * want(m, x, o.like) * z * cl(L.length / 6, 0.4, 1) - X.cost(m, L[0][0] * 2, x.dark) - H.BOTHER,
        aim = { do: 'give', need, like: kind, kg, p: o.p, t: m.t, g: v };
      x.add(what, v, () => next(m, aim, []), { need }, o.p, aim);
    }
  };
  const haul = (m, x, like, c, gain, z, d, n) => {
    const v = gain * z - X.cost(m, d + gap(c.p, m.house.p) + n * 0.5, x.dark) - H.BOTHER,
      aim = { do: 'pick', like, n, p: c.p, t: m.t, g: gain };
    x.add('거둬 오기', v, () => next(m, aim, []), { like }, c.p, aim);
  };
  // 집에서 이것을 담아 둘 그릇: 벌써 그것이 든 것, 아니면 빈 것
  const bin = (m, x, like) => {
    const V = x.stock().filter((o) => !o.in && C.kinds[o.like].opens && C.kinds[o.like].holds > 12 && !C.can(o.like, 'dung') && H.inside(m, o.p) && !X.sour(m, 'lay', o.p)),
      has = (o) => x.stock().filter((c) => c.in && H.near(c.p, o.p));
    return V.find((o) => has(o).some((c) => c.like === like)) ?? V.find((o) => !has(o).length && !C.first.some((h) => h.p && C.can(h.kind, 'fire') && Math.abs(h.p[0] - o.p[0]) < 0.4 && Math.abs(h.p[2] - o.p[2]) < 0.4)) ?? null;
  };
  const next = (m, a0, did) => {
    if (a0.over) return H.over(a0);
    const aim = { ...a0 },
      x = { stock: () => X.stock(m) };
    if (m.t - aim.t > OLD) return H.close(m, aim);
    const go = (acts) => (acts?.length ? { acts, aim } : H.lost(m, aim.p)),
      near = (like) => H.from(m, x, like, (s) => s.twig && spread(s.p, aim.p) < ROUND * ROUND && s.n >= 0.1),
      /* 몇 포기를 한 번에 돈다 */ picks = (like, room) => {
        const acts = [];
        let left = room,
          me = m;
        for (const s of near(like).slice(0, 4)) {
          if (left <= 0) break;
          const P = H.walk(me, s.p, s);
          if (!P) continue;
          const n = Math.min(Math.ceil(s.n), Math.ceil(left));
          acts.push(...P, { act: { do: 'join', how: 'grip', what: { p: s.p, like }, n } });
          left -= n;
          const e = P.findLast((c) => c.act.path)?.act.path.at(-1);
          if (e) me = { ...m, self: { ...m.self, p: e, pose: 'stand' } };
        }
        return acts;
      };
    if (aim.do === 'weed') {
      const n = m.self.hands.reduce((s, h) => (h.like === aim.like ? s + (h.n ?? 1) : s), 0),
        cap = H.fist(aim.like);
      const acts = n < cap ? picks(aim.like, cap - n) : [];
      if (acts.length) return go([...H.drop(m, (h) => h.like === aim.like), ...acts]);
      /* 다 뽑았거나 손이 찼다. 밭 밖에 버린다 */ if (n) {
        aim.got = 1;
        const P = W.off(m, 8, (a, b, c) => !Object.values(m.field).some((o) => spread(o.p, [a, b, c]) < 1));
        return go([...(P ? X.go(m, P) : []), ...H.drop(m)]);
      }
      /* 하나도 못 뽑았으면 헛걸음이다 */ return aim.got ? {} : null;
    }
    if (aim.do === 'give') {
      const F = Object.values(m.field).filter((o) => o[aim.need] && !(o['did ' + aim.need] > m.t - 43200) && spread(o.p, aim.p) < ROUND * ROUND && !X.sour(m, 'lay', o.p));
      for (const d of did)
        if (d.how === 'lay' && !d.no && d.act.to.p) {
          const o = Object.values(m.field).find((q) => spread(q.p, d.act.to.p) < 0.1);
          if (o) m.field[at(o.p)] = { ...o, ['did ' + aim.need]: m.t };
        }
      const L = F.filter((o) => !(m.field[at(o.p)]['did ' + aim.need] > m.t - 43200)).sort((a, b) => gap(m.self.p, a.p) - gap(m.self.p, b.p));
      if (!L.length) return H.close(m, aim, 1);
      const j = H.inHand(m, aim.like),
        has = j >= 0 ? m.self.hands[j].in.find((c) => c.like === aim.like).n : 0;
      /* 한 그릇 떠 와서 포기마다 나눠 준다 */ if (has >= aim.kg * 0.6) {
        const P = H.walk(m, L[0].p);
        return go(P && [...P, { act: { do: 'join', how: 'lay', what: { hand: j, in: aim.like }, to: { p: L[0].p }, n: aim.kg } }]);
      }
      return go(H.bring(m, x, aim.like, Math.min(8, aim.kg * L.length), { p: L[0].p }));
    }
    if (aim.do === 'reap') {
      const k = m.craft[aim.w],
        w = C.ways[aim.w];
      const T = w.to.map((o) => x.stock().find((s) => s.twig && s.like === o.kind && spread(s.p, aim.p) < 0.3 && s.n > 0.05)).find(Boolean);
      for (const d of did)
        if (d.do === 'force' && !d.no) {
          aim.worked = 1;
          if (!d.cut && T && T.t === m.t && T.like === d.act.on.like && H.near(T.p, d.act.on.p)) H.spent(m, aim.w, d, T.n);
        }
      if (!T) {
        /* 이 포기는 다 됐다. 더 있어야 하면 연장을 든 채로 곁의 포기로 간다. 떨어진 것을 나르는 것은 갈무리의 일이다 */ if (aim.worked) m.craft = { ...m.craft, [aim.w]: { ...k, n: k.n + 1 } };
        const o = near(aim.like)[0],
          g = o ? H.sum(m, x, aim.like, Math.min(o.n, 20), cut(m, x, aim.like, aim.p)) * k.ok : 0;
        return g > H.BOTHER ? next(m, { ...aim, p: o.p, g, worked: 0 }, []) : {};
      }
      const A = H.arm(m, x, k, T.p, T.like, T.n);
      if (!A) return null;
      if (A.like !== '-' && H.held(m, A.like) < 0) {
        const P = H.walk(m, A.s.p, A.s);
        return go(P && [...H.drop(m), ...P, { act: { do: 'join', how: 'grip', what: { p: A.s.p, like: A.like }, n: 1 } }]);
      }
      const P = H.walk(m, T.p, T);
      return go(P && [...H.drop(m, (h) => h.like === A.like), ...P, { act: { do: 'force', with: A.like === '-' ? null : { hand: 0, like: A.like }, on: { p: T.p, like: T.like }, dir: k.dir, size: 1 }, till: { give: 0 }, for: Math.min(5400, Math.round((k.J * T.n) / A.v) * 2) }]);
    }
    // 거둬 오기
    if (H.flows(aim.like)) {
      const b = bin(m, x, aim.like);
      if (!b || aim.laid) return H.close(m, aim, aim.laid);
      if (did.some((d) => d.how === 'lay' && !d.no && d.act.to.in?.p)) aim.laid = 1;
      if (aim.laid) return H.close(m, aim, 1);
      return go(H.bring(m, x, aim.like, aim.n, { in: { p: b.p, like: b.like } }, { ok: (s) => !H.inside(m, s.p) }));
    }
    const i = H.held(m, aim.like),
      n = i < 0 ? 0 : (m.self.hands[i].n ?? 1),
      cap = Math.min(H.fist(aim.like), aim.n);
    if (n < cap && !aim.home) {
      const acts = picks(aim.like, cap - n);
      if (acts.length) return go([...H.drop(m, (h) => h.like === aim.like), ...acts]);
    }
    if (n) {
      aim.home = 1;
      return go(H.put(m, i, C.can(aim.like, 'burn') || !(H.fills(m, aim.like) > 0) ? m.house.heap : m.house.larder));
    }
    /* 갖다 두었으면 다 한 것이고, 하나도 못 땄으면 헛걸음이다 */ return aim.home ? {} : null;
  };
  return {
    born: (m) => {
      m.field = {};
      m.tight = {};
    },
    cand,
    next,
    worth: (m, aim, x) => (m.t - aim.t > OLD ? 0 : Math.max(0.5, aim.g + 4 - X.cost(m, gap(m.self.p, aim.p), x.dark))),
    near: (m, v) => {
      /* 당겨도 안 떨어지는 것이었다 */ if (v.felt.some((f) => f.what === 'heavy')) for (const d of v.did) if (d.how === 'grip' && d.no && d.act.what.p && X.stock(m).some((o) => o.twig && o.like === d.act.what.like && spread(o.p, d.act.what.p) < 0.01)) m.tight = { ...m.tight, [d.act.what.like]: v.t };
      return 0;
    },
    round: (m, v) => {
      if (!v.plants.length) return 0;
      m.field = { ...m.field };
      for (const o of v.plants) {
        const k = at(o.p),
          was = m.field[k] ?? {},
          did = Object.fromEntries(Object.entries(was).filter(([n]) => n.startsWith('did ')));
        m.field[k] = { ...did, ...o, t: v.t };
      }
      return 0;
    },
  };
};
