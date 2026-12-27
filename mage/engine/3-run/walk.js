// 발. 걷는 몸들을 옮긴다. 홀로 가는 동안은 한 번에 세고, 누구의 몸에 닿을 만하면 초마다 함께 센다
import { meet, soon } from '../0-kernel/meet.js';
// 몸의 반 굵기(m) · 몇 초 앞에서 알아차리나 · 몇 초를 못 나아가면 막힌 것을 느끼나. 잠정
const R = 0.2,
  AHEAD = 3,
  STUCK = 3;
export const make = ({ own, go }) => {
  const B = own.bodies.read,
    T = own.things.read,
    now = own.time.read.now,
    tell = own.bodies.do,
    TC = new Map() /* 짝 → 닿는 초. 걷는 길에서 나오는 값이라 저장하지 않는다 */;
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
      return Math.max(t + 1, n);
    },
    // 이 초의 걸음을 푼다. 돌려주는 것 { ended: 길이 끝난 몸, felt: 까닭이 난 몸 }
    step: () => {
      const t = now(),
        ended = new Set(),
        felt = new Set();
      for (const b of alive()) {
        if (!b.feet) continue;
        const a = T.of(b.k).at;
        if (a.way && a.end > t && !b.feet.slip && !b.feet.after) continue;
        const rest = b.feet.after ? chase(b.k, b.feet) : b.feet.slip ? b.feet.path : [];
        if (a.way && a.end <= t) go.stand(b.k, t);
        if (!rest.length) {
          tell.walk(b.k, null);
          refresh(b.k);
          ended.add(b.k);
          continue;
        }
        tell.walk(b.k, { ...b.feet, path: rest, slip: 0 });
        if (!launch(b.k)) {
          tell.walk(b.k, null);
          ended.add(b.k);
        }
      }
      /* 이 초 안에 닿을 짝들을 무리로 묶는다. 다른 무리의 걸음은 이것에 달리지 않는다 */ const hot = [];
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
      for (const K of sets.values()) {
        const L = K.map((k) => {
            const p = T.at(k, t).p,
              q = T.at(k, t + 1).p;
            return { p: [p[0], p[2]], d: T.of(k).at.way ? [q[0] - p[0], q[2] - p[2]] : [0, 0], r: R, y: p[1] };
          }),
          M = meet(L, (a, b) => go.free(a, b, L[0].y));
        K.forEach((k, i) => {
          const b = B.of(k);
          if (!b.feet) return;
          const w = L[i],
            m = M[i],
            off = Math.abs(m.p[0] - w.p[0] - w.d[0]) + Math.abs(m.p[1] - w.p[1] - w.d[1]);
          if (off < 1e-6) return;
          const left = go.left(k, t),
            went = Math.sqrt((m.p[0] - w.p[0]) * (m.p[0] - w.p[0]) + (m.p[1] - w.p[1]) * (m.p[1] - w.p[1])),
            slow = went < 0.1 ? (b.feet.slow ?? 0) + 1 : 0;
          go.slip(k, m.p);
          tell.walk(k, { ...b.feet, path: left.length ? left : b.feet.path, slip: 1, slow: slow % STUCK });
          if (slow === STUCK) {
            tell.feel(k, { what: 'blocked', sec: STUCK });
            felt.add(k);
          }
        });
        for (const k of K) refresh(k);
      }
      /* 곧 닿을 몸을 알아차린다. 앞에 알린 것과 다를 때만 */ for (const [key, v] of TC) {
        if (v === Infinity || v - AHEAD > t || v < t) continue;
        const [a, b] = key.split(' ').map(Number);
        for (const [x, y] of [
          [a, b],
          [b, a],
        ]) {
          const q = B.of(x);
          if (q.asleep) continue;
          const was = q.told['몸' + y];
          if (was !== undefined && Math.abs(was - v) < 2) continue;
          tell.told(x, '몸' + y, Math.round(v * 10) / 10);
          felt.add(x);
        }
      }
      return { ended, felt };
    },
  };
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
