// 손발. 고른 것을 몸짓의 차례로 바꾼다. 될 길이 없으면 null. 값도 믿음도 여기서 바꾸지 않는다
import { LAY, ROUND, ASIDE, SPARE } from './ahead.js';
import { BITES } from './recall.js';
import { gap } from './memory.js';
import { once } from './once.js';
import { boxOf, facing, meets, moved, overlap } from '../0-kernel/shape.js';
import { bodyShape } from '../0-kernel/body.js';
import { dives } from '../0-kernel/arm.js';
import { SET } from './tools.js';
export const make = (C, W, X, R, B, F) => {
  const A = C.lore;
  const { aside, flush, piece } = F;
  const { base, things, minus, every, wide, boxes, off } = B;
  const { flows, kin, gaps } = R;
  const toward = (m, p, d) => aside(p, m.self.p, d);
  // 그것에 손이 닿는 데까지의 길. 한 번 고르는 동안 같은 데서 같은 것까지는 하나다. 길이 없으면 왜 없는지를 다시 적게 또 묻는다
  const reach = (m, s) => {
    const G = once(m, 'ways', () => new Map()),
      P = G.get(s) ?? ((P) => P && spared(m, s, P))(W.reach(m, s.p, s));
    if (P) G.set(s, P);
    return P;
  };
  // 손이 닿는 가장 가까운 데에 서면 몸이 상할 것 같으면, 여기보다 나쁠 것이 없는 데 가운데 가장 가까운 데와 견준다. 더 걷는 수고보다 덜 상하는 값이 크면 그리로 간다
  // held(e) 를 주면 그것을 쥐고 e 에 선 동안 곁의 남에게 드는 것도 함께 견준다
  const spared = (m, s, P, held = () => 0) => {
    const ill = (e) => X.stint(m, [e]) + held(e),
      all = (L) => X.tramp(m, L) + ill(L.at(-1) ?? m.self.p);
    if (!(ill(P.at(-1) ?? m.self.p) > 0)) return P;
    return [(q) => !(ill(q) > 0), (q) => !(X.stint(m, [q]) > 0)].map((ok) => W.touch(m, s.p, s, [], (x, y, z) => ok([x, y, z]))).reduce((a, L) => (L && all(L) < all(a) ? L : a), P);
  };
  const take = (m, s, n = 1, P = reach(m, s)) => {
    return P && [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what: { p: s.p, like: s.like }, n } }];
  };
  // 그것을 쥔 뒤에 이어서 할 것까지가 한 일이다. 쥐기만 하고 다시 고르면, 쥐려고 놓은 것과 쥔 것을 번갈아 고른다. next 그것을 쥐고 거기 선 몸으로 이어 갈 차례
  const taken = (m, s, n, next, P = reach(m, s)) => {
    if (!P) return null;
    const p = P.at(-1) ?? m.self.p,
      q = { ...m, self: { ...m.self, pose: 'stand', p, hands: [{ ...s.look, like: s.like, n }] } };
    for (const [k, L] of [['things', things(m)], ['every', every(m)]]) once(q, k, () => [{ ...s, all: undefined, hand: 0, p, n }, ...(k === 'things' && s.all !== undefined ? minus(s, n) : []), ...L.filter((o) => !(o.id === s.id && o.i === s.i && o.in === s.in && o.like === s.like) && o.hand === undefined)]);
    const rest = next(q);
    return rest && [...take(m, s, n, P), ...rest];
  };
  // 무엇을 거기로. f 위나 곁, 없으면 사는 데. 끝까지 갈 길이 있을 때만 나선다
  const bring = (m, h, a, f, over) => {
    const to = f ? f.p : base(m);
    if (h < 0) return taken(m, a.s, flows(a.s) ? piece(a) : Math.min(piece(a), BITES), (q) => bring(q, 0, a, f, over));
    const o = m.self.hands[h];
    if (f) {
      const q = over ? [to[0], to[1] + C.form({ like: f.s.like }).top, to[2]] : to,
        P = W.reach(m, q, f.s);
      return P && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: q } } }];
    }
    const P = W.near(m, to, LAY),
      e = P && spare(m, o.like, P.at(-1) ?? m.self.p, to);
    return e && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: e }, ...(o.n > 1 ? { n: o.n } : {}) } }];
  };
  // 선 데 e 에서 손이 닿는 빈 바닥. to 쪽부터 둘레를 돌며, 있는 것 위도 아니고 딴것과 겹치지도 않는 데
  const spare = (m, like, e, to) => {
    const n = gap(e, to),
      u = n < 0.05 ? [1, 0] : [(to[0] - e[0]) / n, (to[2] - e[2]) / n],
      near = every(m).filter((s) => !s.in && !s.shore && s.hand === undefined && gap(s.p, e) < wide(s) + 2);
    for (const r of SPARE)
      for (const [c, s] of ROUND) {
        const x = e[0] + (u[0] * c - u[1] * s) * r,
          z = e[2] + (u[0] * s + u[1] * c) * r,
          p = [x, C.y(x, z) ?? e[1], z],
          L = boxes({ like, p });
        /* 놓아 보니 안 되던 데다 */ if (X.sour(m, 'lay', p)) continue;
        if (!near.some((q) => boxes(q).some((y) => L.some((b) => meets(b, y))))) return p;
      }
    return null;
  };
  // 그것을 집어 빈 바닥에 내려놓는다. from 이 있으면 그 남에게서 치우는 것이라, 쥐고 더 가서 놓는 것까지 견준다 { at 거기 서서, to 놓을 데, acts }. 그려 본 것과 하는 것이 한 군데다
  // held(e) 그것을 쥐고 e 에 서 있는 동안 곁의 남에게 드는 것. cost(e, at, to) e 에서 집어 at 에 서서 to 에 놓으면 드는 것. 가장 덜 드는 데부터, 갈 수 있는 데를 고른다
  const shift = (m, s, from, cost, held) => {
    const P = ((P) => P && held ? spared(m, s, P, held) : P)(reach(m, s)),
      e = P?.at(-1) ?? m.self.p;
    if (!P) return null;
    const lay = (to) => ({ act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p: to }, ...(s.n > 1 ? { n: s.n } : {}) } });
    if (!from) return ((to) => to && { e, at: e, to, acts: [...take(m, s, s.n, P), lay(to)] })(spare(m, s.like, e, s.p));
    /* 얼마나 더 가나: 그것이 곁에 있으면 어떻더라고 아는 거리들만큼. 어디에 설지는 거기서 바깥쪽 바로 앞에 놓는다고 치고 견준다 */ const out = (at) => at.map((v, i) => 2 * v - from[i]),
      L = [e, ...gaps(m, s.kin).filter((r) => r > 0).flatMap((r) => ROUND.map(([c, d]) => [e[0] + r * c, C.y(e[0] + r * c, e[2] + r * d), e[2] + r * d]).filter((q) => q[1] !== null && q[1] !== undefined))]
        .map((at) => ({ at, v: cost(e, at, aside(at, out(at), SPARE[0])) }))
        .sort((a, b) => a.v - b.v);
    for (const { at } of L) {
      const to = spare(m, s.like, at, out(at));
      if (!to) continue;
      if (at === e) return { e, at, to, acts: [...take(m, s, s.n, P), lay(to)] };
      const acts = taken(m, s, s.n, (q) => ((R) => R && [...X.go(q, R), lay(to)])(W.near(q, at, 0.35)), P);
      if (acts) return { e, at, to, acts };
    }
    return null;
  };
  // 그릇에 떠서 사는 데로. h 쥔 그릇, 없으면 V 를 쥐러 간다
  const draw = (m, h, V, f) => {
    if (h < 0) return taken(m, V.s, V.s.n, (q) => draw(q, 0, V, f));
    const P = W.reach(m, f.p, f.s),
      home = P && bring({ ...m, self: { ...m.self, pose: 'stand', p: P.at(-1) ?? m.self.p } }, h, null, null, 0);
    return home && [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { p: f.p, like: f.s.like }, to: { in: { hand: h } } } }, ...home];
  };
  // 무엇을 무엇 곁이나 위에. 덮여 있으면 먼저 걷는다
  // h 벌써 쥔 그것의 몇째
  const join = (m, w, h = m.self.hands.findIndex((q) => A.base(kin(q)) === w.r.a)) => {
    if (w.lid) {
      const i = m.self.hands.findIndex((q) => q.like === w.lid.like);
      if (i < 0) return taken(m, w.lid, w.lid.n, (q) => join(q, w));
      const rest = join({ ...m, self: { ...m.self, hands: m.self.hands.filter((_, k) => k !== i) } }, { ...w, lid: undefined });
      return rest && [{ act: { do: 'join', how: 'lay', what: { hand: i }, to: { p: toward(m, w.b.p, ASIDE) } } }, ...rest];
    }
    if (h < 0) return taken(m, w.a.s, 1, (q) => /* 집고 나면 댈 것은 쥔 그것이다. 그사이 딴것이 되어 가도 */ join(q, w, 0));
    const at = around(m, m.self.hands[h].like, w.b.s, w.r.put.gap);
    if (!at) return null;
    return [...X.go(m, at.P), { act: { do: 'join', how: 'lay', what: { hand: h }, n: 1, to: { p: at.p } } }];
  };
  // 저것 b 에서 겉끼리 그 틈만큼 떨어진 데 { p, P 거기까지의 길 }. 나 있는 쪽부터 둘레를 돌며, 딴것과 안 겹치고 손이 닿는 데를 찾는다
  const around = (m, like, b, space) => {
    const near = every(m).filter((s) => !(s.id === b.id && s.i === b.i && s.hand === b.hand && s.in === b.in) && !s.in && !s.shore && !flows(s) && gap(s.p, b.p) < wide(s) + 2 * wide({ like }) + wide(b) + space);
    for (const [c, s] of ROUND) {
      const to = flush(m, like, b, space, c, s),
        L = boxes({ like, p: to });
      /* 놓아 보니 안 되던 데다 */ if (X.sour(m, 'lay', to)) continue;
      if (near.some((q) => boxes(q).some((y) => L.some((x) => overlap(x, y) > 0.01)))) continue;
      const P = W.reach(m, to, b);
      /* 거기 선 제 몸도 자리를 차지한다. 제 발밑에 놓으려 하면 딴 데로 밀려나, 대려던 것에 안 닿는다 */ if (P && !bodyShape('stand', m.tall).some((o) => L.some((x) => overlap(moved(boxOf(o), P.at(-1) ?? m.self.p, [0, 0, 0, 1]), x) > 0.01))) return { P, p: to };
    }
    return null;
  };
  const eat = (m, o, n) => {
    const s = o.t.s;
    if (s.hand !== undefined) return [{ act: { do: 'gulp', what: s.in ? { hand: s.hand, in: s.like } : { hand: s.hand, like: s.like }, n } }];
    const P = W.reach(m, s.p, s),
      what = { p: s.p, like: s.like };
    if (!P) return null;
    if (flows(s)) return [...X.go(m, P), { act: { do: 'gulp', what, n } }];
    return [...X.free(m), ...X.go(m, P), { act: { do: 'join', how: 'grip', what, n } }, { act: { do: 'gulp', what: { hand: 0, like: s.like }, n } }];
  };
  // 그것의 긴 쪽 [x, z]. 누울 때 이쪽으로 눕는다
  const along = (s) => {
    const L = boxes(s);
    let b = [1, 0],
      far = 0;
    for (const x of L)
      for (const [n, u] of [[0, x.u], [1, x.v], [2, x.w]]) if (x.h[n] > far && u[0] * u[0] + u[2] * u[2] > 0.5) {
        far = x.h[n];
        b = [u[0], u[2]];
      }
    return b;
  };
  // 거기 누우면 어느 쪽으로 뻗나. 곁에 있으면 몸이 달라지더라는 것 가운데 가장 가까운 것의 옆으로 눕는다. 그래야 앉아 있을 때와 같은 만큼 떨어진다
  const beside = (m, p) => {
    const t = things(m).filter((s) => !s.in && s.hand === undefined && gaps(m, s.kin).length && gap(s.p, p) > 0.05).map((s) => ({ s, d: off(s, p) })).sort((a, b) => a.d - b.d)[0];
    return t && t.d < C.form({ like: C.body }).top ? ((x, z) => ((n) => [-z / n, x / n])(Math.sqrt(x * x + z * z)))(t.s.p[0] - p[0], t.s.p[2] - p[2]) : null;
  };
  // 거기 어느 쪽으로 몸을 두나. 놓인 것과 안 겹치는 쪽으로 돌린다. 누울 때는 곁의 것 옆으로 나란한 쪽부터 본다. 어느 쪽도 겹치면 가리지 않는다
  const turned = (m, pose, p) => {
    const best = pose === 'lie' ? beside(m, p) : null,
      near = every(m).filter((s) => !s.in && !s.shore && s.hand === undefined && gap(s.p, p) < wide(s) + 2),
      free = ([c, s]) => bodyShape(pose, m.tall).every((o) => ((b) => !near.some((q) => boxes(q).some((y) => overlap(b, y) > 0)))(moved(boxOf(o), p, facing(c, s))));
    return (near.length ? [...(best ? [best] : []), ...ROUND].find(free) : null) ?? best;
  };
  // 거기 가서 그렇게 있는다. 덮을 것이 있으면 먼저 쥐고, 누운 뒤에 덮는다
  const stay = (m, o, sec) => {
    if (o.free) return ((L) => L && [...X.free(m), ...L])(stay(m, { ...o, free: 0 }, sec));
    const rest = { act: { do: 'rest' }, for: sec },
      h = o.wrap ? m.self.hands.findIndex((q) => kin(q) === o.wrap.kin) : -1,
      on = o.wrap && m.self.pose === 'lie' && gap(o.wrap.p, m.self.p) < 0.8;
    if (o.wrap && h < 0 && !on) return taken(m, o.wrap.s, 1, (q) => /* 쥐고 나면 덮을 것은 쥔 그것이다. 그사이 딴것이 될 줄 알았어도 */ stay(q, { ...o, wrap: { ...o.wrap, kin: kin(q.self.hands[0]) } }, sec));
    const cover = h >= 0 ? [{ act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: [m.self.p[0], m.self.p[1] + 0.3, m.self.p[2]] } } }] : [];
    /* 한 걸음 안이라도 거기가 여기와 다르면(shift) 비켜야 그리 된다 */ if (m.self.pose === o.pose && ((!o.shift && gap(m.self.p, o.p) < 0.6) || o.p === m.self.p)) return [...cover, rest];
    if (o.bed) {
      const top = o.p[1] + C.form({ like: o.bed.s.like }).top,
        P = W.beside(m, [o.p[0], top, o.p[2]]);
      return P && [...X.go(m, P), { act: { do: 'pose', pose: o.pose, at: [o.p[0], top, o.p[2]], dir: along(o.bed.s) } }, ...(h >= 0 ? [{ act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: [o.p[0], top + 0.3, o.p[2]] } } }] : []), rest];
    }
    const P = o.p === m.self.p ? [] : W.near(m, o.p, 0.35);
    if (!P) return null;
    const e = P.at(-1) ?? m.self.p,
      dir = o.pose === 'stand' ? null : turned(m, o.pose, [o.p[0], e[1], o.p[2]]);
    /* 어디에 그렇게 있으려는지를 적는다. 안 되면 그 자리가 안 됐던 데로 남는다 */ return [...X.go(m, P), { act: { do: 'pose', pose: o.pose, ...(o.p === m.self.p ? {} : { at: [o.p[0], e[1], o.p[2]] }), ...(dir ? { dir } : {}) } }, ...(h >= 0 ? [{ act: { do: 'join', how: 'lay', what: { hand: h }, to: { p: [e[0], e[1] + 0.3, e[2]] } } }] : []), rest];
  };
  // 몸에 걸치거나 쥔 것들을 곁에 떼어 놓는다
  const strip = (m, L) =>
    /* 하나를 떼면 뒤의 것이 당겨지므로 뒤에서부터 */ [...L].sort((a, b) => (b.on ? Object.values(b.on)[0] : b.hand) - (a.on ? Object.values(a.on)[0] : a.hand)).reduce((A, s, i) => ((p) => A && p && [...A, { act: { do: 'join', how: 'lay', what: s.on ?? { hand: s.hand }, to: { p } } }])(spare(m, s.like, m.self.p, [m.self.p[0] + (i % 2 ? -1 : 1), 0, m.self.p[2]])), []);
  // 곁의 것을 집어 입는다
  const don = (m, s) => ((L) => L && [...L, { act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { worn: 1 } } }])(take(m, s, 1));
  // 그 몸 q 를 져다가 to 에 눕힌다 { edge 디딜 데의 끝, acts }. 손이 안 닿는 데면 헤엄쳐 간다. 떠내려가는 몸은 좇는다
  const carry = (m, f, q, to) => {
    const back = m.self.back ?? [],
      i = back.findIndex((o) => o.like === C.body);
    if (i >= 0) {
      const top = to.bed ? to.p[1] + C.form({ like: to.bed.s.like }).top : to.p[1],
        P = W.near(m, to.p, SET),
        /* 내가 거기 누울 때와 같은 쪽으로 눕힌다 */ d = to.bed ? along(to.bed.s) : turned(m, 'lie', to.p);
      return P && !X.sour(m, 'lay', to.p) ? { edge: m.self.p, acts: [...X.go(m, P), { act: { do: 'join', how: 'lay', what: { back: i }, to: { p: [to.p[0], top, to.p[2]], ...(d ? { q: facing(d[0], d[1]) } : {}) } } }] } : null;
    }
    if (!dives(m.tall, (C.y(q.p[0], q.p[2]) ?? q.p[1]) + C.land.deep(m, q.p[0], q.p[2]), q.p[1])) return null;
    let P = null;
    for (let d = SET; !P && d < 20; d *= 1.6) P = W.near(m, q.p, d);
    if (!P) return null;
    const e = P.at(-1) ?? m.self.p,
      swim = gap(e, q.p) > SET + 0.2,
      r = carry({ ...m, self: { ...m.self, pose: 'stand', p: swim ? q.p : e, hands: [], back: [...back, { like: C.body, n: 1 }] } }, f, q, to);
    return r && { edge: e, acts: [...X.free(m), ...X.go(m, P), ...(swim ? [{ act: { do: 'go', after: { p: q.p, face: f }, pace: 0.9, gap: 0.6, swim: 1 } }] : []), { act: { do: 'join', how: 'lay', what: { p: q.p, face: f }, to: { back: 1 } } }, ...r.acts] };
  };
  return { bring, shift, draw, join, eat, stay, strip, don, carry };
};
