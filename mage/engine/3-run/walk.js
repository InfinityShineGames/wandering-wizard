// 발. 걷는 몸들을 옮긴다. 홀로 가는 동안은 한 번에 세고, 누구의 몸에 닿을 만하면 초마다 함께 센다
import { meet, soon } from '../0-kernel/meet.js';
// 몸의 반 굵기(m) · 몇 초 앞에서 알아차리나 · 몇 초를 못 나아가면 막힌 것을 느끼나. 잠정
const R = 0.2,
  AHEAD = 3,
  STUCK = 3,
  ARMS = 1.7; /* 마주 쥔 두 사람 사이의 가장 먼 거리 */
export const make = ({ own, go }) => {
  const B = own.bodies.read,
    T = own.things.read,
    now = own.time.read.now,
    tell = own.bodies.do,
    TC = new Map() /* 짝 → 닿는 초. 걷는 길에서 나오는 값이라 저장하지 않는다 */;
  // 한 물건을 함께 쥔 짝들
  const shared = () => {
    const L = [];
    for (const b of B.all()) for (const o of T.held(b.k)) if (o.at.hand.length > 1) for (const h of o.at.hand) if (h > b.k) L.push([b.k, h]);
    return L;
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
    let best = Infinity;
    for (const x of segs(a))
      for (const y of segs(b)) {
        const s = Math.max(x[0], y[0], t0),
          e = Math.min(x[1], y[1]);
        if (e <= s || s >= best || Math.abs(x[4] - y[4]) > 1.4) continue;
        const at = (g) => [g[2][0] + (g[3][0] ? g[3][0] * (s - g[0]) : 0), g[2][1] + (g[3][1] ? g[3][1] * (s - g[0]) : 0)],
          h = soon({ p: at(x), v: x[3], r: R }, { p: at(y), v: y[3], r: R }, Math.min(e - s, 1e6));
        if (h !== null) best = Math.min(best, s + h);
      }
    return best;
  };
  const key = (a, b) => (a < b ? a + ' ' + b : b + ' ' + a);
  const refresh = (k) => {
    for (const b of alive()) if (b.k !== k) TC.set(key(k, b.k), T.of(k).at.way || T.of(b.k).at.way ? touch(k, b.k, now()) : Infinity);
  };
  // 남은 점들로 다시 걷는다
  const launch = (k) => {
    const f = B.of(k).feet;
    if (T.of(k).at.way) go.stand(k, now());
    const ok = f.path.length ? go.begin(f, k) : 0;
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
        for (const x of [s - AHEAD, s]) if (x > t) n = Math.min(n, x);
      }
      if (shared().some(([a, b]) => B.of(a).feet || B.of(b).feet)) n = t + 1;
      return Math.max(t + 1, n);
    },
    // 길이 끝난 몸을 세우고, 이어 갈 길이 있으면 다시 걷게 한다. 돌려주는 것: 길이 다 끝난 몸
    arrive: () => {
      const t = now(),
        ended = new Set();
      for (const b of alive()) {
        if (!b.feet) continue;
        const a = T.of(b.k).at;
        if (a.way && a.end > t && !b.feet.slip && !b.feet.after) continue;
        const rest = b.feet.after ? chase(b.k, b.feet) : b.feet.slip ? b.feet.path : [];
        if (a.way && a.end <= t) go.stand(b.k, t);
        if (rest.length) tell.walk(b.k, { ...b.feet, path: rest, slip: 0 });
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
      for (const [a, b] of hot) {
        for (const k of [a, b]) if (!G.has(k)) G.set(k, k);
        const x = of(a),
          y = of(b);
        if (x !== y) G.set(Math.max(x, y), Math.min(x, y));
      }
      const sets = new Map();
      for (const k of [...G.keys()].sort((a, b) => a - b)) (sets.get(of(k)) ?? sets.set(of(k), []).get(of(k))).push(k);
      const name = (k) => B.of(k).key,
        order = (a, b) => (name(a) < name(b) ? -1 : 1);
      for (const K of sets.values()) {
        /* 번호가 아니라 사람의 열쇠로 줄 세운다 */ K.sort(order);
        const d = (P, Q) => Math.sqrt((P[0] - Q[0]) * (P[0] - Q[0]) + (P[1] - Q[1]) * (P[1] - Q[1])),
          flat = (k, s) => {
            const p = T.at(k, s).p;
            return [p[0], p[2]];
          },
          S = K.map((k) => flat(k, t)),
          up = K.map((k) => T.at(k, t).p[1]),
          /* 누구든 길을 꺾는 때마다 나눠 센다. 한 초를 곧은 금 하나로 보면 모서리를 가로질러 벽에 걸린다 */ cuts = [...new Set([t, t + 1, ...K.flatMap((k) => segs(k).map((g) => g[0]))])].filter((s) => s >= t && s <= t + 1).sort((a, b) => a - b),
          pulled = new Map(),
          tied = pairs.map(([a, b]) => [K.indexOf(a), K.indexOf(b)].sort((x, y) => x - y)).filter(([i]) => i >= 0).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
        let at = S;
        for (let c = 1; c < cuts.length; c++) {
          const span = cuts[c] - cuts[c - 1];
          if (span < 1e-9) continue;
          const L = K.map((k, i) => {
              const a = T.of(k).at,
                q = a.way ? flat(k, cuts[c]) : at[i],
                n = d(q, at[i]),
                /* 옆으로 밀렸으면 제 빠르기로 다가가는 만큼만 */ f = n > 1e-9 ? Math.min(1, ((a.v ?? 0) * span * 1.0000001) / n) : 0;
              return { p: at[i], d: [(q[0] - at[i][0]) * f, (q[1] - at[i][1]) * f], r: R };
            }),
            M = meet(L, (a, b, i) => go.free(a, b, up[i]));
          /* 팔이 닿는 만큼보다 멀어질 수 없다. 힘의 법칙이 서기 전에는 둘 다 거기서 선다 */ for (const [i, j] of tied) {
            const then = d(M[i].p, M[j].p);
            if (then <= ARMS || then <= d(at[i], at[j]) + 1e-9) continue;
            /* 팔 길이가 되는 데까지만 함께 간다 */ const g = [at[i][0] - at[j][0], at[i][1] - at[j][1]],
              h = [M[i].p[0] - M[j].p[0] - g[0], M[i].p[1] - M[j].p[1] - g[1]],
              A = h[0] * h[0] + h[1] * h[1],
              H = g[0] * h[0] + g[1] * h[1],
              C = g[0] * g[0] + g[1] * g[1] - ARMS * ARMS,
              f = C >= 0 ? 0 : Math.max(0, Math.min(1, (Math.sqrt(H * H - A * C) - H) / A));
            for (const x of [i, j]) M[x] = { ...M[x], p: [at[x][0] + (M[x].p[0] - at[x][0]) * f, at[x][1] + (M[x].p[1] - at[x][1]) * f] };
            pulled.set(i, j).set(j, i);
          }
          at = M.map((o) => o.p);
        }
        for (const [x, y] of pulled) {
          const r = (v) => Math.round(v * 100) / 100;
          sense(K[x], '끌림', 1, { what: 'pull', dir: [r(S[y][0] - S[x][0]), r(S[y][1] - S[x][1])] });
        }
        K.forEach((k, i) => {
          const b = B.of(k);
          if (!b.feet) return;
          const p = at[i];
          if (d(p, flat(k, t + 1)) < 1e-6) return;
          const left = go.left(k, t),
            P = left.length ? left : b.feet.path,
            /* 길의 끝까지 남은 만큼. 옆으로 미끄러지기만 하면 줄지 않는다 */ far = P.reduce((s, q, n) => s + d([q[0], q[2]], n ? [P[n - 1][0], P[n - 1][2]] : p), 0),
            slow = far > (b.feet.far ?? Infinity) - 0.1 ? (b.feet.slow ?? 0) + 1 : 0;
          go.slip(k, p);
          tell.walk(k, { ...b.feet, path: P, slip: 1, slow: slow % STUCK, far: slow ? (b.feet.far ?? far) : far });
          if (slow === STUCK) tell.feel(k, { what: 'blocked', sec: STUCK });
        });
        for (const k of K) refresh(k);
      }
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
