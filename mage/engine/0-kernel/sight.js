// 눈길. 눈에서 그 점까지 막는 것이 있나, 이 거리와 밝기에서 그만한 것이 보이나
// 보는 쪽(지각의 법칙)과 「보였어야 하는데 안 보였나」를 세는 쪽(마음)이 이 식 하나를 함께 쓴다
// 막는 것 하나는 shape.js 의 상자다. 누구의 무엇인지 모른다
import { bulk } from './body.js';
import { pow } from './num.js';
import { spin } from './shape.js';
const CELL = 2;
const each = (b, f) => {
  for (let i = Math.floor((b.c[0] - b.e[0]) / CELL); i <= Math.floor((b.c[0] + b.e[0]) / CELL); i++) for (let j = Math.floor((b.c[2] - b.e[2]) / CELL); j <= Math.floor((b.c[2] + b.e[2]) / CELL); j++) f(i * 4096 + j);
};
// 2m 칸마다 거기 걸친 것들. 눈길이 지나는 칸만 본다
export const put = (G, b) =>
  each(b, (k) => {
    if (G.has(k)) G.get(k).push(b);
    else G.set(k, [b]);
  });
export const take = (G, b) =>
  each(b, (k) => {
    const L = G.get(k),
      i = L ? L.indexOf(b) : -1;
    if (i >= 0) L.splice(i, 1);
  });
