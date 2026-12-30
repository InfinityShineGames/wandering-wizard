// 하나가 받은 힘에 얼마나 휘나. 그리고 겉에서 알 수 있는 이어짐의 모습: 몇 번 감겼나, 얼마나 베였나, 눈에 띄게 휘었나, 바람에 흔들리나
// 얼마나 단단히 감겼는지, 땅에 얼마나 깊이 박혔는지는 겉에 없으므로 내놓지 않는다
import { droops as folds } from '../../0-kernel/drape.js';
import { balance, bends, props } from '../../0-kernel/strain.js';
import { longOf, notchOf } from '../../0-kernel/cleave.js';
// 길이의 이만큼은 휘어야 눈에 띈다(l/100은 사람이 바로 알아보는 처짐) · 버티는 힘의 이만큼이 걸리면 흔들린다. 잠정
const SEEN = 0.01,
  SWAYS = 0.3,
  /* 이만큼은 파여야 벤 자국이 보인다 */ NICK = 0.05,
  /* 이보다 짧은 반 길이는 막대가 아니다(m). 잠정 */ SPAN = 0.1,
  /* 이음이 비트는 힘이 누르는 힘에 견주어 이만큼 안쪽이면 당기고 받치기만 하는 것이다. 잠정 */ TWIST = 0.02;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  /* 상자가 그쪽으로 뻗은 반 길이 */ reach = (b, v) => Math.abs(dot(b.u, v)) * b.h[0] + Math.abs(dot(b.v, v)) * b.h[1] + Math.abs(dot(b.w, v)) * b.h[2];
