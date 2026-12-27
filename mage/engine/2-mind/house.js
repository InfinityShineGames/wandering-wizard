// 살림의 자. 우리 집에 이것이 하나 더 있으면 얼마나 좋은가, 무엇을 어디서 가져와 어디에 두나. 모두 제가 믿는 곳간과 제가 겪은 배고픔에서 나온다
// 만들기 · 밭 · 갈무리 · 몸가짐의 갈래가 함께 쓴다
import { cl, press, BOTHER } from './tools.js';
import { spanAt } from '../0-kernel/shape.js';
import { once } from './once.js';
// 한 사람이 넉넉하다고 여기는 먹을 것(허기 점수). 하루 88점이니 이틀 치가 안 된다. 옛 crave 의 값
const PLENTY = 150,
  /* 재료의 값은 그것으로 만들 것의 값에서 나온다: 0.42배. 옛 값 */ SHARE = 0.42,
  /* 집 안으로 치는 데: 가운데에서 이만큼(m) */ WALLS = 3,
  /* 두 손이 감싸는 부피(m³). 법칙과 같은 값 */ FISTS = 0.018,
  /* 떠 나를 그릇의 크기(L) */ CUP = 0.9,
  PAIL = 12,
  /* 이만큼 탄 것은 쓸 것으로 안 친다 */ CHAR = 0.3;
