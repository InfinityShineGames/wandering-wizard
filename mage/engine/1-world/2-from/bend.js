// 하나가 받은 힘에 얼마나 휘나. 그리고 겉에서 알 수 있는 이어짐의 모습: 몇 번 감겼나, 얼마나 베였나, 눈에 띄게 휘었나, 바람에 흔들리나
// 얼마나 단단히 감겼는지, 땅에 얼마나 깊이 박혔는지는 겉에 없으므로 내놓지 않는다
import { balance, bends, props } from '../../0-kernel/strain.js';
import { longOf, notchOf } from '../../0-kernel/cleave.js';
import { firmness } from '../../0-kernel/force.js';
// 길이의 이만큼은 휘어야 눈에 띈다(l/100은 사람이 바로 알아보는 처짐) · 이보다 센 바람부터 흔들림을 본다(m/s) · 버티는 힘의 이만큼이 걸리면 흔들린다. 잠정
const SEEN = 0.01,
  BREEZE = 4,
  SWAYS = 0.3,
  /* 이만큼은 파여야 벤 자국이 보인다 */ NICK = 0.05,
  /* 숯이 버티는 몫(1.5제곱하면 나무의 3%, 1MPa쯤) · 이보다 짧은 반 길이는 막대가 아니다(m). 잠정 */ COAL = 0.1,
  SPAN = 0.1,
  /* 이음이 비트는 힘이 누르는 힘에 견주어 이만큼 안쪽이면 당기고 받치기만 하는 것이다. 잠정 */ TWIST = 0.02;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const make = ({ things, joins, bodies, ground, sky, kinds, truth, time, hold: base, currents }) => {
  const matOf = (k) => truth.mats[things.form(k).parts[0]?.mat ?? kinds[things.of(k).kind].mat];
  // 파인 데: 받은 일 가운데 날이 판 것 [가운데에서 잰 점, 남은 몫]
  const thin = (k) => {
    const o = things.of(k),
      L = [];
    for (const key in o.s.work ?? {}) {
      const [how, i, s] = key.split(':');
      if (how !== 'cut' || s === undefined || +i) continue;
      const g = longOf(things.form(k).parts[0]),
        Y = firmness(matOf(k), o.s.wet ?? 0);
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
      b = things.boxes(k, time.now())[0],
      [v, l] = [[b.u, b.h[0]], [b.v, b.h[1]], [b.w, b.h[2]]].sort((x, y) => y[1] - x[1])[0],
      at = (p) => Math.max(-l, Math.min(l, Math.round(1e3 * dot([p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]], v)) / 1e3)),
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
        for (const [s, f] of F) E.push({ p: [0, 1, 2].map((q) => b.c[q] + v[q] * s), f: e.map((y) => y * f) });
      },
      /* 처지는 것이 누르는 힘은 고르게 편다 */ sag = new Map();
    for (const x of E) if (x.o && !x.held && dot(x.f, e) < 0 && things.of(x.o) && !bodies.of(x.o) && matOf(x.o).soft) (sag.get(x.o) ?? sag.set(x.o, []).get(x.o)).push(x);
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
        const p = [0, 1, 2].map((j) => b.c[j] + v[j] * s);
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
  // F [[점, 힘, 비트는 힘], …] 이 받은 힘. 덩이와 여러 조각짜리는 휘지 않는 것으로 보아 null
  const bent = (k, F) => {
    const o = things.of(k),
      m = matOf(k),
      hold = truth.kinds[o.kind]?.hold ?? m.hold;
    if (!hold) return null;
    const b = things.boxes(k, time.now())[0],
      p = things.form(k).parts[0],
      x = p.rod
        ? { v: b.v, l: b.h[1], rod: p.r }
        : (([l, w, th]) => ({ v: l[0], l: l[1], b: w[1], th: th[1], n: th[0] }))(
            [
              [b.u, b.h[0]],
              [b.v, b.h[1]],
              [b.w, b.h[2]],
            ].sort((a, c) => c[1] - a[1]),
          );
    /* 덩이와 한 뼘이 안 되는 토막은 휘지 않는다 */ if (x.l < SPAN || (!p.rod && x.l < 3 * x.th)) return null;
    /* 탄 만큼 가늘어진 셈이다: 버티는 크기는 남은 넓이의 1.5제곱을 따른다. 다 탄 숯도 조금은 버틴다 */ const left = Math.max(COAL, base.sound(o));
    return { ...bends({ c: b.c, ...x, kg: things.kg(k), hold: hold * left * Math.sqrt(left), stiff: m.stiff, thin: thin(k) }, F), l: x.l };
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
    if (f.parts.length > 1 || f.wide < 1 || !things.still(k) || bodies.of(k)) return l;
    const top = things.on(k).filter((c) => c.at.hung === undefined);
    if (top.length && things.load(k) > 1.2 * things.kg(k)) {
      const { sag } = alone(k);
      if (sag > SEEN) l.sags = Math.round(sag * 100) / 100;
    }
    if (sky.wind() >= BREEZE && !joins.of(k).length && base.touches(k).some((t) => !t.k && t.d > 0.08)) {
      const P = currents(k);
      if (P.length && alone(k, P.map(([p, F]) => [k, p, F])).r > SWAYS) l.sways = 1;
    }
    return l;
  };
  return { bent, loads, built };
};
