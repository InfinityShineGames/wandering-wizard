// 하나가 받은 힘에 얼마나 휘나. 그리고 겉에서 알 수 있는 이어짐의 모습: 몇 번 감겼나, 얼마나 베였나, 눈에 띄게 휘었나, 바람에 흔들리나
// 얼마나 단단히 감겼는지, 땅에 얼마나 깊이 박혔는지는 겉에 없으므로 내놓지 않는다
import { balance, bends } from '../../0-kernel/strain.js';
import { longOf, notchOf } from '../../0-kernel/cleave.js';
import { firmness } from '../../0-kernel/force.js';
// 길이의 이만큼은 휘어야 눈에 띈다(l/100은 사람이 바로 알아보는 처짐) · 이보다 센 바람부터 흔들림을 본다(m/s) · 버티는 힘의 이만큼이 걸리면 흔들린다. 잠정
const SEEN = 0.01,
  BREEZE = 4,
  SWAYS = 0.3,
  /* 이만큼은 파여야 벤 자국이 보인다 */ NICK = 0.05;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const make = ({ things, joins, bodies, ground, sky, kinds, truth, time, hold, currents }) => {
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
  // 넓게 받친 데 바로 위로 누르는 힘은 곧장 그 받침으로 간다. 하중 계산은 조각을 굳은 것으로 보아 받치는 힘을 양 끝에 나눠 주므로, 여기서 누르는 데 밑으로 옮겨 놓는다. 바닥에 누운 막대는 밟아도 휘지 않는다
  const loads = (k, F, r) => {
    const i = F.K.indexOf(k),
      E = [],
      G = new Map(),
      b = things.boxes(k, time.now())[0],
      v = [[b.u, b.h[0]], [b.v, b.h[1]], [b.w, b.h[2]]].sort((x, y) => y[1] - x[1])[0][0],
      at = (p) => dot([p[0] - b.c[0], p[1] - b.c[1], p[2] - b.c[2]], v);
    if (i < 0) return [];
    F.L.forEach((l, j) => {
      const s = l.a === i ? 1 : l.b === i ? -1 : 0;
      if (!s) return;
      const e = { p: l.p, f: r.f[j].map((x) => s * x), m: r.m[j].map((x) => s * x) };
      E.push(e);
      if (l.kind !== 'lean') return;
      const n = l.n.map((x) => s * x),
        key = [l.a, l.b, l.of, ...n.map((x) => Math.round(x * 100))].join();
      if (!G.has(key)) G.set(key, { n, of: s > 0 ? l.of : 1, L: [] });
      G.get(key).L.push(e);
    });
    for (const [p, f] of F.P[i].push) E.push({ p, f });
    for (const { n, of, L } of G.values()) {
      const S = L.map((e) => at(e.p)),
        lo = Math.min(...S),
        hi = Math.max(...S),
        R = L.reduce((s, e) => s + Math.max(0, dot(e.f, n)), 0);
      if (hi - lo < 0.02 || !(R > 0)) continue;
      /* 땅은 울퉁불퉁하다: 정말 그 밑이 땅에 닿아 있어야 한다 */ const Q = E.filter((e) => !L.includes(e) && -dot(e.f, n) > 0 && at(e.p) > lo - 0.02 && at(e.p) < hi + 0.02 && (of || (ground.y(e.p[0], e.p[2]) ?? -1e9) > Math.min(...L.map((x) => x.p[1])) - 0.05)),
        W = Q.reduce((s, e) => s - dot(e.f, n), 0);
      if (!(W > 1e-9)) continue;
      const m = Math.min(1, R / W),
        sR = L.reduce((s, e, j) => s + S[j] * Math.max(0, dot(e.f, n)), 0) / R,
        sW = Q.reduce((s, e) => s - at(e.p) * dot(e.f, n), 0) / W,
        left = R - m * W,
        s = left > 1e-6 * R ? (R * sR - m * W * sW) / left : sR;
      /* 옮겨도 받치는 데 안에서 균형이 맞을 때만 */ if (s < lo - 1e-6 || s > hi + 1e-6) continue;
      for (const e of Q) {
        const c = -dot(e.f, n) * m;
        e.f = e.f.map((x, j) => x + n[j] * c);
      }
      for (const e of L) {
        const c = Math.max(0, dot(e.f, n));
        e.f = e.f.map((x, j) => x - n[j] * c);
      }
      E.push({ p: L[0].p.map((x, j) => x + v[j] * (s - S[0])), f: n.map((x) => x * left) });
    }
    return E.map((e) => [e.p, e.f, e.m]);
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
    if (!p.rod && x.l < 3 * x.th) return null;
    return { ...bends({ c: b.c, ...x, kg: things.kg(k), hold, stiff: m.stiff, thin: thin(k) }, F), l: x.l };
  };
  // 이것 하나만, 받치는 것은 끄떡없다고 보고 센 것 { sag 휜 만큼 ÷ 길이, r 가장 버거운 데 }
  const alone = (k, push = []) => {
    const { ks, T } = hold.group([k], new Map(), 2),
      F = hold.frame(ks, { T, push }),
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
    if (sky.wind() >= BREEZE && !joins.of(k).length && hold.touches(k).some((t) => !t.k && t.d > 0.08)) {
      const P = currents(k);
      if (P.length && alone(k, P.map(([p, F]) => [k, p, F])).r > SWAYS) l.sways = 1;
    }
    return l;
  };
  return { bent, loads, built };
};
