// 처음부터 서 있던 것들. 집도 나무도 사람들이 지은 것과 같은 조각과 이어짐이다: 땅에 박힌 것, 거기 얹힌 것, 덮은 것
import { bearJ } from './harm.js';
// 그래서 힘도 불도 비도 바람도 따로 받지 않는다. 여기에는 처음 모습만 적고, 그 뒤는 다른 것과 같은 법칙이 정한다
import { HOMES, JOIN, STUFF as X, THATCH, GROUND, BODY, SPOTS } from './land.js';
import { thing } from './matter.js';
import { keep } from './keep.js';
import { hit, padOf, about as near } from './solid.js';
import { HW, HD, TREES, local, sq, clear, OUTER, FIXED } from './solid.js';
import { POS } from './nav.js';
import { cbrt } from './heat.js';
import { high, kindAt } from './tops.js';
const r3 = (v) => Math.round(v * 1000) / 1000,
  W0 = HW - 0.12,
  D0 = HD - 0.12,
  EAVE = 2.15,
  PITCH = 0.84,
  KEEP = 7; /* KEEP 덮은 것의 넓이당 무게(kg/m2). 잠정 */
export const yardOf = (h) => 'u:' + h,
  ownOf = (k) => (k?.[0] === 'u' && k[1] === ':' ? k.slice(2) : null);
// 집 곁에서 일할 자리. 떨어진 조각도 가져온 것도 여기 놓인다
for (const h in HOMES) {
  const S = [
    [HW + 1.0, 0],
    [-HW - 1.0, 0],
    [HW + 1.0, 1],
    [-HW - 1.0, 1],
    [0, -HD - 1.0],
    [1.6, HD + 1.0],
  ].map(([u, v]) => local(HOMES[h], u, v));
  POS[yardOf(h)] = (S.find((p) => clear(p[0], p[1], 0.35)) ?? S[0]).map(r3);
}
// 벽 한 장. 두 끝을 잇는 선 위에 서고, 아래는 땅을 딛는다. gap 은 문처럼 비운 데가 아니라 아예 세우지 않은 데다
const { WALL, HALLS = [] } = GROUND,
  wallPart = (kind, x0, z0, x1, z1, y0, high, more) => {
    const W = WALL[kind],
      dx = x1 - x0,
      dz = z1 - z0,
      L = Math.sqrt(dx * dx + dz * dz),
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    return {
      x: W.x,
      mat: W.mat,
      wall: [r3(-dz / L), 0, r3(dx / L)],
      wide: r3(L / 2),
      th: W.th,
      tear: W.tear,
      stiff: W.stiff,
      hold: W.hold,
      a: [r3(x), r3(y0), r3(z)],
      b: [r3(x), r3(y0 + high), r3(z)],
      kg: Math.round(W.kg * L * high),
      ties: 0,
      q: 1,
      up: 1,
      w: 0,
      rests: [],
      on: [],
      ...more,
    };
  };
