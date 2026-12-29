// 발. 걷는 몸들을 옮긴다. 홀로 가는 동안은 한 번에 세고, 누구의 몸에 닿을 만하면 초마다 함께 센다
import { meet, soon } from '../0-kernel/meet.js';
import { girth, over } from '../0-kernel/body.js';
import { armOf } from '../0-kernel/arm.js';
import { tug, spanOf } from '../0-kernel/tug.js';
import { carried, handOf } from '../0-kernel/carried.js';
import { moved, overlap, facing, spanAt, spin } from '../0-kernel/shape.js';
// 몇 초 앞에서 알아차리나 · 몇 초를 못 나아가면 막힌 것을 느끼나. 잠정
const AHEAD = 3,
  STUCK = 3,
  /* 무거운 것을 든 팔은 몸 가까이 있다. 앞뒤로 내줄 수 있는 것은 팔 길이의 이만큼 */ SLACK = 0.4,
  /* 든 것이 이만큼(m) 겹쳐야 걸린 것이다 */ GRAZE = 0.015,
  /* 가려던 데서 이만큼(m) 다르게 가면 끌리는 것을 느낀다 */ DRAGGED = 0.15,
  /* 곁에서 못 나아가는 사람이 눈에 띄는 거리(m) */ CLOSE = 1.2,
  /* 어깨 너비에 견준 몸의 두께. 옆으로 튼 몸이 차지하는 만큼. 어른의 어깨 45cm에 가슴 두께 26cm. 잠정 */ THIN = 0.6;
