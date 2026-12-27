// 눈길. 눈에서 그 점까지 막는 것이 있나, 이 거리와 밝기에서 그만한 것이 보이나
// 보는 쪽(지각의 법칙)과 「보였어야 하는데 안 보였나」를 세는 쪽(마음)이 이 식 하나를 함께 쓴다
// 막는 것 하나는 { c 가운데, h 반 크기 셋, u v w 세 축 }. 누구의 무엇인지 모른다
const sq = (x) => x * x,
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const CELL = 2;
export const boxOf = (c, h, q = [0, 0, 0, 1]) => {
  const [x, y, z, w] = q,
    u = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
    v = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
    n = [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)],
    e = [0, 1, 2].map((i) => Math.abs(u[i]) * h[0] + Math.abs(v[i]) * h[1] + Math.abs(n[i]) * h[2]);
  return { c, h, u, v, w: n, e };
};
// 2m 칸마다 거기 걸친 것들. 눈길이 지나는 칸만 본다
export const index = (L) => {
  const G = new Map();
  for (const b of L)
    for (let i = Math.floor((b.c[0] - b.e[0]) / CELL); i <= Math.floor((b.c[0] + b.e[0]) / CELL); i++)
      for (let j = Math.floor((b.c[2] - b.e[2]) / CELL); j <= Math.floor((b.c[2] + b.e[2]) / CELL); j++) {
        const k = i * 4096 + j;
        if (G.has(k)) G.get(k).push(b);
        else G.set(k, [b]);
      }
  return G;
};
// 선분이 이 상자를 지나나. 지나면 처음 닿는 몫(0 ~ 1), 아니면 2
const hit = (b, a, d) => {
  const o = [a[0] - b.c[0], a[1] - b.c[1], a[2] - b.c[2]];
  let t0 = 0,
    t1 = 1;
  for (const [ax, h] of [
    [b.u, b.h[0]],
    [b.v, b.h[1]],
    [b.w, b.h[2]],
  ]) {
    const p = dot(o, ax),
      r = dot(d, ax);
    if (Math.abs(r) < 1e-9) {
      if (Math.abs(p) > h) return 2;
      continue;
    }
    const x = (-h - p) / r,
      y = (h - p) / r;
    t0 = Math.max(t0, Math.min(x, y));
    t1 = Math.min(t1, Math.max(x, y));
    if (t0 > t1) return 2;
  }
  return t0;
};
// 눈에서 to 까지 가로막는 첫 번째 것. 없으면 null. own 은 보려는 그것 자신
export function between(G, a, to, own) {
  const d = [to[0] - a[0], to[1] - a[1], to[2] - a[2]];
  let i = Math.floor(a[0] / CELL),
    j = Math.floor(a[2] / CELL);
  const i1 = Math.floor(to[0] / CELL),
    j1 = Math.floor(to[2] / CELL),
    si = d[0] > 0 ? 1 : -1,
    sj = d[2] > 0 ? 1 : -1,
    di = d[0] ? Math.abs(CELL / d[0]) : 1e9,
    dj = d[2] ? Math.abs(CELL / d[2]) : 1e9;
  let ti = d[0] ? ((i + (si > 0 ? 1 : 0)) * CELL - a[0]) / d[0] : 1e9,
    tj = d[2] ? ((j + (sj > 0 ? 1 : 0)) * CELL - a[2]) / d[2] : 1e9,
    best = null,
    bt = 0.999;
  for (let n = 0; n < 200; n++) {
    for (const b of G.get(i * 4096 + j) ?? [])
      if (b !== own) {
        const t = hit(b, a, d);
        if (t < bt && t > 1e-6) {
          bt = t;
          best = b;
        }
      }
    if ((i === i1 && j === j1) || (best && bt < Math.min(ti, tj))) break;
    if (ti < tj) {
      i += si;
      ti += di;
    } else {
      j += sj;
      tj += dj;
    }
  }
  return best;
}
// 그 점의 밝기. 0 캄캄 ~ 1 한낮. light { sky 하늘의 밝기, fires [{ p, W 세기 }] }, open 하늘이 드는 몫
export const bright = (light, p, open = 1) => {
  let v = light.sky * (0.25 + 0.75 * open);
  for (const f of light.fires) v += f.W / (4000 * (0.3 + sq(f.p[0] - p[0]) + sq(f.p[1] - p[1]) + sq(f.p[2] - p[2])));
  return v > 1 ? 1 : v;
};
// 이만한 것이 이 거리에서 이 밝기에 보이나. 어두울수록 커 보여야 한다
export const NEED = 0.02;
export const catches = (d, size, b) => b > 0.004 && size / Math.max(0.2, d) > NEED / Math.min(1, 0.12 + b * 1.6);