// 집 하나의 뼈대와 덮은 것. u 긴 쪽, v 문 쪽
export function houseOf(h) {
  if (!JOIN) return null;
  const H = HOMES[h],
    P = [],
    big = JOIN.big,
    rod = JOIN.rod,
    m = JOIN.mat,
    y0 = high(H.x, H.z),
    top = y0 + EAVE + D0 * PITCH,
    at = (u, y, v) => {
      const [x, z] = local(H, u, v);
      return [r3(x), r3(y), r3(z)];
    },
    out = (u, v) => local(H, u, v).map(r3),
    add = (o) => P.push({ ties: 0, q: 1, up: 1, w: 0, on: o.rests?.filter((i) => i >= 0) ?? [], rests: [], ...o }) - 1;
  const post = (u, v, y) =>
      add({
        x: big.x,
        r: 0.14,
        a: at(u, y0 - 1.8, v),
        b: at(u, y, v),
        post: 1,
        deep: 1.8,
        big: 1,
        clad: 1 /* 흙벽 속에 서서 불이 바로 닿지 않는다 */,
        from: out(u * 1.24, v * 1.3),
      }),
    F = [
      [-1, -1],
      [0, -1],
      [1, -1],
      [-1, 1],
      [-0.24, 1],
      [0.24, 1],
      [1, 1],
    ] /* 문이 있는 쪽은 문 양옆에 선다 */
      .map(([i, j]) => post(i * W0, j * D0, y0 + EAVE - 0.08)),
    K = [-1, 1].map((i) => post(i * W0, 0, top - 0.09));
  const E = [0, 1].map((j) =>
      add({
        x: big.x,
        r: 0.09,
        a: at(-W0 - 0.1, y0 + EAVE, (j ? 1 : -1) * D0),
        b: at(W0 + 0.1, y0 + EAVE, (j ? 1 : -1) * D0),
        bar: 1,
        big: 1,
        ties: 75 /* 홈에 끼우고 쐐기를 박았다 */,
        rests: j ? F.slice(3) : F.slice(0, 3),
        from: out(0, (j ? 1 : -1) * (HD + 0.8)),
      }),
    ),
    R = add({
      x: big.x,
      r: 0.1,
      a: at(-W0 - 0.1, top, 0),
      b: at(W0 + 0.1, top, 0),
      bar: 1,
      big: 1,
      ties: 75 /* 홈에 끼우고 쐐기를 박았다 */,
      rests: K,
      from: out(HW + 0.8, 0),
    });
  const S = [0, 1].map((j) =>
    [-0.92, -0.31, 0.31, 0.92].map((k) => {
      const s = j ? 1 : -1,
        v = D0 + 0.35;
      return add({
        x: rod.x,
        r: 0.055,
        a: at(k * W0, y0 + EAVE + 0.1 - 0.35 * PITCH, s * v),
        b: at(k * W0, top + 0.1, s * 0.02),
        slope: 1,
        rib: [j, [-0.92, -0.31, 0.31, 0.92].indexOf(k)],
        ties: 45,
        rests: [E[j], R],
        from: out(k * W0, s * (HD + 0.8)),
      });
    }),
  );
  for (const j of [0, 1])
    for (const i of [0, 1, 2]) {
      const s = j ? 1 : -1,
        u = (i - 1) * 0.62 * W0,
        a = at(u, y0 + EAVE + 0.2 - 0.42 * PITCH, s * (D0 + 0.42)),
        b = at(u, top + 0.2, 0),
        L = Math.sqrt(sq(D0 + 0.42) + sq(top - y0 - EAVE + 0.42 * PITCH)),
        wide = r3(0.32 * W0);
      add({
        x: m.x,
        sheet: 1,
        p: a.map((v, k) => r3((v + b[k]) / 2)),
        a,
        b,
        wide,
        kg: Math.round(KEEP * 2 * wide * L),
        rests: [S[j][i], S[j][i + 1]],
        ties: 20,
        old: 0,
        patch: [j, i],
        from: out(u, s * (HD + 0.8)),
      });
    }
  // 벽: 기둥과 기둥 사이를 엮어 흙을 쳤다. 앞은 문 자리를 비운다
  const V = [
    [-HW, HD, -0.42, HD, 3, 4],
    [0.42, HD, HW, HD, 5, 6],
  ];
  for (const [j, a, b] of [
    [0, -HW, -HW / 3],
    [1, -HW / 3, HW / 3],
    [2, HW / 3, HW],
  ])
    V.push([a, -HD, b, -HD, j === 0 ? 0 : 1, j === 2 ? 2 : 1]);
  for (const [u, i, k2] of [
    [-HW, 0, 7],
    [HW, 2, 8],
  ])
    for (const [a, b, p, q] of [
      [-HD, 0, i, k2],
      [0, HD, k2, u < 0 ? 3 : 6],
    ])
      V.push([u, a, u, b, p, q]);
  for (const [u0, v0, u1, v1, p, q] of V) {
    const [x0, z0] = local(H, u0, v0),
      [x1, z1] = local(H, u1, v1);
    add(
      wallPart('mud', x0, z0, x1, z1, y0, EAVE, {
        rests: p === q ? [p] : [p, q],
        on: p === q ? [p] : [p, q],
        ties: 60 /* 기둥에 외를 끼워 엮었다. 잠정 */,
        from: out((u0 + u1) * 0.65, (v0 + v1) * 0.65),
      }),
    );
  }
  const k = yardOf(h);
  return { k, ref: k, own: h, by: 0, t: 0, done: 1, wet: 0, tilt: PITCH, dir: [H.f[0], H.f[1]], g: { cx: H.x, cz: H.z }, parts: P };
}
// 돌로 쌓은 큰 집: 제 무게로 선 벽과, 마주 선 두 벽에 걸친 지붕
export function hallOf(i) {
  if (!JOIN) return null;
  const D = HALLS[i],
    S0 = WALL.stone,
    col = (D.posts ?? []).map(([x, z]) => {
      const y = high(x, z);
      return {
        x: S0.x,
        mat: S0.mat,
        r: 0.27,
        hold: S0.hold,
        a: [r3(x), r3(y - 0.6), r3(z)],
        b: [r3(x), r3(y + D.high), r3(z)],
        from: [r3(x), r3(z + 0.8)],
        kg: 1500,
        tough: 6000,
        post: 1,
        deep: 0.6,
        base: 0.24,
        big: 1,
        ties: 0,
        q: 1,
        up: 1,
        w: 0,
        rests: [],
        on: [],
      };
    }),
    P = [
      ...col,
      ...D.walls.map(([x0, z0, x1, z1]) =>
        wallPart('stone', x0, z0, x1, z1, high((x0 + x1) / 2, (z0 + z1) / 2) - 0.8, D.high + 0.8, {
          from: [r3((x0 + x1) / 2), r3((z0 + z1) / 2 + 0.7)],
          post: 1,
          deep: 0.8,
          r: 0.4,
          base: 0.32 /* 모서리에서 서로 물려 두께보다 넓게 버틴다. 잠정 */,
          big: 1,
        }),
      ),
    ],
    W = WALL.slab,
    xs = P.map((q) => q.a[0]),
    zs = P.map((q) => q.a[2]),
    cx = xs.reduce((a, b) => a + b) / xs.length,
    cz = zs.reduce((a, b) => a + b) / zs.length;
  D.over.forEach(([m, n], j) => {
    const y = high(cx, cz) + D.high + D.rise / 2,
      a = [xs[m], y, zs[m]].map(r3),
      b = [xs[n], y, zs[n]].map(r3),
      L = Math.sqrt(sq(b[0] - a[0]) + sq(b[2] - a[2])),
      next = D.over[j + 1] ?? D.over[j - 1],
      wide = r3(
        Math.abs(
          ((xs[next[0]] + xs[next[1]] - xs[m] - xs[n]) / 2) * ((b[2] - a[2]) / L) -
            ((zs[next[0]] + zs[next[1]] - zs[m] - zs[n]) / 2) * ((b[0] - a[0]) / L),
        ) /
          2 +
          0.05,
      );
    P.push({
      x: W.x,
      from: [r3(cx), r3(cz)],
      mat: W.mat,
      sheet: 1,
      lid: 1,
      wide,
      th: W.th,
      tear: W.tear,
      stiff: W.stiff,
      p: a.map((v, k) => r3((v + b[k]) / 2)),
      a,
      b,
      kg: Math.round(W.kg * 2 * wide * L),
      rests: [m, n],
      on: [m, n],
      ties: 120,
      q: 1,
      up: 1,
      w: 0,
    });
  });
  return { k: 'b:' + i, ref: null, hall: D.k, by: 0, t: 0, done: 1, wet: 0, tilt: 1, dir: [0, 1], g: { cx: r3(cx), cz: r3(cz) }, parts: P };
}
// 나무 하나: 뿌리내린 굵은 줄기와, 바람을 받는 잎
export function treeOf(i) {
  const [x, z, k] = TREES[i],
    y = high(x, z),
    s = k === 2 ? 0.7 : 1,
    L = 4.6 * s;
  if (!JOIN) return null;
  return {
    k: 't:' + i,
    ref: null,
    tree: i,
    alive: 1,
    solid: OUTER.findIndex((o, j) => j < FIXED && o.tree && sq(o.x - x) + sq(o.z - z) < 0.01),
    by: 0,
    t: 0,
    done: 1,
    wet: 0,
    tilt: 0,
    dir: [0, 1],
    g: { cx: x, cz: z },
    crown: 11 * s * s,
    parts: [
      {
        x: JOIN.big.x,
        r: 0.16 * s,
        a: [x, r3(y - 1.35 * s), z],
        b: [x, r3(y + L), z],
        kg: Math.round(420 * s * s * s),
        rests: [],
        on: [],
        post: 1,
        deep: 1.35 * s,
        big: 1,
        ties: 0,
        q: 1,
        up: 1,
        w: 0,
      },
    ],
  };
}
// 그 밖에 서 있는 것: 의자도 바위도 빨랫줄도 재료와 무게와 박힌 깊이로 선다. 부서지면 그 재료의 덩이로 떨어진다
const LUMP = {},
  lumpOf = (m) =>
    (LUMP[m.dens] ??= m.heat
      ? JOIN.big.x
      : Object.keys(X)
          .filter((x) => (X[x].w >= 0.5 && !X[x].of && !X[x].mat.heat && X[x].firm && X[x].common !== undefined) || X[x].wash)
          .sort((a, b) => Math.abs(X[a].mat.dens - m.dens) - Math.abs(X[b].mat.dens - m.dens))[0]);
