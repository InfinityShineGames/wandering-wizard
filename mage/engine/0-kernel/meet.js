// 같은 초에 걷는 몸들이 어디까지 가나. 모두의 걸음을 함께 놓고, 가장 먼저 닿는 짝부터 세운 뒤 닿은 면을 따라 미끄러진다
// 몸 하나는 { p [x, z], d 이 초에 가려는 만큼 [x, z], r 반지름 }. 차례를 바꿔 넣어도 답이 같다. 밀어내지는 않는다: 미는 것은 힘이다
const sqrt = Math.sqrt,
  EPS = 1e-6;
// 두 몸이 닿는 때(0 ~ 남은 몫). 안 닿으면 끝없음
const when = (a, b, left) => {
  const x = b.p[0] - a.p[0],
    z = b.p[1] - a.p[1],
    vx = b.v[0] - a.v[0],
    vz = b.v[1] - a.v[1],
    R = a.r + b.r,
    c = x * x + z * z - R * R,
    k = x * vx + z * vz;
  if (k >= -1e-12) return Infinity;
  if (c <= EPS) return 0;
  const A = vx * vx + vz * vz,
    D = k * k - A * c;
  if (D < 0) return Infinity;
  const t = (-k - sqrt(D)) / A;
  return t <= left ? t : Infinity;
};
// free(a, b, i): 벽과 땅 때문에 i째 몸이 a에서 b로 갈 수 있는 몫 0 ~ 1
export function meet(L, free = () => 1) {
  const B = L.map((o) => ({ p: [...o.p], v: [...o.d], r: o.r, met: new Set() }));
  let left = 1;
  const go = (t) => {
    for (const [i, b] of B.entries()) {
      const q = [b.p[0] + b.v[0] * t, b.p[1] + b.v[1] * t],
        f = b.v[0] || b.v[1] ? free(b.p, q, i) : 1;
      b.p = f >= 1 ? q : [b.p[0] + (q[0] - b.p[0]) * f, b.p[1] + (q[1] - b.p[1]) * f];
      if (f < 1) {
        b.v = [0, 0];
        b.wall = 1;
      }
    }
    left -= t;
  };
  for (let n = 0; n < 8 + 4 * B.length && left > EPS; n++) {
    let t = Infinity;
    const P = [];
    for (let i = 0; i < B.length; i++)
      for (let j = i + 1; j < B.length; j++) {
        const s = when(B[i], B[j], left);
        if (s > 1) continue;
        if (s < t - EPS) {
          t = s;
          P.length = 0;
        }
        if (s <= t + EPS) P.push([i, j]);
      }
    if (t > 1) {
      go(left);
      break;
    }
    if (t > 0) go(t);
    /* 닿은 짝마다 서로에게 다가가는 몫을 없앤다. 앞서 가는 몸을 따라잡았으면 그 빠르기까지만 */ const cut = B.map(() => []);
    for (const [i, j] of P) {
      const a = B[i],
        b = B[j],
        x = b.p[0] - a.p[0],
        z = b.p[1] - a.p[1],
        d = sqrt(x * x + z * z) || 1,
        u = [x / d, z / d],
        va = a.v[0] * u[0] + a.v[1] * u[1],
        vb = b.v[0] * u[0] + b.v[1] * u[1];
      a.met.add(j);
      b.met.add(i);
      if (va <= vb) continue;
      const na = va > 0 && vb < 0 ? 0 : va > 0 ? vb : va,
        nb = va > 0 && vb < 0 ? 0 : va > 0 ? vb : va;
      cut[i].push([u, na]);
      cut[j].push([[-u[0], -u[1]], -nb]);
    }
    for (let i = 0; i < B.length; i++) {
      if (!cut[i].length) continue;
      let v = B[i].v;
      /* 여럿에 닿았으면 하나씩 덜어 보고, 그래도 누군가에게 다가가면 선다 */ for (const [u, most] of cut[i]) {
        const k = v[0] * u[0] + v[1] * u[1];
        if (k > most) v = [v[0] - u[0] * (k - most), v[1] - u[1] * (k - most)];
      }
      if (cut[i].some(([u, most]) => v[0] * u[0] + v[1] * u[1] > most + 1e-7)) v = [0, 0];
      B[i].v = v;
    }
  }
  return B.map((b) => ({ p: b.p, met: [...b.met].sort((x, y) => x - y), wall: !!b.wall }));
}
// 두 몸이 지금 걸음대로면 몇 초 뒤에 닿나. within 초 안에 안 닿으면 null. v 는 m/s
export const soon = (a, b, within) => {
  const t = when({ p: a.p, v: a.v, r: a.r }, { p: b.p, v: b.v, r: b.r }, within);
  return t > within ? null : t;
};
