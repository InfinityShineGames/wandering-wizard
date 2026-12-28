// 들린 것이 놓이는 데. 쥔 손들의 자리와, 그것의 어디를 쥐었나에서 나온다. 걸음을 풀 때와 자리를 읽을 때 함께 쓴다
import { spin, mul, swing } from './shape.js';
// 쥔 손의 점: 가슴의 앞, 몸 밖. 누우면 앞이 위라 배 위고, 기면 가슴 밑이 바닥이라 머리 앞이다. w { p, q } 몸의 자리, f 몸의 모양(막대는 발에서 머리로)
export const handOf = (w, f) => {
  const { pose, rod } = f.parts[0],
    [a, b] = rod.map((p) => p[2]),
    s = spin(w.q, pose === 'lie' ? [0, f.hi[1], a + (b - a) * 0.55] : [0, f.hi[1] * 0.55, b + 0.3]);
  return { p: [w.p[0] + s[0], w.p[1] + s[1], w.p[2] + s[2]], q: w.q, y: w.p[1] };
};
// H [{ p 손의 점, q 손의 쪽, g 그것의 제 자리에서 잰 쥔 점, y 발밑의 높이 }], aq 첫 손에서 잰 그것의 쪽. 두 끝을 쥐면 두 손을 이은 쪽으로 눕는다
// low 는 땅에 닿은 채 끌리는 점(제 자리에서 잰). 그러면 거기서 가장 먼 손을 두고 그 끝이 발밑의 높이까지 처진다. 땅은 쥔 이의 발밑과 같은 높이로 본다. 잠정
export const carried = (H, aq, low) => {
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
  if (low) {
    const off = (h) => [0, 1, 2].reduce((s, n) => s + (h.g[n] - low[n]) * (h.g[n] - low[n]), 0),
      h = H.reduce((a, b) => (off(b) > off(a) + 1e-9 ? b : a)),
      l = Math.sqrt(off(h)) || 1,
      d = spin(q0, [0, 1, 2].map((n) => (low[n] - h.g[n]) / l)),
      m = Math.sqrt(d[0] * d[0] + d[2] * d[2]),
      /* 똑바로 서 있던 것은 손 앞으로 눕는다 */ f = m > 1e-3 ? [d[0] / m, 0, d[2] / m] : spin(h.q, [0, 0, 1]),
      down = Math.max(0, Math.min(1, (h.p[1] - h.y) / l)),
      flat = Math.sqrt(1 - down * down);
    return put(mul(swing(d, [f[0] * flat, -down, f[2] * flat]), q0), h.g, h.p);
  }
  if (far < 0.1) return put(q0, x.g, x.p);
  const l = Math.sqrt(far),
    d = spin(q0, [0, 1, 2].map((n) => (y.g[n] - x.g[n]) / l)),
    v = [0, 1, 2].map((n) => y.p[n] - x.p[n]),
    m = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  return put(m < 0.05 ? q0 : mul(swing(d, v.map((n) => n / m)), q0), [0, 1, 2].map((n) => (x.g[n] + y.g[n]) / 2), [0, 1, 2].map((n) => (x.p[n] + y.p[n]) / 2));
};