export function thingOf(o, i) {
  const D = JOIN && o.made;
  if (!D) return null;
  const { mat: m, hold, kg, high: high1, deep: dip, alive } = D,
    w = o.r ?? o.w,
    d = o.r ?? o.d,
    y = high(o.x, o.z),
    big = Math.max(w, d),
    thin = Math.min(w, d),
    feet = Math.max(1, Math.round(big / 0.7)),
    deep = r3(dip * cbrt(feet)) /* 긴 것은 여러 기둥이 나눠 버틴다 */,
    open = Math.min(
      big > 1 ? 0.45 : 0.7 /* 긴 것은 사이가 비어 바람이 지난다 */,
      3 *
        Math.sqrt(
          kg / (m.dens * 4 * w * d * Math.max(0.1, high1)),
        ) /* 차지한 데에 견주어 가벼운 것은 가늘거나 비어 있어 바람을 덜 받는다. 3 은 잠정 */,
    );
  return {
    k: 'o:' + i,
    ref: null,
    solid: i,
    fix: o.name,
    ...(alive ? { alive: 1 } : {}),
    by: 0,
    t: 0,
    done: 1,
    wet: 0,
    tilt: 0,
    dir: [0, 1],
    g: { cx: o.x, cz: o.z },
    parts: [
      {
        x: lumpOf(m),
        from: [r3(o.x), r3(o.z + d + 0.55)],
        mat: m,
        r: r3(big * open),
        hold: hold * Math.min(1, 1.7 * sq(thin / big)),
        tough: r3(bearJ(D)) /* 위에서 맞을 때 부서지기까지 삼키는 세기(J). 잠정 */,
        base: r3(thin * 0.85),
        a: [o.x, r3(y - deep), o.z],
        b: [o.x, r3(y + high1), o.z],
        kg,
        rests: [],
        on: [],
        post: 1,
        deep,
        big: 1,
        ties: 0,
        q: 1,
        up: 1,
        w: 0,
      },
    ],
  };
}
const PLAN = {};
export const planOf = (h) => (PLAN[h] ??= houseOf(h).parts);
// 처음부터 서 있던 것이 본디 어떻게 생겼나. 집이든 의자든 화덕이든 그 이름표 하나로 안다
export const isStood = (k) =>
  !!k &&
  k[1] === ':' &&
  ((k[0] === 'u' && !!HOMES[k.slice(2)]) || (k[0] === 'o' && !!OUTER[k.slice(2)]?.made) || (k[0] === 'b' && !!HALLS[k.slice(2)]));
