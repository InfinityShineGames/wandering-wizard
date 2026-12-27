// 물이 어디로 가고 어디로 보낼 수 있나. 「낮은 데로 간다, 파면 낮아진다」만 안다. 집 이름도 도랑이라는 말도 없다
// 막을 것을 겪은 사람은 물이 들어오는 쪽을 가로질러, 더 낮은 데에 닿을 때까지 이어지는 낮은 길을 찾는다
import { WATER, HOMES, JOIN } from './land.js';
import { digger } from './span.js';
import { ripe, caring } from './needs.js';
import { dwell } from './known.js';
import { cellAt, midAt, SIDE, GRID, roomOf } from './wet.js';
import { roadAt } from './nav.js';
import { HW, HD, clear, sq, hit } from './solid.js';
const U = 100000,
  { C } = GRID,
  FALL = 0.013,
  HK = Object.keys(HOMES); // 바닥은 1m 에 1.3cm 넘게 낮아져야 고이지 않고 흐른다
const xz = midAt,
  inn = (k, c, g) => {
    const [x, z] = xz(c);
    if (HOMES[k]) return hit({ x: HOMES[k].x, z: HOMES[k].z, w: HW, d: HD, c: HOMES[k].f[1], s: HOMES[k].f[0] }, x, z, g || 1e-6);
    const [a, b] = k.slice(2).split(',').map(Number);
    return Math.abs(x - a) < 1.8 + g && Math.abs(z - b) < 1.3 + g;
  };
