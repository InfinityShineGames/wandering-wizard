// 순서. 바라는 것에서 거꾸로 따져 지금 모자란 것 하나를 찾고, 그것을 이룰 다음 행동만 낸다
// 바람 하나는 { ok 이미 그런가, first 그러려면 먼저 그래야 하는 것들, act 그것만 남았을 때 하는 행동 } 이다. 몇 번째인지는 어디에도 적지 않는다
// 그래서 누가 도중에 치우거나 보태도, 끈이 떨어져도, 자고 일어나도, 다시 보고 그때 모자란 것부터 한다. 도랑도 무덤도 다리도 집도 모른다
// 여기는 마음이다: 제 기억(me.mem)과 지금 보이는 것(c)만 받는다
import { JOIN, STUFF as X, HOMES } from './land.js';
import { CORDS, STEPS, digs, holdsOf } from './stuff.js';
import { lumps, isStood } from './stood.js';
import { isSite } from './shell.js';
import { barred, digger, refOf, pairs, midOf } from './span.js';
import { style } from './want.js';
const sq = (v) => v * v,
  sqrt = Math.sqrt,
  P_ = (q) => 'p' + q,
  far = (me, p) => sqrt(sq(p[0] - me.x) + sq(p[1] - me.z)),
  // 팔과 한 걸음, 던지거나 붓는 거리, 흙을 떠 던지는 거리(m). 모두 잠정
  ARM = 1.3,
  TOSS = 1.7,
  FLING = 2.5,
  // 땅의 높이가 이만큼 안이면 된 것으로 본다(0.01mm)
  /* 한 삽(5리터)을 뜬 칸이 낮아지는 만큼(2cm). 잠정 */ SPADE = 2000,
  EVEN = 400;
const go = (to) => ({ a: '이동', to }),
  take = (x, n, from, o) => ({ a: '잇기', how: '쥠', x, n, from, ...o }),
  put = (x, n, to, o) => ({ a: '끊기', x, n, to, ...o }),
  steps = (...s) => ({ s: s.flat() }),
  NO = { no: 1 };
