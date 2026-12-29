// 막힌 데의 공기를 담는 칸들. 위가 덮인 땅의 칸을 공기가 거침없이 섞이는 무리로 묶는다. 문은 두 칸의 사이다: 두 쪽보다 훨씬 좁아지는 데에서 무리가 갈린다
// 어디가 방인지는 모른다: 지붕과 벽과 뚜껑이 놓인 데에서 나온다. 다 트인 처마 밑과 나무 밑은 한데다
const UP = 1.1 /* 이 높이부터 위에 덮인 것을 찾는다(m): 앉은 자리의 가구는 지붕이 아니다 */,
  HIGH = 10 /* 이보다 높은 지붕 밑은 한데다(m) */,
  LID = 0.5 /* 이만큼은 덮어야 지붕이다(㎡) */,
  WALL = 0.3 /* 가장 긴 쪽이 이보다 짧은 것은 공기가 돌아 지나간다(m). 쌓은 돌 하나쯤 */,
  AT = [1 / 6, 3 / 6, 5 / 6] /* 바닥에서 지붕까지를 셋으로 갈라 본다 */,
  SIDE = [-0.125, 0.125] /* 한 칸의 너비를 둘로 갈라 본다(m) */,
  LEAST = 0.3 /* 이만큼 트였으면 이어진 것이다 */,
  HALF = 0.5 /* 이만큼도 안 트였으면 벽이다 */,
  DOOR = 0.6 /* 좁아진 데의 반 너비가 작은 쪽 방의 이만큼이 안 되면 문이다 */,
  OPEN = 0.5 /* 둘레가 이만큼 넘게 트였으면 한데다. 앞의 것들과 함께 잠정 */;
