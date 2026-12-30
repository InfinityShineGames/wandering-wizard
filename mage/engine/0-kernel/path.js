// 길 찾기. 눈금 지도 하나에서 찾는다. 누구의 땅인지, 참인지 믿음인지 모른다
// map { N 한 줄의 칸, C 한 칸의 길이(m), way 걷기 힘든 만큼(10이 보통), wall 0 디딜 면 하나 · 1 디딜 데가 없다 · 2 둘 이상, h 가장 낮은 디딜 면의 높이(m), more 칸 → 둘 이상일 때의 높이들,
//   tilt(칸, 높이) 그 면의 기울기 [x 로 1m 에 오르는 높이, z 로]나 null(안 기울었다) · grip 발과 그 면의 문질림. 기울기를 적은 지도에서는 발이 못 나아가는 쪽으로 길을 내지 않는다 }
// 다리 위와 밑처럼 한 칸에 디딜 면이 여럿일 수 있다. 자리는 「칸과 높이」이고, 한 걸음에 오르내릴 수 있는 면으로만 간다
import { walks } from './rub.js';
import { stepOf } from './body.js';
// 여느 어른(1.7m)이 한 걸음에 오르내리는 높이(m). 지도는 이 눈금으로 만들고, 거기를 걷는 이는 저마다 제 다리로 잰다(step)
export const STEP = stepOf(1.7);
// 키가 tall 인 이가 걷는 지도. 칸은 같고 한 걸음의 높이만 다르다. 지도가 바뀌면 다시 부른다
export const strideMap = (m, tall) => ({ ...m, step: stepOf(tall), group: null, out: null, base: { m, L: NONE } });
const stepIn = (m) => m.step ?? STEP;
// 한 분에 한 칸도 못 가는 빠르기(m/s)면 못 가는 것이다. 걷는 법칙이 서는 데와 길을 찾는 마음이 안 가는 데가 이것 하나다
export const stalls = (m, v) => v * 60 < m.C;
// 그 칸의 그 면을 딛고 dx dz 쪽으로 발이 나아가나
const goes = (m, c, y, dx, dz) => ((up) => !up || !stalls(m, walks(m.grip, up, dx, dz)))(m.tilt?.(c, y));
const NB = [
    [1, 0, 10],
    [-1, 0, 10],
    [0, 1, 10],
    [0, -1, 10],
    [1, 1, 14],
    [1, -1, 14],
    [-1, 1, 14],
    [-1, -1, 14],
  ],
  NONE = [];
