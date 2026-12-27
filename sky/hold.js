// 무엇이 여기를 받치나. 지을 것의 모양을 정해 두지 않고, 있어야 할 겉(발이 디딜 데, 비를 막을 데)에서 거꾸로 땅까지 따져 내려간다
// 겉은 조각을 나란히 놓은 것이고, 조각은 제 길이보다 성기게 받칠 수 없다. 받치는 줄은 양 끝이 다시 무엇엔가 얹혀야 한다. 땅에 닿으면 끝난다
// 가진 조각과 믿는 바(어떤 이음이 버티나, 얼마나 깊이 박나, 얼마나 넓어야 하나)만 받는다. 그래서 사람마다 다른 모양이 나온다
const sqrt = Math.sqrt,
  abs = Math.abs,
  r3 = (v) => Math.round(v * 1000) / 1000,
  sq = (v) => v * v,
  HEAD = 1.9,
  REST = 0.28,
  LAP = 1.1,
  STOOP = 1.62;
// g: 땅의 높이 y(x,z), 서서 박을 수 있나 stand(x,z), 비었나 clear(x,z)
// 이미 놓인 것을 살리면 그만큼 일이 준다. 어긋난 것은 풀어야 하므로 는다
const n3 = (a, b) => abs(a[0] - b[0]) < 0.3 && abs(a[1] - b[1]) < 0.3 && abs(a[2] - b[2]) < 0.3;
const saves = (P, have) => {
  if (!have?.length) return 0;
  const took = new Set();
  let v = 0;
  for (const q of P) {
    const i = have.findIndex((o, j) => !took.has(j) && o.x === q.x && ((n3(o.a, q.a) && n3(o.b, q.b)) || (n3(o.a, q.b) && n3(o.b, q.a))));
    if (i >= 0) {
      took.add(i);
      v += q.post ? 34 : q.run ? 22 : 16;
    }
  }
  return v - (have.length - took.size) * 14;
};
export function plan(g, kit, how) {
  const P = [];
  let work = 0;
  const rods = kit.rods.filter((o) => o.n > 0).sort((a, b) => a.w - b.w),
    stick = rods.filter((o) => !o.heavy),
    used = {};
  const spare = (o, k = 1) => (used[o.x] ?? 0) + k <= o.n,
    add = (q, o, t) => {
      P.push({ x: o.x, r: o.r, a: q.a.map(r3), b: q.b.map(r3), rests: q.rests ?? [], from: q.from, ...(o.heavy ? { big: 1 } : {}), ...q.more });
      used[o.x] = (used[o.x] ?? 0) + 1;
      work += o.w * 0.6 + t;
      return P.length - 1;
    };
  // 여기 y 높이를 무엇이 받치나: 땅, 아니면 밑에서부터 세운 것
  const hold = (x, y, z) => {
    const y0 = g.y(x, z);
    if (y0 >= y - 0.08) return -1;
    for (const o of stick) {
      const L = y - y0 + how.deep;
      if (L > 2 * o.half || !spare(o)) continue;
      if (g.prop?.(x, z, y)) return -1;
      /* 서 있는 나무에 기댄다 */ if (!g.stand(x, z) || !g.clear(x, z)) return null;
      return add({ a: [x, y0 - how.deep, z], b: [x, y, z], from: [x, z], more: { post: 1, deep: how.deep } }, o, 8 + 60 * how.deep);
    }
    return null;
  };
  // 가로지르는 줄: 두 끝이 얹힌다. 기둥 머리에 얹으므로 기둥은 그 밑까지만 온다
  const line = (a, b, y, more, stout) => {
    const n = sqrt(sq(b[0] - a[0]) + sq(b[1] - a[1])),
      o = stick.find((q) => 2 * q.half >= n + 0.1 && spare(q)) ?? (stout ? rods.find((q) => 2 * q.half >= n + 0.1 && spare(q)) : null);
    /* 가는 것으로 모자라면 굵은 것 */ if (!o) return null;
    if (o.heavy) y += stick[0].r - o.r;
    const u = [(b[0] - a[0]) / n, (b[1] - a[1]) / n],
      e = (2 * o.half - n) / 2,
      i = hold(a[0], y - o.r, a[1]),
      j = i === null ? null : hold(b[0], y - o.r, b[1]);
    if (j === null || i === null) return null;
    if (i === -1 && j === -1) return -1;
    const k = Math.min(e, 0.5);
    return add(
      {
        a: [a[0] - u[0] * k, y, a[1] - u[1] * k],
        b: [b[0] + u[0] * (2 * o.half - n - k), y, b[1] + u[1] * (2 * o.half - n - k)],
        rests: [i, j],
        from: [a[0], a[1]],
        more: { bar: 1, ties: how.turns, ...more },
      },
      o,
      6 + 5 * how.turns,
    );
  };
  return {
    P,
    rods,
    stick,
    used,
    spare,
    add,
    hold,
    line,
    get work() {
      return work;
    },
    add2: (n) => (work += n),
  };
}
// 발이 디딜 겉: 마른 땅 A 에서 마른 땅 B 까지. 조각을 따라 놓고, 짧으면 사이에 받칠 줄을 넣는다. 이어 묶은 것을 믿는 사람은 줄 없이 묶기만 한다
export function foot(need, g, kit, how) {
  const { A, B } = need,
    D = sqrt(sq(B[0] - A[0]) + sq(B[1] - A[1])),
    u = [(B[0] - A[0]) / D, (B[1] - A[1]) / D],
    n = [-u[1], u[0]],
    at = (s, w = 0) => [A[0] + u[0] * s + n[0] * w, A[1] + u[1] * s + n[1] * w],
    out = [];
  for (const o of kit.rods)
    if (o.n > 0) {
      const L = 2 * o.half,
        lanes = Math.max(1, Math.ceil((how.wide - 0.01) / (2 * o.r))),
        off = (i) => (i - (lanes - 1) / 2) * 2 * o.r,
        top = need.y;
      const run = (T, s0, s1, i, y0, y1, rests, more, from, w = 0) => {
        const a = at(s0, off(i) + w),
          b = at(s1, off(i) + w);
        return T.add(
          { a: [a[0], y0, a[1]], b: [b[0], y1, b[1]], rests, from: from ?? at(Math.max(0.1, s0)), more: { run: 1, ...more } },
          o,
          o.heavy ? 40 : 10,
        );
      };
      // 하나로 닿는다
      if (L >= D + 2 * REST) {
        const T = plan(g, kit, how);
        if (o.n >= lanes) {
          const e = (L - D) / 2;
          for (let i = 0; i < lanes; i++) run(T, -e, D + e, i, top + o.r, top + o.r, [-1, -1], { ties: 0 });
          out.push({ parts: T.P, work: T.work - saves(T.P, how.have), how: '하나' });
        }
        continue;
      }
      // 둘을 겹쳐 묶는다
      if (how.lash && 2 * L - LAP >= D + 2 * REST && o.n >= 2 * lanes) {
        const T = plan(g, kit, how),
          e = (2 * L - LAP - D) / 2,
          w = lanes * o.r;
        for (let i = 0; i < lanes; i++) {
          const j = T.P.length;
          run(T, -e, L - e, i, top + o.r, top + o.r, [-1], { lash: j + 1, lap: LAP, ties: 0 }, null, -w);
          run(
            T,
            L - e - LAP,
            D + e,
            i,
            top + o.r,
            top + o.r,
            [-1],
            {
              lash: j,
              lap: LAP,
              ties: /* 들어 본 무게를 두고 손을 놓아도 벌어지지 않을 만큼 감는다. 밟았을 때까지는 모른다 */ Math.max(
                how.turns,
                Math.ceil((2 * o.w * 9.8 * D) / 8 / LAP / (how.grip * 0.75)),
              ),
            },
            at(0.1),
            w,
          );
        }
        T.add2(12 * lanes);
        out.push({ parts: T.P, work: T.work - saves(T.P, how.have), how: '묶음' });
      }
      // 사이에 받칠 줄을 하나나 둘 넣는다. 서서 박을 수 있는 데라야 한다
      let best = null;
      const reach = L - REST - 0.18;
      for (const m of [1, 2]) {
        if (best) break;
        const S = [];
        for (let s = 0.4; s < D - 0.3; s += 0.2) S.push(s);
        const tryIt = (cut) => {
          const seg = [0, ...cut, D];
          for (let i = 1; i < seg.length; i++) if (seg[i] - seg[i - 1] > (i === 1 || i === seg.length - 1 ? reach : L - 0.36)) return;
          if (o.n < lanes * (cut.length + 1)) return;
          const T = plan(g, kit, how),
            hw = Math.max(0.24, 2 * lanes * o.r + 0.1),
            J = [];
          for (const s of cut) {
            const a = at(s, -hw),
              b = at(s, hw),
              q = T.stick.find((p) => 2 * p.half >= 2 * hw + 0.1);
            if (!q) return;
            const j = T.line(a, b, top - q.r, {});
            if (j === null) return;
            J.push(j);
          }
          for (let i = 0; i < seg.length - 1; i++)
            for (let k = 0; k < lanes; k++) {
              const first = i === 0,
                last = i === seg.length - 2,
                len = seg[i + 1] - seg[i],
                ex = L - len,
                a0 = first ? seg[0] - Math.min(ex - 0.18, 0.9) : last ? seg[i] - Math.min(ex - REST, 0.9) : seg[i] - ex / 2;
              run(
                T,
                a0,
                a0 + L,
                k,
                top + o.r,
                top + o.r,
                [first ? -1 : J[i - 1], last ? -1 : J[i]],
                { ties: how.turns },
                at(Math.max(0.1, a0 + 0.3)),
                (i % 2 ? 1 : -1) * lanes * o.r,
              );
            }
          const w1 = T.work - saves(T.P, how.have);
          if (!best || w1 < best.work) best = { parts: T.P, work: w1, how: '받침' };
        };
        if (m === 1) for (const s of S) tryIt([s]);
        else for (const s of S) for (const t of S) if (t > s + 0.6) tryIt([s, t]);
      }
      if (best) out.push(best);
    }
  // 메운다: 쏟으면 쌓이는 것으로 바닥을 올린다. 서서 건널 만하면 되고, 발을 적시기 싫으면 물 위까지
  if (need.fill)
    for (const o of kit.loose)
      if (o.n > 0) {
        const v = need.fill(o);
        if (v)
          out.push({
            fill: { x: o.x, vol: v.vol, cells: v.cells, y: v.y, ...(v.low ? { low: 1 } : {}) },
            parts: [],
            work: (v.vol / o.vol) * (9 + o.far * 0.9) - saves([], how.have),
            how: '메움',
          });
      }
  return out.sort((a, b) => a.work - b.work); /* 이미 놓은 것은 덜 드는 일로 셈해 두었다. 하던 방식이라고 덤을 주지 않는다 */
}
// 흘러내리게 기울인 겉: 높은 줄과 낮은 줄 사이에 비스듬한 것을 걸고, 덮을 것이 짧으면 그만큼 촘촘히 가로 줄을 넣는다. w 받치는 폭, L 덮는 폭
function slope(T, at, { w, L, d, top, low, t, lie, stout }, m, how) {
  const over = 0.16,
    r = T.stick[0].r,
    c = sqrt(1 + t * t),
    y = (v) => top - t * (v + d / 2),
    h0 = T.line(at(-w / 2, -d / 2), at(w / 2, -d / 2), top, {}, stout);
  if (h0 === null) return null;
  const h1 = lie ? -1 : T.line(at(-w / 2, d / 2), at(w / 2, d / 2), low, {}, stout);
  if (h1 === null) return null;
  const full = (d + (lie ? over : 2 * over)) * c,
    nv = Math.max(1, Math.ceil((full - 0.05) / (2 * m.b - 0.1))),
    inner = Math.ceil(full / (2 * m.b - 0.12)) - 1,
    raft = [],
    seg = L <= 2 * T.stick[0].half ? 1 : 2;
  if (inner > 0 || lie)
    for (const e of seg === 1 ? [-1, 1] : [-1, 0, 1]) {
      const o = T.stick.find((q) => T.spare(q) && 2 * q.half >= d * c);
      if (!o) break;
      const uu = e * (L / 2 - 0.08),
        p0 = -d / 2 - over,
        p1 = lie ? d / 2 + 0.05 : d / 2 + over,
        a = at(uu, p0),
        b = at(uu, p1);
      raft.push(
        T.add(
          {
            a: [a[0], y(p0) + 2 * r, a[1]],
            b: [b[0], y(p1) + (lie ? r : 2 * r), b[1]],
            rests: [h0, h1],
            from: b,
            more: { slope: 1, ties: how.turns },
          },
          o,
          6 + 5 * how.turns,
        ),
      );
    }
  if ((inner > 0 || lie) && raft.length < seg + 1) return null;
  const mid = [];
  for (let i = 1; i <= inner; i++) {
    const v = -d / 2 - over + (i * full) / c / (inner + 1),
      row = [];
    for (let s = 0; s < seg; s++) {
      const l = L / seg,
        o = T.stick.find((q) => T.spare(q) && 2 * q.half >= l);
      if (!o) return null;
      const k = Math.min(o.half - l / 2, 0.4),
        u0 = -L / 2 + s * l - (seg === 2 && s ? 2 * o.half - l - 0.02 : k),
        vv = v + (seg === 2 ? (s ? r : -r) * 1.02 : 0),
        a2 = at(u0, vv),
        b2 = at(u0 + 2 * o.half, vv);
      row.push(
        T.add(
          {
            a: [a2[0], y(vv) + 4 * r, a2[1]],
            b: [b2[0], y(vv) + 4 * r, b2[1]],
            rests: raft.slice(s, s + 2),
            from: at((s - (seg - 1) / 2) * l, d / 2 + 0.3),
            more: { slope: 1, girt2: 1, ties: how.turns },
          },
          o,
          6 + 5 * how.turns,
        ),
      );
    }
    mid.push(row);
  }
  const nu = Math.ceil((L + 0.1) / (2 * m.a - 0.03));
  if (m.n < nu * nv) return null;
  const dir = (() => {
      const p = at(0, 0),
        q = at(0, 1);
      return [q[0] - p[0], q[1] - p[1]];
    })(),
    base = (inner > 0 ? 6 : raft.length ? 4 : 2) * r + m.th;
  for (let j = nv - 1; j >= 0; j--)
    for (let i = 0; i < nu; i++) {
      const s = nv === 1 ? full / 2 : m.b + (j * (full - 2 * m.b)) / (nv - 1),
        v = -d / 2 - over + s / c,
        uu = ((i + 0.5) / nu - 0.5) * (L + 0.1),
        p = at(uu, v),
        yy = y(v) + base + (nv - 1 - j) * m.th * 0.9,
        tb = m.b / c,
        M = mid.map((R) => R[seg === 2 && uu > 0 ? 1 : 0]);
      T.P.push({
        x: m.x,
        p: [r3(p[0]), r3(yy), r3(p[1])],
        a: [r3(p[0] - dir[0] * tb), r3(yy + t * tb), r3(p[1] - dir[1] * tb)],
        b: [r3(p[0] + dir[0] * tb), r3(yy - t * tb), r3(p[1] + dir[1] * tb)],
        rests: (j === 0 ? [h0, ...M.slice(0, 1)] : j === nv - 1 ? [...M.slice(-1), ...(h1 >= 0 ? [h1] : raft)] : M).filter((q) => q !== undefined),
        sheet: 1,
        ties: Math.max(1, how.turns - 1),
        from: at(uu, d / 2 + 0.3),
      });
      T.add2(9);
    }
  return { dir, y, h0, h1, raft };
}
// 비를 막을 겉: 네모 R 위에 물이 흘러내리게 기울여 덮는다. 낮은 끝은 땅이어도 된다(low 0)
export function cover(R, g, kit, how) {
  const m = kit.sheet;
  if (!m || m.n < 1) return [];
  const out = [];
  for (const along of [1, 0])
    for (const hi of [1, -1])
      for (const [du, dv, more] of [
        [0, 0, 0],
        [0, 0, 0.25],
        [0, 0.2, 0.25],
        [0, -0.2, 0.25],
        [0.25, 0, 0.25],
        [-0.25, 0, 0.25],
        [0, 0, 0.55],
        [0.3, 0.3, 0.5],
        [-0.3, 0.3, 0.5],
      ]) {
        const w = along ? R.x1 - R.x0 : R.z1 - R.z0,
          d = (along ? R.z1 - R.z0 : R.x1 - R.x0) + more,
          L = Math.max(R.low ? 0.9 : 1.6, w),
          cx = (R.x0 + R.x1) / 2,
          cz = (R.z0 + R.z1) / 2,
          at = (u, v) => (along ? [cx + u + du, cz + (v + dv) * hi] : [cx + (v + dv) * hi, cz + u + du]),
          lie = !!R.low,
          head = R.head ?? HEAD,
          tilt = lie ? Math.max(how.tilt, head / d) : how.tilt,
          yh = lie ? head : head + tilt * d,
          T = plan({ ...g, clear: (x, z) => g.clear(x, z) && (R.keep ?? []).every((p) => sq(p[0] - x) + sq(p[1] - z) > 0.2) }, kit, how);
        if (!T.stick[0]) continue;
        if (yh + how.deep > 2 * T.stick[0].half && !lie && head + how.deep > 2 * T.stick[0].half) continue; /* 기둥이 짧으면 덜 기울인다 */
        const top = Math.min(yh, 2 * T.stick[0].half - how.deep),
          low = lie ? 0 : Math.min(head, Math.max(STOOP, top - how.tilt * d)),
          t = (top - low) / d,
          S = slope(T, at, { w: L, L, d, top, low, t, lie }, m, how);
        /* 높은 쪽을 더 올릴 수 없으면 낮은 쪽을 낮춘다. 가장자리에서 고개를 숙일 만큼까지다 */ if (!S) continue;
        out.push({
          parts: T.P,
          work: T.work + (abs(du) + abs(dv)) * 4 + more * 6 - saves(T.P, how.have),
          tilt: r3(t),
          top: r3(top),
          dir: S.dir.map(r3),
          g: { cx: r3(at(0, 0)[0]), cz: r3(at(0, 0)[1]), C: [], R: L / 2 + 0.6, L, D: d },
        });
      }
  return out.sort((a, b) => a.work - b.work);
}
// 가장자리에서 나가는 것을 막을 줄: 그 길이에 닿는 것 가운데 가장 가벼운 것 하나를 대고 양 끝을 맨다. at(v, r) 는 가장자리의 점, half 는 가장자리 길이의 반
export function rim(need, kit) {
  const L = [...kit.rods, ...(kit.sheet ? [{ ...kit.sheet, half: kit.sheet.b, r: kit.sheet.th }] : [])]
    .filter((o) => o.n >= 1 && 2 * o.half >= 2 * need.half - 0.06)
    .sort((a, b) => a.w - b.w);
  return L.map((o) => ({
    parts: [
      { x: o.x, r: o.r, a: need.at(-need.half, o.r).map(r3), b: need.at(need.half, o.r).map(r3), rests: [], roll: 1, ties: 2, from: need.from },
    ],
    work: o.w + 12,
  }));
}
// 머무를 자리: 누울 사람 수만큼의 바닥을 위와 옆에서 막고 드나들 데만 비운다. 지금 자는 방이 해 주던 만큼은 막아야 옮겨 갈 만하다
// need: n 누울 사람, cx cz 가운데, ups 물이 오는 쪽(그쪽으로 낮게 기울여 처마 물이 둘레로 가게), fix 이미 돋운 바닥이 있으면 그 크기
const BED = 0.84,
  LIE = 1.9,
  STEP = 0.6,
  SIT = 1.25,
  STANDS = 1.98,
  GAP = 1.0;
