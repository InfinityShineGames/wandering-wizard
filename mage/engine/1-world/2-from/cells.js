// 막힌 데의 공기를 담는 칸들. 땅의 칸마다 위아래로 덮인 데의 공기를 거침없이 섞이는 무리로 묶는다. 문은 두 칸의 사이다: 두 쪽보다 훨씬 좁아지는 데에서 무리가 갈린다
// 어디가 방인지는 모른다: 덮은 만큼 가두고 트인 만큼 샌다. 덮은 것의 크기와 높이는 묻지 않는다. 처마 밑도 칸이고, 다 트여 거의 바깥 공기일 뿐이다
const /* 이보다 덜 막는 것은 없는 것과 같다(몫): 나무의 잎과 가지는 0.008 을 막는다 */ FAINT = 0.01,
  AT = [1 / 6, 3 / 6, 5 / 6] /* 바닥에서 지붕까지를 셋으로 갈라 본다 */,
  SIDE = [-0.125, 0.125] /* 이웃한 칸의 너비를 둘로 갈라 본다(m). 이 칸의 가운데에서 나간다: 벽 너머에서 나가면 안 된다 */,
  LEAST = 0.3 /* 이만큼 트였으면 이어진 것이다 */,
  HALF = 0.5 /* 이만큼도 안 트였으면 벽이다 */,
  DOOR = 0.6 /* 좁아진 데의 반 너비가 작은 쪽 방의 이만큼이 안 되면 문이다. 앞의 것들과 함께 잠정 */,
  WIDE = 9 /* 하늘로 트인 데가 거기로 난 문의 이만큼(배)보다 넓으면 그냥 바깥이다: 거기까지 온 것이 열에 하나가 안 된다 */,
  FINE = 8 /* 다 덮이지 않은 칸은 한 쪽을 이만큼으로 갈라 본다 */,
  /* 더운 김이 오르며 퍼진 넓이 ÷ 오른 높이의 제곱. 반 너비가 높이의 0.12 배(Heskestad 의 불기둥) */ SPREAD = 0.045;