export const index = (L) => {
  const G = new Map();
  for (const b of L) put(G, b);
  return G;
};
// 선분이 이 상자를 지나나. 지나면 처음 닿는 몫(0 ~ 1), 아니면 2. 많이 불리므로 풀어 쓴다
const hit = (f, ox, oy, oz, dx, dy, dz) => {
  const x = ox - f[0],
    y = oy - f[1],
    z = oz - f[2],
    ex = f[3],
    ey = f[4],
    ez = f[5];
  /* 겉을 싸는 상자도 안 스치면 볼 것 없다 */ if (x > ex ? x + dx > ex : x < -ex && x + dx < -ex) return 2;
  if (z > ez ? z + dz > ez : z < -ez && z + dz < -ez) return 2;
  if (y > ey ? y + dy > ey : y < -ey && y + dy < -ey) return 2;
  let t0 = 0,
    t1 = 1;
  for (let i = 0; i < 3; i++) {
    const k = 6 + i * 3,
      h = f[15 + i],
      p = x * f[k] + y * f[k + 1] + z * f[k + 2],
      r = dx * f[k] + dy * f[k + 1] + dz * f[k + 2];
    if (r < 1e-9 && r > -1e-9) {
      if (p > h || p < -h) return 2;
      continue;
    }
    let m = (-h - p) / r,
      n = (h - p) / r;
    if (m > n) {
      const q = m;
      m = n;
      n = q;
    }
    if (m > t0) t0 = m;
    if (n < t1) t1 = n;
    if (t0 > t1) return 2;
  }
  return t0;
};
// 눈에서 to 까지 가로막는 첫 번째 것. 없으면 null. skip(b): 없는 것으로 치나 · till 여기까지의 것만(몫) · any 아무 하나만 찾으면 된다
export function between(G, a, to, skip, till = 0.999, any = 0) {
  const x = a[0],
    y = a[1],
    z = a[2],
    dx = to[0] - x,
    dy = to[1] - y,
    dz = to[2] - z;
  let i = Math.floor(x / CELL),
    j = Math.floor(z / CELL);
  const i1 = Math.floor(to[0] / CELL),
    j1 = Math.floor(to[2] / CELL),
    si = dx > 0 ? 1 : -1,
    sj = dz > 0 ? 1 : -1,
    di = dx ? Math.abs(CELL / dx) : 1e9,
    dj = dz ? Math.abs(CELL / dz) : 1e9;
  let ti = dx ? ((i + (si > 0 ? 1 : 0)) * CELL - x) / dx : 1e9,
    tj = dz ? ((j + (sj > 0 ? 1 : 0)) * CELL - z) / dz : 1e9,
    best = null,
    bt = till;
  for (let n = 0; n < 200; n++) {
    const L = G.get(i * 4096 + j);
    if (L)
      for (let q = 0; q < L.length; q++) {
        const b = L[q],
          t = hit(b.f, x, y, z, dx, dy, dz);
        if (t < bt && t > 1e-6 && (!skip || !skip(b))) {
          if (any) return b;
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
// 선분이 이 상자를 지나는 몫 [들어간 데, 나온 데]. 안 지나면 null. 겉에 스치기만 한 것은 지난 것이 아니다
const cross = (f, ox, oy, oz, dx, dy, dz) => {
  const x = ox - f[0],
    y = oy - f[1],
    z = oz - f[2];
  if (x > f[3] ? x + dx > f[3] : x < -f[3] && x + dx < -f[3]) return null;
  if (z > f[5] ? z + dz > f[5] : z < -f[5] && z + dz < -f[5]) return null;
  if (y > f[4] ? y + dy > f[4] : y < -f[4] && y + dy < -f[4]) return null;
  let t0 = 0,
    t1 = 1;
  for (let i = 0; i < 3; i++) {
    const k = 6 + i * 3,
      h = f[15 + i],
      p = x * f[k] + y * f[k + 1] + z * f[k + 2],
      r = dx * f[k] + dy * f[k + 1] + dz * f[k + 2];
    if (r < 1e-9 && r > -1e-9) {
      if (p > h || p < -h) return null;
      continue;
    }
    const m = (-h - p) / r,
      n = (h - p) / r;
    t0 = Math.max(t0, Math.min(m, n));
    t1 = Math.min(t1, Math.max(m, n));
    if (t0 >= t1) return null;
  }
  return [t0, t1];
};
// a 에서 to 로 가는 길이 지나는 2m 칸을 차례로. f(칸의 이름, i, j, 앞 칸의 i, j, 드는 몫, 나는 몫). 참을 돌려주면 그친다
export const cells = (a, to, f) => {
  const dx = to[0] - a[0],
    dz = to[2] - a[2],
    i1 = Math.floor(to[0] / CELL),
    j1 = Math.floor(to[2] / CELL),
    si = dx > 0 ? 1 : -1,
    sj = dz > 0 ? 1 : -1,
    di = dx ? Math.abs(CELL / dx) : 1e9,
    dj = dz ? Math.abs(CELL / dz) : 1e9;
  let i = Math.floor(a[0] / CELL),
    j = Math.floor(a[2] / CELL),
    pi = null,
    pj = null,
    t = 0,
    ti = dx ? ((i + (si > 0 ? 1 : 0)) * CELL - a[0]) / dx : 1e9,
    tj = dz ? ((j + (sj > 0 ? 1 : 0)) * CELL - a[2]) / dz : 1e9;
  for (let n = 0; n < 1000; n++) {
    const end = Math.min(1, ti, tj);
    if (f(i * 4096 + j, i, j, pi, pj, t, end)) return;
    if ((i === i1 && j === j1) || end >= 1) return;
    pi = i;
    pj = j;
    t = end;
    if (ti < tj) {
      i += si;
      ti += di;
    } else {
      j += sj;
      tj += dj;
    }
  }
};
const over = (b, i, j) => i >= Math.floor((b.c[0] - b.e[0]) / CELL) && i <= Math.floor((b.c[0] + b.e[0]) / CELL) && j >= Math.floor((b.c[2] - b.e[2]) / CELL) && j <= Math.floor((b.c[2] + b.e[2]) / CELL);
// a 에서 to 로 가는 길에 걸린 상자 모두. f(상자, 들어간 몫, 나온 몫). 여러 칸에 걸친 것도 한 번만 부른다. 참을 돌려주면 그친다
export const along = (G, a, to, f) => {
  const dx = to[0] - a[0],
    dy = to[1] - a[1],
    dz = to[2] - a[2];
  cells(a, to, (c, i, j, pi, pj) => {
    const L = G.get(c);
    if (L)
      for (const b of L) {
        /* 앞 칸에서 벌써 봤다 */ if (pi !== null && over(b, pi, pj)) continue;
        const s = cross(b.f, a[0], a[1], a[2], dx, dy, dz);
        if (s && f(b, s[0], s[1])) return true;
      }
    return false;
  });
};
// 올이나 조각의 굵기가 mesh(m)이고 fill 만큼 찬 것을 thick(m) 지나고 남는 빛의 몫. 조각 하나만큼 갈 때마다 찬 만큼 막힌다(비어 · 람베르트)
export const sheer = (fill, thick, mesh) => (fill >= 1 ? 0 : pow(1 - fill, thick / mesh));
// u 쪽에서 본 상자의 넓이(㎡)
export const looks = (b, u) => 4 * (Math.abs(u[0] * b.u[0] + u[1] * b.u[1] + u[2] * b.u[2]) * b.h[1] * b.h[2] + Math.abs(u[0] * b.v[0] + u[1] * b.v[1] + u[2] * b.v[2]) * b.h[0] * b.h[2] + Math.abs(u[0] * b.w[0] + u[1] * b.w[1] + u[2] * b.w[2]) * b.h[0] * b.h[1]);
// 눈앞에 바싹 댄 것도 이만큼 떨어진 것으로 친다(m). 잠정
const NOSE = 0.2;
// 이 상자에서 나오는 몫. hit 가 지난다고 한 것에만 묻는다
const leaves = (f, ox, oy, oz, dx, dy, dz) => {
  const x = ox - f[0],
    y = oy - f[1],
    z = oz - f[2];
  let t1 = 1;
  for (let i = 0; i < 3; i++) {
    const k = 6 + i * 3,
      r = dx * f[k] + dy * f[k + 1] + dz * f[k + 2];
    if (r < 1e-9 && r > -1e-9) continue;
    const p = x * f[k] + y * f[k + 1] + z * f[k + 2],
      n = ((r > 0 ? f[15 + i] : -f[15 + i]) - p) / r;
    if (n < t1) t1 = n;
  }
  return t1;
};
// a 에서 p 를 볼 때 이 칸들의 것이 남기는 몫들(하나마다 하나). 다 가리면 null. 많이 불리므로 풀어 쓴다
// 눈에 작게 보이는 것은 뒤의 것을 그만큼만 가린다: 가리는 넓이 ÷ 보려는 것의 넓이. 넓이는 둘 다 1m 앞에 옮겨 놓은 것(sky)으로 친다
// till 여기까지의 것만(몫) · thru(상자, 지나는 길이) 그것이 보내는 몫 · skip(상자) 없는 것으로 치나 · inside 참이면 p 를 담고 있는 것도 가리지 않는다. 눈을 담고 있는 것은 가리지 않는다
const NONE = Object.freeze([]);
export const veils = (G, a, p, { sky, till = 1, thru, skip, inside }) => {
  const x = a[0],
    y = a[1],
    z = a[2],
    dx = p[0] - x,
    dy = p[1] - y,
    dz = p[2] - z,
    n = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (!(n > 1e-9)) return NONE;
  let L = NONE,
    u = null,
    i = Math.floor(x / CELL),
    j = Math.floor(z / CELL),
    pi = i,
    pj = j;
  const i1 = Math.floor(p[0] / CELL),
    j1 = Math.floor(p[2] / CELL),
    si = dx > 0 ? 1 : -1,
    sj = dz > 0 ? 1 : -1,
    di = dx ? Math.abs(CELL / dx) : 1e9,
    dj = dz ? Math.abs(CELL / dz) : 1e9;
  let ti = dx ? ((i + (si > 0 ? 1 : 0)) * CELL - x) / dx : 1e9,
    tj = dz ? ((j + (sj > 0 ? 1 : 0)) * CELL - z) / dz : 1e9;
  for (let c = 0; c < 1000; c++) {
    const B = G.get(i * 4096 + j);
    if (B)
      for (let q = 0; q < B.length; q++) {
        const b = B[q],
          s = hit(b.f, x, y, z, dx, dy, dz);
        if (s < 1e-6 || s >= till || /* 앞 칸에서 벌써 봤다 */ (c > 0 && over(b, pi, pj)) || (skip && skip(b))) continue;
        const e = leaves(b.f, x, y, z, dx, dy, dz);
        if (e <= s || (inside && e === 1)) continue;
        u ??= [dx / n, dy / n, dz / n];
        const r = Math.max(NOSE, s * n),
          v = 1 - Math.min(1, looks(b, u) / (r * r * sky)) * (1 - thru(b, (e - s) * n));
        if (v <= 1e-9) return null;
        if (v < 1) L === NONE ? (L = [v]) : L.push(v);
      }
    if ((i === i1 && j === j1) || Math.min(ti, tj) >= till) break;
    pi = i;
    pj = j;
    if (ti < tj) {
      i += si;
      ti += di;
    } else {
      j += sj;
      tj += dj;
    }
  }
  return L;
};
// 남기는 몫들을 곱한다. 만난 차례가 끝자리에 새지 않게 작은 것부터
export const left = (L) => (!L ? 0 : L.length < 2 ? (L[0] ?? 1) : [...L].sort((x, y) => x - y).reduce((s, v) => s * v, 1));
// a 에서 p 로 갈 때 이 상자들의 겉에 처음 닿는 몫. 그 앞의 것만 이것을 가린다
export const upto = (L, a, p) => {
  let till = 0.999;
  for (const b of L) {
    const t = hit(b.f, a[0], a[1], a[2], p[0] - a[0], p[1] - a[1], p[2] - a[2]);
    /* 겉에 닿기 조금 앞까지. 끝자리가 달라도 저를 저로 가리지 않는다 */ if (t > 1e-6 && t - 1e-5 < till) till = t - 1e-5;
  }
  return till;
};
// 선분이 이 상자를 스치나
export const crosses = (b, a, p) => hit(b.f, a[0], a[1], a[2], p[0] - a[0], p[1] - a[1], p[2] - a[2]) <= 1;
// 눈에서 그 점까지 트였나. L 은 보려는 그것의 상자들: 그것의 겉에 닿기 앞의 것만 가린다
export const clear = (G, a, p, L, skip) => !between(G, a, p, skip, L ? upto(L, a, p) : 0.999, 1);
// 이 상자들이 눈에서 그 점까지를 막나. 그릇의 벽은 크든 작든 제 속을 가린다
export const walled = (L, a, p) =>
  L.some((b) => {
    const t = hit(b.f, a[0], a[1], a[2], p[0] - a[0], p[1] - a[1], p[2] - a[2]);
    return t > 1e-6 && t < 0.999;
  });
// 앞에 있는 몸들이 그 점을 가린다고 여기나. L [{ p, pose, tall 본 키, r 쥔 것까지의 반 너비 }]. 마음이 쓴다
export const hides = (L, eye, p) => {
  const x = p[0] - eye[0],
    y = p[1] - eye[1],
    z = p[2] - eye[2],
    n = x * x + z * z;
  if (n < 0.01) return false;
  for (const q of L) {
    const a = q.p[0] - eye[0],
      b = q.p[2] - eye[2],
      s = (a * x + b * z) / n;
    if (s <= 0.05 || s >= 0.97) continue;
    const [w, top] = bulk(q.pose, q.tall),
      r = Math.max(w, q.r ?? 0),
      u = a - x * s,
      v = b - z * s,
      h = eye[1] + y * s - q.p[1];
    if (u * u + v * v < r * r && h < top && h > -0.05) return true;
  }
  return false;
};
// 이만한 것이 이 거리에서 이 밝기에 보이나. b 눈이 한낮의 얼마만큼 가르나 0 ~ 1(light 의 eyes). 덜 가를수록 커 보여야 한다
export const NEED = 0.02;
export const catches = (d, size, b) => size * b > NEED * Math.max(0.2, d);
// 바닥을 세는 칸(m)과 바닥이 보이는 가장 먼 데(m) · 땅에서 이만큼 오를 때마다 딴 층이다(m). 다락의 것은 그 밑의 방만큼 어둡지 않다
const FLOOR = 2,
  STOREY = 2;
export const FAR = 26;
// 밝기와 「보였나」를 세는 칸. 칸의 이름은 몇째 칸인지와 몇째 층인지다. 보는 법칙과 마음이 함께 쓴다. y(x, z) 땅의 높이
export const floorCells = (half, y) => {
  const N = Math.ceil((2 * half) / FLOOR),
    NN = N * N,
    at = (x, z) => {
      const i = Math.floor((x + half) / FLOOR),
        j = Math.floor((z + half) / FLOOR);
      return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
    },
    mid = (c) => [(((c % NN) % N) + 0.5) * FLOOR - half, (Math.floor((c % NN) / N) + 0.5) * FLOOR - half],
    level = (c, h) => Math.max(0, Math.min(7, Math.floor((h - (y(...mid(c)) ?? h)) / STOREY)));
  return {
    N,
    NN,
    C: FLOOR,
    at,
    mid,
    level,
    // 이 점이 드는 칸
    spot: (p) => {
      const c = at(p[0], p[2]);
      return c < 0 ? -1 : c + NN * level(c, p[1]);
    },
    // 같은 층의 곁의 칸들. 저도 든다
    beside: (c) => {
      const i = (c % NN) % N,
        j = Math.floor((c % NN) / N),
        L = [];
      for (let b = Math.max(0, j - 1); b <= Math.min(N - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(N - 1, i + 1); a++) L.push(c - (c % NN) + b * N + a);
      return L;
    },
  };
};
// 물건 하나에서 눈이 가는 점들: 가장 큰 상자의 가운데와, 크기에 따라 가장 긴 쪽의 양 끝, 그다음 긴 쪽의 양 끝. 하나라도 보이면 보인 것이다
// 작은 것은 가운데가 가리면 끝도 가린다. 같은 상자 묶음에는 한 번만 센다
const ENDS = [0.3, 2.5]; /* 이보다 길면 한 쪽의 끝까지 · 두 쪽의 끝까지 본다(m). 잠정 */
const PTS = new WeakMap() /* 얼린 상자 목록마다 한 번 센 점. 세계의 값이 아니다 */;
export const points = (L) => {
  let v = PTS.get(L);
  if (!v) PTS.set(L, (v = spots(L)));
  return v;
};
const spots = (L) => {
  let big = L[0];
  for (const b of L) if (b.h[0] * b.h[1] * b.h[2] > big.h[0] * big.h[1] * big.h[2]) big = b;
  const P = [big.c],
    ax = [
      [big.u, big.h[0]],
      [big.v, big.h[1]],
      [big.w, big.h[2]],
    ].sort((a, b) => b[1] - a[1]);
  ENDS.forEach((most, i) => {
    const [u, h] = ax[i];
    if (2 * ax[0][1] > most) for (const s of [0.85, -0.85]) P.push([big.c[0] + u[0] * h * s, big.c[1] + u[1] * h * s, big.c[2] + u[2] * h * s]);
  });
  return P;
};
// 고개를 안 돌리고 두 눈에 드는 데. 앞에서 옆으로 100도씩(모두 200도), 위로 60도, 아래로 75도(Walker 외, Clinical Methods 3판 116장 · StatPearls NBK585112. 아래는 앞의 것이 75, 뒤의 것이 80이다)
// 벌어진 각의 반의 사인의 제곱으로 견준다: 각을 되셈하지 않는다. 사이의 쪽은 네 끝을 잇는 타원이다. 눈알은 이 안에서 1초에 몇 번이고 옮겨 가므로 가장자리라고 흐리게 치지 않는다
const SIDE = 0.5868,
  UP = 0.25,
  DOWN = 0.3706;
// q 몸이 향한 쪽, pose 자세 → f(p) 그 점이 드나. 누운 몸은 낯이 위를 보고 정수리가 몸의 앞(z)이다. m 이만큼 안쪽까지만(1이면 끝까지)
export const gaze = (eye, q, pose, m = 1) => {
  const z = spin(q, [0, 0, 1]),
    y = spin(q, [0, 1, 0]),
    [f, u] = pose === 'lie' ? [y, z] : [z, y];
  return (p) => {
    const d = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]],
      n = d[0] * d[0] + d[1] * d[1] + d[2] * d[2],
      a = d[0] * f[0] + d[1] * f[1] + d[2] * f[2],
      b = d[0] * u[0] + d[1] * u[1] + d[2] * u[2],
      /* 옆으로 벗어난 만큼의 제곱 */ c = Math.max(0, n - a * a - b * b),
      r = b * b + c;
    if (r < 1e-12) return a >= 0;
    return ((1 - a / Math.sqrt(n)) / 2) * (c / SIDE + (b * b) / (b > 0 ? UP : DOWN)) <= m * r;
  };
};