// 모자란 것 하나. 다 그러하면 null, 이룰 길을 모르면 { no }
const lack = (w) => {
  if (w.ok()) return null;
  for (const f of w.first?.() ?? []) {
    const r = lack(f);
    if (r) return r;
  }
  return w.act() ?? NO;
};
// 여럿 가운데 지금 할 수 있는 첫 번째
const any = (L) => {
  let no = null;
  for (const w of L) {
    const r = lack(w);
    if (r && !r.no) return r;
    if (r) no = r;
  }
  return no;
};
export function order(me, g, c, H) {
  const E = eyes(me, g, c, H);
  return g.k
    ? shape(E, g.k)
    : g.cut
      ? any(ground(E, me.mem.cut?.[g.cut], g.cut))
      : g.who
        ? lack(covered(E, g.who))
        : g.dry
          ? any(dry(E, g.dry))
          : g.with
            ? lack(beside(E, g))
            : null;
}
// ---- 손에 닿는 것들
// 지금 쥔 것 가운데 땅에 가장 잘 드는 것
const blade = (me, H) => {
  let b = null;
  for (const x in me.hand) if (H.held(me, x) >= 1 && digs(x) > 0 && (!b || digs(x) > digs(b))) b = x;
  return b;
};
function eyes(me, g, c, H) {
  const base = HOMES[me.home] && !barred(me, me.home) ? me.home : null,
    memo = new Map();
  const E = {
    me,
    c,
    H,
    base,
    g,
    room: () => H.strong(me) - H.kg(me.hand),
    // 곁에 있다. ref 는 거기를 부르는 이름
    near: (p, ref, r = ARM) => ({
      ok: () => far(me, p) <= r && (!ref || me.at === ref),
      act: () => steps(ref && me.at !== ref && far(me, p) > 4 ? go(ref) : [], { a: '이동', xz: [p[0], p[1]], ...(ref ? { at: ref } : {}), r }),
    }),
    // 어디 가면 있다고 믿나: 가까운 데, 그리고 가져갈 데에서 가까운 데
    where: (x, ref, site) => {
      let b = null,
        bv = 1e9;
      const see = (r, w) => {
        const v = (me.at === r ? 0 : c.dist(r)) + (ref && r !== ref ? c.span(r, ref) : 0) + w;
        if (v < bv) {
          bv = v;
          b = r;
        }
      };
      if (site?.loose?.[x] >= 1) see(ref, 0);
      for (const r in me.mem.stock)
        if (
          !(r === ref && site?.loose?.[x] >= 1) &&
          (r[0] !== 'h' || r === me.home) &&
          !barred(me, r) &&
          (me.mem.place[r]?.own ?? me.home) === me.home &&
          H.bel(me, r, x) >= 1
        )
          see(r, 0);
      return b;
    },
    // 손에 쥐고 있다. want 쥔 김에 더 쥘 만큼. 아는 데가 없으면 만든다
    hold: (x, min, want = min, ref, site) => ({
      ok: () => H.held(me, x) >= min,
      act: () => {
        if (E.room() < X[x].w) return E.unload(x);
        const r = E.where(x, ref, site);
        if (!r) return E.make(x);
        const n = Math.max(1, Math.min(want, Math.floor(E.room() / X[x].w + 1e-6), (r === ref ? site?.loose?.[x] : null) ?? H.bel(me, r, x))),
          lie = site && r === ref ? (site.lie?.[x] ?? []).slice(0, n) : [];
        return {
          ...steps(me.at === r ? [] : go(r), ...lie.map((o) => take(x, 1, r, { off: o })), n > lie.length ? take(x, n - lie.length, r) : []),
          x,
          m: ref && r !== ref ? c.span(r, ref) : 0,
        };
      },
    }),
    // 손이 차서 더 못 쥔다: 딴것을 내려놓는다
    unload: (x) => {
      const L = Object.keys(me.hand).filter((y) => y !== x && H.held(me, y) > 0);
      if (!L.length) return NO;
      const r = base ?? me.at;
      return r ? steps(me.at === r ? [] : go(r), ...L.map((y) => put(y, 99, r))) : NO;
    },
    make: (x) => {
      if (!memo.has(x)) memo.set(x, H.craft(me, x, c, g.v ?? 14) ?? null);
      const q = memo.get(x);
      return q ? { s: q.s, x, key: q.key, v: q.v } : { no: 1, x }; /* 만드는 일에는 만드는 사람의 값이 따로 있다 */
    },
    // 파고 박을 것. 가진 것 가운데 가장 잘 드는 것이 집에 있으면 가져오고, 없으면 있는 대로 한다
    tool: () => {
      const b = digger(me, base);
      return {
        ok: () => !(digs(b) > 0) || H.held(me, b) >= 1 || !base || H.bel(me, base, b) < 1 || E.room() < X[b].w,
        act: () => ({ ...steps(me.at === base ? [] : go(base), take(b, 1, base)), x: b }),
      };
    },
    blade: () => blade(me, H),
    // 혼자 못 드는 것이 들려 있다: 다른 사람도 저마다 그것을 쥐어야 한다
    lifted: (x, ref, site) => {
      const L = () => me.grip;
      return {
        ok: () => L()?.x === x && L().up,
        first: () => (L()?.x === x ? [] : [E.asked(x, ref, site)]),
        act: () => {
          const r = E.where(x, ref, site);
          if (L()?.x === x) return c.t - L().t > 45 ? NO : { s: [{ a: '쉬기', n: 2 }], x };
          return r ? { ...steps(me.at === r ? [] : go(r), take(x, 1, r)), x, m: ref && r !== ref ? c.span(r, ref) : 0 } : NO;
        },
      };
    },
    // 누가 함께 쥐어 주기로 했다. 말의 내용은 「네가 이것을 쥐기를 바란다」다
    asked: (x, ref, site) => ({
      /* 부탁하고 기다리는 동안(분). 잠정 */ ok: () => me.mem.bade?.x === x && c.t - me.mem.bade.t < 45,
      act: () => {
        const r = E.where(x, ref, site),
          q = r && H.mate(me);
        if (!q) return NO;
        const say = { a: '말', to: q, c: { w: me.id, want: { w: q, a: '잇기', how: '쥠', x, from: r } } };
        return { ...steps(c.near.some((o) => o.id === q && o.d < 4) ? [] : go(P_(q)), say), x, whom: q };
      },
    }),
  };
  return E;
}
// ---- 땅
// 여기 땅이 b 까지 낮다. to 로 흙을 던진다
const low = (E, o, to, k, stand) => ({
  ok: () => o.y <= o.b + Math.max(EVEN, o.one ?? 0),
  first: () => [E.tool(), stand ? E.near(stand, null, 0.5) : E.near(o.at)],
  act: () => {
    const d = [to[0] - o.at[0], to[1] - o.at[1]],
      n = sqrt(d[0] * d[0] + d[1] * d[1]) || 1,
      m = Math.min(1, FLING / n);
    return steps({ a: '힘', with: E.blade(), on: { xz: o.at }, dir: [d[0] * m, -m, d[1] * m], size: 1, til: o.b, k });
  },
});
const taken = (E, p) => E.c.near.some((q) => q.act?.a === '힘' && q.act.on?.xz && sq(q.act.on.xz[0] - p[0]) + sq(q.act.on.xz[1] - p[1]) < 0.06);
// 그린 줄을 따라 낮아져 있다. 파낸 흙은 돋울 데 가운데 가장 낮은 데로, 돋울 데가 따로 없으면 줄 밖으로 보낸다
const ground = (E, d, k) =>
  !d || d.none
    ? []
    : d.cells
        .filter((o) => o.y > o.b + EVEN && !taken(E, o.at))
        .map((o) => {
          let to = o.to;
          if (d.heap) {
            let v = 1e12;
            for (const h of d.heap)
              if (sq(h.at[0] - o.at[0]) + sq(h.at[1] - o.at[1]) < FLING * FLING && h.y < v) {
                v = h.y;
                to = h.at;
              }
          }
          return low(E, o, to, k);
        });