// 이 칸에서 물을 놓으면 어디를 스치고 어디에 서나
export function runs(P, c) {
  const L = [],
    near = new Set(),
    S = new Set([c]);
  for (let n = 0; n < 90; n++) {
    let b = -1,
      h = P.z(c) + 6000;
    for (const d of SIDE) {
      const q = P.z(c + d);
      if (roomOf(c + d) === null && !S.has(c + d) && q < h) {
        h = q;
        b = c + d;
      }
    }
    /* 얕은 웅덩이는 차고 나면 넘어간다 */ for (const k of HK) if (inn(k, c, 0.75)) near.add(k);
    if (b < 0) break;
    L.push(b);
    S.add(b);
    c = b;
    const [x, z] = xz(c);
    if (x * x + z * z > sq(WATER.half - 1.5)) break;
  }
  return { end: c, near: [...near], L };
}
// 물이 드는 쪽: 집 둘레에서 바닥보다 물이 가장 높은 쪽 [바깥으로 난 방향]
export function entry(P, k) {
  const h = HOMES[k],
    S = [
      [h.f[0], h.f[1], HD, HW],
      [-h.f[0], -h.f[1], HD, HW],
      [h.f[1], -h.f[0], HW, HD],
      [-h.f[1], h.f[0], HW, HD],
    ];
  let best = null,
    bs = -1e9;
  for (const [nx, nz, D, L] of S) {
    let s = 0,
      m = 0;
    for (let u = -L; u <= L; u += C) {
      const c = cellAt(h.x + nx * (D + 0.4) - nz * u, h.z + nz * (D + 0.4) + nx * u);
      if (P.W[c] > 60) {
        s += P.top(c) / U;
        m++;
      }
    }
    if (m && s / m + m * 0.002 > bs) {
      bs = s / m + m * 0.002;
      best = [nx, nz];
    }
  }
  return best;
}
// 집의 어느 쪽인가: 0 문 쪽, 1 뒤, 2 · 3 옆
export const sideOf = (k, s) => {
  const h = HOMES[k],
    a = s[0] * h.f[0] + s[1] * h.f[1],
    b = s[0] * h.f[1] - s[1] * h.f[0];
  return a > 0.5 ? 0 : a < -0.5 ? 1 : b > 0 ? 2 : 3;
};
// 이어 가기: 칸에서 칸으로, 덜 파는 쪽으로. 그냥 두어도 흘러 나가는 데에 닿으면 끝
function onward(P, k, c0, b0, taken, avoid) {
  const cost = new Map([[c0, 0]]),
    bot = new Map([[c0, b0]]),
    from = new Map(),
    Q = [[0, c0]];
  let n = 0;
  while (Q.length && n++ < 1500) {
    let i = 0;
    for (let j = 1; j < Q.length; j++) if (Q[j][0] < Q[i][0]) i = j;
    const [v, c] = Q.splice(i, 1)[0];
    if (v > cost.get(c)) continue;
    const b = bot.get(c);
    if (c !== c0 && P.z(c) <= b + 0.012 * U) {
      const R = runs(P, c);
      if (!R.near.includes(k) && !avoid.some((q) => R.near.includes(q))) {
        const L = [];
        for (let q = c; q !== c0; q = from.get(q)) L.push([q, bot.get(q)]);
        return { L: L.reverse(), v, near: R.near, end: R.end };
      }
    }
    for (const d of SIDE) {
      const q = c + d,
        [x, z] = xz(q);
      if (taken.has(q) || roomOf(q) !== null || inn(k, q, 0.45) || !clear(x, z, 0.12) || x * x + z * z > sq(WATER.half - 2)) continue;
      const b2 = b - FALL * C * U,
        e = v + Math.max(0, P.z(q) - b2) / U + 0.03 + (roadAt(x, z) < 0.5 ? 0.06 : 0);
      if (e > 9 || (cost.has(q) && cost.get(q) <= e)) continue;
      cost.set(q, e);
      bot.set(q, b2);
      from.set(q, c);
      Q.push([e, q]);
    }
  }
  return null;
}
// 물이 드는 쪽을 가로지르는 줄과 거기서 이어 나가는 길. 왼쪽과 오른쪽 가운데 덜 파는 쪽. deep 얼마나 깊게(m)
export function course(P, k, side, deep, avoid = []) {
  const h = HOMES[k],
    [nx, nz] = side,
    across = Math.abs(nx * h.f[0] + nz * h.f[1]) > 0.5,
    D = across ? HD : HW,
    L = across ? HW : HD;
  let best = null;
  for (const off of [0.95, 1.45])
    for (const s of [1, -1]) {
      const A = [],
        T = new Set();
      let b = null,
        bad = 0;
      for (let u = -L - 0.2; u <= L + 0.8; u += C) {
        const x = h.x + nx * (D + off) - nz * u * s,
          z = h.z + nz * (D + off) + nx * u * s,
          c = cellAt(x, z);
        if (T.has(c)) continue;
        if (c < 0 || roomOf(c) !== null || !clear(...xz(c), 0.1)) {
          bad = 1;
          break;
        }
        b = b === null ? P.z(c) - deep * U : Math.min(b - FALL * C * U, P.z(c) - deep * U);
        T.add(c);
        A.push([c, b]);
      }
      if (bad || !A.length) continue;
      const E = onward(P, k, ...A.at(-1), T, avoid);
      if (!E) continue;
      let v = E.v;
      for (const [c, q] of A) v += (P.z(c) - q) / U;
      if (!best || v < best.v) best = { L: [...A, ...E.L], v, near: E.near, end: E.end };
    }
  if (!best) return null;
  const T = new Set(best.L.map((q) => q[0])),
    cx = h.x,
    cz = h.z; // 파낸 흙은 막을 쪽에 돋운다
  return {
    ...best,
    side,
    deep,
    cells: best.L.map(([c, b]) => {
      let e = -1,
        es = 1e9;
      for (const d of SIDE) {
        const q = c + d,
          [x, z] = xz(q);
        if (T.has(q) || roomOf(q) !== null || P.cut[q] < -2000 || !clear(x, z, 0.05)) continue;
        const w = sq(x - cx) + sq(z - cz) + (roadAt(x, z) < 0.6 ? 60 : 0);
        if (w < es) {
          es = w;
          e = q;
        }
      }
      return { c, b: Math.round(b), e, up: 0, w: 0 };
    }).reverse(),
  };
}
// 이미 판 것의 끝에서 다른 데로 이어 간다
export function extend(P, f, avoid) {
  const T = new Set(f.cells.map((q) => q.c)),
    a = f.cells[0],
    E = onward(P, f.ref, a.c, P.z(a.c), T, avoid);
  if (!E || !E.L.length) return null;
  const K = new Set([...T, ...E.L.map((q) => q[0])]);
  return {
    cells: E.L.map(([c, b]) => {
      let e = -1;
      for (const d of SIDE) {
        const q = c + d;
        if (!K.has(q) && roomOf(q) === null && P.cut[q] > -2000 && clear(...xz(q), 0.05) && (e < 0 || P.z(q) < P.z(e))) e = q;
      }
      return { c, b: Math.round(b), e, up: 0, w: 0 };
    }).reverse(),
    near: E.near,
    end: E.end,
  };
}
// 물 지나간 자국을 거슬러 오른다: 높은 쪽으로, 자국이 굵은 데로
export function upstream(P, c) {
  const L = [c],
    S = new Set([c]);
  for (let n = 0; n < 70; n++) {
    let b = -1,
      v = 0;
    for (const d of SIDE) {
      const q = c + d;
      if (S.has(q) || q < 0 || q >= P.R.length || roomOf(q) !== null || P.z(q) + 1500 < P.z(c)) continue;
      const w = P.z(q) >= P.z(c) ? P.R[q] : P.R[q] / 5;
      if (w > v) {
        v = w;
        b = q;
      }
    }
    if (b < 0 || v < 1500) break;
    S.add(b);
    L.push(b);
    c = b;
    if (P.cut[c] < -3000) break;
  }
  return L;
}
// 이 사람이 파는 버릇: 얼마나 깊이. 솜씨에서 나오고 넘치는 것을 겪으면 깊어진다. 잠정
export const depthOf = (me) => Math.min(0.34, Math.max(0.05 + 0.13 * (me.sk[WATER.key] ?? 0), me.mem.craft?.cut ?? 0));
// 남의 집에 물을 보냈다는 말을 듣고 물러설 마음이 드나
export const yields = (me, like) => 0.55 * me.t.인정 + 0.3 * me.t.정직 + like / 260 - 0.3 * me.t.성미 > 0.5;
const go = (to, o) => ({ a: '이동', to, ...o });
// 겪은 물에서 하고 싶은 일로. 제 기억에 있는 것만 받는다
export function draining(me, c, add, H) {
  const home = me.home,
    F = me.mem.flood,
    tool = digger(me, home);
  if (!F || me.age < 9) return;
  const N = F[home],
    T = me.t,
    now = N && c.t - N.t < 25 && N.d > 0.004,
    dil = 0.55 + 0.75 * T.부지런;
  // 지금 방바닥에 물이 있다: 젖으면 못 쓰게 되는 것을 올리고, 퍼낸다
  if (now && me.g.피로 < 92) {
    for (const x of N.low ?? []) {
      const n = Math.min(3, Math.floor(H.strong(me) / H.w(x)), N.lows?.[x] ?? 1);
      if (n >= 1)
        add(
          '불편',
          26 * dil + 6 - H.cost(me, me.at === home ? 0 : c.dist(home), c),
          [
            ...(me.at === home ? [] : [go(home)]),
            { a: '옮김', x, n, from: home, to: 'p' + me.id, low: 1 },
            { a: '옮김', x, n: 99, from: 'p' + me.id, to: home, high: 1 },
          ],
          { x, key: 'lift' },
        );
    }
    add(
      '불편',
      (10 + Math.min(14, N.d * 500)) * dil - H.cost(me, me.at === home ? 0 : c.dist(home), c),
      [...(me.at === home ? [] : [go(home)]), { a: '손쓰기', by: WATER.by, p: WATER.as[1], b: { ref: home }, bail: 1 }],
      { key: 'bail' },
    );
  }
  const able = ripe(me, 13);
  if (able <= 0 || c.late || c.rain || me.g.피로 > 74) return;
  // 물이 어디서 왔는지 따라가 본다
  if (N && !N.traced && c.t - N.t < 2000 && N.side)
    add('불편', 7 + 9 * T.성미 + 4 * T.부지런 + 4 - (N.why === '산' ? 7 : 0) - H.cost(me, 12, c), [go(home, { xz: N.out }), go(home, { trace: 1 })], {
      key: 'trace',
    });
  for (const k in me.mem.irk ?? {}) {
    if (k[0] !== '~') continue;
    const ref = k.slice(1),
      I = me.mem.irk[k],
      N2 = me.mem.flood[ref];
    const mine = ref === home ? 1 : 0.7 * Math.max(0, ...dwell(me, ref).map((q) => caring(me, q, c.t)));
    if (mine < 0.3 || !N2?.side) continue;
    /* 이웃집에 든 물도 그 사람이 마음에 걸리는 만큼 걸린다 */ const ck = k + '.' + sideOf(ref, N2.side),
      f = me.mem.ct?.[ck];
    if (I.n < (f ? 0.4 : 0.9)) continue;
    const eager = Math.min(6, I.n) * 3.4 * dil * able * mine + Math.min(14, (N2.d ?? 0) * 60) + (f && !f.whole ? 9 : 0),
      S = me.mem.sorry?.[ck];
    let more = null;
    if (f?.whole) {
      if (S && !f.avoid.includes(S.to)) more = { around: S.to };
      else if (me.mem.over?.[ck] > f.done && depthOf(me) > f.deep + 0.02) more = { deeper: 1 };
      else continue;
    } else if (f?.none) continue;
    const at = f?.at ?? N2.out;
    const step = { a: '손쓰기', by: JOIN.dig, p: WATER.as[0], b: { ref }, ditch: ck, ...more };
    add(
      '불편',
      eager + (S && more?.around ? 9 * T.인정 + 5 : 0) - H.cost(me, c.dist(ref) + 24, c),
      [
        ...(H.held(me, tool) < 1 && H.bel(me, me.home, tool) >= 1
          ? [...(me.at === me.home ? [] : [go(me.home)]), { a: '옮김', x: tool, n: 1, from: me.home, to: 'p' + me.id }]
          : []),
        go(ref, { xz: at }),
        step,
        { ...step, b: { ref } },
        { ...step, b: { ref } },
      ],
      { key: WATER.key },
    );
  }
}
