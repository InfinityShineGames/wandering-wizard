// 추위를 던다. 불가로 가서 쬐고, 불이 없으면 살리고, 뜨거우면 물러난다
import { press, cl } from '../tools.js';
// 한동안 쬐면 이만큼 덜 춥다고 여긴다 · 이보다 뜨거우면 아프다(W/㎡). 잠정
const EASE = 30,
  PAIN = 1500;
export const make = (C, M, W, X) => {
  const { T } = X;
  return {
    born: (m) => {
      m.hot = null;
    },
    near: (m, v) => {
      const f = v.felt.find((o) => o.what === 'hot');
      if (!f) return 0;
      m.hot = f.n >= PAIN ? { dir: f.dir, t: v.t } : null;
      return m.hot ? 1 : 0;
    },
    cand: (m, x) => {
      const g = m.self.g;
      if (m.hot && m.t - m.hot.t < 60)
        x.add('뜨거움', 99, () => {
          const [a, , b] = m.hot.dir,
            n = Math.sqrt(a * a + b * b) || 1,
            p = m.self.p,
            /* 뜨거운 쪽에서 멀어지는 데로 */ P = W.off(m, 6, (q, y, z) => ((p[0] - q) * a + (p[2] - z) * b) / n > 1.6);
          return P && [...(m.self.pose === 'stand' ? [] : [{ act: { do: 'pose', pose: 'stand' } }]), { act: { do: 'go', path: P, pace: 0.9 } }];
        });
      const v = press(g.cold);
      if (v < 1.5 && !(m.self.wet > 0.3 && g.cold > 8)) return;
      const gain = v - press(Math.max(0, g.cold - EASE)) + 10 * Math.min(1, m.self.wet);
      for (const f of T.fires(m).slice(0, 4)) {
        if (f.lit > 3) continue;
        x.add('추움', gain * (f.lit > 1 ? 1 : 0.5) - X.cost(m, x.far(f.p), x.dark), () => {
          const s = T.seat(m, f);
          if (!s) return null;
          if (T.gap(m.self.p, s.p) < 0.4 && m.self.pose === 'sit') return [{ act: { do: 'rest' }, for: 1200 }];
          const P = W.near(m, s.p, 0.3);
          return P && [...X.go(m, P), { act: { do: 'pose', pose: 'sit', at: s.p, dir: s.dir } }, { act: { do: 'rest' }, for: 1200 }];
        }, { p: f.p.map((n) => Math.round(n * 2)) }, f.p);
      }
      /* 불이 없으면 바람과 비가 덜 드는 지붕 밑으로 */ if (!T.lid(m, m.self.p)) for (const p of T.roofs(m, 2)) x.add('추움', gain * 0.4 - X.cost(m, x.far(p), x.dark), () => ((P) => P && [...X.go(m, P), { act: { do: 'pose', pose: 'sit' } }, { act: { do: 'rest' }, for: 1200 }])(W.near(m, p, 0.7)), { roof: p.map(Math.round) }, p);
    },
  };
};
void cl;