export const make = ({ things, joins, bodies, ground, kinds, truth, time, hold: base, currents }) => {
  /* 제 늘어지는 길이보다 넓은 것은 밑의 생김새를 따라 눕는다. 뻣뻣한 것은 닿은 데로만 누른다 */ const limp = (k) => ((f, h) => folds(matOf(k), 2 * Math.min(...h), things.of(k).s) < f.reach)(things.form(k), things.form(k).boxes[0].h);
  const matOf = (k) => truth.mats[things.form(k).parts[0]?.mat ?? kinds[things.of(k).kind].mat];
  // 파인 데: 받은 일 가운데 날이 판 것 [가운데에서 잰 점, 남은 몫]
  const thin = (k) => {
    const o = things.of(k),
      L = [];
    for (const key in o.s.work ?? {}) {
      const [how, i, s] = key.split(':');
      if (how !== 'cut' || s === undefined || +i) continue;
      const g = longOf(things.form(k).parts[0]),
        Y = base.skin(k).hard ?? 1e6;
      L.push([+s, Math.max(0.05, 1 - o.s.work[key] / notchOf(g, Y))]);
    }
    return L;
  };
  // 하중 계산에서 이것 하나가 받은 힘들 [[점, 힘, 비트는 힘], …]
  // 하중 계산은 조각을 굳은 것으로 보아 받치는 힘을 고르게 나눈다. 정말은 막대가 휘어 누르는 데 가까운 받침이 더 받는다: 바닥에 누운 막대는 밟아도 휘지 않고, 가운데를 받친 널은 가운데가 버틴다. 그래서 얹히기만 한 것은 휘는 막대로 다시 푼다
  const loads = (k, F, r) => {
    const i = F.K.indexOf(k),
      E = [],
      G = new Map(),
      { c: mid0, v, l } = beam(k),
      at = (p) => Math.max(-l, Math.min(l, Math.round(1e3 * dot([p[0] - mid0[0], p[1] - mid0[1], p[2] - mid0[2]], v)) / 1e3)),
      up = [-v[0] * v[1], 1 - v[1] * v[1], -v[2] * v[1]],
      n = Math.sqrt(dot(up, up));
    if (i < 0) return [];
    let bound = 0;
    F.L.forEach((x, j) => {
      const s = x.a === i ? 1 : x.b === i ? -1 : 0;
      if (!s) return;
      const o = s > 0 ? x.of : F.K[x.a],
        e = { p: x.p, f: r.f[j].map((y) => s * y), m: r.m[j].map((y) => s * y), o };
      E.push(e);
      if (x.kind !== 'lean') return void ((e.held = true), (bound += x.kind === 'root' ? Infinity : Math.sqrt(dot(e.m, e.m))));
      const N = x.n.map((y) => s * y);
      /* 밑에서 받치는 데끼리 모은다 */ if (dot(N, up) < 0.3) return;
      const key = [x.a, x.b, x.of].join();
      (G.get(key) ?? G.set(key, { of: s > 0 ? x.of : 1, L: [] }).get(key)).L.push(e);
    });
    for (const [p, f] of F.P[i].push) E.push({ p, f });
    const out = () => E.map((e) => [e.p, e.f, e.m]);
    /* 선 것은 휘지 않는다 */ if (n < 0.3) return out();
    const e = up.map((x) => x / n),
      /* L 의 힘을 F [[점, 힘], …] 으로 바꿔 놓는다. 옆으로 미는 힘은 그대로다 */ swap = (L, F) => {
        for (const x of L) {
          const c = dot(x.f, e);
          x.f = x.f.map((y, j) => y - e[j] * c);
        }
        for (const [s, f] of F) E.push({ p: [0, 1, 2].map((q) => mid0[q] + v[q] * s), f: e.map((y) => y * f) });
      },
      /* 처지는 것이 누르는 힘은 고르게 편다 */ sag = new Map();
    for (const x of E) if (x.o && !x.held && dot(x.f, e) < 0 && things.of(x.o) && !bodies.of(x.o) && limp(x.o)) (sag.get(x.o) ?? sag.set(x.o, []).get(x.o)).push(x);
    for (const L of sag.values()) swap(L, spread(L.map((x) => [at(x.p), dot(x.f, e)])));
    /* 박힌 것과 이음이 비틀어 붙든 것은 나눠 받은 그대로다. 이음이 당기거나 받치기만 하면 그 힘을 실린 것으로 보고 받치는 데끼리 다시 나눈다 */ if (!G.size || bound > TWIST * l * E.reduce((s, x) => s + Math.abs(dot(x.f, e)), 0)) return out();
    const under = [...G.values()].flatMap((g) => g.L),
      rest = E.filter((x) => !under.includes(x)),
      Q = rest.map((x) => [at(x.p), -dot(x.f, e)]),
      S = new Set();
    for (const { of, L } of G.values()) {
      const X = L.map((x) => at(x.p)),
        lo = Math.min(...X),
        hi = Math.max(...X),
        low = Math.min(...L.map((x) => x.p[1]));
      for (const x of X) S.add(x);
      /* 넓게 닿은 데는 그 안 어디서나 받친다. 땅은 울퉁불퉁하므로 정말 닿은 데만 */ const holds = (s) => {
        if (of) return true;
        const p = [0, 1, 2].map((j) => mid0[j] + v[j] * s);
        return (ground.y(p[0], p[2]) ?? -1e9) > low - 0.05;
      };
      for (const [s] of Q) if (s > lo - 0.03 && s < hi + 0.03 && holds(s)) S.add(s);
      for (let s = Math.ceil(lo / 0.4) * 0.4; s < hi; s += 0.4) if (holds(s)) S.add(Math.round(s * 1e3) / 1e3);
    }
    const P = [...S].sort((x, y) => x - y),
      R = props(l, P, Q, (dot([0, 1, 0], e) * 9.8 * F.P[i].kg) / (2 * l));
    if (!R) return out();
    /* 받치는 힘을 다시 나눈 것으로 바꾼다 */ swap(under, P.map((s, j) => [s, R[j]]).filter((x) => x[1]));
    return out();
  };
  // 처지는 것이 누르는 힘 L [[점, 힘], …] 을 닿은 데에 고르게 편다. 힘의 크기와 가운데는 그대로다
  const spread = (L) => {
    const F = L.reduce((s, q) => s + q[1], 0);
    if (Math.abs(F) < 1e-9) return L;
    const mid = L.reduce((s, q) => s + q[0] * q[1], 0) / F,
      far = Math.max(0, Math.min(mid - Math.min(...L.map((q) => q[0])), Math.max(...L.map((q) => q[0])) - mid)),
      n = Math.max(1, Math.ceil((2 * far) / 0.25));
    return Array.from({ length: n }, (_, i) => [Math.round(1e3 * (mid - far + (2 * far * (i + 0.5)) / n)) / 1e3, F / n]);
  };
  // 이것을 긴 것 하나로 볼 때 { c 가운데, v 긴 쪽, l 반 길이, B 상자들, i 가장 긴 조각, n 그 조각의 얇은 쪽 }
  const beam = (k) => {
    const B = things.boxes(k, time.now()),
      X = B.map((b) => [[b.u, b.h[0]], [b.v, b.h[1]], [b.w, b.h[2]]].sort((x, y) => y[1] - x[1])),
      i = X.reduce((a, x, j) => (x[0][1] > X[a][0][1] + 1e-9 ? j : a), 0),
      v = X[i][0][0],
      E = B.map((b) => ((s, e) => [s - e, s + e])(dot([b.c[0] - B[i].c[0], b.c[1] - B[i].c[1], b.c[2] - B[i].c[2]], v), reach(b, v))),
      lo = Math.min(...E.map((e) => e[0])),
      hi = Math.max(...E.map((e) => e[1]));
    return { c: B[i].c.map((x, j) => x + (v[j] * (lo + hi)) / 2), v, l: (hi - lo) / 2, B, i, n: X[i][2][0], thick: X[i][2][1], long: X[i][0][1] };
  };
  // 덩이와 한 뼘이 안 되는 토막은 휘지 않는다
  const lump = (k, { i, thick, long } = beam(k)) => long < SPAN || (!things.form(k).parts[i].rod && long < 3 * thick);
  // F [[점, 힘, 비트는 힘], …] 이 받은 힘. 몇 조각이든 그 자리를 지나는 조각들이 함께 버틴다. 덩이는 휘지 않는 것으로 보아 null
  const bent = (k, F) => {
    const P = things.form(k).parts,
      { c, v, l, B, i, n, thick, long } = beam(k),
      side = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]];
    if (lump(k, { i, thick, long })) return null;
    const m = P.map((_, j) => base.now(k, j)),
      from = (b, a) => dot([b.c[0] - c[0], b.c[1] - c[1], b.c[2] - c[2]], a),
      cuts = thin(k).map(([s, z]) => [from(B[0], v) + s, z]),
      /* 조각마다 그쪽으로 뻗은 만큼과 단면. 자리마다 다시 세지 않는다 */ X = B.map((b, j) => {
        const e = reach(b, v);
        return { s: from(b, v), e, cut: { A: (8 * b.h[0] * b.h[1] * b.h[2] * (P[j].rod ? 0.785398 : 1)) / (2 * e), p: [from(b, n), from(b, side)], h: [reach(b, n), reach(b, side)], round: !!P[j].rod && Math.abs(dot(b.v, v)) > 0.99, hold: m[j].hold * Math.sqrt(m[j].left), j } };
      }).filter((x) => m[x.cut.j].hold),
      /* 한 조각이고 벤 데가 없으면 어디나 같은 단면이다 */ whole = X.length === 1 && !cuts.length ? [X[0].cut] : null,
      at = (s) =>
        whole ??
        X.filter((x) => Math.abs(x.s - s) <= x.e + 1e-6).map(({ cut }) => {
          /* 벤 데는 남은 넓이의 1.5제곱만큼만 버틴다. 타서 줄어든 만큼 가늘기도 하다 */ const left = cut.j ? 1 : cuts.reduce((a, [q, z]) => (Math.abs(q - s) < 0.03 ? Math.min(a, z) : a), 1);
          return left === 1 ? cut : { ...cut, hold: cut.hold * left * Math.sqrt(left) };
        });
    if (!m[i].hold) return null;
    const r = bends({ c, v, l, n, kg: things.kg(k), stiff: m[i].stiff, cuts: [...cuts.map((x) => x[0]), ...B.flatMap((b) => ((s, e) => [s - e, s + e])(from(b, v), reach(b, v) + 1e-3)).filter((s) => Math.abs(s) < l)], at }, F),
      /* 거기를 지나는 조각 가운데 가장 굵은 것이 갈라진다 */ j = at(r.s).reduce((a, x) => (!a || x.A > a.A ? x : a), null)?.j ?? i;
    return { ...r, l, i: j, at: r.s - from(B[j], v) };
  };
  // 이것 하나만, 받치는 것은 끄떡없다고 보고 센 것 { sag 휜 만큼 ÷ 길이, r 가장 버거운 데 }
  const alone = (k, push = []) => {
    const { ks, T } = base.group([k], new Map(), 2),
      F = base.frame(ks, { T, push }),
      r = balance(F.P, F.L),
      i = F.K.indexOf(k);
    if (i < 0) return { sag: 0, r: 0 };
    let worst = 0;
    F.L.forEach((l, j) => {
      if (l.kind === 'root' && l.a === i) worst = Math.max(worst, r.r[j]);
    });
    const b = bent(k, loads(k, F, r));
    return { sag: b ? b.sag / (2 * b.l) : 0, r: Math.max(worst, b?.r ?? 0) };
  };
  // 눈에 띄게 처질 수나 있나. 실린 것을 모두 가운데에 모으고 두 끝만 받쳐도(가장 많이 휘는 놓임) 보이는 만큼의 열에 하나가 안 되면 정말 셀 것도 없다
  const droops = (k) => {
    const { c, v, l } = beam(k),
      W = 9.8 * things.load(k),
      b = bent(k, [[0, -W], [-l, W / 2], [l, W / 2]].map(([s, F]) => [c.map((x, i) => x + v[i] * s), [0, F, 0]]));
    return !!b && b.sag / (2 * b.l) > SEEN / 10;
  };
  // 겉에 보이는 것. 보통이면 빈 것
  const built = (k) => {
    const o = things.of(k),
      l = {};
    if (o.at.hung !== undefined) {
      const L = joins.of(o.at.hung).filter((j) => j.by.k === k);
      if (L.length) l.winds = Math.max(1, Math.round(L[0].by.turns ?? 1));
      return l;
    }
    const f = things.form(k);
    if (f.flows) {
      if (joins.of(k).length) l.stuck = 1;
      return l;
    }
    if (o.s.work && f.parts.length === 1) {
      const C = thin(k)
        .filter(([, z]) => z < 1 - NICK)
        .map(([s, z]) => [s, Math.round((1 - z) * 10) / 10]);
      if (C.length) l.cut = C;
    }
    if (f.wide < 1 || !things.still(k) || bodies.of(k)) return l;
    const top = things.on(k).filter((c) => c.at.hung === undefined);
    if (top.length && things.load(k) > 1.2 * things.kg(k) && droops(k)) {
      const { sag } = alone(k);
      if (sag > SEEN) l.sags = Math.round(sag * 100) / 100;
    }
    if (!joins.of(k).length && base.root(k) > 0) {
      const P = currents(k);
      if (P.length && alone(k, P.map(([p, F]) => [k, p, F])).r > SWAYS) l.sways = 1;
    }
    return l;
  };
  return { bent, loads, built, nicks: thin };
};