export const stoodOf = (k) => (k[0] === 'u' ? houseOf(k.slice(2)) : k[0] === 'o' ? thingOf(OUTER[k.slice(2)], +k.slice(2)) : hallOf(+k.slice(2)));
export const kindNameOf = (k) => OUTER[k.slice(2)]?.name ?? '';
export const siteAt = (k) =>
  k[0] === 'u'
    ? k
    : k[0] === 'o'
      ? (padOf(OUTER[k.slice(2)].x, OUTER[k.slice(2)].z) ?? near4(OUTER[k.slice(2)].x, OUTER[k.slice(2)].z))
      : HALLS[k.slice(2)].k;
const near4 = (x, z) => {
  let b = null,
    d0 = 1e9;
  for (const s in SPOTS) {
    const S = SPOTS[s],
      d = Math.sqrt(sq(S.x - x) + sq(S.z - z)) - Math.min(3, S.r ?? 1);
    if (d < d0) {
      d0 = d;
      b = s;
    }
  }
  return b;
};
// 조각 하나에 드는 덩이의 수. 벽과 돌은 여러 짐을 쌓아 올린다
export const lumps = (q) => (q.kg && !q.sheet ? Math.max(1, Math.round(q.kg / X[q.x].w)) : 1);
// 덮은 것이 얼마나 낡으면 얼마나 새나
export const Stood = {
  founds() {
    this.stood = JOIN
      ? [
          ...Object.keys(HOMES).map((h) => houseOf(h)),
          ...HALLS.map((_, i) => hallOf(i)),
          ...TREES.map((_, i) => treeOf(i)),
          ...OUTER.slice(0, FIXED)
            .map((o, i) => thingOf(o, i))
            .filter(Boolean),
        ]
      : [];
    THATCH.forEach((r, i) => this.ages('h' + r.slice(1), 0.08 + i * 0.09, 1));
    this.sows();
  },
  // 서 있던 물건이 없어졌다. 거기 담긴 것은 쏟아지고, 얹힌 것은 떨어지고, 거기 달린 것과 거기서 하던 일도 함께 끝난다
  spills(i) {
    this.staked();
    const o = OUTER[i],
      on = (p) => p && hit(o, p[0], p[2], 0.12);
    this.uproots?.(i);
    for (const h of this.heaps ?? []) if (on(h.at)) h.kind = thing(h.ref);
    const R = new Set([padOf(o.x, o.z) ?? this.nearRef(o.x, o.z)]);
    for (const r in this.store) if (POS[r] && sq(POS[r][0] - o.x) + sq(POS[r][1] - o.z) < 9) R.add(r);
    for (const ref of R) {
      for (const x of Object.keys(this.store[ref] ?? {})) {
        if (!on(keep(ref, x)?.pts[0])) continue;
        if (!BODY[x]?.pour) {
          if (kindAt(ref, x) === 1)
            for (const l of this.take(ref, x, 99)) {
              const p = keep(ref, x).pts[0];
              this.dropAt(x, l, [p[0], Math.max(0.3, p[1]), p[2]], '떨어짐');
            }
          continue;
        }
        const n = this.has(ref, x);
        if (n <= 0) continue;
        const L = this.take(ref, x, X[x].d && !X[x].h ? n : Math.ceil(n * 0.3));
        for (const l of L) this.ended(l, '쏟음', 0, x);
        if (X[x].d)
          this.pourOut?.(
            x,
            L.reduce((v, l) => v + l.n, 0),
            o.x,
            o.z,
          );
      }
      if (this.store[ref]) this.sag(ref, 0);
    }
    for (const q of this.p)
      if (q && !q.away && hit(o, q.x, q.z, 0.05)) {
        if (q.sleep) this.wake(q);
        if (q.pose === '앉기') q.pose = null;
      }
  },
  // 이 데에 이것을 담아 둘 그릇이 남았나
  holds2(ref, x) {
    if (!BODY[x]?.pour) return true;
    const p = keep(ref, x)?.pts[0];
    if (!p) return true;
    const L = near(p[0], p[2]).filter((o) => o.keeps && hit(o, p[0], p[2], 0.12));
    return !L.length || L.some((o) => !o.gone);
  },
  // 이어져 서 있는 것 모두: 지은 것도, 처음부터 있던 것도
  joined() {
    return this.stood?.length ? [...(this.frames ?? []), ...this.stood] : (this.frames ?? []);
  },
  // 처음에 서 있던 것 가운데 지금은 없는 것들
  fallenOf() {
    const S = new Set();
    for (const f of this.stood ?? []) if (f.solid >= 0 && f.parts.length && !f.parts[0].grow) S.add(f.solid);
    const L = new Set();
    for (let i = 0; i < FIXED; i++) if (!S.has(i) && (OUTER[i].tree || OUTER[i].made)) L.add(i);
    return this.stood?.length ? L : new Set();
  },
  houseAt(h) {
    return this.stood?.find((f) => f.own === h);
  },
  lids(h) {
    return this.houseAt(h)?.parts.filter((q) => q.patch) ?? [];
  },
  ages(h, v, set) {
    for (const q of this.lids(h)) {
      q.old = Math.min(1, set ? v : (q.old ?? 0) + v);
      q.q = r3(1 - 0.7 * q.old);
    }
  },
  // 지붕이 새는 만큼(0~100). 한 군데라도 뚫렸으면 그리로 다 들어온다
  leakOf(h) {
    const L = this.lids(h);
    if (L.length < 6) return 100;
    return Math.round(L.reduce((n, q) => n + (q.old ?? 0), 0) / 0.06) / 1;
  },
  // 지붕을 인다: 걸칠 데가 남은 자리는 새로 덮는다. 뼈대가 부러진 데는 덮을 수 없다
  roofs(h, v) {
    const f = this.houseAt(h);
    if (!f) return;
    const same = (a, b) => sq(a[0] - b[0]) + sq(a[1] - b[1]) + sq(a[2] - b[2]) < 0.05,
      P = planOf(h),
      find = (q) => f.parts.findIndex((o) => o.x === q.x && same(o.a, q.a) && same(o.b, q.b));
    for (const q of P)
      if (q.patch && !f.parts.some((o) => o.patch?.[0] === q.patch[0] && o.patch[1] === q.patch[1])) {
        const R = q.rests.map((i) => find(P[i]));
        if (R.every((i) => i >= 0)) f.parts.push({ ...structuredClone(q), rests: R, on: R });
      }
    this.ages(h, v / 100, 1);
    this.whole(f);
    this.fv = (this.fv ?? 0) + 1;
  },
  // 본디 있어야 하는데 지금 없는 조각들. top 은 쌓다 만 높이. 화면은 이것만 빼고 그린다
  lacks() {
    const L = [];
    for (const k of [...Object.keys(HOMES).map((h) => 'u:' + h), ...HALLS.map((_, i) => 'b:' + i)]) {
      const f = this.stood?.find((o) => o.k === k),
        want = k[0] === 'u' ? planOf(k.slice(2)) : (PLAN[k] ??= stoodOf(k).parts);
      if (f && f.parts.length === want.length && !f.parts.some((q) => q.grow)) continue;
      for (const q of want) {
        const o = f?.parts.find(
          (r) => r.x === q.x && !!r.wall === !!q.wall && sq(r.a[0] - q.a[0]) + sq(r.a[1] - q.a[1]) + sq(r.a[2] - q.a[2]) < 0.02,
        );
        if (!o) L.push({ k, q, top: null });
        else if (o.grow) L.push({ k, q, top: o.b[1] });
      }
    }
    return L;
  },
  // 빠진 조각이 없으면 다 선 것이다
  whole(f) {
    if (!f.done && !f.parts.some((q) => q.grow) && f.parts.length >= (f.own ? planOf(f.own) : stoodOf(f.k).parts).length) f.done = this.t;
  },
};
export const isTree = (f) => f?.tree !== undefined;
void X;
