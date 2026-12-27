// 화면에서만 하는 비켜 걷기. 세계의 자리는 바꾸지 않는다. 마주친 두 사람이 어느 쪽으로 얼마나 비키는지는 저마다의 성격에서 나온다
import { OUTER, hit } from './solid.js';
import { parted } from './nav.js';
import { PEOPLE } from './land.js';
export const WIDE = 0.6;
const mix = (a, b, k) => a + (b - a) * k;
// 비키는 몫: 겁이 많고 남을 위할수록 크게, 성미가 급할수록 적게
const give = PEOPLE.map((p) => {
  const t = p?.tr ?? p?.t ?? {};
  return (
    0.35 + 0.5 * (t.겁 ?? 0.4) + 0.45 * (t.인정 ?? 0.5) - 0.4 * (t.성미 ?? 0.4) + ((p?.age ?? 30) < 13 ? 0.35 : 0) - ((p?.age ?? 30) > 65 ? 0.3 : 0)
  );
}).map((v) => Math.max(0.1, v));
const side = PEOPLE.map((p, i) => ((i * 7 + (p?.age ?? 0)) % 5 < 2 ? -1 : 1)); // 버릇처럼 드는 쪽
// 걸어온 길을 따라 k 만큼
export function along(tr, k) {
  if (!tr || tr.length < 2) return null;
  let L = 0;
  for (let i = 1; i < tr.length; i++) L += Math.hypot(tr[i][0] - tr[i - 1][0], tr[i][1] - tr[i - 1][1]);
  let s = L * k;
  for (let i = 1; i < tr.length; i++) {
    const a = tr[i - 1],
      b = tr[i],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= d && d > 0) return [mix(a[0], b[0], s / d), mix(a[1], b[1], s / d), (b[0] - a[0]) / d, (b[1] - a[1]) / d];
    s -= d;
  }
  const a = tr.at(-2),
    b = tr.at(-1),
    d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [b[0], b[1], (b[0] - a[0]) / d, (b[1] - a[1]) / d];
}
export class Passing {
  constructor() {
    this.o = [];
    this.at = [];
  }
  place(W, prev, k, dt, speed) {
    const N = [],
      live = speed <= 12;
    for (const p of W.p) {
      if (!p) continue;
      const q = prev[p.id] ?? [p.x, p.z],
        c = along(W.trail?.[p.id], k),
        x = c ? c[0] : mix(q[0], p.x, k),
        z = c ? c[1] : mix(q[1], p.z, k),
        mv = !p.sleep && Math.hypot(p.x - q[0], p.z - q[1]) > 0.02,
        m = Math.hypot(p.x - q[0], p.z - q[1]) || 1;
      N.push((this.at[p.id] = { p, id: p.id, x, z, X: x, Z: z, mv, ux: c ? c[2] : (p.x - q[0]) / m, uz: c ? c[3] : (p.z - q[1]) / m }));
    }
    if (!live) {
      this.o = [];
      return this.at;
    }
    for (const n of N) {
      const o = (this.o[n.id] ??= [0, 0]);
      let wx = 0,
        wz = 0;
      if (n.mv && !n.p.carried) {
        const px = -n.uz,
          pz = n.ux;
        let push = 0;
        for (const m of N) {
          if (m === n || m.p.carried || n.p.bear === m.id || m.p.bear === n.id) continue;
          const dx = m.X - n.X,
            dz = m.Z - n.Z,
            f = dx * n.ux + dz * n.uz,
            l = dx * px + dz * pz;
          if (f > 1.5 || f < -0.9 || Math.abs(l) > WIDE + 0.05 || parted(n.X, n.Z, m.X, m.Z)) continue;
          const near = f > 0.55 ? 1 - (f - 0.55) / 0.95 : f < -0.5 ? Math.max(0, 1 - (-0.5 - f) / 0.4) : 1,
            both = m.mv ? give[n.id] / (give[n.id] + give[m.id]) : 1,
            need = (WIDE + 0.06 - Math.abs(l)) * near * both,
            way = Math.abs(l) > 0.06 ? -Math.sign(l) : m.mv && m.ux * n.ux + m.uz * n.uz > 0.3 ? (n.id < m.id ? 1 : -1) : side[n.id];
          const v = need * way;
          if (Math.abs(v) > Math.abs(push)) push = v;
        }
        wx = px * push;
        wz = pz * push;
      }
      const e = Math.min(1, dt * 7);
      o[0] = mix(o[0], wx, e);
      o[1] = mix(o[1], wz, e);
      n.x = n.X + o[0];
      n.z = n.Z + o[1];
    }
    // 그래도 겹치면 떼어 놓는다. 멈춰 있는 사람은 밀리지 않는다
    for (let i = 0; i < 6; i++) {
      for (let a = 0; a < N.length; a++)
        for (let b = a + 1; b < N.length; b++) {
          const n = N[a],
            m = N[b];
          if (!(n.mv || m.mv) || n.p.carried || m.p.carried) continue;
          let dx = n.x - m.x,
            dz = n.z - m.z,
            d = Math.hypot(dx, dz);
          if (d >= 0.5 || parted(n.X, n.Z, m.X, m.Z)) continue;
          if (d < 0.02) {
            dx = -n.uz * side[n.id] || 1;
            dz = n.ux * side[n.id];
            d = Math.hypot(dx, dz);
          }
          const k2 = (0.5 - Math.min(d, 0.5)) / d,
            w = n.mv ? (m.mv ? give[n.id] / (give[n.id] + give[m.id]) : 1) : 0;
          n.x += dx * k2 * w;
          n.z += dz * k2 * w;
          m.x -= dx * k2 * (1 - w);
          m.z -= dz * k2 * (1 - w);
        }
      for (const n of N)
        if (n.mv && (n.x !== n.X || n.z !== n.Z))
          for (const o of OUTER)
            if (!o.gone && Math.abs(o.x - n.X) < 4 && Math.abs(o.z - n.Z) < 4 && hit(o, n.x, n.z, 0.24) && !hit(o, n.X, n.Z, 0.24)) {
              let a = 0,
                b = 1;
              for (let j = 0; j < 6; j++) {
                const c = (a + b) / 2;
                if (hit(o, mix(n.X, n.x, c), mix(n.Z, n.z, c), 0.24)) b = c;
                else a = c;
              }
              n.x = mix(n.X, n.x, a);
              n.z = mix(n.Z, n.z, a);
            }
    }
    for (const n of N) {
      const o = this.o[n.id];
      if (n.mv) {
        o[0] = n.x - n.X;
        o[1] = n.z - n.Z;
      }
    }
    return this.at;
  }
}