// lift 그 사람이 힘껏 드는 무게
// floors 그 점의 디딜 면들
export const make = ({ own, go, lift, floors }) => {
  const B = own.bodies.read,
    T = own.things.read,
    now = own.time.read.now,
    tell = own.bodies.do,
    TC = new Map() /* 짝 → 닿는 초. 걷는 길에서 나오는 값이라 저장하지 않는다 */;
  // 걷는 길이 밟고 지날 것들: 몸 → [[초, 밟을 것, 밟는 점], …]. 길에서 나오는 값이라 저장하지 않는다
  const UPON = new Map(),
    /* 발마다 { 몸 → [[초, 밟힐 것, 디딘 점], …] } */ FEET = new Map(),
    /* 한 걸음은 키의 이만큼, 발은 가운데에서 옆으로 이만큼(m), 발을 들어 올려 디디는 높이(m). 걷는 어른의 걸음 0.7m · 발 사이 10cm. 잠정 */ STRIDE = 0.41,
    APART = 0.05,
    CLIMB = 0.3,
    /* 발바닥의 반: 길이는 키의 이만큼, 너비는 그 셋에 하나. 어른 26 × 9cm */ SOLE = 0.075,
    /* 이만큼마다 짚어 본다(m) */ PACE = 0.3;
  const ahead = (k) => {
    const L = [];
    UPON.delete(k);
    FEET.delete(k);
    if (!B.of(k)?.alive || !T.of(k).at.way || T.of(k).at.falls) return;
    const best = new Map(),
      F = [],
      long = STRIDE * B.of(k).tall;
    let far = 0,
      foot = 0;
    for (const [t0, t1, p, v] of segs(k)) {
      if (t1 === Infinity) break;
      /* 발이 정말 내려앉는 데마다 거기 있는 것을 밟는다. 왼발과 오른발이 번갈아 딛는다 */ const u = Math.sqrt(v[0] * v[0] + v[1] * v[1]),
        end = far + u * (t1 - t0);
      for (; u > 0 && (foot + 0.5) * long < end; foot++) {
        const t = t0 + ((foot + 0.5) * long - far) / u,
          side = (foot % 2 ? 1 : -1) * APART,
          x = p[0] + v[0] * (t - t0) + (v[1] / u) * side,
          z = p[1] + v[1] * (t - t0) - (v[0] / u) * side,
          y = T.at(k, t).p[1];
        if (t <= now()) continue;
        for (const o of T.near([x, y, z], SOLE * B.of(k).tall, t)) {
          if (o.k === k || !T.still(o.k) || T.form(o.k).flows) continue;
          /* 발바닥 밑에서 가장 솟은 데를 디딘다 */ const h = SOLE * B.of(k).tall,
            top = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((j) => ((q) => T.boxes(o.k, t).map((b) => [spanAt(b, ...q)?.[1] ?? -Infinity, ...q]))([x + (h * (v[0] * i + (v[1] * j) / 3)) / u, z + (h * (v[1] * i - (v[0] * j) / 3)) / u]))).reduce((a, q) => (q[0] > a[0] ? q : a), [-Infinity]);
          if (top[0] > y + 0.01 && top[0] < y + CLIMB) F.push([Math.max(now() + 1, Math.round(t)), o.k, [top[1], top[0], top[2]]]);
        }
      }
      far = end;
      const n = Math.sqrt(v[0] * v[0] + v[1] * v[1]) * (t1 - t0),
        m = Math.max(1, Math.ceil(n / PACE));
      for (let i = 0; i <= m; i++) {
        const t = t0 + ((t1 - t0) * i) / m,
          x = p[0] + v[0] * (t - t0),
          z = p[1] + v[1] * (t - t0),
          y = T.at(k, t).p[1],
          f = floors(x, z, k).find((s) => !s.slight && s.y <= y + 0.12 && s.y > y - 0.12);
        if (!f?.k || B.of(f.k)) continue;
        /* 가운데를 밟을 때 가장 휘고, 두 끝을 밟을 때 그 끝의 받침이 가장 버겁다 */ const c = T.at(f.k, t).p,
          d = (x - c[0]) * (x - c[0]) + (z - c[2]) * (z - c[2]),
          s = [Math.max(now() + 1, Math.round(t)), d, [x, f.y, z]];
        if (t <= now()) continue;
        const b = best.get(f.k);
        if (!b) best.set(f.k, { in: s, mid: s, out: s });
        else {
          b.out = s;
          if (d < b.mid[1]) b.mid = s;
        }
      }
    }
    for (const [i, b] of best) for (const [s, , p] of new Set([b.in, b.mid, b.out])) L.push([s, i, p]);
    if (F.length) FEET.set(k, F);
    if (L.length) UPON.set(k, L.sort((a, b) => a[0] - b[0] || a[1] - b[1]));
  };
  const wide = (k) => girth(B.of(k).tall, T.kg(k)),
    /* 남에게 막혀 못 나아간 초부터 몸을 튼다. 나아가면 다시 편다 */ slim = (k) => wide(k) * (B.of(k).feet?.slow ? THIN : 1);
  // 막혀 선 사람은 곁의 깨어 있는 이들 눈에 띈다
  const halted = (k) => {
    const p = T.at(k, now()).p;
    for (const b of alive()) {
      if (b.k === k || b.asleep) continue;
      const q = T.at(b.k, now()).p;
      if ((q[0] - p[0]) * (q[0] - p[0]) + (q[2] - p[2]) * (q[2] - p[2]) < CLOSE * CLOSE && Math.abs(q[1] - p[1]) < 1) tell.feel(b.k, { what: 'near' });
    }
  };
  // 한 물건을 함께 쥔 짝들 [몸, 몸, 가장 멀리, 가장 가까이]. 쥔 데를 알면 두 손의 사이에서 팔이 내줄 만큼, 모르면 쥔 것의 길이와 두 팔
  const shared = () => {
    const L = [];
    for (const b of B.all())
      for (const o of T.held(b.k))
        if (o.at.hand.length > 1)
          for (const h of o.at.hand) {
            if (h <= b.k) continue;
            const g = o.at.g && [b.k, h].map((i) => o.at.g.find((x) => x[0] === i)?.[1]),
              arm = armOf(b.tall) + armOf(B.of(h).tall);
            if (g?.[0] && g[1]) {
              const x = [0, 1, 2].map((i) => g[0][i] - g[1][i]),
                n = Math.sqrt(x[0] * x[0] + x[1] * x[1] + x[2] * x[2]);
              L.push([b.k, h, n + SLACK * arm, Math.max(0, n - SLACK * arm)]);
            } else L.push([b.k, h, arm + T.form(o.k).wide, 0]);
          }
    return L;
  };
  // 셋 넘게 쥔 것은 굳은 하나다. 가장 먼 두 손이 그것의 자리를 정하고, 나머지는 제 쥔 데에서 팔이 닿는 만큼 안에 있다. K 의 몸들에서 [{ w, lo, hi }]. 세는 차례는 번호가 아니라 선 데의 차례(rank)다
  const stiff = (K, rank) => {
    const L = [],
      seen = new Set();
    for (const k of K)
      for (const o of T.held(k)) {
        if (o.at.hand.length < 3 || !o.at.g || seen.has(o.k) || !o.at.hand.every((h) => K.includes(h))) continue;
        seen.add(o.k);
        const q = T.at(o.k, now()).q,
          G = o.at.g.map(([h, g]) => [K.indexOf(h), spin(q, g)]).sort((a, b) => rank[a[0]] - rank[b[0]]);
        let [x, y, far] = [G[0], G[0], 0];
        for (const i of G)
          for (const j of G) {
            const d = (i[1][0] - j[1][0]) * (i[1][0] - j[1][0]) + (i[1][2] - j[1][2]) * (i[1][2] - j[1][2]);
            if (d > far + 1e-9) [far, x, y] = [d, i, j];
          }
        if (far < 0.01) continue;
        for (const j of G) {
          if (j === x || j === y) continue;
          /* 두 끝 사이에서 어디쯤인가: 늘이고 돌린 만큼 */ const u = [y[1][0] - x[1][0], y[1][2] - x[1][2]],
            v = [j[1][0] - x[1][0], j[1][2] - x[1][2]],
            a = (v[0] * u[0] + v[1] * u[1]) / far,
            b = (v[1] * u[0] - v[0] * u[1]) / far;
          L.push({ w: [[j[0], 1, 0], [x[0], a - 1, b], [y[0], -a, -b]], lo: 0, hi: SLACK * armOf(B.of(K[j[0]]).tall) });
        }
      }
    return L.sort((p, q) => rank[p.w[0][0]] - rank[q.w[0][0]] || rank[p.w[1][0]] - rank[q.w[1][0]] || p.hi - q.hi);
  };
  // 함께 든 긴 것이 벽이나 남의 몸에 걸리나. K 의 몸들이 A 에서 Z 로 갈 때 갈 수 있는 몫과 닿은 몸 { f, on }. 처음부터 겹친 것은 더 파고들 때만 막는다
  const barred = (K, A, Z, ya, yz) => {
    const t = now(),
      seen = new Set();
    let f = 1,
      on = null;
    for (const k of K)
      for (const o of T.held(k)) {
        if (o.at.hand.length < 2 || !o.at.g || seen.has(o.k) || !o.at.hand.every((h) => K.includes(h))) continue;
        seen.add(o.k);
        const form = T.form(o.k),
          at = (i, s) => [A[i][0] + (Z[i][0] - A[i][0]) * s, ya[i] + (yz[i] - ya[i]) * s, A[i][1] + (Z[i][1] - A[i][1]) * s],
          boxes = (s) => {
            const w = carried(
              o.at.g.map(([h, g]) => {
                const i = K.indexOf(h),
                  x = Z[i][0] - A[i][0],
                  z = Z[i][1] - A[i][1];
                return { ...handOf({ p: at(i, s), q: x * x + z * z > 1e-8 ? facing(x, z) : T.at(h, t).q }, T.form(h)), g };
              }),
              o.at.q,
              o.at.low,
            );
            return form.boxes.map((b) => moved(b, w.p, w.q));
          },
          c = T.at(o.k, t).p,
          L = T.near(c, form.reach + form.wide / 2 + 1.5, t).filter((x) => x.k !== o.k && !o.at.hand.includes(x.k) && !T.form(x.k).flows && (B.of(x.k) ? !over(T.pose(x.k)) || T.still(x.k) : T.still(x.k)));
        const hits = (s) => {
          const M = boxes(s);
          return L.map((x) => {
            const i = K.indexOf(x.k),
              S = T.boxes(x.k, t).map((b) => (i < 0 ? b : { ...b, c: [b.c[0] + (at(i, s)[0] - A[i][0]), b.c[1], b.c[2] + (at(i, s)[2] - A[i][1])] }));
            return Math.max(...M.flatMap((a) => S.map((b) => overlap(a, b))));
          });
        };
        const was = hits(0),
          stuck = (s) => {
            const i = hits(s).findIndex((v, n) => v > Math.max(GRAZE, was[n] + 1e-3));
            return i < 0 ? null : L[i].k;
          };
        let lo = 0;
        for (let s = 0.2; s < 1.01 && lo < f; s += 0.2) {
          let hit = stuck(Math.min(1, s));
          if (hit === null) {
            lo = Math.min(1, s);
            continue;
          }
          let hi = Math.min(1, s);
          for (let n = 0; n < 7; n++) {
            const m = (lo + hi) / 2,
              h = stuck(m);
            if (h === null) lo = m;
            else [hi, hit] = [m, h];
          }
          if (lo < f) [f, on] = [lo, hit];
          break;
        }
      }
    return { f, on };
  };
  const alive = () => B.all().filter((b) => b.alive && !T.of(b.k).at.back && !T.of(b.k).at.hand);
  // 길을 토막으로: [시작 초, 끝 초, 처음 점, 빠르기]
  const segs = (k) => {
    const a = T.of(k).at;
    if (!a.way) {
      const p = T.at(k, 0).p;
      return [[-Infinity, Infinity, [p[0], p[2]], [0, 0], p[1]]];
    }
    const L = [];
    let t = a.from;
    for (let i = 1; i < a.way.length; i++) {
      const p = a.way[i - 1],
        q = a.way[i],
        d = Math.sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]) + (q[2] - p[2]) * (q[2] - p[2])),
        s = d / a.v;
      if (s < 1e-9) continue;
      L.push([t, t + s, [p[0], p[2]], [(q[0] - p[0]) / s, (q[2] - p[2]) / s], p[1]]);
      t += s;
    }
    const e = a.way.at(-1);
    L.push([t, Infinity, [e[0], e[2]], [0, 0], e[1]]);
    return L;
  };
  // 두 몸이 처음 닿는 때. 앞으로 안 닿으면 끝없음. 지금이 몇 초인지와 상관없이 길만으로 센다
  const touch = (a, b, t0) => {
    if (over(T.pose(a)) || over(T.pose(b))) return Infinity;
    let best = Infinity;
    const ra = wide(a),
      rb = wide(b);
    for (const x of segs(a))
      for (const y of segs(b)) {
        const s = Math.max(x[0], y[0], t0),
          e = Math.min(x[1], y[1]);
        if (e <= s || s >= best || Math.abs(x[4] - y[4]) > 1.4 + (x[3][0] || x[3][1] || y[3][0] || y[3][1] ? 1 : 0)) continue;
        const at = (g) => [g[2][0] + (g[3][0] ? g[3][0] * (s - g[0]) : 0), g[2][1] + (g[3][1] ? g[3][1] * (s - g[0]) : 0)],
          h = soon({ p: at(x), v: x[3], r: ra }, { p: at(y), v: y[3], r: rb }, Math.min(e - s, 1e6));
        if (h !== null) best = Math.min(best, s + h);
      }
    return best;
  };
  const key = (a, b) => (a < b ? a + ' ' + b : b + ' ' + a);
  // 길이 지나는 네모. 둘의 네모가 떨어져 있으면 닿을 일이 없다
  const span = (k) => {
    const P = T.of(k).at.way ?? [T.at(k, 0).p];
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9;
    for (const p of P) {
      if (p[0] < a) a = p[0];
      if (p[0] > b) b = p[0];
      if (p[2] < c) c = p[2];
      if (p[2] > d) d = p[2];
    }
    return [a, b, c, d];
  };
  const flat = (k, s) => {
    const p = T.at(k, s).p;
    return [p[0], p[2]];
  };
  // 이 초에 걷고 있는 쪽과 빠르기
  const pace = (k, t) => (T.of(k).at.way ? segs(k).findLast((g) => g[0] <= t)[3] : [0, 0]);
  const refresh = (k) => {
    ahead(k);
    const mine = T.of(k).at.way,
      A = span(k),
      ra = wide(k);
    for (const b of alive()) {
      if (b.k === k) continue;
      const Z = span(b.k),
        r = ra + wide(b.k);
      TC.set(key(k, b.k), (mine || T.of(b.k).at.way) && A[0] - r < Z[1] && A[1] + r > Z[0] && A[2] - r < Z[3] && A[3] + r > Z[2] ? touch(k, b.k, now()) : Infinity);
    }
  };
  // 남은 점들로 다시 걷는다
  const launch = (k) => {
    const f = B.of(k).feet;
    if (T.of(k).at.way) go.stand(k, now());
    const ok = f.path.length ? go.begin(f, k) : 0;
    /* 바닥이 달라지는 데까지만 간다. 거기서 다시 센다 */ if (ok.then) tell.walk(k, { ...f, then: ok.then });
    refresh(k);
    return ok;
  };
  const stop = (k) => {
    go.stand(k, now());
    tell.walk(k, null);
    refresh(k);
  };
  return {
    start: (k, f) => {
      tell.walk(k, { ...f, path: f.after ? chase(k, f) : f.path, slow: 0 });
      return launch(k);
    },
    stop,
    refresh,
    // 몸이 사라지거나 자세가 바뀌면 모두 다시
    all: () => {
      TC.clear();
      const L = alive();
      for (const a of L) ahead(a.k);
      for (const a of L) for (const b of L) if (a.k < b.k) TC.set(key(a.k, b.k), touch(a.k, b.k, now()));
    },
    // 발에게 볼일이 있는 다음 초
    next: () => {
      const t = now();
      let n = Infinity;
      for (const b of B.all()) {
        if (!b.feet) continue;
        const a = T.of(b.k).at;
        n = Math.min(n, a.way ? (b.feet.after ? t + 1 : a.end) : t + 1);
      }
      for (const v of TC.values()) {
        if (v === Infinity) continue;
        const s = Math.floor(v);
        /* 곧 닿을 사이면 초마다 본다: 상대가 앞으로 꺾을 길은 모르므로, 언제 알아차릴지는 그때그때의 걸음이 정한다 */ n = Math.min(n, s - AHEAD > t ? s - AHEAD : s > t ? t + 1 : Infinity);
      }
      for (const M of [UPON, FEET]) for (const L of M.values()) for (const [s] of L) if (s > t) n = Math.min(n, s);
      if (shared().some(([a, b]) => B.of(a).feet || B.of(b).feet)) n = t + 1;
      return Math.max(t + 1, n);
    },
    // 이 초에 밟는 것들 [[몸, 밟은 것, 밟는 점], …]
    upon: () => [...UPON].flatMap(([k, L]) => L.filter(([s]) => s === now()).map(([, i, p]) => [k, i, p])).sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    // 이 초에 발이 내려앉은 것들
    treads: () => [...FEET].flatMap(([k, L]) => L.filter(([s]) => s === now()).map(([, i, p]) => [k, i, p])).sort((a, b) => a[0] - b[0] || a[1] - b[1]),
    // 길이 끝난 몸을 세우고, 이어 갈 길이 있으면 다시 걷게 한다. 돌려주는 것: 길이 다 끝난 몸
    arrive: () => {
      const t = now(),
        ended = new Set();
      for (const b of alive()) {
        const a = T.of(b.k).at;
        /* 끌려가던 이가 그 초를 마쳤다 */ if (!b.feet && a.way && !a.falls && a.end <= t) {
          go.stand(b.k, t);
          refresh(b.k);
        }
        if (!b.feet) continue;
        if (a.way && a.end > t && !b.feet.slip && !b.feet.after) continue;
        const rest = b.feet.after ? chase(b.k, b.feet) : [...(b.feet.slip ? b.feet.path : []), ...(b.feet.then ?? [])];
        if (a.way && a.end <= t) go.stand(b.k, t);
        const { then, ...feet } = b.feet;
        void then;
        if (rest.length) tell.walk(b.k, { ...feet, path: rest, slip: 0 });
        if (rest.length && launch(b.k)) continue;
        tell.walk(b.k, null);
        refresh(b.k);
        ended.add(b.k);
      }
      return ended;
    },
    // 이 초에서 다음 초까지의 걸음을 함께 푼다. 모두 고르고 걷기 시작한 뒤에 부른다. 느낀 것은 몸에 적혀 다음 초에 닿는다
    clash: () => {
      const t = now(),
        pairs = shared();
      /* 걸음을 풀기 앞에: 풀고 나면 막혀 선 사람은 더 다가오지 않는다 */
      /* 곧 닿을 몸을 알아차린다. 앞에 알린 것과 다를 때만 */ for (const [key, v] of TC) {
        if (v === Infinity || Math.floor(v) - AHEAD > t || v < t) continue;
        const [a, b] = key.split(' ').map(Number);
        /* 지금 걸음 그대로면 닿을까 */ if (soon({ p: flat(a, t), v: pace(a, t), r: wide(a) }, { p: flat(b, t), v: pace(b, t), r: wide(b) }, AHEAD) === null) continue;
        for (const [x, y] of [
          [a, b],
          [b, a],
        ]) {
          const q = B.of(x),
            was = q.told['몸' + y];
          if (q.asleep || (was !== undefined && Math.abs(was - v) < 2)) continue;
          sense(x, '몸' + y, Math.round(v * 10) / 10, { what: 'near' });
        }
      }
      /* 이 초 안에 닿을 짝과 한 물건을 함께 쥔 짝을 무리로 묶는다. 다른 무리의 걸음은 이것에 달리지 않는다 */ const hot = pairs.filter(([a, b]) => B.of(a).feet || B.of(b).feet);
      for (const [k, v] of TC) if (v < t + 1) hot.push(k.split(' ').map(Number));
      const G = new Map(),
        of = (k) => {
          let r = k;
          while (G.get(r) !== undefined && G.get(r) !== r) r = G.get(r);
          return r;
        };
      const unite = (a, b) => {
        for (const k of [a, b]) if (!G.has(k)) G.set(k, k);
        const x = of(a),
          y = of(b);
        if (x !== y) G.set(Math.max(x, y), Math.min(x, y));
      };
      /* 무리에 든 사람과 함께 쥔 이도, 그이와 함께 쥔 이도 무리에 든다 */ const bind = () => {
        while (pairs.some(([a, b]) => (G.has(a) || G.has(b)) && !(G.has(a) && G.has(b) && of(a) === of(b)) && (unite(a, b), true)));
      };
      for (const [a, b] of hot) unite(a, b);
      bind();
      const name = (k) => B.of(k).key,
        order = (a, b) => (name(a) < name(b) ? -1 : 1),
        groups = () => {
          const sets = new Map();
          for (const k of [...G.keys()].sort((a, b) => a - b)) (sets.get(of(k)) ?? sets.set(of(k), []).get(of(k))).push(k);
          /* 번호가 아니라 사람의 열쇠로 줄 세운다 */ return [...sets.values()].map((K) => K.sort(order));
        };
      const d = (P, Q) => Math.sqrt((P[0] - Q[0]) * (P[0] - Q[0]) + (P[1] - Q[1]) * (P[1] - Q[1]));
      // 한 무리의 이 초. { at 닿은 데, y 높이, pulled 끌린 짝 }
      const solve = (K) => {
        const /* 누구든 길을 꺾는 때마다 나눠 센다. 한 초를 곧은 금 하나로 보면 모서리를 가로질러 벽에 걸린다 */ cuts = [...new Set([t, t + 1, ...K.flatMap((k) => segs(k).map((g) => g[0]))])].filter((s) => s >= t && s <= t + 1).sort((a, b) => a - b),
          pulled = new Map() /* 누가 어느 쪽으로 끌리나 */,
          drag = new Map(),
          press = [],
          bumps = new Map() /* 이 초에 처음 부딪힌 짝 */,
          shoved = [] /* 든 것에 밀리는 몸 */,
          r = K.map(slim),
          rank = ((P) => P.map((_, i) => i).sort((a, b) => P[a][0] - P[b][0] || P[a][1] - P[b][1] || a - b).reduce((R, i, n) => ((R[i] = n), R), []))(K.map((k) => flat(k, t))),
          tied = pairs.filter(([a]) => K.includes(a)).map(([a, b, n, m]) => [...[K.indexOf(a), K.indexOf(b)].sort((x, y) => rank[x] - rank[y]), n, m]).sort((x, y) => rank[x[0]] - rank[y[0]] || rank[x[1]] - rank[y[1]] || x[2] - y[2]),
          bound = [...tied.map(([i, j, hi, lo]) => ({ w: [[i, 1, 0], [j, -1, 0]], lo, hi })), ...(tied.length ? stiff(K, rank) : [])],
          /* 다 와 갈수록 덜 끈다. 그래야 먼저 닿은 이가 아직 갈 이를 붙들지 않는다. 옛 doing.js */ might = (k, i) => {
            if (!T.of(k).at.way) return lift(k);
            const far = go.left(k, t).reduce((s, q, n, P) => s + d([q[0], q[2]], n ? [P[n - 1][0], P[n - 1][2]] : at[i]), 0),
              near = Math.max(...tied.filter((x) => x[0] === i || x[1] === i).map((x) => x[2] / 2), 0) + 0.5;
            return lift(k) * Math.max(0.05, Math.min(1, far / near));
          };
        let at = K.map((k) => flat(k, t)),
          y = K.map((k) => T.at(k, t).p[1]);
        for (let c = 1; c < cuts.length; c++) {
          const span = cuts[c] - cuts[c - 1];
          if (span < 1e-9) continue;
          const L = K.map((k, i) => {
              const a = T.of(k).at,
                q = a.way ? flat(k, cuts[c]) : at[i],
                n = d(q, at[i]),
                /* 옆으로 밀렸으면 제 빠르기로 다가가는 만큼만 */ f = n > 1e-9 ? Math.min(1, ((a.v ?? 0) * span * 1.0000001) / n) : 0;
              return { p: at[i], d: [(q[0] - at[i][0]) * f, (q[1] - at[i][1]) * f], r: r[i], y: y[i] };
            });
          /* 함께 쥔 이들은 힘껏 제 쪽으로 가려 하고, 쥔 것이 그 힘을 서로에게 옮긴다 */ if (tied.length) {
            const Q = [...new Set(tied.flatMap(([i, j]) => [i, j]))].sort((a, b) => rank[a] - rank[b]),
              X = tug(
                Q.map((i) => ({ p: at[i], d: L[i].d, f: might(K[i], i) })),
                bound.map((t) => ({ ...t, w: t.w.map(([i, a, b]) => [Q.indexOf(i), a, b]) })),
              );
            Q.forEach((i, n) => {
              const o = drag.get(i) ?? drag.set(i, [0, 0]).get(i);
              for (const c of [0, 1]) o[c] += X[n][c] - L[i].d[c];
              L[i].d = X[n];
            });
          }
          const M = meet(L, (a, b, h) => go.along(a, b, h));
          /* 가려다 남의 몸에 닿으면 그 몸은 밀리는 것을 느낀다 */ M.forEach((o, i) => {
            if (!L[i].d[0] && !L[i].d[1]) return;
            for (const j of o.met) {
              press.push([i, j]);
              const [a, b] = rank[i] < rank[j] ? [i, j] : [j, i],
                v = [a, b].map((x) => ((n) => L[x].d.map((d) => (n > 1e-9 ? d / n : 0)))(d(L[x].d, [0, 0]))),
                V = [a, b].map((x, m) => v[m].map((e) => (e * d(L[x].d, [0, 0])) / span)),
                s = bumps.has(a + ' ' + b) ? null : soon({ p: L[a].p, v: V[0], r: r[a] }, { p: L[b].p, v: V[1], r: r[b] }, span);
              if (s === null) continue;
              const [p, q] = [a, b].map((x, m) => L[x].p.map((e, c) => e + V[m][c] * s)),
                n = [(q[0] - p[0]) / d(p, q), (q[1] - p[1]) / d(p, q)],
                [va, vb] = [a, b].map((x, m) => go.runs(K[x], cuts[c - 1] + s) * (v[m][0] * n[0] + v[m][1] * n[1]));
              if (va > vb) bumps.set(a + ' ' + b, [a, b, p, q, n, va, vb]);
            }
          });
          /* 벽이나 남의 몸에 걸려 하나가 덜 갔으면 함께 쥔 모두가 거기서 선다. 짝마다 따로 줄이면 뒤 짝이 앞 짝을 다시 늘이므로, 모두를 함께 줄이는 몫 하나로 센다 */ let f = 1;
          for (const { w, hi } of bound) {
            const g = spanOf(w, (i) => at[i]),
              e = spanOf(w, (i) => M[i].p),
              then = Math.sqrt(e[0] * e[0] + e[1] * e[1]);
            if (then <= hi + 2e-3 || then <= Math.sqrt(g[0] * g[0] + g[1] * g[1]) + 1e-9) continue;
            const h = [e[0] - g[0], e[1] - g[1]],
              A = h[0] * h[0] + h[1] * h[1],
              H = g[0] * h[0] + g[1] * h[1],
              C = g[0] * g[0] + g[1] * g[1] - hi * hi;
            f = Math.min(f, C >= 0 ? 0 : Math.max(0, Math.min(1, (Math.sqrt(H * H - A * C) - H) / A)));
            if (w.length === 2) pulled.set(w[0][0], [-g[0], -g[1]]).set(w[1][0], g);
          }
          const held = new Set(tied.flatMap(([i, j]) => [i, j]));
          /* 든 것이 벽이나 몸에 걸리면 함께 든 모두가 거기서 선다 */ if (held.size) {
            const Z = M.map((o, i) => (f < 1 && held.has(i) ? [at[i][0] + (o.p[0] - at[i][0]) * f, at[i][1] + (o.p[1] - at[i][1]) * f] : o.p)),
              b = barred(K, at, Z, y, M.map((o) => o.y));
            if (b.f < 1) {
              f *= b.f;
              if (B.of(b.on)) shoved.push([b.on, [...held].reduce((s, i) => [s[0] + Z[i][0] - at[i][0], s[1] + Z[i][1] - at[i][1]], [0, 0])]);
            }
          }
          at = M.map((o, i) => (f < 1 && held.has(i) ? [at[i][0] + (o.p[0] - at[i][0]) * f, at[i][1] + (o.p[1] - at[i][1]) * f] : o.p));
          y = M.map((o, i) => (f < 1 && held.has(i) ? go.along(L[i].p, at[i], y[i]).y : o.y));
        }
        for (const [a, b, p, q, n, va, vb] of bumps.values()) {
          const o = go.bumps(K[a], K[b], [p[0], y[a], p[1]], [q[0], y[b], q[1]], n, va, vb),
            i = K.indexOf(o.who);
          [at[i], y[i]] = [[o.p[0], o.p[2]], o.p[1]];
        }
        for (const [i, v] of drag) if (v[0] * v[0] + v[1] * v[1] > DRAGGED * DRAGGED) pulled.set(i, v);
        return { K, at, y, pulled, press, shoved };
      };
      /* 미끄러져서 무리 밖의 사람에게 닿으면 그 사람까지 넣어 다시 푼다 */ let done;
      for (let n = 0; ; n++) {
        done = groups().map(solve);
        if (n > 8) break;
        let more = 0;
        const E = done.flatMap((o) => o.K.map((k, i) => [k, o.at[i], o.y[i]]));
        for (const [k, p, y] of E)
          for (const b of alive()) {
            if (b.k === k || over(T.pose(b.k)) || over(T.pose(k)) || (G.has(b.k) && of(b.k) === of(k))) continue;
            const e = E.find((x) => x[0] === b.k),
              q = e ? e[1] : flat(b.k, t + 1),
              h = e ? e[2] : T.at(b.k, t + 1).p[1];
            if (Math.abs(h - y) > 1.4 || d(p, q) > slim(k) + slim(b.k) - 1e-3) continue;
            unite(k, b.k);
            more = 1;
          }
        if (!more) break;
        bind();
      }
      const pressed = new Set();
      for (const { K, at, y, pulled, press, shoved } of done) {
        for (const [k, u] of shoved) {
          const n = Math.sqrt(u[0] * u[0] + u[1] * u[1]) || 1,
            r = (v) => Math.round(v * 100) / 100;
          pressed.add(k);
          sense(k, '밀림', JSON.stringify([Math.round((2 * u[0]) / n), Math.round((2 * u[1]) / n)]), { what: 'push', dir: [r(u[0] / n), r(u[1] / n)] });
        }
        const S = K.map((k) => flat(k, t));
        for (const [i, j] of press) {
          const u = [S[j][0] - S[i][0], S[j][1] - S[i][1]],
            n = Math.sqrt(u[0] * u[0] + u[1] * u[1]) || 1,
            r = (v) => Math.round(v * 100) / 100;
          pressed.add(K[j]);
          sense(K[j], '밀림', JSON.stringify([Math.round((2 * u[0]) / n), Math.round((2 * u[1]) / n)]), { what: 'push', dir: [r(u[0] / n), r(u[1] / n)] });
        }
        for (const [i, u] of pulled) {
          const n = Math.sqrt(u[0] * u[0] + u[1] * u[1]) || 1,
            r = (v) => Math.round(v * 100) / 100;
          /* 쪽이 달라지면 다시 느낀다 */ sense(K[i], '끌림', JSON.stringify([Math.round((2 * u[0]) / n), Math.round((2 * u[1]) / n)]), { what: 'pull', dir: [r(u[0] / n), r(u[1] / n)] });
        }
        K.forEach((k, i) => {
          const b = B.of(k);
          const p = at[i];
          /* 제 발로 가려던 것이 아닌데 끌려간다 */ if (!b.feet) {
            if (d(p, S[i]) > 1e-3) go.slip(k, [p[0], y[i], p[1]], 1);
            return;
          }
          if (d(p, flat(k, t + 1)) < 1e-6 && Math.abs(y[i] - T.at(k, t + 1).p[1]) < 0.05) return;
          const left = go.left(k, t),
            P = left.length ? left : b.feet.path,
            /* 길의 끝까지 남은 만큼. 옆으로 미끄러지기만 하면 줄지 않는다 */ far = P.reduce((s, q, n) => s + d([q[0], q[2]], n ? [P[n - 1][0], P[n - 1][2]] : p), 0),
            slow = far > (b.feet.far ?? Infinity) - 0.1 ? (b.feet.slow ?? 0) + 1 : 0;
          go.slip(k, [p[0], y[i], p[1]]);
          tell.walk(k, { ...b.feet, path: P, slip: 1, slow, far: slow ? (b.feet.far ?? far) : far });
          if (slow && slow % STUCK === 0) {
            tell.feel(k, { what: 'blocked', sec: STUCK });
            halted(k);
          }
        });
        for (const k of K) refresh(k);
      }
      for (const b of B.all()) if (b.told['밀림'] && !pressed.has(b.k)) tell.told(b.k, '밀림', undefined);
      for (const b of B.all()) if (b.told['끌림'] && !pairs.some((x) => x.includes(b.k))) tell.told(b.k, '끌림', undefined);
    },
  };
  // 까닭이 되었던 것을 적고, 처음이거나 달라졌을 때만 느낀다
  function sense(k, what, v, f) {
    const was = B.of(k).told[what];
    tell.told(k, what, v);
    if (was !== v) tell.feel(k, f);
  }
  // 좇아가는 길: 그것이 지금 있는 데까지 곧게. gap 만큼 앞에서 선다
  function chase(k, f) {
    const q = go.after(f, k),
      p = T.at(k, now()).p,
      x = q[0] - p[0],
      z = q[2] - p[2],
      d = Math.sqrt(x * x + z * z),
      n = d - (f.gap ?? 0.5);
    return n < 0.05 ? [] : [[p[0] + (x * n) / d, q[1], p[2] + (z * n) / d]];
  }
};