export const make = ({ ground, between, bodies, pass }) => {
  const { N, C } = ground,
    NN = N * N,
    CC = C * C,
    /* 땅의 칸 → 덮인 공기들, 위에서부터 [{ lo 바닥, hi 지붕(땅에서 잰 m), f 덮인 몫, a 그 칸 가운데 이 공기의 몫, at 보는 데, o 지붕 }]. 이름은 칸 + NN × 위에서 몇째 */ COL = new Map(),
    OVER = new Map() /* 땅의 칸 → 거기 걸친 상자들 */,
    RAW = new Map() /* 땅의 칸 → 덮인 공기들. 덮개의 끝까지 다 */,
    HAS = new Map() /* 번호 → 그 상자들과 걸친 칸들 */,
    RAYS = new Map() /* 이름 → { 이웃한 땅의 칸: [막은 것이나 닿은 공기의 이름이나 -1(하늘)] } */,
    OPEN = new Map() /* 하늘 밑의 이웃한 두 칸 → { 높이: 트였나 } */;
  let now = null,
    ID = new Map() /* 이름 → L 의 몇째 */,
    YARD = new Map() /* 하늘 밑의 땅의 칸 → { v, w }. 둘러막혀 하늘로만 트인 데 */,
    LOOKED = new Set() /* 하늘 밑인지 보며 지난 땅의 칸 */,
    L = [],
    rev = 0;
  const STILL = { only: 'still' },
    stuff = (o) => o.b && !bodies.of(o.k) /* 몸은 서 있어도 곧 지나간다 */ && (o.shut = 1 - pass(o.k, o.fill, o.thick)) >= FAINT,
    beside = (c) => [c % N < N - 1 ? c + 1 : -1, c % N ? c - 1 : -1, c + N < NN ? c + N : -1, c - N].filter((d) => d >= 0),
    name = (c, d) => (c < d ? c * NN + d : d * NN + c),
    floorY = (c) => ground.y(...ground.midOf(c)),
    node = (n) => COL.get(n % NN)[Math.floor(n / NN)],
    tall = (n) => ((q) => q.hi - q.lo)(node(n)),
    /* 그 땅의 칸에서 땅에서 h 만큼 높은 데의 공기. 하늘 밑이면 -1. 물건 속은 바로 그 위의 공기로 친다 */ spot = (c, h) => {
      const S = COL.get(c) ?? [];
      for (let j = S.length - 1; j >= 0; j--) if (h < S[j].hi) return c + NN * j;
      return -1;
    };
  // 그 점을 곧게 지나는 줄이 상자에 들어가고 나오는 높이. 안 지나면 null
  const pierce = (b, x, z) => {
    const p = [x - b.c[0], -b.c[1], z - b.c[2]];
    let lo = -Infinity,
      hi = Infinity;
    for (const [i, a] of [b.u, b.v, b.w].entries()) {
      const s = a[0] * p[0] + a[1] * p[1] + a[2] * p[2];
      if (Math.abs(a[1]) < 1e-9) {
        if (Math.abs(s) > b.h[i]) return null;
        continue;
      }
      const m = (-s - b.h[i]) / a[1],
        n = (-s + b.h[i]) / a[1];
      lo = Math.max(lo, Math.min(m, n));
      hi = Math.min(hi, Math.max(m, n));
    }
    return hi > lo ? [lo, hi] : null;
  };
  // 한 점 위의 덮인 공기들 [{ lo, hi, o }] 과 덮인 몫. B 그 칸에 걸친 상자들
  const above = (B, x, z) => {
    const y = ground.y(x, z),
      S = [],
      H = [];
    let top = 0,
      /* 지금까지 가장 높은 면의 것. 맨땅이면 null */ on = null,
      through = 1;
    for (const b of B) {
      const q = pierce(b, x, z);
      if (q && q[1] > y) H.push({ k: b.k, i: b.i, b, fill: b.fill, in: Math.max(0, q[0] - y), out: q[1] - y, thick: q[1] - q[0] });
    }
    for (const o of H.sort((a, b) => a.in - b.in || a.out - b.out || a.k - b.k || a.i - b.i)) {
      if (!stuff(o)) continue;
      /* 겹겹이 덮은 것 사이의 얇은 틈은 이 칸의 크기로는 못 본다 */ if (o.in - top > (S.length ? C / 2 : 1e-3)) {
        S.push({ lo: top, hi: o.in, o, on });
      }
      if (S.length) through *= 1 - o.shut;
      if (o.out > top) [top, on] = [o.out, o];
    }
    return { S, f: 1 - through, lid: S.length ? S.at(-1).o : null, top, x, z };
  };
  // 그 상자가 거기 덮인 공기의 가운데 높이에 서 있나
  const stands = (b, p) => ((q, y) => b.c[1] - b.e[1] < y + q.hi && b.c[1] + b.e[1] > y + q.lo + 1e-3)(p.S.at(-1), ground.y(p.x, p.z));
  // 높이 y 에서 p 와 q 의 사이를 그 상자가 막나
  const cuts = (b, p, q, y) => {
    if (1 - pass(b.k, b.fill, 0) < FAINT) return false;
    let lo = 0,
      hi = 1;
    for (const [i, a] of [b.u, b.v, b.w].entries()) {
      const s = a[0] * (p.x - b.c[0]) + a[1] * (y - b.c[1]) + a[2] * (p.z - b.c[2]),
        r = a[0] * (q.x - p.x) + a[2] * (q.z - p.z);
      if (Math.abs(r) < 1e-9) {
        if (Math.abs(s) > b.h[i]) return false;
        continue;
      }
      const [m, n] = [(-s - b.h[i]) / r, (-s + b.h[i]) / r];
      lo = Math.max(lo, Math.min(m, n));
      hi = Math.min(hi, Math.max(m, n));
    }
    return hi > lo;
  };
  const cover = (c) => {
    const B = [...(OVER.get(c) ?? [])];
    if (!B.length) return [];
    const [x, z] = ground.midOf(c),
      q = 0.499 * C,
      P = [[0, 0], [-q, -q], [q, q], [-q, q], [q, -q]].map(([a, b]) => above(B, x + a, z + b));
    /* 네 귀가 한 널 밑이고 선 것이 없으면 다 덮였다. 아니면 촘촘히 보아 덮인 만큼을 센다: 널 하나로 덮든 맞닿은 여럿으로 덮든 같고, 틈은 틈만큼 센다 */ const lid = P[0].lid?.b,
      one = lid && P.every((p) => p.lid?.b === lid) && !B.some((b) => b !== lid && stands(b, P[0])),
      M = one ? P : Array.from({ length: FINE * FINE }, (_, i) => above(B, x + C * (((i % FINE) + 0.5) / FINE - 0.5), z + C * ((Math.floor(i / FINE) + 0.5) / FINE - 0.5))),
      /* 이 칸의 공기를 보는 데: 가운데, 거기가 기둥 속이면 거기서 가장 가까운 트인 데 */ far = (p) => (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z),
      best = P[0].S.length ? P[0] : M.filter((p) => p.S.length).sort((a, b) => far(a) - far(b) || a.x - b.x || a.z - b.z)[0];
    if (!best) return [];
    /* 지붕까지 벽으로 찬 데와 벽 너머는 이 공기의 데가 아니다 */ const { lo, hi } = best.S.at(-1),
      y = floorY(c) + lo,
      IN = one ? M : M.filter((p) => (p.S.length || p.top < hi - 1e-3) && AT.some((s) => !B.some((b) => cuts(b, best, p, y + (hi - lo) * s)))),
      f = IN.reduce((s, p) => s + (p.S.length ? p.f : 0), 0) / IN.length;
    if (!(f >= FAINT)) return [];
    return best.S.reverse().map((q, j) => ({ ...q, f: j ? 1 : f, a: IN.length / M.length, at: [best.x, best.z] }));
  };
  // 덮개의 끝은 반 넘게 덮인 칸까지로 친다. 홀로 덮인 칸은 조금 덮였어도 그만큼 덮인 칸이다
  const edged = (c) => {
    const S = RAW.get(c);
    if (!S || S[0].f >= HALF) return S;
    const F = beside(c).map((d) => RAW.get(d)?.[0].f ?? 0);
    return F.some((f) => !f) && F.some((f) => f >= HALF) ? S.slice(1) : S;
  };
  // n 에서 이웃한 땅의 칸 d 로 가는 여섯 길
  const rays = (n, d) => {
    let Q = RAYS.get(n);
    if (!Q) RAYS.set(n, (Q = {}));
    if (Q[d]) return Q[d];
    const c = n % NN,
      q = node(n),
      [x, z] = q.at,
      [a, b] = COL.get(d)?.[0].at ?? ground.midOf(d),
      y0 = Math.max(floorY(c) + q.lo, floorY(d)),
      H = Math.max(0, floorY(c) + q.hi - y0),
      w = d % N === c % N /* 앞뒤로 이웃하면 옆은 x 다 */;
    return (Q[d] = SIDE.flatMap((s) =>
      AT.map((h) => {
        const y = y0 + H * h,
          o = between([x, y, z], [a + (w ? s : 0), y, b + (w ? 0 : s)], STILL).filter(stuff);
        return { o: o.length ? o.reduce((m, v) => (v.kg > m.kg ? v : m)) : null, to: spot(d, y - floorY(d)) };
      }),
    ));
  };
  const EACH = SIDE.length * AT.length;
  // 두 공기 사이가 트인 몫. 낮은 쪽이 더 촘촘히 보므로 낮은 쪽에서 본다
  const share = (n, m) => {
    const [a, b] = tall(n) < tall(m) || (tall(n) === tall(m) && n < m) ? [n, m] : [m, n];
    return rays(a, b % NN).filter((r) => !r.o && r.to === b).length / EACH;
  };
  const sides = (n) => beside(n % NN).map((d) => ({ d, R: rays(n, d), M: (COL.get(d) ?? []).map((_, j) => d + NN * j) }));
  // 하늘 밑의 두 칸이 h 높이까지 트였나
  const bare = (c, d, h) => {
    const key = name(c, d),
      at = h.toFixed(1);
    let Q = OPEN.get(key);
    if (!Q) OPEN.set(key, (Q = {}));
    if (Q[at] !== undefined) return Q[at];
    const [x, z] = ground.midOf(c),
      [a, b] = ground.midOf(d),
      y = Math.max(floorY(c), floorY(d));
    return (Q[at] = AT.some((s) => !between([x, y + s * at, z], [a, y + s * at, b], STILL).some(stuff)));
  };
  // 달라졌나를 볼 글: 그 칸의 공기들과 거기 걸친 길들
  const word = (o) => (o ? `${o.k} ${o.fill} ${o.b.h}` : ''),
    told = (c) => [c, ...beside(c)].flatMap((e) => (COL.get(e) ?? []).flatMap((q, j) => [`${q.lo} ${q.hi} ${q.f} ${q.a} ${q.at} ${word(q.o)}`, ...(e === c ? beside(c) : [c]).map((d) => rays(e + NN * j, d).map((r) => (r.o ? word(r.o) : r.to)).join())])).join('|'),
    walks = (c) => beside(c).map((d) => JSON.stringify(OPEN.get(name(c, d)) ?? {})).join();
  // 바뀐 상자가 걸친 칸들만 다시 본다. 본 것이 그대로면 무리도 그대로다
  const fresh = () => {
    const at = between.changed();
    if (now === at) return;
    const S = now === null ? null : between.since(now);
    now = at;
    const D = new Set();
    if (!S) for (const M of [COL, RAYS, OPEN, OVER, HAS, RAW]) M.clear();
    const cols = (b, f) => {
      const [i0, i1, j0, j1] = [b.c[0] - b.e[0], b.c[0] + b.e[0], b.c[2] - b.e[2], b.c[2] + b.e[2]].map((v) => Math.floor((v + ground.half) / C));
      for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) f(j * N + i);
    };
    for (const k of new Set((S ?? between.boxes()).map((b) => b.k))) {
      for (const b of HAS.get(k) ?? []) cols(b, (c) => (D.add(c), OVER.get(c).delete(b)));
      const L = bodies.of(k) ? [] : between.boxes(k);
      HAS.set(k, L);
      for (const b of L) cols(b, (c) => (D.add(c), (OVER.get(c) ?? OVER.set(c, new Set()).get(c)).add(b)));
    }
    if (S && !D.size) return;
    /* 덮인 몫이 달라졌으면 이웃의 끝도 달라질 수 있다 */ for (const c of [...D]) {
      const q = cover(c),
        f = RAW.get(c)?.[0].f;
      q.length ? RAW.set(c, q) : RAW.delete(c);
      if (f !== q[0]?.f) for (const d of beside(c)) D.add(d);
    }
    const E = [...D].sort((a, b) => a - b),
      was = S && E.map((c) => told(c)),
      open = S && E.filter((c) => LOOKED.has(c)).map((c) => [c, walks(c)]);
    for (const c of E) {
      for (const [j] of (COL.get(c) ?? []).entries()) RAYS.delete(c + NN * j);
      for (const d of beside(c)) for (const [j] of (COL.get(d) ?? []).entries()) if (RAYS.has(d + NN * j)) delete RAYS.get(d + NN * j)[c];
      const q = edged(c) ?? [];
      q.length ? COL.set(c, q) : COL.delete(c);
    }
    const old = S && open.map(([c]) => beside(c).map((d) => [d, OPEN.get(name(c, d))]));
    if (S) for (const c of E) for (const d of beside(c)) OPEN.delete(name(c, d));
    if (S && E.every((c, i) => told(c) === was[i])) {
      /* 하늘 밑의 길은 앞에 본 높이로 도로 본다 */ open.forEach(([c], i) => old[i].forEach(([d, Q]) => Object.keys(Q ?? {}).forEach((h) => bare(c, d, +h))));
      if (open.every(([c, w]) => walks(c) === w)) return;
    }
    split();
  };
  const split = () => {
    rev++;
    ID = new Map();
    YARD = new Map();
    LOOKED = new Set();
    const F = [...COL].flatMap(([c, S]) => S.map((_, j) => c + NN * j)).sort((a, b) => a - b),
      SIDES = new Map(F.map((n) => [n, sides(n)])),
      LINKS = new Map(F.map((n) => [n, SIDES.get(n).flatMap(({ M }) => M.map((m) => [m, share(n, m)]).filter((x) => x[1]))])),
      /* 칸마다 가장 가까운 막힌 데까지(m) */ D = new Map(F.map((n) => [n, Infinity])),
      Q = [];
    const near = (n, [x, z]) => {
      const m = ground.midOf(n % NN),
        d = Math.sqrt((m[0] - x) * (m[0] - x) + (m[1] - z) * (m[1] - z));
      if (d >= D.get(n) - 1e-9) return;
      D.set(n, d);
      Q.push([n, [x, z]]);
    };
    for (const n of F) {
      const m = ground.midOf(n % NN);
      for (const { d, R, M } of SIDES.get(n)) if (Math.max(R.filter((r) => !r.o).length / EACH, ...M.map((x) => LINKS.get(n).find((l) => l[0] === x)?.[1] ?? 0)) < HALF) near(n, ((o) => [(m[0] + o[0]) / 2, (m[1] + o[1]) / 2])(ground.midOf(d)));
    }
    while (Q.length) {
      const [n, p] = Q.pop();
      for (const [m] of LINKS.get(n)) near(m, p);
    }
    /* 넓은 데부터 채워 간다. 두 무리가 만나는 데가 작은 쪽보다 훨씬 좁으면 거기가 문이고, 아니면 한 무리다 */ const G = [...F].sort((a, b) => D.get(b) - D.get(a) || a - b),
      UP = [],
      FAR = [],
      root = (i) => {
        while (UP[i] !== i) i = UP[i];
        return i;
      };
    for (const n of G) {
      const N4 = LINKS.get(n).filter(([m, s]) => ID.has(m) && s >= LEAST).map((x) => x[0]).sort((a, b) => D.get(b) - D.get(a) || a - b);
      if (!N4.length) {
        ID.set(n, UP.push(UP.length) - 1);
        FAR.push(D.get(n));
        continue;
      }
      ID.set(n, root(ID.get(N4[0])));
      for (const m of N4) {
        const [a, b] = [root(ID.get(n)), root(ID.get(m))];
        if (a === b || D.get(n) < DOOR * Math.min(FAR[a], FAR[b])) continue;
        const [big, small] = FAR[a] >= FAR[b] ? [a, b] : [b, a];
        UP[small] = big;
      }
    }
    const V = new Map();
    for (const n of F) {
      const r = root(ID.get(n));
      if (!V.has(r)) V.set(r, { k: n, C: [] });
      V.get(r).C.push(n);
      ID.set(n, V.get(r));
    }
    /* 딴 공기 밑에 든 칸 하나짜리(궤 속)는 이 크기로는 못 본다. 그 위의 공기로 친다 */ const over = (n) => (n >= NN ? ID.get(n - NN) : null);
    for (const [r, v] of [...V]) {
      const u = v.C.length === 1 && over(v.C[0]);
      if (!u || u === v) continue;
      ID.set(v.C[0], u);
      V.delete(r);
    }
    L = [...V.values()];
    for (const v of L) {
      Object.assign(v, { V: 0, floor: 0, gap: 0, side: 0, lid: 0, earth: 0, D: new Map(), mouths: [], W: new Map(), F: [], up: null });
      /* 그 위에 있는 칸. 거기서 난 열은 끝내 그리로 간다 */ const O = new Map();
      for (const n of v.C) if (over(n) && over(n) !== v) O.set(over(n), (O.get(over(n)) ?? 0) + 1);
      v.top = Math.max(...v.C.map((n) => node(n).hi + floorY(n % NN)));
      v.up = [...O].sort((a, b) => b[1] - a[1] || a[0].k - b[0].k)[0]?.[0] ?? null;
    }
    for (const v of L) if (v.up && !(v.up.top > v.top)) v.up = null;
    const put = (v, o, A, u) => {
      const th = 2 * Math.min(...o.b.h),
        up = u && u === v.up ? 1 : 0,
        key = o.k + ' ' + th + ' ' + o.fill + ' ' + up,
        w = v.W.get(key);
      if (w) w.A += A;
      else v.W.set(key, { k: o.k, th, fill: o.fill, A, up });
    };
    /* 바닥에 깔린 것: 공기는 맨땅이 아니라 그것에 닿는다 */ const lay = (v, o, A) => {
      const th = 2 * Math.min(...o.b.h),
        w = v.F.find((x) => x.k === o.k && x.th === th);
      if (w) w.A += A;
      else v.F.push({ k: o.k, th, A });
    };
    for (const v of L) {
      let sx = 0,
        sz = 0,
        low = Infinity;
      const SEEN = new Set(),
        outs = [] /* 하늘 밑으로 트인 데 [땅의 칸, 넓이, 바닥, 높이, 쪽] */;
      for (const n of v.C) {
        const c = n % NN,
          q = node(n),
          h = q.hi - q.lo,
          [x, z] = ground.midOf(c);
        sx += x;
        sz += z;
        low = Math.min(low, floorY(c) + q.lo);
        const S = CC * q.a;
        v.V += S * h;
        v.floor += SEEN.has(c) ? 0 : S;
        SEEN.add(c);
        if (n === c + NN * (COL.get(c).length - 1)) q.on ? lay(v, q.on, S) : (v.earth += S);
        if (over(n) !== v) {
          put(v, q.o, S * q.f, over(n));
          v.lid += S * q.f;
          v.gap += S * (1 - q.f);
        }
        for (const { d, R, M } of SIDES.get(n)) {
          for (const r of R) {
            const u = r.to < 0 ? null : ID.get(r.to);
            if (u === v) continue;
            const A = (C * h) / EACH;
            v.side += A;
            if (r.o) put(v, r.o, A, u);
            else if (!u) outs.push([d, A, q.lo, h, [(d % N) - (c % N), Math.floor(d / N) - Math.floor(c / N)]]);
          }
          for (const m of M) {
            const u = ID.get(m),
              s = u !== v && (LINKS.get(n).find((l) => l[0] === m)?.[1] ?? 0);
            if (s) v.D.set(u, (v.D.get(u) ?? 0) + C * Math.min(h, tall(m)) * s);
          }
        }
      }
      v.H = v.V / v.floor;
      v.p = [sx / v.C.length, low, sz / v.C.length];
      v.R = Math.sqrt(v.floor / 3.1416);
      /* 하늘 밑의 데마다: 거기로 난 문과 거기의 하늘을 차례로 지난다. 지붕의 구멍 밑은 구멍만큼만 새고, 들판으로는 문만큼 샌다 */ const all = outs.reduce((s, o) => s + o[1], 0),
        AREA = new Map();
      let wide = 0;
      for (const [d, A] of outs) AREA.set(d, (AREA.get(d) ?? 0) + A);
      const gone = new Set();
      for (const d0 of [...AREA.keys()].sort((a, b) => a - b)) {
        if (gone.has(d0)) continue;
        const B = [d0],
          had = new Set(B);
        for (let i = 0; i < B.length && had.size * CC <= WIDE * all; i++) {
          LOOKED.add(B[i]);
          for (const e of beside(B[i])) if (!had.has(e) && !COL.has(e) && bare(B[i], e, v.H)) had.add(e), B.push(e);
        }
        /* 땅의 끝 너머도 바깥이다 */ const field = had.size * CC > WIDE * all || B.some((c) => beside(c).length < 4),
          Ap = B.reduce((s, c) => s + (AREA.get(c) ?? 0), 0),
          w = field ? 0 : Ap / (Ap + had.size * CC);
        for (const c of B) {
          gone.add(c);
          if (w && !(YARD.get(c)?.w >= w)) YARD.set(c, { v, w });
        }
        wide += Ap * (1 - w);
      }
      v.gap += wide;
      /* 옆으로 트인 몫 */ const open = v.side ? Math.min(1, wide / v.side) : 0;
      /* 거기서 난 더운 것이 지붕에 걸리는 몫: 벽이 없으면 지붕보다 넓게 퍼진 만큼은 옆으로 빠져 오른다 */ v.holds = 1 - open * (1 - Math.min(1, v.lid / (SPREAD * v.H * v.H)));
      v.open = open;
      v.mouths = outs;
      v.L = [...v.W.values()];
      delete v.W;
    }
    for (const v of L) {
      v.D = [...v.D].map(([u, A]) => [u.k, A]);
      v.up = v.up?.k ?? null;
    }
    BY.clear();
    RIM.clear();
    for (const v of L) for (const x of [...v.L, ...v.F]) RIM.add(x.k);
    for (const v of L) BY.set(v.k, v);
    MOUTH.clear();
    for (const v of L) for (const [d, , lo, H, dir] of v.mouths) if (!YARD.has(d) && !COL.has(d)) MOUTH.set(d, { v, lo, H, dir });
  };
  const MOUTH = new Map() /* 문 앞의 땅 칸 → 그 문 */,
    BY = new Map(),
    RIM = new Set() /* 칸을 둘러싼 것들 */;
  /* 그 점의 { c 땅의 칸, n 덮인 공기의 이름이나 -1 } */ const under = (p) => {
    const c = ground.cellOf(p[0], p[2]),
      h = p[1] - ground.y(p[0], p[2]);
    return c < 0 || h < -0.5 ? { c: -1, n: -1 } : { c, n: spot(c, Math.max(0, h)) };
  };
  const of = (p) => (fresh(), ID.get(under(p).n) ?? null);
  return {
    // 칸들 [{ k 이름(가장 작은 땅 칸의 번호), C 덮인 공기들의 이름, V 부피(㎥), floor 넓이(㎡), earth 그 가운데 맨땅, H 높이, gap 한데로 트인 넓이(㎡), holds 거기서 난 더운 것이 걸리는 몫, L 둘러싼 것 [{ k, th 두께, fill 찬 몫, A 넓이, up 그 너머가 위의 칸이면 1 }], F 바닥에 깔린 것 [{ k, th, A }], D 이웃한 칸으로 트인 넓이 [[이름, ㎡]], up 이것을 품은 칸의 이름, p 가운데, R 반지름 }]
    all: () => (fresh(), L),
    // 그 점이 든 칸. 한데면 null
    of,
    // 그 점에 고이는 칸 { v, w 그 칸의 공기인 몫 }. 지붕의 구멍 밑은 구멍이 작을수록 그 칸의 공기다. 한데면 null
    seat: (p) => {
      const v = of(p),
        { c, n } = under(p);
      return v ? { v, w: 1 } : (n < 0 && !COL.has(c) && p[1] - ground.y(p[0], p[2]) < (YARD.get(c)?.v.H ?? 0) && YARD.get(c)) || null;
    },
    // 그 점 바로 위가 정말 덮였나. 땅의 칸보다 작은 상자의 바깥 겉은 같은 칸에 들어도 상자 속이 아니다
    roofed: (p) => {
      const h = p[1] - ground.y(p[0], p[2]);
      return fresh(), above(OVER.get(ground.cellOf(p[0], p[2])) ?? [], p[0], p[2]).S.some((q) => h > q.lo - 0.01 && h < q.hi + 0.01);
    },
    // 이것이 어느 칸을 둘러싸거나 그 바닥에 깔렸나
    rims: (k) => (fresh(), RIM.has(k)),
    named: (k) => (fresh(), BY.get(k) ?? null),
    // 그 점이 한데로 난 문 앞이면 { v 그 칸, lo 문의 밑, H 문의 높이, dir 나가는 쪽 [x, z] }
    mouth: (p) => (fresh(), MOUTH.get(under(p).c) ?? null),
    // 덮인 공기 하나의 부피(㎥)
    size: (n) => (fresh(), COL.get(n % NN)?.[Math.floor(n / NN)] ? CC * node(n).a * tall(n) : 0),
    rev: () => (fresh(), rev),
  };
};