export const make = (C, M, W, X) => {
  const { gap, go, sour } = X,
    flows = (k) => !!C.kinds[k]?.flows,
    vol = (k) => C.kinds[k].vol ?? 0.001,
    /* 온전한 것 하나의 부피(m³). 눈으로 안다 */ size = (k) => C.form({ like: k }).boxes.reduce((s, b) => s + 8 * b.h[0] * b.h[1] * b.h[2], 0) / (C.kinds[k].per ?? 1),
    fist = (k) => Math.max(1, Math.floor(FISTS / size(k)));
  // 하나가 채우는 허기. 날것은 덜 치고, 먹어 본 적 없는 것은 닮은 것을 아는 만큼만 믿는다
  const fills = (m, k) => ((e) => (!e || e.no ? 0 : e.h * (e.raw ? 0.3 : 1) * (e.sure ?? 1)))(X.eff(m, k));
  const inside = (m, p) => !!m.house && Math.abs(p[0] - m.house.p[0]) < WALLS && Math.abs(p[2] - m.house.p[2]) < WALLS;
  // 한 번 따지는 동안 함께 쓰는 셈
  const home = (m, x) => once(m, 'home', () => {
      const N = {};
      let food = 0;
      for (const s of x.stock()) {
        if (s.shore || s.twig || s.marks?.soil || !inside(m, s.p)) continue;
        N[s.like] = (N[s.like] ?? 0) + s.n;
        food += fills(m, s.like) * s.n;
      }
      for (const h of m.self.hands) N[h.like] = (N[h.like] ?? 0) + (h.n ?? 1);
      return { N, food, memo: {} };
    });
  const crew = (m) => m.house?.n ?? 1;
  // 이것이 하나 더 있으면 얼마나 좋은가. more 는 벌써 더 있다고 치는 수
  const crave = (m, x, like, more = 0, deep = 0) => {
    const H = home(m, x),
      key = like + ' ' + more + ' ' + deep;
    if (H.memo[key] !== undefined) return H.memo[key];
    H.memo[key] = 0; /* 돌고 도는 것은 거기서 멈춘다 */
    const have = (H.N[like] ?? 0) + more,
      h = fills(m, like);
    let v = h > 0 ? (h / 30) * 9.5 * cl(1 - (H.food + more * h) / (crew(m) * PLENTY), 0, 1) : 0;
    /* 때는 것은 식구마다 두엇씩은 있어야 밤을 난다. 잠정 */ if (C.can(like, 'burn')) v = Math.max(v, 3.5 * cl(1.15 - have / (2 + 2 * crew(m)), 0, 1.15));
    if (deep < 3)
      for (const i in m.craft) {
        const w = C.ways[i],
          o = w.of.find((q) => q.kind === like);
        if (!o || !w.to?.length || w.to[0].kind === like) continue;
        const T = o.n * 3;
        if (have >= T) continue;
        v = Math.max(v, Math.min(9, ((crave(m, x, w.to[0].kind, 0, deep + 1) * w.to[0].n) / o.n) * SHARE * (0.35 + 0.65 * m.craft[i].sk) * (1 - have / T)));
      }
    if (!h && !flows(like)) v = Math.max(v, (C.kinds[like].worth ?? 0) * 0.75 * cl(1 - have / 6, 0, 1) * (deep || m.craft && Object.keys(m.craft).some((i) => C.ways[i].to?.[0]?.kind === like) ? 0.5 : 0));
    return (H.memo[key] = v);
  };
  // n 이 더 생기면 얼마나 좋은가
  const sum = (m, x, like, n) => {
    let v = 0;
    const k = Math.min(40, Math.ceil(n));
    for (let i = 0; i < k; i++) v += crave(m, x, like, (i * n) / k) * (n / k);
    return v;
  };
  // 이만큼 부지런히. 어두울수록, 앓을수록 덜. 옛 dil · dayk
  const zeal = (m, x) => (0.55 + 0.75 * m.nature.부지런) * (1 - 0.75 * x.dark) * cl(1 - m.self.sick / 50, 0, 1);
  // 걸어갈 데. 이것(self)을 집으려는 것이면 그것이 손을 막지 않는다
  const walk = (m, p, self, L) => {
    const P = W.reach(m, p, self ?? {}, L);
    return P && go(m, P);
  };
  // 거기 있는 것(처음 표의 i 번째나 그 생김새)이 보이는 데로
  const look = (m, p, like, i) => {
    const P = W.look(m, p, i === null || i === undefined ? C.placed({ like }, p) : C.first[i].boxes);
    return P && go(m, P);
  };
  const drop = (m, keep = () => false) => m.self.hands.map((h, i) => (keep(h) ? null : { act: { do: 'part', how: 'drop', what: { hand: i } } })).filter(Boolean).reverse();
  const held = (m, like) => m.self.hands.findIndex((h) => h.like === like),
    /* 내 그릇에 든 것 */ inHand = (m, like) => m.self.hands.findIndex((h) => h.in?.some((c) => c.like === like)),
    pail = (k) => C.kinds[k]?.opens && C.kinds[k].holds >= CUP && C.kinds[k].holds <= PAIL && !C.can(k, 'wash') && !C.can(k, 'dung');
  const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 0.3;
  // 가까운 것부터. ok 로 거른 믿는 것들
  const from = (m, x, like, ok = () => true) =>
    x
      .stock()
      .filter((s) => s.like === like && !s.marks?.soil && !s.lit && !(s.burnt > CHAR) && s.n > 0.05 && !sour(m, 'grip', s.p, like) && ok(s))
      .map((s) => [gap(m.self.p, s.p), s])
      .sort((a, b) => a[0] - b[0] || (JSON.stringify(a[1].p) < JSON.stringify(b[1].p) ? -1 : 1))
      .map((q) => q[1]);
  // like 를 n 만큼 저기(to { in: { p, like } } 나 { p })에 갖다 놓는 다음 한 걸음. 길이 없으면 null
  const bring = (m, x, like, n, to, { ok, keep = () => false } = {}) => {
    const there = to.in ?? to,
      at = to.in ? { in: { p: to.in.p, like: to.in.like } } : { p: to.p, ...(to.q ? { q: to.q } : {}) },
      away = (s) => !near(s.p, there.p) && (!ok || ok(s)),
      i = held(m, like);
    if (i >= 0) {
      /* 거기 쌓인 것이 있으면 그 위로 */ if (at.p) at.p = [at.p[0], heap(m, at.p), at.p[2]];
      const P = walk(m, at.p ?? there.p, to.in ?? {}, at.p && !flows(like) ? C.placed({ like }, at.p, at.q) : []);
      return P && [...P, { act: { do: 'join', how: 'lay', what: { hand: i, like }, to: at, ...(flows(like) || (m.self.hands[i].n ?? 1) <= n ? {} : { n: Math.ceil(n) }) } }];
    }
    if (!flows(like)) {
      const s = from(m, x, like, (q) => away(q) && !q.cling)[0],
        P = s && walk(m, s.p, s);
      return P && [...drop(m, (h) => keep(h) || h.like === like), ...P, { act: { do: 'join', how: 'grip', what: { p: s.p, like }, n: Math.max(1, Math.min(Math.ceil(n), fist(like), Math.ceil(s.n))) } }];
    }
    // 흐르는 것은 그릇으로
    const j = inHand(m, like),
      b = m.self.hands.findIndex((h) => pail(h.like)),
      full = (h) => Math.min(n, (C.kinds[h.like].holds / 1000 / vol(like)) * 0.85),
      has = j >= 0 ? m.self.hands[j].in.find((c) => c.like === like).n : 0;
    if (j >= 0 && has >= full(m.self.hands[j]) * 0.6) {
      const P = walk(m, there.p, to.in ?? {});
      return P && [...P, { act: { do: 'join', how: 'lay', what: { hand: j, in: like }, to: at, n: Math.round(Math.min(n, has) * 100) / 100 } }];
    }
    const s = from(m, x, like, away)[0];
    if (!s) return null;
    if (b >= 0 && (j === b || !m.self.hands[b].in?.length)) {
      const P = walk(m, s.p, s);
      return P && [...P, { act: { do: 'join', how: 'lay', what: { p: s.p, like }, to: { in: { hand: b } }, n: Math.round(full(m.self.hands[b]) * 100) / 100 } }];
    }
    /* 빈 그릇부터 */ const L = x
        .stock()
        .filter((q) => pail(q.like) && !q.in && !q.marks?.soil && !near(q.p, there.p) && !x.stock().some((c) => c.in && near(c.p, q.p)) && !sour(m, 'grip', q.p, q.like))
        .map((q) => [gap(m.self.p, q.p) + 6 * Math.max(0, 1 - (C.kinds[q.like].holds / 1000 / vol(like)) / n), q])
        .sort((a, c) => a[0] - c[0] || (JSON.stringify(a[1].p) < JSON.stringify(c[1].p) ? -1 : 1)),
      v = L[0]?.[1],
      P = v && walk(m, v.p, v);
    return P && [...drop(m, keep), ...P, { act: { do: 'join', how: 'grip', what: { p: v.p, like: v.like }, n: 1 } }];
  };
  // 이 그릇이나 이 자리에 지금 있다고 믿는 것 { like: n } 과 되어 가는 만큼, 그것을 마지막으로 본 때
  const at = (m, x, p, vessel) => {
    const N = {},
      T = {};
    let seen = null;
    for (const s of x.stock()) {
      if (vessel ? !s.in || !near(s.p, p) : s.in || s.shore || Math.abs(s.p[0] - p[0]) + Math.abs(s.p[2] - p[2]) > 0.35 || Math.abs(s.p[1] - p[1]) > 0.3) continue;
      const k = s.like + (s.marks?.soil ? '*' : '');
      N[k] = (N[k] ?? 0) + s.n;
      if (s.turned) T[s.like] = Math.max(T[s.like] ?? 0, s.turned);
      seen = Math.max(seen ?? s.t, s.t);
    }
    return { N, T, seen };
  };
  // 손에 든 것을 먹을 것 두던 데에 놓는다. 벌써 놓인 것 위로 쌓인다
  const put = (m, i, p0 = m.house?.larder) => {
    if (!p0) return null;
    /* 거기 쌓인 것의 맨 위에 */ const p = [p0[0], heap(m, p0), p0[2]],
      o = m.self.hands[i],
      P = o && walk(m, p, {}, flows(o.like) ? [] : C.placed(o, p));
    return P && [...P, { act: { do: 'join', how: 'lay', what: { hand: i }, to: { p } } }];
  };
  // 그 점에 지금 쌓여 있다고 믿는 것의 꼭대기. 선반의 윗단은 아니다
  const heap = (m, p) => {
    let y = p[1];
    const L = [...C.first.filter((o) => o.p && m.on[o.i] === 1 && !o.flows && gap(o.p, p) < 1.2).map((o) => o.boxes), ...m.more.filter((o) => o.n > 0 && !flows(o.like) && gap(o.p, p) < 1.2).map((o) => C.placed(o, o.p, o.q))]
      .flat()
      .map((b) => spanAt(b, p[0], p[2]))
      .filter(Boolean)
      .sort((a, b) => a[0] - b[0]);
    for (const [lo, hi] of L) if (lo < y + 0.08 && hi > y && hi < p[1] + 0.8) y = hi + 0.01;
    return y;
  };
  // 일을 끝낸다. 손에 든 것을 놓고, 다음에 물으면 끝난 뜻이다. well 은 다 한 것이고 아니면 할 길이 없어 접은 것이다
  const over = (aim) => (aim.over === 'well' ? {} : null),
    close = (m, aim, well) => (m.self.hands.length ? { acts: drop(m), aim: { ...aim, over: well ? 'well' : 'no' } } : well ? {} : null);
  // 벌인 일의 길이 막혔다. 한동안 거기로는 나서지 않는다
  const lost = (m, p) => (m.fails.push({ do: 'way', p: p ?? m.self.p, t: m.t, sour: 3600 }), null);
  return { BOTHER, fills, look, over, close, lost, flows, vol, fist, inside, home, crew, crave, sum, zeal, walk, drop, held, inHand, pail, near, from, bring, at, put, press };
};
