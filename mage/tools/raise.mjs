// 겪어 재기: 이 땅에 있는 것들을 빈 땅에 놓아 보고, 곁에서 지켜본 사람의 눈과 몸으로 달라지는 것을 적는다 (docs/MIND.md 4-2)
//   node tools/raise.mjs <땅> again [갈래] [body] [N초]   engine/test/lived.json 이 겪던 것들을 지금 법칙으로 다시 겪어 거기에 넣는다. body 는 몸에 대는 줄만
//   node tools/raise.mjs <땅> all [갈래] [body] [N초]     그 땅의 모두를 겪어 engine/0-land/<땅>/lived.json 에 넣는다. 오래 걸린다. N초만 하고 멈춘 뒤 다시 부르면 이어서 한다
//   겪은 때의 법칙 지문도 함께 적는다(engine/test/stamp.js). 법칙이 바뀌면 적어 두던 것을 버리고 처음부터 한다
// 무엇을 무엇에 댈지 사람이 고르지 않는다. 같은 재질과 비슷한 크기로 묶고, 묶음마다 처음 모습마다 모두 댄다
// 재질의 숫자는 묶을 때만 쓰고, 적는 것은 모두 지각이 준 값이다
import { world, man, rest } from '../engine/test/kit.js';
import { wild, ground } from '../engine/test/kit4.js';
import { load } from '../engine/0-land/load.js';
import { boxOf, bounds } from '../engine/0-kernel/shape.js';
import { changed, likesOf, stamp } from '../engine/test/stamp.js';
import { apart, many, rough, skiesOf } from '../engine/2-mind/lore.js';
const HOUR = 3600,
  DAY = 24 * HOUR,
  FAR = 6,
  /* 불 곁에 두어 볼 때 겉에서 겉까지(m). 이만큼이면 숯 하나로 속까지 익고, 이 다섯 배면 날것 그대로다 */ BY = 0.04,
  /* 이만큼은 달라야 따로 겪어 본다. 좁힐수록 잘 알고 오래 걸린다. 잠정 */ APART = 0.2;