// ---- 이어 세운 것
// 그림의 조각마다: 기대는 것이 먼저 서 있고, 제자리에 있고, 박히고, 묶여 있다
function shape(E, k) {
  const { me, H, c } = E,
    p = me.mem.pic?.[k],
    S = me.mem.site?.[k],
    ref = refOf(k);
  if (!p || p.none || !p.parts) return null;
  if (!S && isStood(k)) return steps(go(ref)); // 본디 서 있던 것이 어떻게 됐는지는 가서 봐야 안다
  const see = S ?? { parts: [], loose: {}, lie: {}, stool: 0 },
    L = see.parts;
  // 물이 지나갈 데가 막혀 있으면 거기부터 낮춘다
  if (see.clog?.length && me.mem.craft?.vent && !p.fill?.low)
    return any(see.clog.filter((o) => !taken(E, o.at)).map((o) => low(E, o, [see.shore[0] + (see.shore[0] - o.at[0]), o.at[1]], k, see.shore)));
  const leaks = see.whole && see.drip && style(me).tilt > see.tilt + 0.05,
    { hit } = pairs(p.parts, L),
    loose = leaks && p.parts.length === L.length ? pairs(p.parts, L, 0.75).hit : null,
    tilting = !!loose && !loose.includes(-1),
    H2 = tilting ? loose : hit,
    extra = tilting ? [] : L.map((_, i) => i).filter((i) => !hit.includes(i)),
    wider = see.whole && see.pass !== undefined && !extra.length && hit.some((h, i) => h < 0 && p.parts[i].run);
  if (see.whole && !leaks && !wider && see.pass !== false) return null;
  if (see.whole && extra.length && see.pass) return null;
  // 바닥부터: 터를 고른 자리는 둘레가 낮고 안이 높다
  if (isSite(k)) {
    const r = any(ground(E, me.mem.cut?.[k + '^'], k + '^'));
    if (r) return r;
  }
  if (p.fill) return lack(filled(E, k, p, see));
  // 그림에 없는 것이 끼어 있으면 뗀다. 남이 기대는 것은 뒤로 미룬다
  if (extra.length) {
    const j = extra.findLast((i) => !L.some((o) => o.rests.includes(i)));
    if (j === undefined) return NO;
    const o = L[j],
      m = midOf(o);
    return lack({
      ok: () => false,
      first: () => [E.near(o.from ?? [m[0], m[2]], ref)],
      act: () => ({ ...steps({ a: '끊기', x: o.x, n: 1, from: { k, q: o }, to: ref, at: ref }), x: o.x }),
    });
  }
  const P = p.parts,
    turns = (q) => (lumps(q) > 1 ? 0 : (q.ties ?? 0)),
    cords = () =>
      CORDS().reduce((b, x) =>
        H.held(me, x) * 3 + (E.base ? H.bel(me, E.base, x) : 0) > H.held(me, b) * 3 + (E.base ? H.bel(me, E.base, b) : 0) ? x : b,
      ),
    borne = (j) => L.some((o) => o.rests.includes(j)),
    dug = (q, o, j) => !q.post || lumps(q) > 1 || o.deep >= q.deep - 0.03 || borne(j),
    even = (q, o) => !tilting || !q.bar || o.a[1] >= q.a[1] - 0.06,
    // 이 조각을 이을 끈이 손에 있다. 대 놓고 손을 뗄 수 없으니 감을 만큼을 먼저 쥐고, 나선 김에 몇 조각 몫을 쥔다
    cord = (n, min = n) => E.hold(cords(), min, Math.max(n, Math.min(8, n * 3)), ref, see),
    stands = (i) => {
      const q = P[i],
        j = H2[i],
        o = j >= 0 ? L[j] : null,
        there = !!o && o.grow === undefined,
        C = turns(q),
        heavy = lumps(q) === 1 && X[q.x].w > H.strong(me),
        on = { k, q: there ? o : q };
      return {
        ok: () => there && dug(q, o, j) && even(q, o) && (o.ties ?? 0) >= C,
        first: () => {
          const by = [...q.rests, ...(q.lash !== undefined && q.lash < i ? [q.lash] : [])].filter((r) => r >= 0).map(stands),
            at = E.near(q.from, ref);
          if (there) return !dug(q, o, j) ? [E.tool(), at] : [cord(C - (even(q, o) ? (o.ties ?? 0) : 0), 1), at];
          return [
            ...by,
            ...(midOf(q)[1] > JOIN.step.reach && !q.post && !q.wall ? [stool()] : []),
            ...(C ? [cord(C)] : []),
            ...(q.post && lumps(q) === 1 ? [E.tool()] : []),
            heavy ? E.lifted(q.x, ref, see) : E.hold(q.x, 1, lumps(q) > 1 ? lumps(q) - (o?.grow ?? 0) : Math.min(3, kin(i)), ref, see),
            at,
          ];
        },
        act: () =>
          there
            ? !dug(q, o, j)
              ? steps({ a: '힘', with: E.blade(), on, dir: [0, -1, 0], size: 1, til: q.deep, at: ref, k })
              : !even(q, o)
                ? steps({ a: '힘', with: null, on, dir: [0, 1, 0], size: 1, til: q.a[1], at: ref, k })
                : { ...steps({ a: '잇기', how: '두름', x: cords(), n: C - (o.ties ?? 0), from: P_(me.id), on, at: ref, k }), x: cords() }
            : {
                ...steps(
                  put(
                    q.x,
                    lumps(q) > 1 ? Math.min(H.held(me, q.x), lumps(q) - (o?.grow ?? 0)) : 1,
                    {
                      k,
                      q,
                      on: q.rests.map((r) => (r < 0 ? null : P[r])),
                      ...(q.lash !== undefined ? { lash: P[q.lash] } : {}),
                      ...(p.role ? { role: p.role } : {}),
                    },
                    { at: ref },
                  ),
                ),
                x: q.x,
              },
      };
    },
    // 같은 것이 몇 개 더 들어갈 수 있나
    kin = (i) =>
      P.reduce((n, o, j) => n + (H2[j] < 0 && o.x === P[i].x && !!o.post === !!P[i].post && o.rests.every((r) => r < 0 || H2[r] >= 0) ? 1 : 0), 0),
    // 손이 닿지 않는 높이면 딛고 설 것이 곁에 있다
    stool = () => ({
      ok: () => see.stool > 0,
      first: () => {
        const x = STEPS().find((y) => H.held(me, y) >= 1) ?? STEPS().find((y) => E.where(y, ref, see));
        return x ? [E.hold(x, 1, 1, ref, see)] : [];
      },
      act: () => {
        const x = STEPS().find((y) => H.held(me, y) >= 1);
        return x ? { ...steps(me.at === ref ? [] : go(ref), put(x, 1, ref)), x } : NO;
      },
    });
  return any(P.map((_, i) => stands(i)));
}
// 물 밑이 돋우어져 있다: 쌓이는 것을 쥐고 와서, 닿는 데 가운데 가장 깊은 데에 붓는다
const filled = (E, k, p, see) => {
  const { me, H } = E,
    ref = refOf(k),
    x = p.fill.x;
  return {
    ok: () => !!see.fill && !(see.fill.vol > 0.05),
    first: () => [
      E.hold(x, 1, 99, ref, null),
      see.fill && me.at === ref ? E.near(see.shore, ref, 0.5) : { ok: () => false, act: () => steps(go(ref)) },
    ],
    act: () => {
      const L = see.fill.cells.filter((o) => o.y < o.t).sort((a, b) => a.y - a.t - (b.y - b.t)),
        o = L.find((q) => far(me, q.at) < TOSS + 0.6) ?? L.sort((a, b) => far(me, a.at) - far(me, b.at))[0];
      return o ? { ...steps(put(x, Math.floor(H.held(me, x)), { xz: o.at }, { at: ref, k })), x } : NO;
    },
  };
};
// ---- 주검
// 몸이 흙에 덮여 있다 ⇐ 몸이 낮은 데에 있다 ⇐ 거기가 낮다. 덮는 흙은 곁에 쌓인 것이다
function covered(E, w) {
  const { me } = E,
    G = me.mem.pit?.[w],
    id = P_(w),
    body = () => me.mem.body?.[w],
    held = () => me.bear === w,
    at = () => (held() ? [me.x, me.z] : body()),
    inn = () => !held() && G && body() && sq(body()[0] - G.at[0]) + sq(body()[1] - G.at[1]) < 0.1;
  if (!G || !body()) return { ok: () => !body(), act: () => NO };
  const lift = { ok: held, first: () => [E.near(body(), null, ARM)], act: () => ({ ...steps({ a: '잇기', how: '얹음', x: id, n: 1, of: w }), x: id }) },
    // 손이 갈 데마다 하나씩. 남이 하고 있는 데는 비켜 다음 데를 한다
    hollow = {
      ok: () => G.low.every((o) => o.y <= o.b + EVEN),
      act: () => any(G.low.filter((o) => o.y > o.b + EVEN && !taken(E, o.at)).map((o) => low(E, o, o.to, id))) ?? { s: [{ a: '쉬기', n: 2 }] },
    },
    side = {
      ok: () => far({ x: at()[0], z: at()[1] }, G.at) < 3 && (!held() || hollow.ok()) /* 업은 채로는 땅을 파지 않는다 */,
      first: () => [lift, E.near(G.side, null, 0.6)],
      act: () => steps(put(id, 1, { xz: G.side })),
    },
    laid = { ok: inn, first: () => [side, hollow, lift, E.near(G.at, null, ARM)], act: () => steps(put(id, 1, { xz: G.at })) };
  return {
    ok: () => G.done,
    first: () => [laid],
    act: () => any(G.high.filter((o) => o.y > o.b + EVEN && !taken(E, o.at)).map((o) => low(E, o, o.to, id))) ?? { s: [{ a: '쉬기', n: 2 }] },
  };
}
// ---- 방의 물
// 바닥이 말라 있다: 담을 것을 물에 기울여 뜨고, 문 밖에 가서 기울인다. 담을 것이 없으면 손으로 쓸어 낸다
const dry = (E, h) => {
  const { me, H } = E,
    F = me.mem.flood?.[h],
    full = Object.keys(me.hand).find((x) => (me.hand[x] ?? []).some((l) => l.fill > 0.05)),
    V = Object.keys(X)
      .filter((x) => holdsOf(x) > 0 && (H.held(me, x) >= 1 || (E.base && H.bel(me, E.base, x) >= 1)))
      .sort((a, b) => holdsOf(b) - holdsOf(a))[0],
    tip = (x, at) => ({ a: '자세', pose: '기울이기', x, xz: at });
  if (!F) return [];
  if (full) return [{ ok: () => false, first: () => [E.near(F.out2, null, 1)], act: () => steps(tip(full, F.out2)) }];
  if (!F.pools?.length) return [];
  const p = F.pools.reduce((b, o) => (o.d * 40 - far(me, o.at) > b.d * 40 - far(me, b.at) ? o : b));
  return [
    {
      ok: () => false,
      first: () => [
        ...(me.at === h ? [] : [{ ok: () => false, act: () => steps(go(h)) }]),
        ...(V ? [E.hold(V, 1, 1, h, null)] : []),
        E.near(p.at, h, 0.9),
      ],
      act: () => {
        const d = [F.out2[0] - p.at[0], F.out2[1] - p.at[1]],
          n = sqrt(d[0] * d[0] + d[1] * d[1]) || 1,
          m = Math.min(1, TOSS / n);
        return V ? steps(tip(V, p.at)) : steps({ a: '힘', with: null, on: { wet: p.at }, dir: [d[0] * m, 0, d[1] * m], size: 1, n: 3, at: h });
      },
    },
  ];
};
// ---- 남이 바란 것: 그 사람이 쥐고 있는 동안 나도 쥐고 있는다
const beside = (E, g) => {
  const { me, c } = E,
    L = me.grip?.x === g.x ? me.grip : null,
    B = !!me.bear && 'p' + me.bear === g.x;
  return {
    ok: () => g.got && !L && !B,
    first: () => (L || B ? [] : [{ ok: () => me.at === g.from, act: () => steps(go(g.from)) }]),
    act: () => {
      const hold = { s: [{ a: '쉬기', n: 2, x: g.x }] };
      /* 함께 업은 사람이 손을 뗐으면 나도 내려놓는다 */ if (B) return c.near.some((q) => q.id === g.with && q.bears === g.x) ? hold : NO;
      if (!L) return c.t - g.t0 > 45 ? NO : { ...steps(take(g.x, 1, g.from)), x: g.x };
      return L.by[g.with] === undefined && c.t - L.t > 30 ? NO : hold;
    },
  };
};
// ---- 판단에 얹는 것
// 다 이루기까지 얼마나 걸릴 것 같나(분). 그림에서 모자란 것만큼
export const effort = (me, k, c, H) => {
  const p = me.mem.pic?.[k],
    S = me.mem.site?.[k],
    ref = refOf(k);
  if (!p?.parts) return 0;
  const trip = (x) => {
      let b = 40;
      for (const r in me.mem.stock)
        if (r !== ref && (r[0] !== 'h' || r === me.home) && !barred(me, r) && H.bel(me, r, x) >= 1) b = Math.min(b, 2 * c.span(r, ref) + 4);
      return b / Math.max(1, Math.min(20, Math.floor((H.strong(me) - 0.6) / X[x].w)));
    },
    { hit } = pairs(p.parts, S?.parts ?? []);
  let m = 0;
  p.parts.forEach((q, i) => {
    if (hit[i] < 0) m += lumps(q) > 1 ? lumps(q) * (trip(q.x) + 2) : 6 + (q.post ? 60 * q.deep : 5 * (q.ties ?? 0));
  });
  if (p.fill) m += ((S?.fill ? S.fill.vol : p.fill.vol) / X[p.fill.x].vol) * trip(p.fill.x);
  return m;
};
// 지금 낼 행동들에 드는 때(분)
export const spent = (me, r, c) => {
  let m = r.m ?? 0,
    at = me.at;
  for (const s of r.s) {
    if (s.a === '이동') {
      if (s.xz) m += far(me, s.xz) * 0.55 + 1;
      else {
        m += at === me.at ? c.dist(s.to) : c.span(at, s.to);
        at = s.to;
      }
    } else m += s.a === '힘' ? 12 : s.a === '끊기' ? 8 : s.on ? 5 * s.n : 1;
  }
  return m;
};
// 저 사람의 일을 거드는 것이 내게 얼마나 값진가
export const aids = (me, w, H) => {
  const r = H.rel(w);
  return (r.like / 100) * 14 + me.t.인정 * 9 + (H.kin(w) ? 8 : 0) + 6 - r.sore * 0.2 - me.g.피로 * 0.12;
};
// 바란다는 말을 들었다: 들어줄 만한가. 사이와 인정과 지친 만큼에서
export function granting(me, c, add, H) {
  for (const b of me.mem.bid ?? []) {
    const f = b.f;
    /* 들은 부탁이 살아 있는 동안(분). 잠정 */ if (c.t - b.t > 45 || b.done || f.a !== '잇기' || !f.x || f.x[0] === 'p') continue;
    const v = aids(me, b.w, H) - H.cost(me, c.dist(f.from) + 12, c) - (barred(me, f.from) ? 99 : 0);
    add('정', v, [...(me.at === f.from ? [] : [go(f.from)]), take(f.x, 1, f.from)], {
      whom: b.w,
      goal: { with: b.w, x: f.x, from: f.from, t0: c.t },
    });
  }
}
// 눈앞에서 하는 일을 함께 한다: 하는 것을 보고 같은 데에 같은 것을 한다. 땅이면 곁을 함께 파고, 세우는 조각이면 맞잡는다
export function joining(me, c, add, H) {
  for (const q of c.near) {
    const a = q.act;
    if (!a || q.id === me.id || q.sleep || q.hands.length >= 2 || me.grip) continue;
    const v =
      (H.rel(q.id).like / 100) * 9 + me.t.인정 * 6 + (H.kin(q.id) ? 3 : 0) + (H.rel(q.id).kind ?? 0) * 2 - 0.36 * (1 + me.g.피로 / 60) - 1.5; /* 얼마나 남은 일인지는 모른다. 한 번 거드는 수고만 셈한다 */
    if (a.a === '힘' && a.on?.xz) add('정', v, [{ a: '힘', with: blade(me, H), on: a.on, dir: a.dir, size: 1, til: a.y - SPADE }], { whom: q.id });
    /* 어디까지 팔 셈인지는 모른다. 한 삽씩 함께 던다 */
    else if (a.on?.q) add('정', v, [{ a: '잇기', how: '쥠', x: a.on.q.x, n: 1, from: a.on }], { whom: q.id });
  }
}
