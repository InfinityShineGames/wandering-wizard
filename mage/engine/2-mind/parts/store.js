// 갈무리. 손에 든 것을 제자리에 두고, 밖에 있는 우리에게 아쉬운 것을 들이고, 못 쓸 것을 내다 버린다
import { meant } from '../tools.js';
import { make as house } from '../house.js';
// 못 쓸 것이 집에 있는 거슬림(옛 7과 하나에 0.5 ~ 1.7) · 요강과 재는 이만큼(kg) 쌓이면 못 쓸 것 하나만큼 거슬린다. 잠정
const FOUL = 8,
  POT = 3,
  /* 이만큼 지난 뜻은 잊는다(초) */ OLD = 14400,
  FAR = 40;
export const make = (C, M, W, X) => {
  const H = house(C, M, W, X, 'store'),
    { gap } = X,
    dumps = C.spots.filter((o) => o.use?.includes('버림'));
  const theirs = (m, p) => !H.inside(m, p) && C.spots.some((o) => o.home !== undefined && Math.abs(o.p[0] - p[0]) < 3 && Math.abs(o.p[2] - p[2]) < 3);
  // 아는 버리는 데 가운데 가까운 것
  const dump = (m) => dumps.filter((o) => m.places.some((q) => H.near(q.p, o.p))).sort((a, b) => gap(m.self.p, a.p) - gap(m.self.p, b.p))[0];
  // 치울 것이 거슬리는 몫 0 ~ 1: 못 쓸 것, 쌓인 재, 찬 요강
  const foul = (s) => (C.can(s.like, 'trash') || C.can(s.like, 'dung') ? (H.flows(s.like) ? Math.min(1, s.n / POT) : 1) : 0);
  const cand = (m, x) => {
    const z = H.zeal(m, x),
      h = loose(m) >= 0;
    /* 쓸 데 없이 쥐고 있는 것은 제자리에 */ if (h && m.house) {
      const v = 6 + 2 * m.nature.부지런 - X.cost(m, gap(m.self.p, m.house.p), x.dark) * 0.4;
      x.add('갈무리', v, () => next(m, { do: 'put', t: m.t, g: v }, []), { do: 'put' }, m.house.p, { do: 'put', t: m.t, g: v });
    } else if (h && !m.house) x.add('갈무리', 1, () => H.drop(m, (o) => meant(m, o.like, 'store')), { do: 'drop' });
    if (!m.house) return;
    // 밖에 있는 아쉬운 것을 들인다
    const by = {};
    for (const s of x.stock()) {
      if (s.shore || s.twig || H.inside(m, s.p) || theirs(m, s.p) || s.marks || s.wet > 0.25 || s.n < 0.3 || gap(m.self.p, s.p) > FAR || X.sour(m, 'grip', s.p, s.like)) continue;
      if (H.flows(s.like) && s.in) continue;
      /* 솥에 앉힌 것과 하던 일의 재료는 그대로 둔다 */ if (m.aims.some((a) => a.aim?.p && H.near(a.aim.p, s.p)) || (s.in && Object.keys(m.craft ?? {}).some((i) => C.ways[i].of.some((o) => o.kind === s.like)))) continue;
      (by[s.like] ??= []).push(s);
    }
    for (const like in by) {
      const s = by[like].sort((a, b) => gap(m.self.p, a.p) - gap(m.self.p, b.p) || (JSON.stringify(a.p) < JSON.stringify(b.p) ? -1 : 1))[0],
        n = H.flows(like) ? Math.min(s.n, 6) : Math.min(s.n, H.fist(like)),
        gain = H.sum(m, x, like, n);
      const v = gain * z - X.cost(m, gap(m.self.p, s.p) + gap(s.p, m.house.p), x.dark) - H.BOTHER,
        aim = { do: 'in', like, n, p: s.p, t: m.t, g: gain };
      x.add('갈무리', v, () => next(m, aim, []), { do: 'in', like }, s.p, aim);
    }
    // 못 쓸 것을 내다 버린다
    const D = dump(m);
    if (D)
      for (const s of x.stock()) {
        if (!H.inside(m, s.p) || !foul(s) || X.sour(m, 'grip', s.p, s.like)) continue;
        const v = (FOUL + Math.min(s.n, 10) * (0.5 + 1.2 * m.nature.부지런)) * foul(s) * z - X.cost(m, gap(m.self.p, s.p) + gap(s.p, D.p), x.dark) * 0.7 - H.BOTHER,
          aim = { do: 'out', like: s.like, p: s.p, in: s.in ? (pot(x, s)?.like ?? null) : null, to: D.p, t: m.t, g: v };
        x.add('치우기', v, () => next(m, aim, []), { like: s.like, p: Math.round(s.p[0] * 10) }, s.p, aim);
      }
  };
  // 다른 뜻이 쓰려고 든 것이 아닌, 손에 든 것
  const loose = (m) => m.self.hands.findIndex((o) => !meant(m, o.like, 'store'));
  // 그것이 든 그릇
  const pot = (x, s) => x.stock().find((o) => !o.in && C.kinds[o.like].opens && H.near(o.p, s.p));
  const next = (m, a0, did) => {
    if (a0.over) return H.over(a0);
    const aim = { ...a0 },
      x = { stock: () => X.stock(m) };
    if (m.t - aim.t > OLD) return H.close(m, aim);
    const go = (acts) => (acts?.length ? { acts, aim } : H.lost(m, aim.p)),
      h = m.self.hands[0];
    if (aim.do === 'put') {
      const j = loose(m),
        o = m.self.hands[j],
        D = dump(m);
      if (!o) return {};
      /* 못 쓸 것은 버리는 데에, 먹을 것은 먹을 것 두는 데에, 나머지는 땔감 곁에. 갈 길이 없으면 선 데에 놓는다 */ const A = H.put(m, j, C.can(o.like, 'trash') && D ? D.p : H.fills(m, o.like) > 0 ? m.house.larder : m.house.heap);
      return A ? go(A) : H.close(m, aim);
    }
    if (aim.do === 'in') {
      const i = H.held(m, aim.like);
      if (H.flows(aim.like)) {
        if (aim.laid || did.some((d) => d.how === 'lay' && !d.no && d.act.to.in?.p)) return H.close(m, aim, 1);
        const V = x.stock().filter((o) => !o.in && C.kinds[o.like].opens && C.kinds[o.like].holds > 12 && !C.can(o.like, 'dung') && H.inside(m, o.p) && !X.sour(m, 'lay', o.p)),
          has = (o) => x.stock().filter((c) => c.in && H.near(c.p, o.p)),
          b = V.find((o) => has(o).some((c) => c.like === aim.like)) ?? V.find((o) => !has(o).length);
        return go(b && H.bring(m, x, aim.like, aim.n, { in: { p: b.p, like: b.like } }, { ok: (s) => !H.inside(m, s.p) }));
      }
      const n = i < 0 ? 0 : (m.self.hands[i].n ?? 1),
        s = H.from(m, x, aim.like, (q) => !q.twig && !H.inside(m, q.p) && !theirs(m, q.p) && gap(q.p, aim.p) < 9 && !(q.wet > 0.25))[0];
      if (s && n < Math.min(aim.n, H.fist(aim.like)) && !aim.home) {
        const P = H.walk(m, s.p, s);
        if (P) return go([...H.drop(m, (q) => q.like === aim.like), ...P, { act: { do: 'join', how: 'grip', what: { p: s.p, like: aim.like }, n: Math.min(Math.ceil(s.n), H.fist(aim.like) - n) } }]);
      }
      if (i < 0) return aim.home ? {} : null;
      aim.home = 1;
      return go(H.put(m, i, H.fills(m, aim.like) > 0 ? m.house.larder : m.house.heap));
    }
    // 내다 버리기
    const j = H.inHand(m, aim.like),
      i = H.held(m, aim.like);
    if (i >= 0) return go(H.put(m, i, [aim.to[0], C.y(aim.to[0], aim.to[2]) ?? aim.to[1], aim.to[2]]));
    if (j >= 0) {
      /* 그릇째 들고 와 비운다 */ const p = [aim.to[0], C.y(aim.to[0], aim.to[2]) ?? aim.to[1], aim.to[2]],
        P = H.walk(m, p);
      return go(P && [...P, { act: { do: 'join', how: 'lay', what: { hand: j, in: aim.like }, to: { p }, n: Math.ceil(m.self.hands[j].in.find((c) => c.like === aim.like).n * 10) / 10 } }]);
    }
    if (aim.in && h?.like === aim.in) return go(H.put(m, 0, aim.p)); /* 비운 그릇을 있던 데로 */
    const s = H.from(m, x, aim.like, (q) => H.near(q.p, aim.p))[0];
    if (!s) return m.self.hands.length ? go(H.put(m, 0, m.house.heap)) : {};
    if (aim.in) {
      const P = H.walk(m, aim.p, pot(x, s) ?? s);
      return go(P && [...H.drop(m), ...P, { act: { do: 'join', how: 'grip', what: { p: aim.p, like: aim.in }, n: 1 } }]);
    }
    if (H.flows(aim.like)) return go(H.bring(m, x, aim.like, Math.min(4, s.n), { p: aim.to }, { ok: (q) => H.near(q.p, aim.p) }));
    const P = H.walk(m, s.p, s);
    return go(P && [...H.drop(m), ...P, { act: { do: 'join', how: 'grip', what: { p: s.p, like: aim.like }, n: Math.min(Math.ceil(s.n), H.fist(aim.like)) } }]);
  };
  return { cand, next, worth: (m, aim, x) => (m.t - aim.t > OLD ? 0 : Math.max(0.5, aim.g + 3 - X.cost(m, aim.p ? gap(m.self.p, aim.p) : 0, x.dark) * 0.5)) };
};
