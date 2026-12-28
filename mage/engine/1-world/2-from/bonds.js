// 맞닿은 것끼리 열이 건너는 길. 무엇과 얼마나 넓게 닿았고 저마다 얼마나 두꺼운가. 옮겨지지 않는 동안 한 번만 센다. 저장하지 않는다
import { touch } from '../../0-kernel/touch.js';
import { depth, sum } from '../../0-kernel/heat.js';
import { FLESH } from './cloak.js';
// 이만큼 떨어져도 닿은 것이다(m) · 마른 겉끼리 닿은 틈이 막는 만큼(㎡·도/W, 100W/㎡·도). 공학 표의 값
const NEAR = 0.012,
  ROUGH = 0.01,
  /* 몸에 닿은 넓이(㎡): 쥔 손바닥, 진 등 */ PALM = 0.015,
  BACK = 0.1;
export const make = ({ things, bodies, time, cloak, kinds }) => {
  const M = new Map();
  let seen = -1;
  const thick = (b, n) => Math.abs(b.u[0] * n[0] + b.u[1] * n[1] + b.u[2] * n[2]) * b.h[0] + Math.abs(b.v[0] * n[0] + b.v[1] * n[1] + b.v[2] * n[2]) * b.h[1] + Math.abs(b.w[0] * n[0] + b.w[1] * n[1] + b.w[2] * n[2]) * b.h[2];
  const wide = (P, n) => {
    const u = Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [1, 0, 0],
      l = Math.sqrt(u[0] * u[0] + u[2] * u[2]) || 1,
      v = [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]],
      far = (x, k) => {
        const D = P.map((p) => (p[0] * x[0] + p[1] * x[1] + p[2] * x[2]) / k);
        return Math.max(0.01, Math.max(...D) - Math.min(...D));
      };
    return far(u, l) * far(v, l);
  };
  const first = (b, c) => (b.c[0] - c.c[0] || b.c[2] - c.c[2] || b.c[1] - c.c[1] || b.e[0] - c.e[0] || b.e[1] - c.e[1] || b.e[2] - c.e[2]) <= 0;
  const boxes = (k, t) => things.boxes(k, t).map((b, i) => ({ ...b, round: !!things.form(k).parts[i]?.rod }));
  const stale = (t) => {
    if (seen === things.last()) return;
    const m = seen < 0 ? null : things.moved(seen);
    if (!m) M.clear();
    else
      for (const k of new Set(m.ks)) {
        const p = things.of(k) && things.still(k) ? things.at(k, t).p : null,
          r = p ? things.form(k).reach + things.form(k).wide : 0;
        for (const [i, v] of M) if (i === k || v.ks.has(k) || (p && (p[0] - v.p[0]) * (p[0] - v.p[0]) + (p[2] - v.p[2]) * (p[2] - v.p[2]) < (v.r + r) * (v.r + r))) M.delete(i);
      }
    seen = things.last();
  };
  // k 에 닿은 것들 [{ k, S 닿은 넓이, mine 제 두께의 반, its 저쪽 두께의 반 }]. 몸에 딸린 것은 그 몸에 닿았다
  const of = (k) => {
    const t = time.now(),
      o = things.of(k),
      h = o.at.worn ?? o.at.back ?? o.at.hand?.[0];
    if (h !== undefined) {
      const A = things.boxes(k, t).reduce((s, b) => s + 8 * (b.h[0] * b.h[1] + b.h[1] * b.h[2] + b.h[0] * b.h[2]), 0),
        d = Math.min(...things.boxes(k, t).map((b) => Math.min(...b.h)));
      return bodies.of(h) ? [{ k: h, S: Math.min(A / 2, o.at.worn !== undefined ? 1 : o.at.back !== undefined ? BACK : PALM), mine: o.at.worn !== undefined ? things.dry(k) / (cloak.of(o).dens * 2 * Math.max(0.1, A)) : d, its: 0.01 }] : [];
    }
    if (!things.still(k)) return [];
    stale(t);
    const was = M.get(k);
    if (was) return was.L;
    const p = things.at(k, t).p,
      f = things.form(k),
      by = new Map();
    for (const q of things.near(p, f.reach + 0.05, t)) {
      if (q.k === k || !things.still(q.k) || q.at.hung !== undefined || q.at.twig !== undefined || (kinds[q.kind].flows && f.flows)) continue;
      for (const b of boxes(k, t))
        for (const c of boxes(q.k, t)) {
          if (Math.abs(b.c[0] - c.c[0]) > b.e[0] + c.e[0] + NEAR || Math.abs(b.c[1] - c.c[1]) > b.e[1] + c.e[1] + 0.03 || Math.abs(b.c[2] - c.c[2]) > b.e[2] + c.e[2] + NEAR) continue;
          /* 어느 쪽에서 재도 같다 */ const x = first(b, c) ? touch(b, c) : touch(c, b);
          if (!x || !(x.d > -NEAR || Math.abs(x.n[1]) > 0.95)) continue;
          const S = wide(x.P, x.n) * (b.round || c.round ? 0.3 : 1),
            g = by.get(q.k);
          if (!g) by.set(q.k, { k: q.k, S: [S], mine: thick(b, x.n), its: thick(c, x.n) });
          else {
            g.S.push(S);
            g.mine = Math.min(g.mine, thick(b, x.n));
            g.its = Math.min(g.its, thick(c, x.n));
          }
        }
    }
    const L = [...by.values()].map((x) => ({ ...x, S: sum(x.S) })).sort((a, b) => a.k - b.k);
    M.set(k, { L, ks: new Set(L.map((x) => x.k)), p, r: f.reach + 0.05 });
    return L;
  };
  return {
    of,
    // 닿은 데를 지나 1도에 건너는 열(W/도). 산 몸은 살과 입은 것까지 지난다. 손은 맨손이다
    pass: (k, x) => {
      const a = cloak.of(things.of(k)),
        b = cloak.of(things.of(x.k));
      const flesh = (h, o) => (bodies.of(h)?.alive ? FLESH + (o.at.hand ? 0 : cloak.clad(h)) : 0);
      return x.S / (flesh(k, things.of(x.k)) + flesh(x.k, things.of(k)) + Math.min(x.mine, depth(a.lead, a.dens, a.c)) / a.lead + Math.min(x.its, depth(b.lead, b.dens, b.c)) / b.lead + ROUGH);
    },
  };
};