export const cellOf = (m, x, z) => {
  const o = (m.N * m.C) / 2,
    i = Math.floor((x + o) / m.C),
    j = Math.floor((z + o) / m.C);
  return i < 0 || j < 0 || i >= m.N || j >= m.N ? -1 : j * m.N + i;
};
export const midOf = (m, c) => {
  const o = (m.N * m.C) / 2;
  return [((c % m.N) + 0.5) * m.C - o, (Math.floor(c / m.N) + 0.5) * m.C - o];
};
// 그 칸에서 디딜 수 있는 높이들
export const floorsOf = (m, c) => (m.wall[c] === 0 ? [m.h[c]] : m.wall[c] === 2 ? several(m, c) : NONE); /* 땅 밖의 칸에는 디딜 데가 없다 */
// 면이 여럿인 칸의 높이들. 고친 지도는 고친 칸만 갖고 나머지는 앞 지도에서 읽는다
const several = (m, c) => {
  for (let o = m; o; o = o.base?.m) if (o.more.has(c)) return o.more.get(c);
};
// 그 칸의 디딜 높이들을 적는다
export const setFloors = (m, c, F) => {
  m.wall[c] = F.length === 1 ? 0 : F.length ? 2 : 1;
  m.h[c] = F.length ? F[0] : -1e3;
  if (F.length > 1) m.more.set(c, F);
  else m.more.delete(c);
  m.group = m.out = null;
};
// 몇 칸만 다른 지도. L [[칸, 높이들], …]. 앞 지도는 그대로다
export const mapWith = (m, L) => {
  const o = { ...m, wall: new Uint8Array(m.wall), h: new Float64Array(m.h), more: new Map() };
  for (const [c, F] of L) setFloors(o, c, F);
  /* 어느 지도의 어느 칸을 고친 것인가. 무리를 처음부터 다시 세지 않으려고 */ o.base = { m, L: [...L].map(([c]) => c) };
  o.group = o.out = null;
  return o;
};
// 높이 y 에서 한 걸음에 디딜 수 있는 면. 여럿이면 가장 가까운 것. 없으면 null
export const stepOn = (m, c, y) => {
  let b = null;
  for (const h of floorsOf(m, c)) if (Math.abs(h - y) <= stepIn(m) && (b === null || Math.abs(h - y) < Math.abs(b - y))) b = h;
  return b;
};
// 그 칸에서 y 에 가장 가까운 면
const level = (m, c, y) => {
  let b = null;
  for (const h of floorsOf(m, c)) if (b === null || Math.abs(h - y) < Math.abs(b - y)) b = h;
  return b;
};
// 고친 지도들이 처음 갈라져 나온 지도. 찾을 때 쓰는 빈 칸들은 여기 하나만 둔다
const origin = (m) => {
  let o = m;
  while (o.base) o = o.base.m;
  return o;
};
// 이 금이 들어가는 칸을 차례로 하나도 빠짐없이 들른다. visit(칸, 금의 몇째 몫에서 들어가나) 가 false 를 돌려주면 거기서 그친다. 땅 밖이면 칸은 -1
// 걷는 법칙과 길을 찾는 마음이 이것 하나를 함께 쓴다. 띄엄띄엄 짚으면 모서리를 스치는 칸을 한쪽만 놓쳐서, 갈 수 있다고 믿은 길이 첫 걸음에 막힌다
export function line(m, a, b, visit) {
  const { N, C } = m,
    o = (N * C) / 2,
    x = (a[0] + o) / C,
    z = (a[2] + o) / C,
    dx = (b[0] - a[0]) / C,
    dz = (b[2] - a[2]) / C,
    si = dx > 0 ? 1 : -1,
    sj = dz > 0 ? 1 : -1,
    di = dx ? Math.abs(1 / dx) : Infinity,
    dj = dz ? Math.abs(1 / dz) : Infinity,
    /* 꼭짓점을 이만큼 가까이 지나면 비스듬히 곧장 넘어간 것이다 */ near = 1e-6 * Math.min(di, dj);
  let i = Math.floor(x),
    j = Math.floor(z),
    ti = dx ? (si > 0 ? i + 1 - x : x - i) * di : Infinity,
    tj = dz ? (sj > 0 ? j + 1 - z : z - j) * dj : Infinity;
  while (Math.min(ti, tj) < 1) {
    const s = Math.min(ti, tj),
      both = Math.abs(ti - tj) <= near;
    if (both || ti < tj) {
      i += si;
      ti += di;
    }
    if (both || tj <= s) {
      j += sj;
      tj += dj;
    }
    if (visit(i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i, s) === false) return false;
  }
  /* 끝점이 칸의 경계에 딱 놓이면 그 점은 다음 칸의 것이다 */ const c = cellOf(m, b[0], b[2]);
  return c === (i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i) || visit(c, 1) !== false;
}
// 이 길에서 아직 안 지난 점들. p 가 가장 가까이 붙은 토막의 끝부터다. 되돌아오는 길이면 먼저 지나는 토막이다
export const ahead = (P, p) => {
  let n = 0,
    best = Infinity,
    at = 0;
  for (let i = 1; i < P.length; i++) {
    const x = P[i][0] - P[i - 1][0],
      z = P[i][2] - P[i - 1][2],
      s = Math.max(0, Math.min(1, ((p[0] - P[i - 1][0]) * x + (p[2] - P[i - 1][2]) * z) / (x * x + z * z || 1))),
      a = P[i - 1][0] + x * s - p[0],
      b = P[i - 1][2] + z * s - p[2],
      d = Math.sqrt(a * a + b * b);
    if (d < best - 0.01) {
      best = d;
      n = i;
      at = s;
    }
  }
  /* 첫 점에도 아직 못 갔다: 가장 가까운 데가 첫 토막의 머리인데 거기서 떨어져 있다. 토막에 붙은 거리로는 못 가린다(머리까지가 곧 그 거리다) */ return P.slice(n === 1 && at === 0 && best > 0.01 ? 0 : n);
};
// 두 점 사이가 곧게 트였나. 트였으면 닿았을 때의 높이, 아니면 null. 제 자리를 어림으로 아는 만큼(1cm) 양옆으로도 트여야 한다
const SURE = 0.01;
export function straight(m, a, b) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    n = Math.sqrt(dx * dx + dz * dz),
    u = n < 1e-9 ? [0, 0] : [(-dz / n) * SURE, (dx / n) * SURE];
  let end = null;
  for (const k of n < 1e-9 ? [0] : [1, -1]) {
    const p = [a[0] + u[0] * k, 0, a[2] + u[1] * k],
      c = cellOf(m, p[0], p[2]);
    let y = c < 0 ? null : level(m, c, a[1]),
      on = c;
    if (y === null) return null;
    if (!line(m, p, [b[0] + u[0] * k, 0, b[2] + u[1] * k], (q) => (y = q < 0 || !goes(m, on, y, dx, dz) ? null : stepOn(m, (on = q), y)) !== null)) return null;
    if (end !== null && Math.abs(end - y) > stepIn(m)) return null;
    end = k === 1 || end === null ? y : end;
  }
  return end;
}
// 이만큼 넘게 위나 아래에 있는 면은 거기 있는 것이 아니다(m). 침대 곁의 바닥과 지붕을 가른다. 잠정
const APART = 0.7;
// 가장 가까운 디딜 칸과 그 높이. most 칸 안에서. 물 가운데서 뭍을 찾을 때는 땅 끝까지다
export const nearest = (m, p) => near(m, p, m.N);
function near(m, p, most = 28) {
  const c = cellOf(m, p[0], p[2]),
    h = c < 0 ? null : level(m, c, p[1]);
  if (h !== null && Math.abs(h - p[1]) <= APART) return [c, h];
  const o = (m.N * m.C) / 2,
    i0 = Math.floor((p[0] + o) / m.C),
    j0 = Math.floor((p[2] + o) / m.C);
  for (let r = 1; r < most; r++) {
    let b = null,
      bd = 1e9;
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r || i0 + i < 0 || i0 + i >= m.N || j0 + j < 0 || j0 + j >= m.N) continue;
        const q = (j0 + j) * m.N + i0 + i,
          y = level(m, q, p[1]);
        if (y === null || Math.abs(y - p[1]) > APART) continue;
        const [x, z] = midOf(m, q),
          d = (x - p[0]) * (x - p[0]) + (z - p[2]) * (z - p[2]);
        if (d < bd) {
          bd = d;
          b = [q, y];
        }
      }
    if (b) return b;
  }
  return null;
}
// 걸어서 오갈 수도 있는 칸끼리의 무리. 다른 무리면 길이 없다. 같은 무리라도 길이 없을 수는 있다. 지도 하나에 한 번, 처음 물을 때 센다
// 몇 칸만 다른 지도는 앞 지도의 무리에서 센다: 새로 트인 칸이 잇는 무리들을 합친다. 막힌 칸이 가르는 것은 세지 않는다(같은 무리로 남는다)
// 여느 걸음보다 긴 다리는 앞 지도의 무리로 모자라므로 처음부터 센다. 짧은 다리에는 넉넉한 무리다
const groups = (m) => m.group ?? (m.group = m.base && stepIn(m) <= STEP ? patch(m) : flood(m));
const heights = floorsOf;
const linked = (m, a, y, q, v, dx, dz) => {
  if (Math.abs(v - y) > stepIn(m)) return false;
  if (!dx || !dz) return true;
  /* 모서리를 돌 때는 두 옆이 다 디딜 데여야 한다. 어느 쪽에서 보든 되면 이어진 것으로 친다 */ const s = a + dx,
    u = a + dz * m.N;
  return (stepOn(m, s, y) !== null && stepOn(m, u, y) !== null) || (stepOn(m, s, v) !== null && stepOn(m, u, v) !== null);
};
const flood = (m) => {
  const { N, wall, h } = m,
    NN = N * N,
    id = new Int32Array(NN),
    up = new Map() /* 면이 여럿인 칸은 면마다 */,
    of = (n) => (n < NN && wall[n] !== 2 ? id[n] : (up.get(n) ?? 0)),
    S = [];
  const set = (n, g) => {
    if (n < NN && wall[n] !== 2) id[n] = g;
    else up.set(n, g);
    S.push(n);
  };
  let last = 0;
  for (let c = 0; c < NN; c++) {
    if (wall[c] === 1) continue;
    for (let l = 0; l < (wall[c] === 2 ? several(m, c).length : 1); l++) {
      if (of(c + NN * l)) continue;
      const g = ++last;
      set(c + NN * l, g);
      while (S.length) {
        const n = S.pop(),
          a = n % NN,
          y = wall[a] === 0 ? h[a] : several(m, a)[Math.floor(n / NN)],
          x = a % N,
          z = Math.floor(a / N);
        for (const [dx, dz] of NB) {
          if (x + dx < 0 || z + dz < 0 || x + dx >= N || z + dz >= N) continue;
          const q = a + dz * N + dx;
          if (wall[q] === 1) continue;
          const F = wall[q] === 0 ? null : several(m, q);
          for (let i = 0; i < (F ? F.length : 1); i++) if (!of(q + NN * i) && linked(m, a, y, q, F ? F[i] : h[q], dx, dz)) set(q + NN * i, g);
        }
      }
    }
  }
  return { of };
};
const patch = (m) => {
  const { m: b, L } = m.base,
    G = groups(b),
    { N } = m,
    NN = N * N,
    own = new Map() /* 고친 칸의 면 → 무리 */,
    root = new Map(),
    diff = new Set(L),
    top = (g) => {
      while (root.has(g)) g = root.get(g);
      return g;
    };
  let fresh = -1;
  for (const c of diff) {
    const was = heights(b, c);
    heights(m, c).forEach((y, l) => {
      const i = was.findIndex((v) => Math.abs(v - y) < 1e-6);
      own.set(c + NN * l, i < 0 ? fresh-- : G.of(c + NN * i));
    });
  }
  const at = (n) => (diff.has(n % NN) ? own.get(n) : G.of(n));
  for (const c of diff) {
    const x = c % N,
      z = Math.floor(c / N);
    heights(m, c).forEach((y, l) => {
      for (const [dx, dz] of NB) {
        if (x + dx < 0 || z + dz < 0 || x + dx >= N || z + dz >= N) continue;
        const q = c + dz * N + dx;
        heights(m, q).forEach((v, i) => {
          const u = top(at(c + NN * l)),
            w = top(at(q + NN * i));
          if (u !== w && linked(m, c, y, q, v, dx, dz)) root.set(Math.min(u, w), Math.max(u, w));
        });
      }
    });
  }
  return { of: (n) => top(at(n)) };
};
// 이 칸의 이 높이에서 걸어 다닐 수 있는 넓이(m²). enough 를 넘으면 그만 센다
// 무리의 크기로 답하지 않는다: 새로 막힌 것이 무리를 갈라도 무리는 그대로 남아 있어서, 막다른 틈도 넓은 데로 보인다
export const roomOf = (m, c, y, enough) => {
  const { N, C, wall, h: tall } = m,
    NN = N * N,
    l = floorsOf(m, c).indexOf(y);
  if (l < 0) return 0;
  const most = Math.ceil(enough / (C * C)),
    S = new Set([c + NN * l]),
    Q = [c + NN * l];
  for (let i = 0; i < Q.length && Q.length < most; i++) {
    const a = Q[i] % NN,
      h = wall[a] === 0 ? tall[a] : floorsOf(m, a)[Math.floor(Q[i] / NN)],
      x = a % N,
      z = Math.floor(a / N);
    for (const [dx, dz] of NB) {
      if (x + dx < 0 || z + dz < 0 || x + dx >= N || z + dz >= N) continue;
      const q = a + dz * N + dx;
      if (wall[q] === 1) continue;
      const F = wall[q] === 0 ? null : floorsOf(m, q);
      for (let k = 0; k < (F ? F.length : 1); k++) {
        const n = q + NN * k;
        if (S.has(n) || !linked(m, a, h, q, F ? F[k] : tall[q], dx, dz)) continue;
        S.add(n);
        Q.push(n);
      }
    }
  }
  return Math.min(Q.length, most) * C * C;
};
// 그렇게 기운 데에서 못 나아가는 쪽들(NB 의 몇째인지를 한 자리씩). 기운 데마다 한 번만 센다
const STEEP = new WeakMap();
const steep = (m, up) => {
  let o = STEEP.get(up);
  if (!o || o.grip !== m.grip || o.C !== m.C) {
    o = { grip: m.grip, C: m.C, no: 0 };
    NB.forEach(([dx, dz], k) => stalls(m, walks(m.grip, up, dx, dz)) && (o.no |= 1 << k));
    STEEP.set(up, o);
  }
  return o.no;
};
const [NX, NZ, NW] = [0, 1, 2].map((i) => NB.map((q) => q[i]));
// 지날 점들 [x, y, z]. 막혀서 못 가면 null. 닿을 데가 막힌 칸이면 그 곁까지
// close 손이 닿는 거리(m): 그 안의 칸이면 어디서든 멈춘다. may(x, y, z): 거기 서면 되나(벽 너머가 아닌가)
// most 이보다 먼 길은 찾지 않는다(m)
export function route(m, a, b, close = 0, may, most = 1e6) {
  if (!close) {
    const y = straight(m, a, b);
    if (y !== null && Math.abs(y - b[1]) <= stepIn(m)) return [[b[0], y, b[2]]];
  }
  const A = near(m, a),
    B0 = close ? [cellOf(m, b[0], b[2]), b[1]] : near(m, b);
  if (!A || !B0 || B0[0] < 0) return null;
  const { N } = m,
    /* 걷는 이의 한 걸음 */ STEP = stepIn(m),
    /* 자리의 이름: 칸, 그리고 그 칸의 몇째 면 */ NN = N * N,
    of = (c, h) => c + NN * Math.max(0, floorsOf(m, c).indexOf(h)),
    high = (n) => floorsOf(m, n % NN)[Math.floor(n / NN)],
    s = of(...A),
    G = groups(m),
    mine = G.of(s),
    /* 닿으면 되는 자리들. 걸어서 못 갈 무리는 처음부터 뺀다 */ ends = new Set();
  if (!close) {
    if (G.of(of(...B0)) !== mine) return null;
    ends.add(of(...B0));
  } else {
    const o = (N * m.C) / 2,
      r = Math.ceil(close / m.C);
    for (let j = Math.max(0, Math.floor((b[2] + o) / m.C) - r); j <= Math.min(N - 1, Math.floor((b[2] + o) / m.C) + r); j++)
      for (let i = Math.max(0, Math.floor((b[0] + o) / m.C) - r); i <= Math.min(N - 1, Math.floor((b[0] + o) / m.C) + r); i++) {
        const c = j * N + i,
          [x, z] = midOf(m, c);
        if ((x - b[0]) * (x - b[0]) + (z - b[2]) * (z - b[2]) > close * close) continue;
        floorsOf(m, c).forEach((h, l) => {
          if (G.of(c + NN * l) === mine && (!may || may(x, h, z))) ends.add(c + NN * l);
        });
      }
    if (!ends.size) return null;
    /* 거기서 갈 수 있는 데를 벌써 다 가 봤으면 그 안에 있나만 본다. 내려갈 수는 있어도 올라갈 수 없는 데가 있어 무리만으로는 모른다 */ if (m.out?.s === s && ![...ends].some((n) => m.out.at.has(n))) return null;
  }
  const
    /* 거의 모든 칸은 면이 하나라 배열로 두고, 둘째 면부터만 따로 적는다. 배열은 찾을 때마다 새로 만들지 않고 몇 번째 찾기에서 적었는지로 가린다 */ tmp = (origin(m).tmp ??= { G: new Int32Array(NN), F: new Int32Array(NN), S: new Uint32Array(NN), n: 0 }),
    turn = ++tmp.n,
    { G: G0, F: F0, S: S0 } = tmp,
    G1 = new Map(),
    F1 = new Map(),
    cost = (n) => (n < NN ? (S0[n] === turn ? G0[n] : 1e9) : (G1.get(n) ?? 1e9)),
    from = (n) => (n < NN ? F0[n] : F1.get(n)),
    note = (n, g, p) => {
      if (n < NN) {
        S0[n] = turn;
        G0[n] = g;
        F0[n] = p;
      } else {
        G1.set(n, g);
        F1.set(n, p);
      }
    },
    { wall, h: tall, way } = m,
    /* 면이 하나인 칸의 높이. 막혔으면 NaN, 여럿이면 undefined */ one = (c) => (wall[c] === 0 ? tall[c] : wall[c] === 1 ? NaN : undefined),
    can = (c, y) => {
      const k = wall[c];
      return k === 0 ? Math.abs(tall[c] - y) <= STEP : k === 1 ? false : stepOn(m, c, y) !== null;
    },
    /* 가장 걷기 쉬운 칸의 값. 이보다 싸게 갈 수는 없다 */ least = (origin(m).least ??= way.reduce((a, b) => Math.min(a, b), 10) / 10),
    bx = B0[0] % N,
    bz = Math.floor(B0[0] / N),
    /* 닿는 거리만큼은 덜 가도 되므로 그만큼 뺀다 */ less = Math.ceil(close / m.C),
    est = (c) => {
      const x = Math.max(0, Math.abs((c % N) - bx) - less),
        z = Math.max(0, Math.abs(Math.floor(c / N) - bz) - less),
        k = Math.min(x, z);
      return Math.floor((14 * k + 10 * (Math.max(x, z) - k)) * least);
    },
    Q = [[s, 0]],
    e0 = est(A[0]);
  note(s, 0, -1);
  let goal = -1;
  /* 칸 하나를 가는 데 10. 모서리로 가면 14 */ const stop = (most / m.C) * 14;
  for (let d = 0; d < Q.length && goal < 0 && d <= stop; d++) {
    const L = Q[d];
    if (!L) continue;
    for (let i = 0; i < L.length; i += 2) {
      const n = L[i],
        g = L[i + 1];
      if (cost(n) !== g) continue;
      if (ends.has(n)) {
        goal = n;
        break;
      }
      const c = n % NN,
        y0 = n < NN ? one(c) : undefined,
        y = y0 === undefined ? high(n) : y0,
        x = c % N,
        z = Math.floor(c / N),
        up = m.tilt?.(c, y);
      const no = up ? steep(m, up) : 0;
      for (let k = 0; k < NB.length; k++) {
        const dx = NX[k],
          dz = NZ[k];
        if (x + dx < 0 || z + dz < 0 || x + dx >= N || z + dz >= N) continue;
        const q = c + dz * N + dx,
          kind = wall[q];
        if (kind === 1) continue;
        const h = tall[q];
        if (kind === 0 && !(Math.abs(h - y) <= STEP)) continue;
        if (no & (1 << k)) continue;
        if (dx && dz && (!can(c + dx, y) || !can(c + dz * N, y))) continue;
        const t = g + Math.floor((NW[k] * way[q]) / 10);
        if (kind === 0) {
          if (S0[q] === turn && G0[q] <= t) continue;
          S0[q] = turn;
          G0[q] = t;
          F0[q] = n;
          const at = Math.max(d, t + est(q) - e0),
            L = Q[at];
          if (L) L.push(q, t);
          else Q[at] = [q, t];
          continue;
        }
        const F = floorsOf(m, q);
        for (let l = 0; l < F.length; l++) {
          const o = q + NN * l;
          if (Math.abs(F[l] - y) > STEP || cost(o) <= t) continue;
          note(o, t, n);
          (Q[Math.max(d, t + est(q) - e0)] ??= []).push(o, t);
        }
      }
    }
    Q[d] = undefined;
  }
  if (goal < 0) {
    /* 멀어서 그친 것이 아니면 갈 수 있는 데를 다 가 본 것이다 */ if (most >= 1e6) {
      const at = new Set(G1.keys());
      for (let n = 0; n < NN; n++) if (S0[n] === turn) at.add(n);
      m.out = { s, at };
    }
    return null;
  }
  const P = [];
  for (let n = goal; n >= 0; n = from(n)) {
    const [x, z] = midOf(m, n % NN);
    P.push([x, high(n), z]);
  }
  P.reverse();
  const last = !close && cellOf(m, b[0], b[2]) === B0[0] ? [b[0], B0[1], b[2]] : null;
  /* 굽은 데만 남긴다 */ const R = [];
  let p = a;
  for (let i = 0; i < P.length; i++) {
    const n = P[i + 1] ?? last;
    if (n) {
      const y = straight(m, p, n);
      if (y !== null && Math.abs(y - n[1]) < 1e-6) continue;
    }
    R.push(P[i]);
    p = P[i];
  }
  if (last) R.push(last);
  return R;
}
export const lengthOf = (a, P) => {
  let d = 0,
    p = a;
  for (const q of P) {
    d += Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2]));
    p = q;
  }
  return d;
};
