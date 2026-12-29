// 이것이 지금 무슨 냄새를 얼마나 내나, 그것이 이 코에 얼마나 진하게 닿나. 눈과는 상관없다: 어두워도, 벽에 가려도, 그릇 속에 있어도 공기가 나른다
import { pours, scent, smokes, wafts } from '../../0-kernel/nose.js';
const sum = (L) => L.reduce((s, v) => s + v, 0);
export const make = ({ things, kinds, truth, time, breeze, between, mouth, fire, holds }) => {
  // 냄새마다의 세기 { 냄새: 세기 }. 본디의 냄새는 타거나 썩으면 묻힌다. 누렇게 된 겉은 뜨거울수록, 썩은 것은 썩은 만큼 진하다. 겉이 넓을수록 많이 난다
  const of = (k) => {
    const o = things.of(k),
      own = truth.kinds?.[o.kind]?.smell ?? truth.mats[kinds[o.kind].mat]?.smell,
      f = o.s.rot ?? 0,
      brown = o.s.brown ?? 0,
      W = fire.of(k)?.W ?? 0;
    if (!own && !brown && !(f > 0.15) && !(W > 0)) return null;
    const l = {},
      S = things.form(k).skin * o.n,
      add = (n, v) => {
        if (v > 0) l[n] = Math.max(l[n] ?? 0, pours(v, S));
      };
    for (const [n, v] of Object.entries(own ?? {})) add(n, v * (1 - (o.s.burnt ?? 0)) * (1 - f));
    add('toast', brown * (o.s.heat > 45 ? 1 : 0.3));
    if (f > 0.15) add('foul', 2 * f);
    /* 타는 것은 연기를 낸다 */ if (W > 0) l.smoke = smokes(W);
    return l;
  };
  // 냄새가 공기로 나오는 데. 그릇 속의 것은 그릇의 입으로 나온다. 닫힌 것 속이나 뱃속의 것은 안 나온다
  const vent = (k, t) => {
    let i = k;
    for (let o = things.of(k); ; o = things.of(i)) {
      if (o.at.gut !== undefined) return null;
      if (o.at.in === undefined) return i === k ? things.at(k, t).p : mouth(i, t);
      i = o.at.in;
      if (!things.open(i)) return null;
    }
  };
  // 거기서 코까지 공기가 가는 길(m). 막아선 것은 가까운 가장자리로 돌아간다
  const path = (a, b, d, but) => {
    let r = d;
    for (const x of between(a, b, { but })) {
      if (!x.k) continue;
      const u = [0, 1, 2].map((i) => (b[i] - a[i]) / d),
        /* 길에 가로놓인 두 쪽 가운데 짧은 쪽 */ [, h] = [[x.b.u, x.b.h[0]], [x.b.v, x.b.h[1]], [x.b.w, x.b.h[2]]].map(([e, h]) => [Math.abs(e[0] * u[0] + e[1] * u[1] + e[2] * u[2]), h]).sort((p, q) => q[0] - p[0] || q[1] - p[1]).slice(1).reduce((p, q) => (q[1] < p[1] ? q : p)),
        m = (x.in + x.out) / 2;
      r += (Math.sqrt(m * m + h * h) + Math.sqrt((d - m) * (d - m) + h * h) - d) * (1 - (1 - x.fill) * (1 - x.fill));
    }
    return r;
  };
  // 세기 strong 인 것이 p 에서 날 때 코 e 에 닿는 진하기를 재는 함수. 못 맡을 만큼 멀면 null. k 코의 임자
  const reach = (p, e, strong, but, k) => {
    const d = Math.sqrt((p[0] - e[0]) * (p[0] - e[0]) + (p[1] - e[1]) * (p[1] - e[1]) + (p[2] - e[2]) * (p[2] - e[2]));
    if (d >= wafts(strong)) return null;
    const w = breeze.wind(e, { k }),
      r = d > 1e-6 ? path(p, e, d, but) : 0,
      x = (e[0] - p[0]) * w.dir[0] + (e[1] - p[1]) * w.dir[1] + (e[2] - p[2]) * w.dir[2];
    return (v) => scent(v, r, x, w.v);
  };
  // 이것에서 나서 코 e 에 닿는 냄새들 { 냄새: { v 그것이 내는 세기, at 코에 닿는 진하기 } }. 맡을 수 있는 것만. who 코의 임자
  const to = (k, e, who) => {
    const l = of(k),
      p = l && vent(k, time.now()),
      L = {};
    if (!p) return L;
    const up = [k];
    for (let o = things.of(k); o.at.in !== undefined; o = things.of(o.at.in)) up.push(o.at.in);
    /* 제가 쥔 것은 코에 대 본다 */ const f = things.of(up.at(-1)).at.hand?.includes(who) ? (v) => scent(v, 0) : reach(p, e, Math.max(...Object.values(l)), [...up, who], who);
    if (f) for (const [n, v] of Object.entries(l)) if (f(v) >= 1) L[n] = { v, at: f(v) };
    return L;
  };
  // 이 코에 닿는 것을 다 더한 진하기 { 냄새: 진하기 }. 어디서 나는지는 모른다
  const at = (e, who) => {
    const A = {};
    for (const o of things.all()) for (const [n, x] of Object.entries(to(o.k, e, who))) (A[n] ??= []).push(x.at);
    /* 막힌 데에 고인 것 */ for (const [n, v] of Object.entries(holds(e, time.now())?.smells ?? {})) if (v + sum(A[n] ?? []) >= 1) (A[n] ??= []).push(v);
    /* 더하는 차례가 끝자리에 새지 않게 */ return Object.fromEntries(Object.entries(A).map(([n, L]) => [n, L.sort((a, b) => a - b).reduce((s, v) => s + v, 0)]));
  };
  return { of, to, at, vent };
};