export const make = ({ ground, between, bodies }) => {
  const { N, C } = ground,
    NN = N * N,
    TOP = new Float64Array(NN) /* 칸마다 바닥에서 지붕까지(m). 0 이면 한데 */,
    LID_OF = new Array(NN) /* 그 지붕 */,
    LINK = new Map() /* 이웃한 두 칸 → { open 트인 몫, L 막은 것 [상자, 두께] } */;
  let now = null,
    ID = new Int32Array(NN).fill(-1),
    L = [],
    rev = 0;
  const STILL = { only: 'still' },
    lid = (o) => o.b && !bodies.of(o.k) && 4 * o.b.e[0] * o.b.e[2] >= LID,
    big = (b) => 2 * Math.max(...b.h) >= WALL && !bodies.of(b.k) /* 몸은 서 있어도 곧 지나간다 */,
    wall = (o) => o.b && big(o.b),
    beside = (c) => [c % N < N - 1 ? c + 1 : -1, c % N ? c - 1 : -1, c + N < NN ? c + N : -1, c - N],
    name = (c, d) => (c < d ? c * NN + d : d * NN + c);
  const roof = (c) => {
    const [x, z] = ground.midOf(c),
      y = ground.y(x, z),
      o = between([x, y + UP, z], [x, y + HIGH, z], STILL).find(lid);
    TOP[c] = o ? UP + o.in : 0;
    LID_OF[c] = o;
  };
  // c 에서 이웃 d 로 가는 사이
  const link = (c, d) => {
    const key = name(c, d);
    let q = LINK.get(key);
    if (q) return q;
    const [x, z] = ground.midOf(c),
      [a, b] = ground.midOf(d),
      H = Math.min(TOP[c] || Infinity, TOP[d] || Infinity),
      y = Math.max(ground.y(x, z), ground.y(a, b)),
      n = [(b - z) / C, (x - a) / C];
    q = { open: 0, L: [], H };
    for (const s of SIDE)
      for (const h of AT) {
        const o = between([x + n[0] * s, y + H * h, z + n[1] * s], [a + n[0] * s, y + H * h, b + n[1] * s], STILL).filter(wall);
        if (o.length) q.L.push(o.reduce((m, v) => (v.kg > m.kg ? v : m)));
        else q.open += 1 / (SIDE.length * AT.length);
      }
    LINK.set(key, q);
    return q;
  };
  // 바뀐 상자가 걸친 칸들만 다시 본다
  const fresh = () => {
    const at = between.changed();
    if (now === at) return;
    const S = now === null ? null : between.since(now);
    now = at;
    if (S) {
      const D = new Set();
      for (const b of S) {
        if (!big(b)) continue;
        for (let i = Math.floor((b.c[0] - b.e[0] + ground.half) / C); i <= Math.floor((b.c[0] + b.e[0] + ground.half) / C); i++) for (let j = Math.floor((b.c[2] - b.e[2] + ground.half) / C); j <= Math.floor((b.c[2] + b.e[2] + ground.half) / C); j++) if (i >= 0 && j >= 0 && i < N && j < N) D.add(j * N + i);
      }
      if (!D.size) return;
      for (const c of D) {
        roof(c);
        for (const d of beside(c)) if (d >= 0) LINK.delete(name(c, d));
      }
    } else {
      LINK.clear();
      for (let c = 0; c < NN; c++) roof(c);
    }
    split();
  };
  const split = () => {
    rev++;
    ID = new Int32Array(NN).fill(-1);
    /* 칸마다 가장 가까운 막힌 데까지(m) */ const D = new Float64Array(NN).fill(Infinity),
      Q = [];
    const near = (c, [x, z]) => {
      const m = ground.midOf(c),
        d = Math.sqrt((m[0] - x) * (m[0] - x) + (m[1] - z) * (m[1] - z));
      if (d >= D[c] - 1e-9) return;
      D[c] = d;
      Q.push([c, [x, z]]);
    };
    const F = [];
    for (let c = 0; c < NN; c++) {
      if (!TOP[c]) continue;
      F.push(c);
      const m = ground.midOf(c);
      for (const d of beside(c)) if (d >= 0 && link(c, d).open < HALF) near(c, ((o) => [(m[0] + o[0]) / 2, (m[1] + o[1]) / 2])(ground.midOf(d)));
    }
    while (Q.length) {
      const [c, p] = Q.pop();
      for (const d of beside(c)) if (d >= 0 && TOP[d]) near(d, p);
    }
    /* 넓은 데부터 채워 간다. 두 무리가 만나는 데가 작은 쪽보다 훨씬 좁으면 거기가 문이고, 아니면 한 무리다 */ F.sort((a, b) => D[b] - D[a] || a - b);
    const UP = [],
      WIDE = [],
      root = (i) => {
        while (UP[i] !== i) i = UP[i];
        return i;
      };
    for (const c of F) {
      const N4 = beside(c).filter((d) => d >= 0 && ID[d] >= 0 && link(c, d).open >= LEAST).sort((a, b) => D[b] - D[a] || a - b);
      if (!N4.length) {
        ID[c] = UP.push(UP.length) - 1;
        WIDE.push(D[c]);
        continue;
      }
      ID[c] = root(ID[N4[0]]);
      for (const d of N4) {
        const [a, b] = [root(ID[c]), root(ID[d])];
        if (a === b || D[c] < DOOR * Math.min(WIDE[a], WIDE[b])) continue;
        const [big, small] = WIDE[a] >= WIDE[b] ? [a, b] : [b, a];
        UP[small] = big;
      }
    }
    const names = new Map();
    for (let c = 0; c < NN; c++) if (ID[c] >= 0) ID[c] = ((r) => names.get(r) ?? names.set(r, names.size).get(r))(root(ID[c]));
    const n = names.size;
    const V = Array.from({ length: n }, () => ({ C: [], V: 0, floor: 0, gap: 0, side: 0, W: new Map(), D: new Map(), mouths: [], sx: 0, sz: 0 }));
    const put = (v, o, A) => {
      const th = 2 * Math.min(...o.b.h),
        key = o.k + ' ' + th + ' ' + o.fill,
        w = v.W.get(key);
      if (w) w.A += A;
      else v.W.set(key, { k: o.k, th, fill: o.fill, A });
    };
    for (let c = 0; c < NN; c++) {
      if (ID[c] < 0) continue;
      const v = V[ID[c]],
        [x, z] = ground.midOf(c);
      v.C.push(c);
      v.floor += C * C;
      v.V += C * C * TOP[c];
      v.sx += x;
      v.sz += z;
      put(v, LID_OF[c], C * C);
      for (const d of beside(c)) {
        if (d >= 0 && ID[d] === ID[c]) continue;
        const q = d < 0 ? { open: 0, L: [], H: TOP[c] } : link(c, d),
          A = C * q.H;
        v.side += A;
        for (const o of q.L) put(v, o, A / (SIDE.length * AT.length));
        if (!q.open) continue;
        if (d >= 0 && ID[d] >= 0) v.D.set(ID[d], (v.D.get(ID[d]) ?? 0) + A * q.open);
        else {
          v.gap += A * q.open;
          v.mouths.push([d, q.H, [((d % N) - (c % N)), Math.floor(d / N) - Math.floor(c / N)]]);
        }
      }
    }
    /* 거의 다 트인 데는 한데다 */ const keep = V.map((v) => v.gap <= OPEN * v.side);
    for (let i = 0; i < n; i++) for (const [j, A] of V[i].D) if (!keep[j]) V[i].gap += A;
    const K = V.map((v) => v.C[0]);
    L = V.flatMap((v, i) =>
      keep[i]
        ? [{ k: K[i], C: v.C, V: v.V, floor: v.floor, H: v.V / v.floor, gap: v.gap, L: [...v.W.values()], D: [...v.D].filter(([j]) => keep[j]).map(([j, A]) => [K[j], A]), mouths: v.mouths, p: ((x, z) => [x, ground.y(x, z), z])(v.sx / v.C.length, v.sz / v.C.length), R: Math.sqrt(v.floor / 3.1416) }]
        : [],
    );
    const at = new Map(L.map((v, i) => [v.k, i]));
    for (let c = 0; c < NN; c++) if (ID[c] >= 0) ID[c] = at.get(K[ID[c]]) ?? -1;
    MOUTH.clear();
    for (const v of L) for (const [d, H, dir] of v.mouths) if (d >= 0) MOUTH.set(d, { v, H, dir });
  };
  const MOUTH = new Map() /* 문 앞의 땅 칸 → 그 문 */;
  const under = (p) => {
    const c = ground.cellOf(p[0], p[2]);
    return c < 0 || p[1] < ground.y(p[0], p[2]) - 0.5 ? -1 : c;
  };
  return {
    // 칸들 [{ k 이름(가장 작은 땅 칸의 번호), C 땅의 칸들, V 부피(㎥), floor 바닥(㎡), H 높이, gap 한데로 트인 넓이(㎡), L 둘러싼 것 [{ k, th 두께, fill 찬 몫, A 넓이 }], D 이웃한 칸으로 트인 넓이 [[이름, ㎡]], p 가운데, R 반지름 }]
    all: () => (fresh(), L),
    // 그 점이 든 칸. 한데면 null
    of: (p) => {
      fresh();
      const c = under(p),
        v = c < 0 || ID[c] < 0 ? null : L[ID[c]];
      return v && p[1] < ground.y(p[0], p[2]) + TOP[c] ? v : null;
    },
    named: (k) => (fresh(), L.find((v) => v.k === k) ?? null),
    // 그 점이 한데로 난 문 앞이면 { v 그 칸, H 문의 높이, dir 나가는 쪽 [x, z] }
    mouth: (p) => (fresh(), MOUTH.get(under(p)) ?? null),
    // 땅의 칸 하나의 부피(㎥)
    size: (c) => C * C * TOP[c],
    rev: () => (fresh(), rev),
  };
};
