// 들린 것이 놓이는 데. 쥔 손들의 자리와, 그것의 어디를 쥐었나에서 나온다. 걸음을 풀 때와 자리를 읽을 때 함께 쓴다
import { spin, mul, swing } from './shape.js';
// 선 몸의 손 앞. w { p, q } 몸의 자리, tall 몸의 높이
export const handOf = (w, tall) => {
  const s = spin(w.q, [0, tall * 0.55, 0.3]);
  return { p: [w.p[0] + s[0], w.p[1] + s[1], w.p[2] + s[2]], q: w.q };
};
// H [{ p 손의 점, q 손의 쪽, g 그것의 제 자리에서 잰 쥔 점 }], aq 첫 손에서 잰 그것의 쪽. 두 끝을 쥐면 두 손을 이은 쪽으로 눕는다
export const carried = (H, aq) => {
  const q0 = mul(H[0].q, aq);
  let [x, y] = [H[0], H[0]],
    far = 0;
  for (const i of H)
    for (const j of H) {
      const d = [0, 1, 2].reduce((s, n) => s + (i.g[n] - j.g[n]) * (i.g[n] - j.g[n]), 0);
      if (d > far + 1e-9) [far, x, y] = [d, i, j];
    }
  const put = (q, g, p) => {
    const o = spin(q, g);
    /* 손을 더한 차례가 끝자리에 남지 않게 */ return { p: p.map((v, n) => Math.round((v - o[n]) * 1e6) / 1e6), q: q.map((v) => Math.round(v * 1e6) / 1e6) };
  };
  if (far < 0.1) return put(q0, x.g, x.p);
  const l = Math.sqrt(far),
    d = spin(q0, [0, 1, 2].map((n) => (y.g[n] - x.g[n]) / l)),
    v = [0, 1, 2].map((n) => y.p[n] - x.p[n]),
    m = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  return put(m < 0.05 ? q0 : mul(swing(d, v.map((n) => n / m)), q0), [0, 1, 2].map((n) => (x.g[n] + y.g[n]) / 2), [0, 1, 2].map((n) => (x.p[n] + y.p[n]) / 2));
};
