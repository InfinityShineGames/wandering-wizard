// 사는 일. 앞으로 사는 데 드는 것이 가장 많이 주는 다음 걸음을 찾는다(docs/MIND.md 5절)
// 하는 것은 둘뿐이다. 풀기: 내 몸을 어디에 어떻게 둔다(삼키기 · 거기 앉거나 눕기). 이루기: 무엇을 무엇에 댄다(곁에 · 위에 · 속에 · 사는 데로)
// 어느 느낌을 무엇으로 푸는지 여기에 적혀 있지 않다. 겪은 줄(lore)이 모든 느낌에 대해 말한다. 셈은 떠올림 → 믿음 → 앞날 → 값의 차례로 앞의 것만 읽는다
import { make as recall, DAY } from '../recall.js';
import { make as trust, SPAN } from '../trust.js';
import { make as ahead, HAND, LAY } from '../ahead.js';
import { make as price, SHARE } from '../price.js';
import { make as hands } from '../hands.js';
import { make as peek } from '../peek.js';
import { gap } from '../memory.js';
import { ALL, weight, edge } from '../worth.js';
import { FEEL } from '../credit.js';
import { whiff } from '../../0-kernel/nose.js';
import { TOUCHES } from '../lore.js';
import { SIGNS, TAKES } from '../../0-kernel/body.js';
import { once } from '../once.js';
import { THINK } from '../muse.js';
const /* 한 시간의 초 */ HOUR = 3600;
const /* 걷는 걸음은 가장 빠른 걸음의 이만큼이다(2-law/go.js 의 1.35 ÷ 4.5) */ STROLL = 0.3;
const /* 언제까지일 줄로 어림한 때의 이만큼까지만 믿고 미룬다. 잠정 */ SAFE = 0.8;
const /* 지금 하나, 조금 뒤에 하나를 견줄 때들(분). 잠정 */ WHEN = [0, 30, 120, 480];
export const make = (C, M, W, X) => {
  const A = C.lore;
  if (!A) return {};
  const R = recall(C, M, X),
    B = trust(C, M, X, R),
    F = ahead(C, X, R, B),
    V = price(C, X, R, B, F),
    H = hands(C, W, X, R, B, F),
    P = peek(A, B, F, V);
  const { base, borne, felt, shut, load, things, lain, fresh, born, learn, visited, off } = B;
  const { sky, pool, kin, eats, flows, roomOf, rise, gaps, beside, clad, sleeps, belief, band } = R;
  const { hint, touch, ways, sorted, walk, hard, spot, moved, piece, home, topped, makes, tried, world, rates, aura, scent, taste, spots, next: beside1 } = F;
  const { coming } = B;
  const { bring, shift, draw, join, eat, stay, strip, don, carry } = H;
  const { tally, living, usual, savor, will, role } = V;
  // 곁에 있는 줄로 아는 남들 { q 그 몸, w 그 사람 일이 내 일인 만큼 }
  const near = (m) => once(m, 'near', () => { const B = M.bodies(m); return Object.keys(m.folk).flatMap((f) => (m.bears === +f ? [{ f: +f, q: { ...m.folk[f], p: m.self.p, pose: 'stand' }, w: X.who.caring(m, +f) }] : B.includes(m.folk[f]) ? [{ f: +f, q: m.folk[f], w: X.who.caring(m, +f) }] : [])).filter((o) => o.w > 0); });
  /* 겪은 자세들 가운데 그 몸의 것. 떠 있는 몸은 물속에 선 것이다(내 몸을 볼 때와 같다) */ const poseOf = (q) => (q.pose === 'sit' || q.pose === 'lie' ? q.pose : 'stand');
  /* 겉에 보이는 만큼은 그 느낌이 있는 몸으로 친다. 안 보이는 것은 내 지금과 같으려니 한다 */ const looks = (m, q) => Object.fromEntries(Object.entries(SIGNS).flatMap(([n, [g, v]]) => (q[n] ? [[g, Math.max(v, m.self.g[g] ?? m.self[g] ?? 0)]] : [])));
  /* 그 몸이 깔고 덮은 것 */ const laidBy = (m, q) => (({ under, over }) => ({ bed: under[0], wrap: over }))(lain(m, q));
  // 남이 A 로 지내는 대신 B 로 지내면 덜 견디는 것. 남의 몸도 내 몸으로 잰다. 어느 느낌 하나 달라진 줄 모를 만큼이면 남에게도 하나 마나다: 내게 하는 일(price 의 gain)과 같은 자다
  const eased = (A, B) => (A.every((a, i) => Math.abs(a.x - B[i].x) < FEEL) ? 0 : A.reduce((u, a, i) => u + a.s - B[i].s, 0));
  // T 이던 데가 n 분 뒤에 U 가 되면 거기 그대로 있는 남들이 덜 견디는 것. 위하는 만큼 내 것이다
  const spare = (m, T, U, n) =>
    near(m).reduce((s, { q, w }) => {
      const { bears, rows: { lasting }, sk } = tally(m),
        pose = poseOf(q),
        as = looks(m, q),
        e = (S) => once(m, 'near ' + q.p.join() + pose + ' ' + V.num(S), () => rates(m, S, q.p, pose, sk, { free: 1, ...laidBy(m, q) })),
        k = Math.min(n, SPAN / 60);
      return s + w * eased(Object.values(once(m, 'still ' + q.p.join() + pose + ' ' + V.num(T), () => bears(lasting(q.p, pose, e(T), 0, SPAN / 60), null, as))), Object.values(bears([...lasting(q.p, pose, e(T), 0, k), ...lasting(q.p, pose, e(U), k, SPAN / 60 - k)], null, as)));
    }, 0);
  // 제 힘으로 못 옮기는 남마다 { f, q, w, L 옮겨 눕히면 덜 견딜 데들 [{ p, bed, u(n) n 분 뒤에 거기 누우면 덜 견디는 것, r 1분에 덜 견딜 어림 }] }. 몸도 물건이라 지고 가면 함께 온다. 어디가 나은지는 내가 거기 있을 때와 같은 줄로 안다
  const plight = (m) => once(m, 'plight', () => near(m).filter(({ f }) => X.who.bound(m, f)).map(({ f, q, w }) => {
    const { bears, rows: { lasting }, T, ease, now, ALL_G } = tally(m),
      pose = poseOf(q),
      as = looks(m, q),
      per = (p, how, x) => rates(m, T, p, how, sky(m, p), { free: 1, ...x }),
      e0 = per(q.p, pose, laidBy(m, q)),
      row = (e) => Float64Array.from(ALL_G, (g) => e[g] ?? 0),
      full = SPAN / 60,
      A = Object.values(bears(lasting(q.p, pose, e0, 0, full), null, as)),
      N = new Map();
    /* 몸이 다 물 밖에 나오는 데와, 거기 못 오르면 물가라도 */ for (const s of spots(m, T, q.p, 0)) for (const o of s.bed ? [s] : ((p) => (p === s.p ? [s] : [{ ...s, p }, { ...s, half: 1 }]))(clear(m, q.p, s.p))) {
      if (o.pose !== 'lie' || o.wrap || o.make || o.extra || o.wait) continue;
      const k = o.own + ' ' + at(m, o.p) + (o.half ?? '');
      if (!N.has(k) || o.min < N.get(k).min) N.set(k, o);
    }
    const L = [...N.values()].flatMap((o) => {
      const e = per(o.p, 'lie', { bed: o.bed }),
        u = once1((n) => ((k) => eased(A, Object.values(bears([...lasting(q.p, pose, e0, 0, k), ...lasting(o.p, 'lie', e, k, full - k)], null, as))))(Math.min(n, full)));
      return u(0) > 0 ? [{ p: o.p, bed: o.bed, half: o.half ?? 0, u, r: Math.max(0, ease(row(e)) - ease(row(e0))) }] : [];
    });
    /* 거기까지 가는 동안은 여기서처럼 견딘다 */ const gets = (o) => o.u(walk(m, q.p, o.p));
    return { f, q, w, L: L.sort((a, b) => a.half - b.half || gets(b) - gets(a)) };
  }));
  /* 거기 n 분 들어갔다 나오려다 기운이 다하면 나도 저이처럼 거기 남는다. 끝에 얼마나 지쳐 있을지는 거기 있어 본 줄에서, 그만큼이면 벌써 끝일 것 같은 만큼은 edge 에서 온다. 나쁠 쪽은 겁만큼 무겁게 친다(price 의 luck 과 같다) */ const stuck = (m, p, n) => {
    const { at: be, gain, rows: { lasting }, G } = tally(m),
      e = be(p);
    return edge(G.tired + Math.max(0, e.tired ?? 0) * n) * 2 * m.nature.겁 * Math.max(0, -gain(lasting(p, 'stand', e, 0, SPAN / 60), null).raw);
  };
  /* 누운 몸은 길다. from 에서 막 나온 p 가 물가면 몸이 다 나오도록 반 길이만큼 더 간 데 */ const clear = (m, from, p) => {
    const n = gap(from, p),
      k = m.tall / 2 / Math.max(n, 1e-6),
      to = (d) => [p[0] + (p[0] - from[0]) * d, p[1], p[2] + (p[2] - from[2]) * d],
      far = to(k);
    return n < 0.05 || pool(m, to(-k)) === null || pool(m, p) !== null ? p : [far[0], C.y(far[0], far[2]) ?? p[1], far[2]];
  };
  /* 곁의 불 같은 것이 거기 미치나 */ const at = (m, p) => sorted(m, tally(m).T).heat.reduce((s, h) => (touch(h, p) >= 0 ? s + h.t.kin + ' ' : s), ''),
    once1 = (f) => ((K) => (n) => K.get(n) ?? K.set(n, f(n)).get(n))(new Map());
  // 지금 남 때문에 견디는 것(1분에). 큰 것부터 [{ f, q, v }]
  X.plight = (m) => plight(m).flatMap(({ f, q, w, L }) => (L.length ? [{ f, q, v: w * Math.max(...L.map((o) => o.r)) }] : [])).sort((a, b) => b.v - a.v);
  // 저것 q 를 e 에서 집어 at 에 서서 to 에 놓으면, 돌아볼 때까지 거기 있는 나와 곁의 남에게 드는 것. 저에게 올 것과 남에게 올 것을 한 저울에 세고, 거기까지 쥐고 걷는 것을 더한다. 놓을 데를 고를 때만 쓴다
  const beset = (m, T, q) => {
    const { cost, rows: { lasting }, sk, hold } = tally(m),
      U = T.filter((t) => t.s !== q.s),
      row = (p, pose, to, n) => lasting(p, pose, rates(m, U, p, pose, sk, { free: 1, ...(to ? { extra: { kin: q.kin, s: { ...q.s, p: to } } } : {}) }), 0, n),
      /* 놓기까지 그것은 쥔 사람과 함께 at 에 있다. 거기 곁에 있는 남에게는 쥔 것도 놓인 것과 같다 */ be = (p, pose, to, at) => cost([...(at ? row(p, pose, at, HAND) : []), ...row(p, pose, to, SPAN / 60)]);
    return {
      cost: (e, at, to) => {
        const far = walk(m, e, at);
        /* 놓으려다 놓친 적이 있는 것은 이번에도 그만큼은 선 데에 떨어질 줄 안다 */ const fall = 1 - 1 / X.odds(m, 'slip', undefined, q.s.like),
          land = (f) => (1 - fall) * f(to) + (fall > 0 ? fall * f(at) : 0);
        return land((to) => be(at, 'stand', to) + near(m).reduce((s, { q: b, w }) => s + w * be(b.p, b.pose, to, at), 0)) + (far > 0 ? hold(q.kin, far) + usual(m) * far : 0);
      },
      /* 쥐고 e 에 선 동안 남에게 드는 것. 그것이 없는 것과 견준다 */ held: (e) => near(m).reduce((s, { q: b, w }) => s + w * Math.max(0, cost(row(b.p, b.pose, e, HAND)) - cost(row(b.p, b.pose, null, HAND))), 0),
    };
  };
  // 거기 가 서 있으면 여기 이대로보다 더 드는 것. 남에게 가는 일도 거기서 데고 얼 것을 안다
  X.worse = (m, p) => {
    const { cost, rows: { lasting }, sk, T } = tally(m),
      be = (q, pose) => cost(lasting(q, pose, rates(m, T, q, pose, sk, { free: 1 }), 0, SPAN / 60));
    return Math.max(0, be(p, 'stand') - be(m.self.p, m.self.pose));
  };
  // 그 데들에 서서 저마다 손을 한 번 쓰는 동안 여기 이대로보다 더 드는 것. 쥐고 놓는 동안 몸은 그것 곁에 있다: 거기가 뜨거우면 데고, 얼 데면 언다
  X.stint = (m, L) => {
    const { gain, rows: { lasting }, at, R0 } = tally(m),
      Q = L.filter((q) => at(q) !== R0);
    return Q.length ? Math.max(0, -gain(Q.flatMap((q, i) => lasting(q, 'stand', at(q), i * HAND, HAND)), null).u) : 0;
  };
  // 그 길을 걷는 수고
  X.tramp = (m, P) => usual(m) * P.reduce(([s, a], b) => [s + walk(m, a, b), b], [0, m.self.p])[0];
  // 앞날을 바꾸는 걸음들: 무엇을 무엇에 대면 표가 어떻게 달라지나. { key, at, min, after(t 분 뒤에 했을 때의 표), plan }
  // boon 그 일을 떠올리게 하는 것: 그렇게 되면 1분에 덜 들 것 같은 만큼(수고는 안 뺀 것). open 은 정말 따져 볼 때 자리를 찾아 채우는 것이다
  const moves = (m, T) => {
    const { boon, ease, now, ALL_G, all, ahead } = tally(m),
      p = m.self.p,
      b = base(m),
      L = [],
      hand = (i) => m.self.hands.findIndex((q) => kin(q) === i),
      /* 사는 데 쓰이는 것들 */ use = new Set([...felt(m).flatMap((g) => ways(m, T, g, b).flatMap((o) => [o.t, o.make?.a, o.make?.b])), ...sorted(m, T).good, ...sorted(m, T).bed, ...sorted(m, T).wrap].filter((o) => o?.s && !o.s.in && !o.grown)),
      cost = (a, i, to) => {
        const h = hand(i);
        return h >= 0 ? { h, min: walk(m, p, to) + HAND } : { h, min: hard(m, 'grip', a, walk(m, p, a.p)) + walk(m, a.p, to) + (m.self.hands.length ? 2 : 1) * HAND };
      };
    const handy = new Map();
    for (const f of use) {
      const o = handy.get(f.kin);
      if (gap(f.p, b) >= 1.5 * LAY && f.s.hand === undefined && (!o || walk(m, p, f.p) + walk(m, f.p, b) < walk(m, p, o.p) + walk(m, o.p, b))) handy.set(f.kin, f);
    }
    for (const f of use) {
      /* 없어질 것 위에 무엇을 대면 오래가더라 */ if (f.to < ALL && !f.hid)
        for (const r of A.lines(f.kin)) {
          if (!r.back || !A.grips(r.b) || r.back.at / 30 <= f.to) continue;
          const a = T.filter((q) => !q.s.in && !q.grown && q.from === 0 && A.base(q.kin) === r.b && (q.s.hand !== undefined || !shut(m, q.p))).sort((c, d) => hard(m, 'grip', c, walk(m, p, c.p)) + walk(m, c.p, f.p) - hard(m, 'grip', d, walk(m, p, d.p)) - walk(m, d.p, f.p))[0];
          if (!a) continue;
          const { h, min } = cost(a, a.kin, f.p);
          L.push({ boon: (boon(f.kin, Math.min(1e6, piece(f))) * (weight(r.back.at / 30, ahead) - weight(f.to, ahead))) / all, kin: [a.kin, f.kin], sets: [a.s], free: h < 0, key: { on: spot(f.p) }, at: f.p, go: h >= 0 ? f.p : a.p, end: f.p, min, by: f.to, after: (t) => (t + min > f.to ? null : moved(m, a.s, { p: f.p, on: f.s }, t + min)), plan: () => bring(m, h, a, f, 1) });
        }
      /* 먼 것을 사는 데 가까이. 손에 안 잡히는 것은 담기더라는 것에 담아서. 같은 것이 여럿이면 들르기 가장 쉬운 것 하나만. 손에 든 것은 곁에 와 있어도 아직 놓은 것이 아니다 */ if (!eats(m, f.kin) || (f.s.hand === undefined && (gap(f.p, b) < 1.5 * LAY || handy.get(f.kin) !== f))) continue;
      if (!f.s.shore && !flows(f.s)) {
        if (!A.grips(f.kin)) continue;
        const { h, min } = cost(f, f.kin, b);
        L.push({ boon: boon(f.kin, piece(f)), kin: [f.kin], sets: [f.s], free: h < 0, key: { near: f.s.like }, at: f.p, go: h >= 0 ? b : f.p, end: b, min, after: (t) => moved(m, f.s, { p: home(b) }, t + min), plan: () => bring(m, h, f, null, 0) });
        continue;
      }
      if (f.s.hand !== undefined) continue;
      const h = m.self.hands.map((q, i) => ({ i, room: roomOf(q.like, f.kin, kin(q)) })).filter((q) => q.room > 0.3)[0]?.i ?? -1,
        /* 놓인 그릇이든 쥔 그릇이든 찬 만큼은 못 담는다 */ left = (q) => roomOf(q.s.like, f.kin, q.kin) - load({ in: q.s.i !== undefined ? C.within(m, q.s.i) : q.s.look?.in }),
        V = T.filter((q) => !q.s.in && !q.grown && q.s.hand === undefined && A.grips(q.kin) && left(q) > 0.15 * roomOf(q.s.like, f.kin, q.kin) && !shut(m, q.p))
          .map((q) => ({ q, v: left(q) / (hard(m, 'grip', q, walk(m, p, q.p)) + walk(m, q.p, f.p) + walk(m, f.p, b) + 2 * HAND) }))
          .sort((c, d) => d.v - c.v)[0]?.q;
      if (h < 0 && !V) continue;
      /* 떠 보니 더 안 들어가거나 거의 찼다 */ if (h >= 0 && load(m.self.hands[h]) > 0.05 && (load(m.self.hands[h]) > 0.85 * roomOf(m.self.hands[h].like, f.kin, kin(m.self.hands[h])) || m.full === h + 1)) continue;
      const v = h >= 0 ? m.self.hands[h] : { like: V.s.like, in: V.s.i !== undefined ? C.within(m, V.s.i) : V.s.look?.in },
        room = roomOf(v.like, f.kin, h >= 0 ? kin(v) : V.kin),
        min = h >= 0 ? walk(m, p, f.p) + walk(m, f.p, b) + 2 * HAND : hard(m, 'grip', V, walk(m, p, V.p)) + walk(m, V.p, f.p) + walk(m, f.p, b) + (m.self.hands.length ? 3 : 2) * HAND,
        R = felt(m).reduce((s, g) => s + (eats(m, f.kin)[g] < 0 ? (rise(m, g) * X.who.crew(m)) / -eats(m, f.kin)[g] : 0), 0),
        /* 그 그릇에 든 것은 비우고 새로 담는다. 다른 데 담긴 것은 그동안 마신 만큼 준다 */ rest = (t) => things(m).filter((q) => !(h >= 0 ? q.hand === h : q === V.s || (q.in && gap(q.p, V.p) < 0.05))).map((q) => (q.in && q.kin === f.kin ? { ...q, n: Math.max(0, q.n - R * t) } : q));
      L.push({ boon: boon(f.kin, room), kin: [f.kin], sets: h >= 0 ? things(m).filter((q) => q.hand === h) : [V.s], free: h < 0, key: { near: f.s.like }, at: f.p, go: h >= 0 ? f.p : V.p, end: b, min, after: (t) => [...rest(t), { like: v.like, p: home(b), n: 1, kin: h >= 0 ? kin(v) : V.kin, since: m.t + (t + min) * 60, t: m.t, was: m.t }, { like: f.s.like, in: 1, kin: f.kin, p: home(b), n: room, since: m.t + (t + min) * 60, t: m.t, was: m.t }], plan: () => draw(m, h, V, f) });
    }
    /* 깔고 누울 것 위에 얹힌 것과, 남의 몸에 나쁘게 미치는 것을 옆으로 치운다. 치울 만한지는 덕(gain)이 정한다 */ const clear = [
      ...sorted(m, T).bed.flatMap((t) => ((q) => (t.grown || !q ? [] : [{ q, t }]))(topped(T, t))),
      /* w 그 사람 일이 내 일인 만큼 · d 그 몸에서 떨어진 만큼 */ ...near(m).flatMap(({ q: b, w }) => sorted(m, T).heat.flatMap((q) => ((d) => (q.t.from === 0 && !q.t.hid && d < q.far && Object.values(beside(m, q.t.kin, d) ?? {}).some((v) => v > 0) ? [{ q: q.t, t: q.t, from: b.p, w, d }] : []))(off(q.t.s, b.p)))),
    ];
    for (const { q, t, from, w, d } of clear) {
      if (q.grown || !A.grips(q.kin)) continue;
      const min = hard(m, 'grip', q, walk(m, p, q.p)) + 2 * HAND;
      L.push({
        /* 남에게 나쁘던 것이 없어지는 만큼, 또는 그 위에 누울 수 있게 되는 만큼 */ boon: w ? w * ((E) => -ease(now.map((v, i) => v + E[i] / 60)))(hint(m, 'n ' + q.kin + ' ' + band(q.kin, d))) : boon(t.kin, 1),
        kin: [q.kin, t.kin], free: 1, key: { off: spot(q.p) }, at: q.p, min,
        open: () => {
          const B1 = from && beset(m, T, q),
            O = shift(m, q.s, from, B1?.cost, B1?.held);
          if (!O) return null;
          const min1 = min + walk(m, q.p, O.at);
          return { feet: [O.e, O.at], end: O.at, min: min1, after: (n) => moved(m, q.s, { p: O.to }, n + min1), /* 놓으려다 놓치면 선 데에 떨어진다. fall 놓칠 줄로 여기는 만큼 */ fall: 1 - 1 / X.odds(m, 'slip', undefined, q.s.like), slip: (n) => moved(m, q.s, { p: O.at }, n + min1), plan: () => O.acts };
        },
      });
    }
    /* 제 힘으로 못 옮기는 남의 몸을 지고 가서 나은 데에 눕힌다 */ for (const { f, q, w, L: S } of plight(m)) {
      if (!S.length) continue;
      const { at: be, R0, gain, rows: { lasting } } = tally(m),
        min0 = m.bears === f ? HAND : (walk(m, p, q.p) + 2 * HAND) * X.odds(m, 'lift', undefined, f);
      L.push({ boon: w * S[0].r, kin: [kin({ like: C.body })], key: { w: f }, at: q.p, min: min0,
        open: () => {
          for (const o of S) {
            const r = carry(m, f, q, o);
            if (!r) continue;
            const min = min0 + walk(m, q.p, o.p),
              /* 거기 들어가 있는 동안의 내 몸 */ n = HAND + 2 * walk(m, r.edge, q.p);
            return { min, end: o.p, own: be(q.p) === R0 ? 0 : Math.max(0, -gain(lasting(q.p, 'stand', be(q.p), 0, n), null).raw) + stuck(m, q.p, n), help: (t) => w * o.u(t + min), plan: () => r.acts };
          }
          return null;
        } });
    }
    /* 담아 든 것을 사는 데에 놓는다 */ for (const q of T) {
      if (!q.s.in || q.s.hand === undefined || !eats(m, q.kin)) continue;
      const min = walk(m, p, b) + HAND;
      L.push({ boon: boon(q.kin, q.n), kin: [q.kin], key: { near: q.s.like }, at: p, go: b, end: b, min, after: (t) => things(m).map((s) => (s.hand === q.s.hand ? { ...s, hand: undefined, p: home(b), since: m.t + (t + min) * 60 } : s)), plan: () => bring(m, q.s.hand, null, null, 0) });
    }
    /* 무엇을 무엇에 대면 쓰이는 딴것이 되더라 */ for (const j of A.all()) {
      if (!gaps(m, j).length && !felt(m).some((g) => eats(m, j)?.[g] < 0)) continue;
      const w = makes(m, T, j, p);
      if (!w || T.some((q) => A.base(q.kin) === j && q.grown)) continue;
      L.push({ boon: boon(j, piece(w.a)), kin: [w.a.kin, w.b.kin, j], sets: [w.a.s, w.b.s], free: w.a.s.hand === undefined, key: { on: spot(w.b.p), with: w.a.s.hand === undefined ? spot(w.a.p) : 'hand' }, at: w.b.p, go: w.a.s.hand === undefined ? w.a.p : w.b.p, end: w.b.p, min: w.min, ...(w.b.to < ALL ? { by: w.b.to } : {}), after: (t) => (t + w.min > w.b.to ? null : tried(m, w, t)), plan: () => join(m, w) });
    }
    /* 손이 비어야 하는 일이면 쥐고 있던 것은 여기에 놓인다 */ return L.map((o) => { const free = (q) => (o.free ? { ...q, after: (t) => q.after(t)?.map((s) => (s.hand === undefined ? s : { ...s, hand: undefined, p, since: m.t })) ?? null } : q); return o.open ? { ...o, open: () => ((r) => r && free(r))(o.open()) } : free(o); });
  };
  // 그 일을 하려면 맨 먼저 갈 데와 다 하면 있을 데. 손에 든 것은 어디서든 된다
  const trip = (o) => {
    const go = (t) => (t.s.hand === undefined ? { go: t.p } : { go: undefined });
    return o.make ? { go: o.make.a.s.hand === undefined ? o.make.a.p : o.make.b.p, end: o.make.b.p } : o.wrap ? { ...go(o.wrap), end: o.p } : o.t ? go(o.t) : {};
  };
  // 거기 min 분 있는 것이 여기 그만큼 있는 것보다 마음이 안 놓이는 만큼(parts/dread)
  const uneasy = (m, q, min) => X.dread.cost(m, q, min, savor) - X.dread.cost(m, m.self.p, min, savor);
  // 닿을 줄로 본 것: 그대로 있다가 맞는 것과 비켜서는 것을 견준다. 돌이든 사람이든 하나로 센다. 맞으면 어떨지는 맞아 본 것(닮은 것)에서 오고, 맞아 본 줄이 없거나 닮은 데보다 안 닮은 데가 많으면 어떨지 모르는 것을 해 보는 값이다(삼키기 · 있기와 같다). 겪어 온 만큼 안 부딪히고 지나갈 줄 안다. 닿기 앞에 다 비켜야 덕이 있다. 비킬 만하지 않으면 null
  const smash = (m, { key: k, k: i, v: w, q }) => {
    const { cost, rows: { here }, v, luck, p } = tally(m),
      /* 몇 초 뒤인지는 올려 센 것이라 그 가운데로 */ s = Math.max(0.5, q.soon - 0.5) / 60,
      e = R.struck(m, i, w),
      W0 = here(0, s),
      win = X.dread.wary(m, q) * (cost([...W0.slice(0, -1), [W0.at(-1)[0], W0.at(-1)[1], W0.at(-1)[2], e ?? {}], ...here(s, SPAN / 60 - s)]) - cost(here(0, SPAN / 60)) - (e && R.akin(m, i) >= 0.5 ? 0 : luck(k, 1, 0, 0, s))),
      P1 = win > 0 ? W.aside(m, q) : null;
    if (!P1) return null;
    const go = walk(m, p, P1.at(-1)),
      up = m.self.pose === 'stand' ? null : ((o) => (o.via ? null : o.off))(W.start(m)),
      rise = up ? TAKES('stand') / 60 : 0,
      /* 일어나고 남은 동안에 다 갈 만큼 빠르게. 뛰어도 못 가면 비키는 것이 아니다 */ pace = s > rise ? (STROLL * go) / Math.min(go, s - rise) : Infinity;
    return pace <= 1 && win > v * go + (up ? v * HAND * (X.odds(m, 'up', p) - 1) : 0) ? { win, s, D: Math.min(rise + go, s), end: P1.at(-1), acts: [...(up ? [{ act: { do: 'pose', pose: 'stand', at: up } }] : []), { act: { do: 'go', path: P1, pace } }] } : null;
  };
  X.smash = (m, q) => coming(m).some((o) => o.q === q && smash(m, o));
  const cand = (m, x0) => {
    /* 안 됐던 것은 드는 것에 벌써 세었다 */ const x = { ...x0, need: (what, o, ...a) => x0.need(what, { ...o, weighed: 1 }, ...a) },
      { G, v, p, T, Z, spoil, price, sk, r0, whole, keyOf, drag, lifted, S: S0, R0, AS, rows: { here, lasting }, at, F, ALL_G, cap, O: O0, rule, owe, cost, most, gain, late, pace, hold, luck, ahead, guess, ease, sudden, all, HOUR, now, linger } = tally(m),
      wait = [],
      /* 느낌 g 가 안 하면 a, 하면 b 일 때 { win 나을 만큼, mark 하고 나면 있을 만큼 } */ hope = (g, a, b) => ((y) => ({ win: whole(g, cap(a)) - y, mark: y }))(whole(g, cap(b))),
      /* 거기서 그 자세가 안 됐던 만큼 더 드는 것 */ balks = (pose, q) => (pose === m.self.pose ? 0 : v * HAND * (X.odds(m, pose === 'stand' ? 'up' : 'pose', q) - 1)),
      /* 여기를 떠나는 일이면 먼저 일어서야 한다. 여기서 못 일어섰던 만큼 더 든다 */ leave = balks('stand', p),
      /* 새로 본 것만 따질 때(x.only): 그것이 낀 일(2)과 하던 일(1)만 센다. 따로 묻지 않았으면 다 센다 */ only = x0.only,
      kind = (key, ...S) => (!only ? 1 : S.some((s) => s && only.mine(s)) || [key, { ...key, until: 1 }].some((k) => JSON.stringify(k) === only.key) ? (only.had = 1) : S.some((s) => s && only.fresh(s)) ? 2 : 0),
      /* 그 자리에 있으면 몸에 미치는 새로 본 것들 */ lit = only ? sorted(m, T).heat.filter(({ t }) => only.fresh(t.s)) : [],
      mark = (k) => (k === 2 ? { fresh: 1 } : {}),
      /* 그렇게 하면 나빠지는 줄로 벌써 아는 만큼. 해 보고 나은 것으로 드러나 그 길로 살아도 할 때마다 든다 */ known = (E) => ALL_G.reduce((s, g) => s + Math.max(0, -E.share[g]), 0);
    x.gauge('for', Z.sum);
    for (const g of felt(m)) x.gauge(g, whole(g, G[g]));
    /* 찾아 나섰던 것은 얼마나 걸렸고 찾았나 */ if (m.doing?.hunt && !only) {
      const g = m.doing.what,
        h = m.hunt[g] ?? { min: 0, got: 0 },
        from = Math.max(m.doing.t, h.t ?? 0);
      m.hunt = { ...m.hunt, [g]: { min: Math.round(100 * (h.min + (m.t - from) / 60)) / 100, /* 나설 때 알던 것보다 는 만큼 찾은 것이다 */ got: h.got + (h.t === null || !(h.t >= m.doing.t) ? Math.min(1, Math.max(0, ways(m, T, g, p).length - m.doing.hunt.had)) : 0), /* 안 본 지 이만큼 된 데를 다시 봤다 */ saw: Math.round((h.saw ?? 0) + (m.doing.hunt.k === undefined || m.been[m.doing.hunt.k] >= m.doing.t ? Math.min(DAY, m.doing.hunt.old) : 0)), t: m.t } };
    }
    /* 까닭마다 가장 나은 것 하나 */ const top = new Map(),
      put = (o) => {
        /* 새것만 따질 때는 하던 일과 새것이 낀 일을 까닭이 같아도 따로 남겨 견준다 */ const k = o.lead + (o.nu === 2 ? ' *' : ''),
          w = top.get(k);
        if (o.v > 0 && (!w || o.v > w.v)) top.set(k, o);
      };
    const /* 오가며 손대는 데들이 여기보다 마음이 안 놓이는 만큼 */ eerieOf = (o) => Math.max(0, ...[o.go, o.at, o.end].map((q) => (q ? uneasy(m, q, HAND) : 0))),
      /* 처음 맛볼 것이 어때 보이나. 진한 빛깔은 덜 끌린다 */ look1 = (o) => Math.max(-1, taste(m, o.t.s) - X.dread.gaudy(m, o.t.s));
    /* 이루기: 무엇을 무엇에 댄다. 앞으로 드는 것이 주는 만큼. 언제 하느냐에 따라 다르므로 가장 나은 때에서 이르거나 늦는 만큼이 잃는 것이다 */ const K = new Map(),
      build = (o) => {
        if (o.open) {
          const r = o.open();
          if (!r) return null;
          Object.assign(o, r, { open: undefined });
        }
        /* 늦으면 못 하는 때(by)는 어림이므로 그보다 조금 앞까지 */ const end = (o.by ?? Infinity) * SAFE - o.min,
          at = [...WHEN.filter((t) => t === 0 || t < end), ...(end > 0 && end < 1e6 ? [end] : [])],
          /* 나르는 동안은 쥐고 있다. 흐르는 것은 담아 나른다 */ carry = (A.grips(o.kin[0]) ? hold(o.kin[0], HAND + walk(m, o.go ?? o.at, o.end ?? o.at)) : 0) + eerieOf(o) + X.stint(m, o.feet ?? []) + leave;
        /* 1분에 덜 드는 만큼: 내 것은 앞으로 내내, 남의 것은 돌아볼 때까지 */ let rate = 0;
        const gain = at.map((t) => {
            if (o.help) return ((other, mine) => ((rate = Math.max(rate, mine / all + other / HOUR)), other + mine))(o.help(t), -carry - o.own - (t ? usual(m) : v) * o.min * X.spent(m, 'for', o.key));
            const N = o.after(t);
            if (!N) return 0;
            const /* 될 줄로 여기는 만큼은 그렇게 되고, 나머지는 놓친 데에 있다 */ ends = [[1 - (o.fall ?? 0), N], ...(o.fall > 0 ? [[o.fall, o.slip(t)]] : [])].flatMap(([w, S]) => (S ? [[w, world(m, S)]] : [])),
              due = (f) => ends.reduce((s, [w, U]) => s + w * f(U), 0),
              mine = -carry + due((U) => Z.sum - living(m, U).sum) - (t ? usual(m) : v) * o.min * X.spent(m, 'for', o.key),
              other = due((U) => spare(m, T, U, t + o.min));
            if (mine + other > 0) rate = Math.max(rate, mine / all + other / HOUR);
            return mine + other;
          }),
          top = Math.max(...gain);
        if (!(top > 0)) return 0;
        const k = JSON.stringify(o.key);
        if (!K.has(k) || K.get(k).top < top) K.set(k, { ...o, at, to: o.at, gain, top });
        return rate;
      };
    /* 삼키기와 제 몸으로 하는 것. 얼마나 할지도 견준다 */ const swallow = ({ o, use }, nu) => {
      const name = keyOf(o),
        D = o.min - o.sec + (o.make ? o.make.wait + walk(m, o.make.b.p, p) : o.from),
        full = most(o),
        /* 그것과 같은 것이 모두 얼마나 있나 */ stock = o.odd ? (o.t.s.shore ? Infinity : T.reduce((s, q) => s + (A.same(q.kin) === A.same(o.kin) ? q.n : 0), 0)) : 0,
        /* 쥐고 삼키는 동안 몸은 그것 곁에 있다: 닿지 않는 가장 가까운 데에 서고, 닿는 것은 쥔 손이다(hold). 거기가 여기와 다를 것이 없으면 여기서 한 것과 같다. 있기(아래)와 같은 셈이다: 가는 동안은 여기, 하는 동안은 거기 */ q = o.t && o.t.s.hand === undefined ? beside1(o.t.s, p, TOUCHES) : p,
        eq = q === p ? R0 : at(q),
        by = Math.min(D, HAND),
        path = (t, n) => (eq === R0 ? lasting(p, 'stand', R0, t, D + o.sec * n) : [...lasting(p, 'stand', R0, t, D - by), ...lasting(q, 'stand', eq, t + D - by, by + o.sec * n)]);
      let best = null;
      for (const n of o.self ? [1] : SHARE.map((k) => k * full)) {
        const add = Object.fromEntries(Object.entries(o.e).filter(([g]) => g !== 'sec').map(([g, k]) => [g, k * n])),
          E = gain(path(0, n), add),
          g = E.g ?? 'odd',
          held = o.self || flows(o.t?.s ?? o.make.a.s) ? 0 : hold(o.t?.kin ?? o.make.a.kin, HAND + (o.odd ? A.chew(o.kin) / 60 : o.sec) * n + (o.make ? walk(m, o.make.a.p, o.make.b.p) : 0)),
          w = use * n + v * ((o.min - o.sec) * X.spent(m, g, name) + o.sec * n) + (o.make ? spoil(o.make) : 0) + held + (q === p ? 0 : leave) + (q === p ? 0 : Math.max(0, uneasy(m, q, by + o.sec * n))),
          l = o.odd ? luck(o.odd, n, v * o.min + Math.max(0, held) + known(E), look1(o), 0, use, stock - n) : 0,
          top = E.u - w + l,
          /* 삼키지 않고 거기 다녀오기만 해도 얻는 것은 삼킨 덕이 아니다(누워 있던 똥 위에서 일어나는 덕). 자리를 옮기는 것은 있기가 따로 견준다. 오가며 잃는 것은 그대로 든다 */ u = top > 0 && !(top <= best?.u) ? top - Math.max(0, gain(path(0, n), null).raw) : top;
        if (!best || u > best.u) best = { u, w, luck: l, n, add, g, D: D + o.sec * n };
      }
      if (!best) return 0;
      const { n, g, add } = best;
      put({
        lead: g,
        nu,
        v: pace(best.u, best.D),
        add: () => x.need(g, { ...mark(nu), tell: () => P.eat(m, o, best), ...trip(o), D: best.D, ...(g === 'odd' ? { win: 0 } : hope(g, G[g] + (AS.e[g] ?? 0) * best.D, G[g] + (R0[g] ?? 0) * best.D + add[g])), loss: ((slow) => (t) => ((n) => slow(n) + (best.luck * n) / ahead)(Math.max(0, t - best.D)))(late((t) => path(t, n), add)) }, () => (o.self ? [{ act: { do: 'part', how: 'drop', what: { gut: 1 } } }] : o.make ? join(m, o.make) : eat(m, o, n)), name, o.self ? undefined : (o.t ?? o.make.b).p),
      });
      return pace(best.u - best.luck, best.D) + best.luck / ahead;
    };
    /* 한 걸음 안이지만 여기와 다른 데인가. 불 곁 0.5m와 0.9m는 같은 자리가 아니다 */ const shifts = (o) => !o.bed && !o.wrap && o.p !== p && gap(o.p, p) < 0.6 && at(o.p) !== R0;
    /* 어디에 어떻게 있는다. 그 일의 이름과, 거기 끼는 것들 */ const stayKey = (o) => ({ pose: o.pose, ...(o.free ? { free: 1 } : {}), ...(o.odd ? { try: o.odd } : {}), ...(o.make ? { on: spot(o.make.b.p), with: o.make.a.s.hand === undefined ? spot(o.make.a.p) : 'hand' } : o.odd || o.p === p || (gap(o.p, p) < 0.6 && !shifts(o)) ? {} : { at: spot(o.p) }) }),
      stayOf = (o) => [{ p: o.p, pose: o.pose }, o.bed?.s, o.wrap?.s, o.extra?.s, o.make?.a.s, o.make?.b.s, ...lit.filter(({ t, far }) => ((d) => d < far && Object.values(beside(m, t.kin, d) ?? {}).some((v) => v))(off(t.s, o.p))).map(({ t }) => t.s)],
      /* 거기 있으면 풀릴 것이 다 풀리기까지(분) */ whole1 = ({ o, s, e }) => (o.pose === 'lie' && sleeps(s) >= 1 ? sleeps(s) : o.odd ? 30 : Math.min(DAY / 4, Math.max(0, ...F.filter((g) => e[g] < 0 && G[g] > 0).map((g) => (G[g] + (R0[g] ?? 0) * (o.min + (o.wait ?? 0))) / -e[g]))) || 30),
      /* 거기 n 분 있는 동안 여기보다 마음이 안 놓이는 만큼. 깨어 있는 동안만이다 */ awake = ({ o, s }, n) => (o.p === p ? 0 : uneasy(m, o.p, o.pose === 'lie' && sleeps(s) >= 1 ? Math.min(n, X.dread.FALLS) : n)),
      /* 거기 most 분까지 있어 보면. 다 풀릴 때까지면(Infinity) 한 번만 센다 */ dwells = new Map(),
      /* 거기 간 몸은 그 뒤에도 거기 있다 */ stays = ({ o, e }) => (at, n) => lasting(o.p, o.pose, e, at, n),
      dwell = (q, most) => {
        if (most === Infinity && dwells.has(q)) return dwells.get(q);
        const { o, s, e } = q,
          name = stayKey(o),
          D = o.min + (o.wait ?? 0),
          full = whole1(q),
          long = Math.min(full, most - D);
        if (!(long > 0) || (most < Infinity && full <= long)) return null;
        const /* 한 번에 이만큼씩 하고 다시 따진다 */ once1 = Math.min(o.pose === 'lie' && most === Infinity && sleeps(s) >= 1 ? 480 : 30, long),
          E = gain([...lasting(p, 'stand', R0, 0, D), ...lasting(o.p, o.pose, e, D, long)], null),
          eerie = awake(q, long),
          /* 마음이 놓이는 덕만으로도 갈 만하다 */ fled = -eerie > v * o.min,
          g = fled ? 'dread' : (E.g ?? 'wet'),
          lost = o.wrap ? lifted(o) : 0,
          /* 덮을 것을 걷어 와서 거기서 잃는 것(lifted)은 빼고 센 것. 잃는 것은 0보다 작지 않다 */ w = v * o.min * X.spent(m, g, name) + (o.make ? spoil(o.make) : 0) + (o.wrap ? hold(o.wrap.kin, HAND + walk(m, o.wrap.p, o.p)) : 0) + drag(o) + balks(o.pose, o.p) + (o.p === p ? 0 : leave) + (savor(m, scent(m, T, o.p)) - savor(m, scent(m, T, p))) * whiff(long) + lost + eerie,
          l = o.odd ? luck(o.odd, long / 60, v * o.min + (o.wrap ? lost + Math.max(0, hold(o.wrap.kin, HAND + walk(m, o.wrap.p, o.p))) : 0) + drag(o) + known(E), taste(m, (o.bed ?? o.wrap)?.s), long / 60) : 0,
          r = { o, e, name, D, long, once1, E, g, w, luck: l, u: E.u - w + l, eerie, fled };
        if (most === Infinity) dwells.set(q, r);
        return r;
      };
    /* 걸치거나 쥔 것을 떼어 놓는 것과, 입을 만한 것을 입는 것도 견준다. 하고 나면 다시 따진다 */ const wraps = T.filter((t) => t.from === 0 && !t.hid && !t.s.in && A.clad(t.kin) && A.grips(t.kin) && !shut(m, t.p));
    const { under, over } = lain(m, m.self);
    /* 저마다 하나씩과, 나쁜 것을 다 한꺼번에. 둘이 다 타면 하나만 벗어서는 달라질 것이 없다 */ const offs = borne(m).filter((s) => !s.in && Object.keys((s.on ? clad(m, s.kin) : beside(m, s.kin, 0)) ?? {}).length),
      bad = offs.filter((s) => Object.entries((s.on ? clad(m, s.kin) : beside(m, s.kin, 0)) ?? {}).some(([g, x]) => x > 0));
    const dress = [...[...offs.map((s) => [s]), ...(bad.length > 1 ? [bad] : [])].map((L) => [{ shed: L }, { off: L.map((s) => s.on ?? { hand: s.hand }) }]), ...wraps.map((t) => [{ don: t }, { wear: spot(t.p) }])],
      change = ([o, w], nu) => {
        const e = rates(m, T, p, AS.pose, sk, { bed: under[0], wrap: over, ...o }),
        D = o.don ? hard(m, 'grip', o.don, walk(m, p, o.don.p)) + HAND : o.shed.reduce((u, q) => u + 2 * HAND * X.odds(m, 'lay', undefined, q.like), 0),
        /* 떼어 놓은 것은 떼어 놓은 채로 간다. 돌아볼 때까지 센다 */ L = (at) => [...(o.don ? lasting(p, 'stand', R0, at, D) : here(at, D)), ...lasting(p, AS.pose, e, at + D, Math.max(1, SPAN / 60 - D))],
        E = gain(L(0), null),
        g = E.g ?? 'wet';
      if (E.u > v * D * X.spent(m, g, w)) x.need(g, { ...mark(nu), tell: () => ({ kin: o.don ? [o.don.kin] : o.shed.map((s) => s.kin) }), D, win: 0, loss: (t) => (t > 0 ? cost([...here(0, t), ...L(t)]) - cost([...L(0), ...lasting(p, AS.pose, e, Math.max(D + 1, SPAN / 60), t)]) : 0), ...(o.don && o.don.s.hand === undefined ? { go: o.don.p } : {}) }, () => (o.don ? don(m, o.don.s) : strip(m, o.shed)), w);
      return pace(E.u - v * D * X.spent(m, g, w), D);
    };
    /* 떠올리기: 무엇을 할까를 떠오르는 것부터 하나씩 따지고, 더 생각할 값이 없으면 그친다(muse). 어림은 모두 한 자다: 그렇게 하면 1분에 덜 견딜 것 같은 만큼에서 거기까지의 수고를 뺀 것. 걸리는 동안은 덕이 없다 */
    const went = new Map(),
      /* what 무엇을 하는 것인가(같은 것이 여럿이면 같다), key 그 일의 이름, S 거기 끼는 것들, e 어림 */ think = (what, key, S, e, real) => {
        const nu = !only ? 1 : kind(key(), ...S());
        if (nu) x0.idea({ e, what, key, t: S().reduce((a, s) => (s?.t > (a ?? -Infinity) ? s.t : a), undefined), real: () => real(nu) });
      },
      /* 거기까지 min 분이 걸리는 일의 어림. rate 다 갔을 때 1분에 덜 견디는 만큼 */ after = (rate, min) => (rate * HOUR) / (HOUR + min) - (v * min) / HOUR;
    /* 어떨지 모르는 것(key)을 n 만큼 h 시간에 걸쳐 해 보는 덕. 가는 수고와 축나는 것은 안 친다 */ const novel = (key, N, t, h) => Math.max(...N.map((n) => luck(key, n, v * HAND, t, h))) / ahead;
    for (const o of once(m, 'moves', () => moves(m, T))) think('for ' + o.kin.join(), () => o.key, () => [...(o.sets ?? []), ...(only ? T.filter((t) => t.p === o.at).map((t) => t.s) : [])], /* 내내 올 덕이라 수고도 내내로 나눈다 */ o.boon - (v * o.min + eerieOf(o)) / all, (nu) => ((o.nu = nu), build(o)));
    for (const q of O0) {
      const { o } = q;
      /* 곧 될 것은 기다린다 */ if (!o.make && o.from > 0) continue;
      const n = most(o),
        what = 'gulp ' + (o.odd ?? o.self ?? o.kin) + (o.make ? ' make' : '');
      think(what, () => keyOf(o), () => [o.t?.s, o.make?.a.s, o.make?.b.s], after(once(m, what + ' ' + n, () => (o.odd ? novel(o.odd, [SHARE[0] * n, n], look1(o), 0) : sudden(Object.fromEntries(Object.entries(o.e).map(([g, k]) => [g, k * n]))))), o.min + (o.make?.wait ?? 0)) - (o.t && o.t.s.hand === undefined ? Math.max(0, uneasy(m, o.t.p, HAND)) / HOUR : 0), (nu) => swallow(q, nu));
    }
    /* 있을 데를 떠올릴 때 거기서 미치는 나쁜 것까지는 친다 */ const /* 마음이 안 놓이는 데서는 생각하는 동안에도 그만큼 견딘다. 그래서 오래 안 따진다 */ least = linger + X.dread.now(m, p, savor) * THINK / HOUR,
      clean = guess(AS.pose, ''),
      ill = (i, d) => once(m, 'ill ' + i + ' ' + d, () => ((E) => Math.max(0, ease(clean) - ease(clean.map((x, j) => x + E[j] / 60))))(hint(m, 'n ' + i + ' ' + d)));
    for (const q of S0) {
      const { o } = q,
        what = 'be ' + o.pose + ' ' + (o.odd ?? o.own),
        /* 따져 볼 만큼 못하게 하는 것만 떠오른다 */ bane = once(m, 'aura ' + o.p.join(), () => aura(m, T, o.p, (i, g) => ((u) => (u > least ? u : 0))(ill(i, g))));
      think(what, () => stayKey(o), () => stayOf(o), after(once(m, what, () => (o.odd ? novel(o.odd, [0.5], taste(m, (o.bed ?? o.wrap)?.s), 0.5) : ease(guess(o.pose, o.own)))) - bane, o.min + (o.wait ?? 0)) - awake(q, HOUR) / HOUR, (nu) => {
        const best = dwell(q, Infinity);
        if (!(o.p === p || o.bed || once(m, 'way ' + JSON.stringify(o.p), () => !!W.near(m, o.p, 0.35)))) return null;
        went.set(q, nu);
        return pace(best.u - best.luck, best.D + best.long) + best.luck / ahead;
      });
    }
    for (const q of dress) {
      const [o, w] = q,
        row = (s) => hint(m, (o.don || s.on ? 'c ' : 'n ') + s.kin + ' 0');
      think(JSON.stringify([!!o.don, (o.don ? [o.don] : o.shed).map((s) => s.kin)]), () => w, () => [o.don?.s], after(ease(((L, k) => now.map((x, i) => x + (k * L.reduce((u, s) => u + row(s)[i], 0)) / 60))(o.don ? [o.don] : o.shed, o.don ? 1 : -1)), o.don ? walk(m, p, o.don.p) : 0), (nu) => change(q, nu));
    }
    /* 다 떠올려 따진 뒤 */ return { least, close: () => {
    for (const o of K.values()) {
      const best = o.at[o.gain.indexOf(o.top)],
        when = (t) => {
          if (o.by !== undefined && t > o.by) return 0;
          const i = Math.max(0, o.at.findLastIndex((n) => n <= t + 1e-9)),
            j = Math.min(i + 1, o.at.length - 1),
            w = j > i ? Math.max(0, Math.min(1, (t - o.at[i]) / (o.at[j] - o.at[i]))) : 0;
          return Math.max(0, o.gain[i] + (o.gain[j] - o.gain[i]) * w);
        };
      if (best > 0) wait.push(best);
      x.need('for', { ...mark(o.nu), tell: () => ({ kin: o.kin, best, win: o.top }), D: o.min, win: o.top, mark: Z.sum - o.top, sets: o.sets, uses: o.sets, go: o.go ?? o.to, end: o.end, loss: (t) => o.top - when(Math.max(0, t - o.min)) }, o.plan, o.key, o.to);
    }
    if (!only) for (const o of coming(m)) ((r) => r && x.need('hurt', { /* 떠올린 것이 아니라 눈앞의 것이다 */ sudden: 1, tell: () => ({ kin: [o.k], win: r.win }), D: r.D, /* 뛰어 가는 것이라 걷는 자로 다시 재지 않는다 */ go: undefined, end: r.end, loss: (t) => (t > r.s + 1e-9 ? r.win : 0) }, () => r.acts, { from: o.q.like ?? o.q.face }, r.end))(smash(m, o));
    for (const g of F) {
      const r = r0(g);
      if (!(r > 0)) continue;
      const q = rule(g),
        soon = Math.min(...O0.filter(({ o }) => !o.odd && !o.make && o.e[g] < 0 && o.from > 0).map(({ o }) => o.from));
      wait.push((q.at - G[g]) / r, ...(soon < Infinity ? [soon] : []));
      /* 푸는 길을 모르면 찾아 나선다. 눈앞의 것을 쓰는 것과는 딴 일이다. 가 볼 만한 데가 있을 때만 */ if (q.none && G[g] >= q.at && (!only || (m.doing.hunt && (only.had = 1)))) {
        const o = seek(m, x, g);
        if (o) put(o);
      }
    }
    for (const o of top.values()) o.add();
    /* 떠올려 따져 본 데들(went)만 견준다. 곧 할 일이 있으면 그때까지만 있는 것도 따로 견준다 */ const next = Math.min(...wait.filter((n) => n > 0));
    /* 아는 대로 있는 것과 어떨지 모르는 것을 해 보며 있는 것은 딴 일이다(삼키기도 그렇다). 저마다 가장 나은 것을 내서 차례는 견주는 데(rank)가 정한다: 여기서 하나만 남기면 해 보는 덕이 큰 동안은 아는 자리가 견줌에 못 든다. 마음이 안 놓여 옮기는 것도 까닭이 다른 딴 일이다 */ const scared = X.dread.at(m, p)[1] > 0.25 ? [false, true] : [null];
    for (const [most, part, odd, flee] of (next < Infinity ? [Infinity, next] : [Infinity]).flatMap((n) => (only ? [[n, 1], [n, 2]] : [[n, 0]])).flatMap((q) => [[...q, false], [...q, true]]).flatMap((q) => scared.map((f) => [...q, f]))) {
      let best = null;
      const S = [...went].filter(([q, nu]) => !q.o.odd === !odd && (!part || nu === part)),
        /* 자리끼리는 같은 때까지로 견준다: 저마다 다 풀릴 때까지만 치면, 빨리 풀리는 데일수록 짧게 쳐서 진다 */ last = Math.max(0, ...S.map(([q]) => q.o.min + (q.o.wait ?? 0) + whole1(q)));
      for (const [q, nu] of S) {
        const r = dwell(q, most);
        if (!r || !(r.u > 0) || (flee !== null && r.fled !== flee)) continue;
        const { o, e, name, D, long, once1, E, g, w, luck, u, eerie } = r,
          v1 = pace(u, D + long),
          /* 견주는 값: 같은 때까지 있을 때 분마다 */ at = o.odd || most < Infinity ? v1 : pace((last - D <= long ? E.u : gain([...lasting(p, 'stand', R0, 0, D), ...lasting(o.p, o.pose, e, D, last - D)], null).u) - w + eerie - awake(q, last - D) + luck, last);
        if (!best || at > best.at) best = { o, e, name, nu, g, u, w, luck, eerie, go: D, long, at, v: v1, D: D + long, ...(G[g] === undefined ? { win: 0 } : hope(g, G[g] + (AS.e[g] ?? 0) * once1, G[g] + (e[g] ?? 0) * once1)), once1 };
      }
      if (!best) continue;
      const { o, e, g } = best;
      x.need(g, { ...mark(best.nu), tell: () => P.stay(m, best), ...trip(o), D: best.D, win: best.win, mark: best.mark, uses: [o.wrap?.s, o.make?.a.s, o.make?.b.s].filter(Boolean), loss: ((slow) => (t) => slow(t) + (best.luck * t) / ahead + (Math.max(0, -best.eerie) * Math.min(t, best.long)) / best.long)(late((at) => [...lasting(p, 'stand', R0, at, best.go), ...lasting(o.p, o.pose, e, at + best.go, best.long)], null, stays(best))), stay: 1, ...(most < Infinity ? { may: 1 } : {}) }, () => (o.make ? join(m, o.make) : stay(m, shifts(o) ? { ...o, shift: 1 } : o, Math.round(60 * Math.max(1, Math.min(best.once1, n))))), { ...best.name, ...(most < Infinity ? { until: 1 } : {}) }, o.p === p ? undefined : o.p);
    }
    /* 다음에 무엇이 아쉬워지거나 할 때가 될 때까지 있는다 */ const n = Math.max(1, Math.min(DAY, ...wait.filter((n) => n > 0)));
    x.due(n);
    /* 어떻게 있나: 이대로 있는 것보다 나은 자세가 있으면 그렇게 */ const best = ['stand', 'sit', 'lie'].map((pose) => ({ pose, u: pose === AS.pose ? cost(here(0, n)) : cost(lasting(p, pose, rates(m, T, p, pose, sk), 0, n)) + balks(pose, p) })).reduce((a, c) => (c.u < a.u ? c : a)).pose;
    if (kind({})) x.need('rest', { tell: () => P.rest(m, best, n), D: n, loss: () => 0, stay: 1, ...(x.L.length ? { may: 1 } : {}) }, () => [...(m.self.pose === best ? [] : [{ act: { do: 'pose', pose: best } }]), { act: { do: 'rest' }, for: Math.round(60 * Math.min(60, n)) }], {});
    } };
  };
  // 어디로 찾아 나설까. 아는 데는 안 본 지 오래될수록, 안 가 본 데는 하루치만큼 새것이 있을 줄 안다. 있을 만큼 곱한 덕에서 걷는 수고를 뺀 것이 값이다
  const seek = (m, x, g) => {
    const { p, v, R0, rows: { lasting }, gain, late, pace } = tally(m),
      E = X.edge(m).filter((q) => !X.sour(m, 'way', q.p)),
      at = (D) => (t) => lasting(p, 'stand', R0, t, D),
      had = ways(m, once(m, 'world', () => world(m, things(m))), g, p).length,
      best = [...m.places.map((q, k) => ({ k, p: q.p, old: m.been[k] === undefined ? DAY : (m.t - m.been[k]) / 60 })).filter((q) => !X.sour(m, 'way', q.p)), ...E.slice(0, 1).map((q) => ({ p: q.p, old: DAY }))]
        .map((q) => ({ ...q, D: walk(m, p, q.p) + 1, odds: fresh(m, g, q.old) }))
        .map((q) => ({ ...q, win: gain(at(q.D)(0), { [g]: -100 }).u }))
        .map((q) => ({ ...q, v: pace(q.odds * q.win - v * q.D - Math.max(0, uneasy(m, q.p, 1)), q.D) }))
        .reduce((a, c) => (c.v > (a?.v ?? 0) ? c : a), null);
    if (!best) return null;
    const { k, D, odds, old, win } = best,
      slow = late(at(D), { [g]: -100 }),
      /* 늦게 가면 그만큼 더 견디지만, 그동안 새것이 있을 만큼도 는다 */ loss = (t) => ((n) => odds * slow(n) - (fresh(m, g, old + n) - odds) * win)(Math.max(0, t - D)),
      o = { tell: () => P.seek(m, g, D), hunt: { had, old, ...(k === undefined ? {} : { k }) }, D, loss };
    return { lead: '? ' + g, v: best.v, add: () => (k === undefined ? x.need(g, o, () => X.roam(m, E, 5), { edge: 1 }) : x.need(g, o, () => ((P) => P && [...X.go(m, P), { act: { do: 'rest' }, for: 5 }])(W.near(m, best.p, 1.2)), { place: k }, best.p)) };
  };
  // 하던 일의 남은 걸음마다 [어디서, 어떤 자세로, 무슨 몸짓으로, 몇 시간]. 겪은 것의 덕을 돌릴 때(trust 의 learn)와 같게 끊는다: 걷는 동안은 닿을 데에, 쥐고 삼키고 놓는 동안은 내다본 동안에서 남는 만큼을 끝 자리에
  const left = (m) => {
    const L = [];
    let p = m.self.p,
      pose = m.self.pose,
      h = (m.doing.D ?? 0) / 60 - (m.t - m.doing.t) / 3600;
    for (const { act: g, for: sec } of m.doing.acts.slice(m.self.act.i)) {
      if (g.do === 'pose') [pose, p] = [g.pose, g.at ?? p];
      const n = g.do === 'go' && g.path ? walk(m, p, g.path.at(-1)) / 60 : g.do === 'rest' ? (sec ?? 0) / 3600 : 0;
      if (g.do === 'go' && g.path) p = g.path.at(-1);
      if (n > 0) L.push([p, pose, g.do, n]);
      h -= n;
    }
    return h > 0 ? [...L, [p, pose, null, h]] : L;
  };
  // 몸짓마다 버틸 양(docs/MIND.md 4-0): 그 몸짓을 하는 짧은 동안(1초)에 살의 아픔이 오를 줄로 내다본 만큼 그대로다. 몸의 반사(2-law/reflex.js)가 1초 새 오른 느낌과 견주는 것이라 단위가 그것과 같다. 따로 고르는 값이 아니다. 모르고 하는 몸짓은 0이라 몸의 반사가 이긴다
  // 내다보는 자는 덕을 돌릴 때와 같다: 그 몸짓을 하는 데와 자세와 그때 쥐고 있을 것(about)이 한 시간에 아프게 하더라는 만큼을 1초로 나눈다. 오래 닿아 천천히 아팠던 것만 겪은 이는 닿는 그 초의 아픔을 작게 내다본다(틀릴 수 있는 앎). 놓치고 나면 그 1초의 아픔으로 고쳐 안다
  // 잠정: 버틸 수 있는 끝의 식 「100 × 의지 × 안 지친 몫」. 사람이 아픔을 얼마까지 누르는지를 잰 값에서 온 것이 아니다
  const bear = (m, acts) => {
    let p = m.self.p,
      pose = m.self.pose,
      hands = m.self.hands;
    const most = 100 * m.nature.의지 * (1 - m.self.g.tired / 100);
    return acts.map((o) => {
      const g = o.act;
      if (g.do === 'pose') [pose, p] = [g.pose, g.at ?? p];
      if (g.do === 'go' && g.path) p = g.path.at(-1);
      if (g.how === 'grip' && g.what?.p) hands = [...hands, ...things(m).filter((s) => s.like === g.what.like && s.hand === undefined && !s.in && gap(s.p, g.what.p) < 0.3).slice(0, 1).map((s) => ({ ...s.look, like: s.like, n: 1 }))];
      const n = Math.round(10 * Math.min(most, B.about(m, { ...m.self, p, pose, hands, act: { do: g.do } }).reduce((s, [k, w]) => s + (Math.max(0, belief(m, k)?.hurt ?? 0) * w) / HOUR, 0))) / 10;
      if (g.how === 'lay' && typeof g.what?.hand === 'number') hands = hands.filter((_, i) => i !== g.what.hand);
      return n > 0 ? { ...o, act: { ...g, bear: n } } : o;
    });
  };
  return { cand, bear, /* 새로 본 것만 따질 줄 안다(think 의 quick) */ only: 1, /* 들여다보는 도구(tools/why.mjs)가 묻는 것 */ belief, born, near: learn, round: (m, v, seen) => {
      /* 못 옮기는 남이 새로 생겼거나 없어졌으면 하던 일을 다시 따진다 */ const was = m.woes ?? '',
        now = (m.woes = near(m).filter(({ f }) => X.who.bound(m, f)).map(({ f }) => f).join());
      if (!seen) return visited(m, v) || now !== was;
      seen.left = left(m);
      const r = visited(m, v, seen);
      /* 쓸 데를 아는 것만이 새 일을 낳는다. 어떨지 모르는 것을 해 보는 일은 온 후보를 셀 때 견준다 */ seen.nu = seen.nu.filter((s) => ((o) => o.g.size || o.bed)(role(m, s.kin)));
      return r || now !== was;
    },
  };
};