export function nook(need, g, kit, how) {
  const m = kit.sheet,
    out = [],
    beds = Math.min(4, need.n);
  if (!m) return out;
  for (const up of need.fix ? [need.fix.up] : need.ups) {
    const w = need.fix?.w ?? Math.max(1.9, beds * BED + 0.24),
      d = LIE + STEP,
      ax = [-up[1], up[0]],
      at = (u, v) => [need.cx + u * ax[0] + v * up[0], need.cz + u * ax[1] + v * up[1]],
      T = plan(g, kit, how),
      o0 = T.stick.find((o) => 2 * o.half >= STANDS + how.deep) ?? T.stick.at(-1);
    /* 서서 드나들 키가 나오는 것으로. 부러진 도막이 가볍다고 기둥으로 삼지 않는다 */ if (!o0) continue;
    const r = o0.r,
      top = Math.min(2 * o0.half - how.deep, Math.max(STANDS, SIT + how.tilt * d)),
      t = Math.min(how.tilt, (top - SIT) / d),
      low = top - t * d;
    if (top < STANDS - 0.1) continue; /* 드나드는 쪽은 서서 들어가고, 눕는 쪽은 앉을 만하면 된다 */
    const S = slope(T, at, { w, L: w + 0.4, d, top, low, t, stout: 1 }, { ...m, n: 999 }, how);
    if (!S) continue;
    // 옆: 자락마다 땅에서 덮은 것 밑까지 세워 두르고, 그 조각이 저마다 어느 줄에든 묶이게 한다. 이미 선 것이 지나가면 거기에, 아니면 줄을 더 놓는다
    const off = 3 * r + m.th,
      door = w - GAP >= 1.5 ? 0 : (w - GAP) / 2,
      walls = [
        { pos: (s, o) => at(s, d / 2 + o), v: () => d / 2, n: up, rg: [[-w / 2 - off, w / 2 + off]], ends: [-w / 2, w / 2], lines: [S.h1], dy: 0 },
        { pos: (s, o) => at(-w / 2 - o, s), v: (s) => s, n: ax, rg: [[-d / 2, d / 2]], ends: [-d / 2, d / 2], lines: [S.raft[0]], dy: 2.2 * r },
        { pos: (s, o) => at(w / 2 + o, s), v: (s) => s, n: ax, rg: [[-d / 2, d / 2]], ends: [-d / 2, d / 2], lines: [S.raft.at(-1)], dy: 2.2 * r },
        {
          pos: (s, o) => at(s, -d / 2 - o),
          v: () => -d / 2,
          n: up,
          rg: [
            [-w / 2 - off, door - GAP / 2],
            [door + GAP / 2, w / 2 + off],
          ].filter(([a, b]) => b - a > 0.3),
          ends: [-w / 2, w / 2],
          lines: [S.h0],
          dy: 4.4 * r,
          door: [door - GAP / 2, door + GAP / 2],
        },
      ];
    let bad = 0;
    for (const W of walls) {
      const H = (s) => S.y(W.v(s)) - r,
        L = [],
        N = 2 * m.b;
      for (const [a, b] of W.rg) {
        const k = Math.max(1, Math.ceil((b - a - 0.04) / (2 * m.a)));
        for (let i = 0; i < k; i++) {
          const s = k > 1 ? a + m.a + (i * (b - a - 2 * m.a)) / (k - 1) : (a + b) / 2,
            h = Math.min(H(s - m.a * 0.6), H(s + m.a * 0.6), H(s)),
            q = Math.max(1, Math.ceil((h - 0.04) / (N - 0.08)));
          for (let j = 0; j < q; j++) L.push({ s, y: q > 1 ? m.b + 0.02 + (j * (h - N - 0.02)) / (q - 1) : m.b + 0.02, j, on: [] });
        }
      }
      const up2 = (i) => T.P[i],
        line = (i) => {
          const y = (up2(i).a[1] + up2(i).b[1]) / 2,
            flat = abs(up2(i).a[1] - up2(i).b[1]) < 0.05;
          for (const o of L) if (abs((flat ? y : S.y(W.v(o.s))) - o.y) < m.b + 0.1) o.on.push(i);
        },
        stake = (i, s) => {
          for (const o of L) if (abs(o.s - s) < m.a - 0.03 && up2(i).b[1] > o.y - m.b + 0.2) o.on.push(i);
        },
        P = [];
      for (const i of W.lines) line(i);
      T.P.forEach((q, i) => {
        if (q.post)
          for (const s of W.ends) {
            const p = W.pos(s, 0);
            if (sq(p[0] - q.b[0]) + sq(p[1] - q.b[2]) < 0.01) {
              P.push([s, i]);
              stake(i, s);
            }
          }
      });
      P.sort((a, b) => a[0] - b[0]);
      for (let g0 = 0; g0 < 12; g0++) {
        const F = L.filter((o) => !o.on.length);
        if (!F.length) break;
        const C = [],
          cost1 = o0.w * 0.6 + 8 + 60 * how.deep,
          cost2 = o0.w * 0.6 + 6 + 5 * how.turns;
        for (const s of new Set(F.flatMap((o) => [o.s, o.s - m.a / 2, o.s + m.a / 2])))
          if (s > W.ends[0] + 0.2 && s < W.ends[1] - 0.2 && !(W.door && s > W.door[0] - 0.04 && s < W.door[1] + 0.04))
            C.push({ s, v: F.filter((o) => abs(o.s - s) < m.a - 0.03).length / cost1 });
        for (let i = 0; i < P.length; i++)
          for (let j = i + 1; j < P.length; j++) {
            const a = P[i][0],
              b = P[j][0],
              e = (2 * o0.half - (b - a)) / 2;
            if (e < 0.05 || e > 0.75) continue;
            if (W.door && a - e < W.door[1] && b + e > W.door[0]) continue;
            for (const y of new Set(F.map((o) => r3(Math.min(o.y + m.b - 0.06, H(o.s) - 0.14)))))
              C.push({
                a,
                b,
                e,
                i: P[i][1],
                j: P[j][1],
                y,
                v: F.filter((o) => abs(o.y - y) < m.b - 0.02 && o.s > a - 0.4 && o.s < b + 0.4).length / cost2,
              });
          }
        const c = C.filter((q) => q.v > 0).sort((p, q) => q.v - p.v)[0];
        if (!c) {
          bad = 1;
          break;
        }
        if (c.y === undefined) {
          const p = W.pos(c.s, 0),
            i = T.hold(p[0], H(c.s) - r, p[1]);
          if (i === null || i < 0) {
            bad = 1;
            break;
          }
          P.push([c.s, i]);
          P.sort((p2, q) => p2[0] - q[0]);
          stake(i, c.s);
        } else {
          if (!T.spare(o0)) {
            bad = 1;
            break;
          }
          const p = W.pos(c.a - c.e, 2 * r),
            q = W.pos(c.b + c.e, 2 * r),
            y = c.y - W.dy,
            i = T.add(
              { a: [p[0], y, p[1]], b: [q[0], y, q[1]], rests: [c.i, c.j], from: W.pos((c.a + c.b) / 2, 0.5), more: { girt: 1, ties: how.turns } },
              o0,
              6 + 5 * how.turns,
            );
          for (const o of L) if (abs(o.y - y) < m.b && o.s > c.a - 0.4 && o.s < c.b + 0.4) o.on.push(i);
        }
      }
      if (bad) break;
      L.sort((a, b) => a.j - b.j);
      for (const o of L) {
        const p = W.pos(o.s, off);
        T.P.push({
          x: m.x,
          p: [r3(p[0]), r3(o.y), r3(p[1])],
          a: [r3(p[0]), r3(o.y + m.b), r3(p[1])],
          b: [r3(p[0]), r3(o.y - m.b), r3(p[1])],
          rests: o.on.slice(0, 2),
          side: abs(W.n[1]) > 0.5 ? 1 : 2,
          ties: Math.max(1, how.turns - 1),
          from: W.pos(o.s, 0.55),
          ...(o.j ? { hung: 1 } : {}),
        });
        T.add2(9);
      }
    }
    if (bad) continue;
    let k = S.h0;
    for (const y of [top - r - m.b, top - r - 3 * m.b + 0.05]) {
      /* 거적 둘을 위에서부터 드리운다 */ const p = at(door, -d / 2 - off);
      T.P.push({
        x: m.x,
        p: [r3(p[0]), r3(y), r3(p[1])],
        a: [r3(p[0]), r3(y + m.b), r3(p[1])],
        b: [r3(p[0]), r3(y - m.b), r3(p[1])],
        rests: [k],
        side: abs(up[1]) > 0.5 ? 1 : 2,
        leaf: 1,
        hung: 1,
        ties: Math.max(1, how.turns - 1),
        from: at(door, -d / 2 - 0.6),
      });
      k = T.P.length - 1;
      T.add2(9);
    }
    for (let i = 0; i < beds; i++)
      for (const e of [0, 1]) {
        const u = (i + 0.5 - beds / 2) * BED,
          v = d / 2 - 0.08 - m.b * (1 + 2 * e),
          p = at(u, v),
          a = at(u, v + m.b),
          b = at(u, v - m.b);
        T.P.push({
          x: m.x,
          p: [r3(p[0]), 0.05, r3(p[1])],
          a: [r3(a[0]), 0.05, r3(a[1])],
          b: [r3(b[0]), 0.05, r3(b[1])],
          rests: [],
          bed: i + 1,
          ties: 0,
          from: at(u, -d / 2 + 0.35),
        });
        T.add2(4);
      }
    out.push({
      parts: T.P,
      work: T.work - saves(T.P, how.have),
      tilt: r3(t),
      top: r3(top),
      dir: up.slice(),
      rest: beds,
      how: '두름',
      g: { cx: need.cx, cz: need.cz, C: [], R: w / 2 + 0.6, L: w, D: d, w, up: up.slice(), door },
    });
  }
  return out.sort((a, b) => a.work - b.work);
}