// 하루의 어느 때, 어떤 하늘
const SKIES = { 낮: [null, 11], 비: ['비', 11], 밤: [null, 22] };
// 본 것과 맡은 것을 한 줄로
const flat = ({ smell, ...l } = {}) => ({ ...l, ...smell });
// 몸이 느끼는 것 모두
const feel = (n) => ({ ...n.self.g, wet: n.self.wet, sick: n.self.sick, sleeps: n.self.asleep, hurt: Object.values(n.self.wounds).reduce((u, v) => u + v, 0) });
export const make = (land, only) => {
  const { known: K, truth: B } = load(land),
    size = (n) => {
      const k = K.kinds[n];
      if (k.flows || !k.parts) return { r: 0.05, h: 0.05 };
      const b = bounds(k.parts.map(boxOf));
      return { r: Math.max(b.hi[0] - b.lo[0], b.hi[2] - b.lo[2]) / 2, x: (b.hi[0] - b.lo[0]) / 2, z: (b.hi[2] - b.lo[2]) / 2, h: b.hi[1], lo: b.lo[1] };
    };
  // 같은 재질과 비슷한 크기(두 배마다)와 속이 비었나로 묶고, 묶음마다 하나로 겪는다
  const groups = () => {
    const G = new Map();
    for (const n of only ?? Object.keys(K.kinds)) {
      const k = K.kinds[n],
        key = [k.mat, k.flows ? 'f' : Math.round(Math.log2(Math.max(0.02, size(n).r))), k.holds ? 'o' : '', ...(k.see ?? [])].join(' ');
      (G.get(key) ?? G.set(key, []).get(key)).push(n);
    }
    return [...G].map(([key, L]) => ({ key, like: L[0], all: L }));
  };
  // 고인 데: x 가 0.5 와 1.5 사이인 데가 파여 그것이 차 있다. 쏟으면 스며 버리는 것은 여기서 뜨고 마신다
  const PIT = (x, z) => x > 0.5 && x < 1.5 && Math.abs(z) < 1,
    IN = [0.75, -0.05, 0.25],
    pond = (like) => {
      const g = ground((x, z) => (like && PIT(x, z) ? -40 : 0), (x, z) => (like && PIT(x, z) ? 35 : 0));
      if (!like) return g;
      g.wet = g.water.map((v) => (v > 0 ? like : null));
      g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙'));
      return { ...g, rain: like };
    },
    SOILS = { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } };
  // 한 판. A 바탕, B 곁(없으면 홀로) { like, n, s 속, fire 붙은 불 }. put 어떻게 놓나 { gap | over | under | hand 쥘 데 }
  // 돌려주는 것: 바탕의 모습이 달라진 때 [[초, { 모습 }, { s 그때의 속, fire 그때의 불 }], …], 몸이면 느낌. sec 삼키는 데 든 초, no 하려던 몸짓이 안 됨, end 끝의 속
  const trial = ({ a, b, put = {}, pool, sky = '낮', sec = 2 * HOUR, away, step = 60, pose, does }) => {
    const [air, hour] = SKIES[sky],
      F = [],
      S = [],
      at = (o, p) => {
        F.push({ kind: o.like, ...(o.n ? { n: o.n } : {}), at: { p } });
        S.push({ s: { ...o.s } });
      },
      me = a.like === 'me',
      ra = me ? { r: 0.2, h: 1.7 } : size(a.like);
    /* 덮을 때는 쥐고 누워서 제 위에 놓는다. 못 쥐면 못 덮는다 */ if (me && put.over) does = [{ act: { do: 'join', how: 'grip', what: { p: put.hand, like: b.like }, n: 1 } }];
    /* 그 위에 누울 때는 긴 쪽으로 눕는다. 사람은 제가 보는 쪽으로 눕는다 */ const L = me && put.under ? size(b.like) : null,
      dir = me ? (L && L.z > L.x ? [0, 1] : [1, 0]) : [0, -1];
    if (!me) at(a, [0, 0, 0]);
    const spot = () => {
      const rb = size(b.like);
      if (put.over && !me) return [0, ra.h + 0.01, 0];
      /* 몸이 그 위에 앉거나 눕는다. 몸이 먼저 거기 있으므로 물건은 밑에 놓인다 */ if (put.under) return [0, 0, 0];
      return [(ra.x ?? ra.r) + (rb.x ?? rb.r) + (put.gap ?? 0.1), 0, 0];
    };
    const side = b ? spot()[0] : 0;
    if (b) at(b, spot());
    /* 손이 닿을 만한 데 앉아서 지켜본다. 냄새는 가까이에서만 난다 */ const eye = me ? [0, 0, 0] : [0, 0, Math.max(ra.z ?? ra.r, b ? (size(b.like).z ?? size(b.like).r) : 0) + 0.5],
      w = world([man(1, eye, { dir, ...(me ? {} : { at: { pose: 'sit' } }), body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...a.body } })], F, { 1: [[...(does ?? []), ...(pose ? [{ act: { do: 'pose', pose, ...(put.under ? { at: [0, size(b.like).h, 0] } : {}) } }] : []), ...(me && put.over ? [{ act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { p: [0, 0.3, 0] } } }] : []), rest(1e7)]] }, { look: 1, ground: pond(pool), think: () => 0, more: wild(air, { kinds: K.kinds, truth: B.kinds, ...(pool ? { ground: { soils: SOILS } } : {}), top: { first: S, start: hour * HOUR, turns: B.turns, why: { ...B.why } } }) }),
      { own, sub } = w.bench,
      T = own.things.read,
      I = T.all().filter((o) => o.kind !== '사람').map((o) => o.k),
      t0 = own.time.read.now();
    [me ? null : a, b].filter(Boolean).forEach((o, i) => {
      if (o.fire) own.fire.do.light({ ...o.fire, k: I[me && !i ? 0 : i], t: t0, from: 0 });
    });
    if (a.hurt) own.bodies.do.hurt(w.k(1), 'arm', a.hurt);
    const out = [];
    let was = '',
      busy = 0;
    const note = () => {
      const s = w.bench.sense.round(w.k(1)),
        n = w.bench.sense.near(w.k(1)),
        /* 달라져 딴것이 되었으면 그 자리에 있는 것이 그것이다 */ o = me ? null : (s.things.find((x) => (x.i !== undefined ? x.i === 0 && x.like === undefined : x.like === a.like && Math.abs(x.p[0]) < 0.5)) ?? s.things.find((x) => x.i === undefined && !(b && x.like === b.like && Math.abs(x.p[0] - side) <= Math.abs(x.p[0])) && Math.abs(x.p[0]) < 0.3 && Math.abs(x.p[2]) < 0.3)),
        /* 가려서 안 보이는 것은 없어진 것이 아니다. 앞에 본 대로 둔다 */ hid = !me && !o && T.of(I[0]),
        l = me ? { ...feel(n), ...(own.bodies.read.of(w.k(1)).alive ? {} : { dead: 1 }) } : o ? { ...flat(o.look), ...(o.like !== undefined && o.like !== a.like ? { as: o.like } : {}) } : hid ? (out.at(-1)?.[1] ?? {}) : { gone: 1 },
        k = JSON.stringify(l),
        f = !me && own.fire.read.of(I[0]);
      if (k !== was) out.push([own.time.read.now() - t0, l, me ? {} : { s: T.of(I[0])?.s, ...(f ? { fire: { W: f.W, ember: f.ember } } : {}) }]);
      was = k;
      return !!(l.gone || l.dead);
    };
    out.hue = me ? null : (K.kinds[a.like].hue ?? null);
    note();
    for (let t = 0; t < sec; t += step) {
      if (away === t && b && T.of(I.at(-1))) {
        const o = T.of(I.at(-1));
        sub.submit([['things.move', o.k, o.n, o.at, { p: [FAR, 0, 0], q: [0, 0, 0, 1] }]], 0);
      }
      w.run(step);
      const u = me && w.did(1).find((d) => d.do === 'gulp');
      /* 못 삼켰으면 삼킨 것이 아니다 */ if (u && !u.no && u.n > 0) {
        busy = u.sec;
        out.n = Math.round(u.n * 100) / 100;
      }
      if (note()) break;
    }
    if (busy) out.sec = busy;
    /* 하려던 것이 하나라도 안 되었다 */ if (me && w.did(1).some((d) => d.no)) out.no = 1;
    out.end = T.of(I[0])?.s;
    return out;
  };
  // 두 판을 견준다. alone 홀로, near 곁에 두었을 때. 홀로일 때와 다른 만큼만 적는다
  // 갑자기 바뀌는 값(lit steam gone)은 달라지기까지의 초로, 이어진 값은 한 시간에 얼마씩인지로
  const JUMP = ['lit', 'steam', 'gone'];
  /* 빛깔은 본디의 빛깔에서 달라진 만큼으로 */ const off = (a, b) => (a && b ? a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) : 0),
    series = (r, n) => r.map(([t, l]) => [t, n === 'hue' ? off(l.hue, r.hue) : (l[n] ?? 0)]);
  const valueAt = (S, t) => {
    let v = S[0][1];
    for (const [q, x] of S) {
      if (q > t) break;
      v = x;
    }
    return v;
  };
  const tell = (alone, near, sec, from = 0) => {
    const L = [],
      names = new Set([...(alone ?? []), ...near].flatMap(([, l]) => Object.keys(l)).filter((n) => n !== 'as' && n !== 'in' && n !== 'deep' && n !== 'dead'));
    for (const n of [...names].sort()) {
      const A = alone && series(alone, n),
        N = series(near, n);
      if (JUMP.includes(n)) {
        /* 처음으로 홀로와 달라진 때와 그 값, 그대로 간 동안 */ const T = [...new Set([...N, ...(A ?? [])].map(([t]) => t))].filter((t) => t >= from).sort((a, b) => a - b),
          v0 = valueAt(N, from),
          t1 = T.find((t) => (A ? valueAt(N, t) !== valueAt(A, t) : valueAt(N, t) !== v0));
        if (t1 === undefined) continue;
        const to = valueAt(N, t1),
          t2 = T.find((t) => t > t1 && valueAt(N, t) !== to);
        L.push({ what: n, to, ...(A ? { else: valueAt(A, t1) } : {}), after: t1 - from, stays: (t2 ?? sec) - t1, ...(t2 === undefined ? { open: 1 } : {}) });
      } else {
        /* 없어졌거나 숨졌으면 거기까지만 잰다 */ const end = Math.min(...[alone ?? [], near].map((r) => r.find(([t, l]) => t > from && (l.gone || l.dead))?.[0] ?? sec), sec),
          H = (end - from) / HOUR,
          d = (S) => (valueAt(S, end) - valueAt(S, from)) / H,
          r = d(N) - (A ? d(A) : 0);
        if (Math.abs(r) > 1e-9) L.push({ what: n, rate: Math.round(r * 1000) / 1000, for: end - from });
      }
    }
    return L;
  };
  // 손으로 되나: 쥐어 보고, 흐르는 것이면 속 빈 것에 떠 본다. { got 손에 든 것, kept 그릇에 남은 몫, later 반 시간 뒤 }
  /* 쥐는 데는 한 점이 아니다. 가운데가 비었으면 바닥이나 테두리를 쥔다 */ const hand = (a, b) => (b ? palm(a, b) : ([0.5, 0.1, 0.95].map((v) => palm(a, null, v)).find((r) => r.got) ?? { got: 0 }));
  const palm = (a, b, at = 0.5) => {
    const like = a.like;
    const F = b ? [{ kind: b.like, at: { p: [-0.5, 0, 0] } }] : [{ kind: like, ...(a.n ? { n: a.n } : {}), at: { p: [0.5, 0, 0] } }],
      w = world([man(1, [0, 0, 0], { dir: [1, 0], body: { gut: 0 } })], F, { 1: [b ? [{ act: { do: 'join', how: 'lay', what: { p: IN, like }, to: { in: { p: [-0.5, 0, 0], like: b.like } } }, for: 60 }, rest(1e7)] : [{ act: { do: 'join', how: 'grip', what: { p: [0.5, size(like).h * at, 0], like }, n: 1 }, for: 30 }, rest(1e7)]] }, { ground: pond(b && like), more: wild(null, { kinds: K.kinds, truth: B.kinds, top: { start: 11 * HOUR, turns: B.turns, why: { ...B.why } }, ground: { soils: SOILS } }) }),
      T = w.bench.own.things.read,
      inn = () => (b ? T.in(T.all().find((o) => o.kind === b.like).k).reduce((s, o) => s + (o.kind === like ? o.n : 0), 0) : 0);
    w.run(60);
    const h = w.bench.sense.near(w.k(1)).self,
      now = inn();
    if (b) w.run(1800);
    return b ? { kept: Math.round(now * 10) / 10, later: now ? Math.round((inn() / now) * 100) / 100 : 0 } : { got: h.hands.length ? 1 : 0 };
  };
  // 땅에 놓으면 스며 버리나
  const SOAK = new Map(),
    soaks = (like) => SOAK.get(like) ?? SOAK.set(like, !!K.kinds[like].flows && !!trial({ a: { like, n: 2 }, sec: 60 }).at(-1)[1].gone).get(like);
  // 땅의 하늘을 여러 날 그대로 산다. 저마다의 자세로 있는 네 몸이 한 시간마다 같은 몸으로 다시 시작해, 그동안의 하늘과 느낌이 달라진 만큼을 남긴다 [{ h 시각, sky 지각이 준 하늘, pose, l }]
  const POSES = ['stand', 'sit', 'lie', 'go'];
  const heavens = (days, salt, body, nights) => {
    const walk = new Proxy([], { get: (_, i) => Array.from({ length: 100 }, (_, j) => ({ act: { do: 'go', path: [[j % 2 ? -6 : 6, 0, 6]] } })) }),
      /* nights: 모두 누워서 밤낮없이 자 보는 판 */ who = POSES.map((pose, i) => man(i + 1, [0, 0, -6 + 4 * i], { dir: [1, 0], ...(nights ? { at: { pose: 'lie' } } : pose === 'go' ? {} : { at: { pose } }), body: { ...body, gut: 0 } })),
      w = world(who, [], { 1: [rest(1e9)], 2: [rest(1e9)], 3: [rest(1e9)], 4: nights ? [rest(1e9)] : walk }, { look: 1, salt, ground: ground(), think: () => 0, more: wild(null, { kinds: K.kinds, truth: B.kinds, top: { first: [], start: 0, sky: B.sky, turns: B.turns, why: { ...B.why } } }) }),
      { own } = w.bench,
      ks = POSES.map((_, i) => w.k(i + 1)),
      anew = (k) => {
        const b = own.bodies.read.of(k);
        /* 숨이 붙어 있는 한 같은 몸으로 */ own.bodies.do.need(k, Object.fromEntries(Object.entries(b.g).map(([g, v]) => [g, ({ ...body, full: 0 }[g] ?? 0) - v])));
        if (b.sick) own.bodies.do.ail(k, -b.sick);
        if (b.asleep) own.bodies.do.wake(k, own.time.read.now());
        const wet = own.things.read.of(k).s.wet;
        if (wet) own.things.do.turn(k, { wet: -wet });
      },
      eye = () => {
        const n = w.bench.sense.near(ks[0]);
        return n.weather;
      },
      out = [];
    /* 얼마나 잠들어 있나: 열네 시간을 누워 있는다. 시작하는 때가 돌아가며 달라진다 */ if (nights) {
      for (let t = 0; t + 14 <= days * 24; t += 14) {
        ks.forEach(anew);
        const sky = eye(),
          T = ks.map(() => []);
        for (let m = 0; m <= NIGHT; m += 300) {
          ks.forEach((k, i) => T[i].push([m, { sleeps: own.bodies.read.of(k).asleep ? 1 : 0 }]));
          w.run(300);
        }
        for (const o of T) out.push({ h: t % 24, sky, ...nap(o) });
      }
      return out;
    }
    for (let t = 0; t < days * 24; t++) {
      ks.forEach(anew);
      const a = eye(),
        G = ks.map((k) => feel(w.bench.sense.near(k)));
      w.run(HOUR);
      const z = eye();
      out.push({ h: t % 24, sky: Object.fromEntries(Object.keys(a).map((n) => [n, Math.round(500 * (a[n] + z[n])) / 1000])), l: ks.map((k, i) => ((n) => Object.fromEntries(Object.keys(n).map((g) => [g, Math.round((n[g] - G[i][g]) * 1000) / 1000])))(feel(w.bench.sense.near(k)))) });
    }
    return out;
  };
  return { K, B, IN, POSES, heavens, size, groups, trial, tell, hand, soaks };
};
// 여러 날을 산 것을 겪은 하늘 몇으로 줄인다. 가장 다른 것끼리 골라 놓고 저마다 가까운 데에 모은다. { skies [{ sky, runs 몇 시간 }], hours 시각마다의 몫, body 맨몸의 줄 }
const FEW = 8,
  mean = (L) => Object.fromEntries([...new Set(L.flatMap(Object.keys))].map((n) => [n, Math.round((1000 * L.reduce((s, o) => s + (o[n] ?? 0), 0)) / L.length) / 1000]));
export const gather = (L, nights, poses) => {
  const { far } = skiesOf(L.map((o) => o.sky)),
    all = mean(L.map((o) => o.sky)),
    C = [L.reduce((a, o) => (far(o.sky, all) < far(a.sky, all) ? o : a)).sky];
  while (C.length < FEW) {
    const [d, sky] = L.map((o) => [Math.min(...C.map((c) => far(o.sky, c))), o.sky]).reduce((a, o) => (o[0] > a[0] + 1e-12 ? o : a));
    if (!(d > 0.05)) break;
    C.push(sky);
  }
  const at = (sky, S) => S.map((c, i) => [far(sky, c), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1],
    G = C.map((_, i) => L.filter((o) => at(o.sky, C) === i)),
    S = G.map((g) => mean(g.map((o) => o.sky))),
    { share } = skiesOf(S),
    hours = Array.from({ length: 24 }, (_, h) => {
      const w = S.map(() => 0),
        H = L.filter((o) => o.h === h);
      for (const o of H) for (const [i, x] of share(o.sky)) w[i] += x / H.length;
      return w.map((x, i) => [i, Math.round(1000 * x) / 1000]).filter(([, x]) => x > 0.01).sort((a, b) => b[1] - a[1]);
    }),
    body = S.flatMap((sky, i) =>
      poses.map((pose, j) => {
        const N = pose === 'lie' ? nights.filter((o) => at(o.sky, S) === i && o.sleep) : [];
        return { pose, sky: i, runs: G[i].length, l: Object.entries(mean(G[i].map((o) => o.l[j]))).filter(([, v]) => Math.abs(v) > 1e-9).map(([what, rate]) => ({ what, rate, for: HOUR })), ...(N.length ? { sleep: [0, 1].map((q) => Math.round(N.reduce((s, o) => s + o.sleep[q], 0) / N.length)) } : {}) };
      }),
    );
  return { skies: S.map((sky, i) => ({ sky, runs: G[i].length })), hours, body };
};
// 겪을 모습들. 무엇이 어떻게 되는지는 적지 않는다: 비를 맞혀 보고, 불과 숯 곁에 두어 보고, 며칠 놓아 보아, 겉모습이 정말 달라졌으면 그때의 속 그대로를 처음 모습으로 삼아 다시 겪는다
export const states = (R) => {
  const G = R.groups(),
    out = [],
    /* 벌써 겪을 것과 얼마 다르지 않으면 또 겪지 않는다. 그 사이의 모습은 닮은 만큼만 믿는다 */ seen = (like, l) => out.some((o) => o.like === like && apart(rough(o.look, R.K.kinds[like].hue), rough(l, R.K.kinds[like].hue)) < APART - 1e-9),
    /* 거쳐 간 모습 가운데 처음 보는 것들 */ meet = (o, T, as) => {
      const L = [];
      for (const [, l, q] of T) {
        /* 없어졌거나 딴것이 되었으면 이것의 모습이 아니다 */ if (l.gone || (l.as && l.as !== o.like) || !q.s) continue;
        if (seen(o.like, l)) continue;
        const v = { g: o.g, like: o.like, ...(o.n ? { n: o.n } : {}), s: q.s, ...(q.fire ? { fire: q.fire } : {}), as, look: l };
        out.push(v);
        L.push(v);
      }
      return L;
    },
    /* 며칠. 지켜보는 사람이 이틀마다 바뀐다 */ days = (o) => {
      let s = o.s;
      const L = [];
      for (let i = 0; i < 4 && s; i++) {
        const T = R.trial({ a: { ...o, s }, sec: 2 * DAY, step: HOUR });
        L.push(...T);
        s = T.end;
      }
      return L;
    };
  for (const g of G) {
    const o = { g: g.key, like: g.like, ...(R.K.kinds[g.like].flows ? { n: 2 } : {}), s: {} },
      wet = R.soaks(g.like);
    for (const n of o.n ? [2, 0.4, 8] : [undefined]) out.push({ ...o, ...(n ? { n } : {}), as: '처음', look: wet ? { n } : R.trial({ a: { ...o, n }, sec: 0 })[0][1] });
  }
  /* 땅에 있던 불씨와 같은 것에 불을 붙여, 불꽃일 때와 숯일 때를 곁에 댄다. 타는 것은 뜨겁다 */ const first = [...out],
    wood = R.B.embers.map((e) => R.K.first[e.of].kind)[0],
    torch = { like: wood, g: first.find((o) => o.like === wood)?.g, s: { heat: 500 }, fire: { W: 0, ember: 0 } },
    burning = R.trial({ a: torch, sec: 4 * HOUR }),
    coal = burning.find(([, l]) => l.lit === 1),
    fires = [torch, ...(coal ? [{ ...torch, ...coal[2] }] : [])];
  if (torch.g) meet(torch, burning, '불붙음');
  for (const o of first.filter((o, i) => first.findIndex((q) => q.like === o.like) === i && !R.soaks(o.like))) {
    const L = [...meet(o, R.trial({ a: o, sky: '비', sec: 4 * HOUR, step: 600 }), '비'), ...fires.flatMap((b) => meet(o, R.trial({ a: o, b, put: { gap: BY }, sec: 6 * HOUR }), '불 곁'))];
    for (const q of [o, ...L.filter((q) => !q.fire)]) meet(q, days(q), '며칠');
  }
  return out;
};
const /* 덮어 두고 걷어 보기까지(초) */ LONG = 6 * HOUR,
  /* 몸에 댈 때: 곁에 앉기 · 그 위에 눕기 · 덮고 눕기 */ BODY = { hunger: 50, thirst: 50, tired: 50, sleepy: 60, cold: 40, sore: 40 };
// 누우면 얼마 뒤에 잠들어 얼마나 자나 [초, 초]
const NIGHT = 14 * HOUR,
  nap = (T) => {
    const a = T.find(([, l]) => l.sleeps)?.[0],
      e = T.find(([t, l]) => t > a && !l.sleeps)?.[0];
    return a === undefined ? {} : { sleep: [a, (e ?? NIGHT) - a] };
  };
// 겪는 일을 모습 하나의 몫(piece)과 맨몸의 몫(bare)으로 나눈다. 따로 해서 합쳐도 한 번에 한 것과 같다
export const work = (Q, S) => {
  const R = {
    ...Q,
    /* 겪다가 세계가 멈추면 무엇을 겪던 것인지 댄다 */ trial: (o) => {
      try {
        return Q.trial(o);
      } catch (e) {
        throw new Error(`${JSON.stringify([o.a.like === 'me' ? '몸' : o.a, o.b, o.put, o.sky, o.pose].filter(Boolean))} 를 겪다가 세계가 멈춤: ${e.message.slice(0, 120)} ${/(\w+\.js:\d+)/.exec(e.stack)?.[1] ?? ''}`);
      }
    },
  };
  const alone = new Map(),
    base = (o, sec) => {
      const k = JSON.stringify([o, sec]);
      return alone.get(k) ?? alone.set(k, R.trial({ ...o, sec })).get(k);
    };
  // 처음 모습. 마음은 이것에 가장 닮은 것을 찾는다
  const look = S.map((a) => ({ ...(R.K.kinds[a.like].hue ? { hue: R.K.kinds[a.like].hue } : {}), ...(R.soaks(a.like) ? { n: a.n } : base({ a, sky: '낮' }, HOUR)[0][1]), g: a.g, like: a.like })),
    LOOK = look.map((l) => rough(l)),
    kindOf = new Map(R.groups().flatMap((g) => g.all.map((n) => [n, g.key]))),
    /* 지금 모습이 겪은 것들 가운데 무엇에 가장 가까운가 */ nearest = (l, a) => {
      if (l.gone) return -1;
      const g = kindOf.get(l.as ?? a.like),
        me = rough(l, R.K.kinds[l.as ?? a.like]?.hue),
        flows = R.K.kinds[l.as ?? a.like]?.flows,
        L = look.map((q, i) => [q.g === g ? apart(LOOK[i], me) + (flows ? many(l.n, q.n) : 0) : Infinity, i]).sort((x, y) => x[0] - y[0]);
      return L[0][0] < Infinity ? L[0][1] : -1;
    },
    /* 거쳐 간 모습들 [[초, 무엇], …]. 처음 것은 뺀다. 거기서 저절로 이어지는 것은 그 모습의 줄이 말한다 */ then = (T, a, i) => {
      const L = [];
      for (const [t, l] of T) {
        const j = nearest(l, a);
        if (j >= 0 && j !== (L.at(-1)?.[1] ?? i)) L.push([t, j]);
      }
      return L.length ? { then: L } : {};
    };
  const piece = (i, bodyOnly) => {
    const a = S[i],
      things = [],
      body = [],
      hands = [];
    /* 땅에 스며 버리는 것은 바탕이 되지 못한다. 고인 데서 떠 보고 마셔 본다 */ const wet = R.soaks(a.like);
    if (!bodyOnly && !wet) for (const sky of ['낮', '비']) {
      const l = R.tell(sky === '낮' ? null : base({ a, sky: '낮' }, 2 * HOUR), base({ a, sky }, 2 * HOUR), 2 * HOUR);
      if (l.length) things.push({ a: i, sky, l, ...then(base({ a, sky }, 2 * HOUR), a, i) });
    }
    if (!bodyOnly) S.forEach((b, j) => {
      const one = (put) => {
        const T = R.trial({ a, b, put, sec: HOUR }),
          l = R.tell(base({ a, sky: '낮' }, HOUR), T, HOUR);
        if (!l.length) return 0;
        /* 빛이 사라졌으면 한참 뒤에 걷어 본다. 묻힌 것인지 꺼진 것인지는 걷어 봐야 안다 */ const hid = a.fire && !b.fire && l.some((x) => x.what === 'lit' && x.to === 0) ? R.trial({ a, b, put, sec: LONG + 600, away: LONG, step: 300 }).at(-1)[1] : null;
        things.push({ a: i, b: j, put, l, ...then(T, a, i), ...(hid?.lit ? { back: { lit: hid.lit, at: LONG } } : {}) });
        return 1;
      };
      if (!wet) {
        /* 맞닿아도 아무 일이 없으면 떨어뜨려 볼 것도 없다. 있으면 아무 일이 없는 데까지 두 배씩 떨어뜨린다 */ if (one({ gap: 0 }) && one({ gap: BY })) for (let gap = 0.15; gap < 5 && one({ gap: Math.round(gap * 100) / 100 }); gap *= 2);
        if (!R.K.kinds[a.like].flows) one({ over: 1 });
      }
      if (R.K.kinds[a.like].flows && !R.K.kinds[b.like].flows) {
        const h = R.hand(a, b);
        if (h.kept > 0) hands.push({ a: i, in: j, ...h });
      }
    });
    if (!bodyOnly) hands.push({ a: i, ...R.hand(a) });
    // 내 몸에 대 본다. 삼키기 · 곁에 앉기 · 그 위에 눕기 · 덮고 눕기
    const me = { like: 'me', body: BODY },
      /* 못 한 것은 못 했다고만 적는다 */ put = (o, x, sec, from) => {
        const T = R.trial({ a: me, ...(o.pool ? {} : { b: a }), ...o, sec }),
          alone = base({ a: me, pose: o.pose, sky: o.sky, pool: o.pool }, sec);
        if (T.no || (x.do === 'gulp' && !T.sec)) {
          body.push({ b: i, ...x, no: 1, l: [] });
          return 0;
        }
        const l = R.tell(alone, T, from ?? sec),
          /* 삼킨 것은 한 시간이 지난 뒤에도 마저 온다 */ late = from ? R.tell(alone, T, sec, from) : [];
        if (l.length || late.length || x.do) body.push({ b: i, ...x, ...(T.sec ? { n: T.n, sec: T.sec } : {}), l, ...(late.length ? { late } : {}) });
        return l.length;
      },
      hot = 0.02,
      flows = R.K.kinds[a.like].flows,
      p = wet ? R.IN : [R.size(a.like).r + 0.3, hot, 0];
    put({ pose: 'stand', sky: '낮', ...(wet ? { pool: a.like } : { put: { gap: 0.1 } }), does: flows ? [{ act: { do: 'gulp', what: { p, like: a.like }, n: 0.5 } }] : [{ act: { do: 'join', how: 'grip', what: { p, like: a.like }, n: 1 } }, { act: { do: 'gulp', what: { hand: 0, like: a.like }, n: 1 } }] }, { do: 'gulp' }, 6 * HOUR, HOUR);
    if (!wet) for (let gap = 0.4; gap < 7 && put({ pose: 'sit', sky: '밤', put: { gap } }, { gap }, HOUR); gap *= 2);
    if (!flows) {
      /* 무엇을 깔고 덮느냐에 따라 얼마나 자는지도 다르다. 하룻밤을 다 재고, 느낌은 네 시간까지로 센다 */ const night = base({ a: me, pose: 'lie', sky: '밤' }, NIGHT);
      for (const x of [{ under: 1 }, { over: 1 }]) {
        const T = R.trial({ a: me, b: a, pose: 'lie', sky: '밤', put: { ...x, hand: p }, sec: NIGHT }),
          l = T.no ? [] : R.tell(night, T, 4 * HOUR);
        if (T.no) body.push({ b: i, ...x, no: 1, l });
        else if (l.length || JSON.stringify(nap(T)) !== JSON.stringify(nap(night))) body.push({ b: i, ...x, l, ...nap(T) });
      }
    }
    return { things, body, hands };
  };
  // 아무것도 없을 때의 몸, 뱃속의 것을 내놓기
  const bare = () => {
    const body = [];
    for (const pose of ['stand', 'sit', 'lie', 'go'])
      for (const sky of ['낮', '밤', '비']) {
        /* 걷는 몸은 두 시간 내내 오간다 */ const o = { a: { like: 'me', body: BODY }, sky, ...(pose === 'go' ? { does: Array.from({ length: 900 }, (_, i) => ({ act: { do: 'go', path: [[i % 2 ? -6 : 6, 0, 0]] } })) } : { pose }) };
        body.push({ pose, sky, l: R.tell(null, R.trial({ ...o, sec: 2 * HOUR }), 2 * HOUR), ...(pose === 'lie' ? nap(base(o, NIGHT)) : {}) });
      }
    /* 하루를 두어 뱃속에 쌓이게 한 뒤에 */ const o = { a: { like: 'me', body: { ...BODY, thirst: 5, hunger: 5 } }, step: 300 },
      wait = { act: { do: 'rest' }, for: 12 * HOUR },
      l = R.tell(R.trial({ ...o, sec: 13 * HOUR, does: [wait] }), R.trial({ ...o, sec: 13 * HOUR, does: [wait, { act: { do: 'part', how: 'drop', what: { gut: 1 } } }] }), 13 * HOUR, 12 * HOUR - 300);
    body.push({ do: 'part', l });
    /* 아쉬운 데 없이 앓는 채로, 다친 채로 누워 하룻밤을 나면 저절로 낫는 만큼 */ for (const [g, x] of [['sick', { body: { sick: 50 } }], ['hurt', { hurt: 50 }]])
      body.push({ heal: g, l: R.tell(null, R.trial({ a: { like: 'me', ...x }, pose: 'lie', sky: '밤', sec: NIGHT }), NIGHT).filter((r) => r.what === g) });
    /* 느낌마다 끝까지 간 채로 있으면 */ for (const g in BODY) {
      const l = R.tell(R.trial({ a: { like: 'me', body: BODY }, pose: 'sit', sec: 2 * HOUR }), R.trial({ a: { like: 'me', body: { ...BODY, [g]: 100 } }, pose: 'sit', sec: 2 * HOUR }), 2 * HOUR);
      if (l.length) body.push({ brink: g, l });
    }
    return { things: [], body, hands: [] };
  };
  return { look, piece, bare };
};
// 대어 보아 남는 것만 추린다. 그냥 두어도 그때 그렇게 되던 것은 댄 것이 한 일이 아니다. 딴 모습이 되지도, 묻혀 남지도 않은 것은 견줄 것이 없다
export const lean = (things, usual) => {
  const alone = new Map(things.filter((r) => r.b === undefined && r.sky === usual).map((r) => [r.a, r.then ?? []]));
  return things.flatMap((r) => {
    if (r.b === undefined) return [r];
    const { then = [], ...o } = r,
      L = then.filter(([t, j]) => !(alone.get(r.a) ?? []).some(([u, k]) => k === j && Math.abs(u - t) <= 120));
    return L.length || r.back ? [{ ...o, ...(L.length ? { then: L } : {}) }] : [];
  });
};
// 한 땅을 겪어 넣는다. 모습 하나를 마칠 때마다 run/raise 에 적어 두므로 끊겨도 이어진다. 법칙이 바뀌면 적어 둔 것을 안 쓴다
//   again 은 engine/test/lived.json 이 겪던 것들만, all 은 그 땅의 모두(engine/0-land/<땅>/lived.json)
const main = async ([land, how, ...rest]) => {
  const fs = await import('node:fs'),
    { spawn } = await import('node:child_process'),
    { createHash } = await import('node:crypto'),
    F = new URL(how === 'all' ? `../engine/0-land/${land}/lived.json` : '../engine/test/lived.json', import.meta.url),
    D = new URL(`../run/raise/${land}-${how}/`, import.meta.url),
    read = (u) => (fs.existsSync(u) ? JSON.parse(fs.readFileSync(u, 'utf8')) : null),
    write = (name, o) => {
      fs.writeFileSync(new URL(name + '.tmp', D), JSON.stringify(o));
      fs.renameSync(new URL(name + '.tmp', D), new URL(name, D));
    },
    old = read(F),
    /* 겪던 것들 가운데 지금도 있는 것과, 겪게 하는 데 쓰는 것(불씨가 되는 것과 타고 남는 것) */ { known: K, truth: B } = load(land),
    only = how === 'all' ? undefined : [...new Set([...likesOf(old, land), ...B.embers.map((e) => K.first[e.of].kind), K.cinder])].filter((n) => K.kinds[n]),
    likes = only ?? likesOf({ law: { all: 1 } }, land),
    law = stamp(land, likes),
    id = createHash('sha256').update(JSON.stringify(law)).digest('hex').slice(0, 12),
    bodyOnly = rest.includes('body'),
    [part, ways] = (rest.find((x) => /^\d+\/\d+$/.test(x)) ?? '/').split('/').map(Number),
    /* 이만큼(초)만 하고 멈춘다. 다시 부르면 이어서 한다 */ LIMIT = 1000 * parseInt(rest.find((x) => /^\d+초$/.test(x)) ?? '1000000초'),
    t0 = Date.now();
  fs.mkdirSync(D, { recursive: true });
  let st = read(new URL('states.json', D));
  if (st?.id !== id) {
    const Q = make(land, only),
      S = states(Q);
    st = { id, S, look: work(Q, S).look };
    write('states.json', st);
  }
  const jobs = [...st.S.keys(), 'bare'],
    name = (i) => `${i}${bodyOnly && i !== 'bare' ? '-body' : ''}.json`,
    /* 다 겪은 것이 있으면 몸의 줄은 거기 있다 */ got = (i) => [name(i), `${i}.json`].map((n) => read(new URL(n, D))).find((o) => o?.id === id),
    todo = () => jobs.filter((i) => !got(i));
  if (ways) {
    const { piece, bare } = work(make(land, only), st.S);
    for (const i of todo().filter((_, k) => k % ways === part)) {
      if (Date.now() - t0 > LIMIT) break;
      try {
        write(name(i), { id, ...(i === 'bare' ? bare() : piece(i, bodyOnly)) });
      } catch (e) {
        console.log('안 됨', i, e.message);
      }
    }
    return;
  }
  const n = +(rest.find((x) => /^\d+$/.test(x)) ?? 2),
    before = todo().length;
  if (before) await Promise.all(Array.from({ length: n }, (_, k) => new Promise((go) => spawn(process.execPath, [new URL(import.meta.url).pathname, land, how, `${k}/${n}`, `${Math.max(1, Math.round((LIMIT - (Date.now() - t0)) / 1000))}초`, ...(bodyOnly ? ['body'] : [])], { stdio: 'inherit' }).on('close', go))));
  const left = todo();
  console.log(`${land} 모습 ${st.S.length}가지 · 이번에 겪은 몫 ${before - left.length} · 남은 몫 ${left.length} · ${Math.round((Date.now() - t0) / 1000)}초`);
  if (left.length) return (process.exitCode = 3);
  if (changed(law, stamp(land, likes)).length) throw new Error('겪는 동안 법칙이 바뀌었다. 다시 한다');
  if (bodyOnly && JSON.stringify(st.look) !== JSON.stringify(old?.look)) throw new Error('겪은 것들의 처음 모습이 달라졌다. body 를 빼고 모두 다시 겪어야 한다');
  const P = jobs.map(got),
    out = { look: st.look, things: bodyOnly ? old.things : P.flatMap((o) => o.things), body: P.flatMap((o) => o.body), hands: bodyOnly ? old.hands : P.flatMap((o) => o.hands), law: { ...(how === 'all' ? { all: 1 } : {}), things: bodyOnly ? old.law?.things : law, body: law } };
  fs.writeFileSync(F, JSON.stringify(out));
  for (const k of ['look', 'things', 'body', 'hands']) {
    const A = new Set((old?.[k] ?? []).map((r) => JSON.stringify(r))),
      B = new Set(out[k].map((r) => JSON.stringify(r)));
    console.log(k, A.size, '→', B.size, '줄 · 달라졌거나 새로 생긴 줄', [...B].filter((r) => !A.has(r)).length, '· 없어진 줄', [...A].filter((r) => !B.has(r)).length);
  }
};
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) await main(process.argv.slice(2));
