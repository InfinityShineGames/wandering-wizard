// 길. 제가 믿는 땅에서 지날 점들을 찾는다. 모르는 벽은 없는 줄로 알고 간다
import { route, lengthOf, cellOf, midOf, stepOn, floorsOf, mapWith, roomOf, straight, ahead, nearest, strideMap } from '../0-kernel/path.js';
import { slide } from '../0-kernel/grid.js';
import { heading } from './jam.js';
import { odds } from './memory.js';
import { foot, apart, moved, NOTURN } from '../0-kernel/shape.js';
import { armOf, shoulderOf, eyeOf, under, hollow, rim } from '../0-kernel/arm.js';
import { hollow as cave, HAND } from '../0-kernel/hollow.js';
import { between, points } from '../0-kernel/sight.js';
import { over as stepOver, SHIFT as REACH } from '../0-kernel/body.js';
import { PLAIN } from '../0-kernel/rub.js';
// 사람을 본 지 얼마 동안 아직 거기 있다고 여기나(초). 잠정
// · 몸 둘이 비켜 가는 데 드는 사이(m)
const SEEN = 30,
  NEAR = 0.42,
  /* 물러나서라도 비켜설 만한 거리(m). 잠정 · 몸 하나의 반 너비(m) */ BACK = 8,
  SELF = 0.25,
  /* 서 있는 사람을 돌아가느라 더 걸을 만한 길이(m). 그보다 멀면 비킬 때까지 기다린다 */ AROUND = 6,
  /* 일어나며 옮겨 설 수 있는 거리(m). 제 자리를 어림으로 아는 만큼 덜 잡는다 */ SHIFT = REACH - 0.05,
  /* 이만큼 돌아다닐 수 있으면 갇힌 데가 아니다(m²) */ ROOM = 12,
  /* 속을 들여다볼 만한 거리(m). 잠정 */ PEEK = 2.2,
  /* 놓을 것과 제 몸 사이에 두는 틈(m). 몸통의 반지름보다 조금 넉넉히 */ WAIST = 0.22,
  /* 허리를 굽혀 손이 닿는 깊이(m). 몸이 닿는 0.6보다 조금 넉넉히 */ STOOP = 0.55;
export const make = (C, M) => {
  const N = C.grid.map.N,
    LOST = new WeakMap() /* 마음 → 방금 길이 안 나온 물음 [어떻게, 어디로, 얼마나 가까이, 무엇을]. 한 번 고르는 동안에만 쓰고 저장하지 않는다 */,
    /* 믿는 것들의 목록 → 그 목록으로 만든 것. 무엇을 쥐고 어디에 섰다고 그려 본 몸도 믿는 땅은 하나다 */ SAME = new WeakMap(),
    /* 생김새와 기운 쪽 → 손이 드나들 만큼 위로 트인 속이 있나 */ MOUTH = new Map(),
    O = new WeakMap(); /* 마음 → [내용의 자국, 믿는 지도, 사람들이 선 칸, 그 사람들까지 막은 지도, 막혔던 데를 뺀 지도, 내려설 데를 물은 때의 모습, 내려설 데]. 외운 것이라 저장하지 않는다 */
  // 본 모양 그대로, 지금 놓인 쪽에서 위로 손이 들어가나. 엎어 놓은 그릇에는 없다
  const mouthed = (o) => {
    const { boxes, flows } = C.form(o);
    if (flows || boxes.length < 2) return false;
    const q = (o.q ?? NOTURN).map((v) => Math.round(v * 20) / 20),
      key = (o.shape ? JSON.stringify(o.shape) : (o.like ?? o.kind)) + ' ' + q;
    if (!MOUTH.has(key)) {
      if (MOUTH.size > 2000) MOUTH.clear();
      MOUTH.set(key, (cave(boxes.map((b) => moved(b, [0, 0, 0], q)))?.wide ?? 0) > HAND);
    }
    return MOUTH.get(key);
  };
  // 믿는 땅의 기울기를 지도에 적는다. 발이 나아가나는 걷는 법칙의 그 식(0-kernel/rub.js)이 믿는 높이로 답한다. 발과 땅의 문질림은 디뎌 보기 앞에는 모르므로 여느 겉으로 안다
  // 길 칸 → [그 칸의 땅 높이, 기울기]. 처음 땅대로 믿는 이들은 같은 것을 쓴다
  const FIRST = [],
    sloped = (D, m, T) =>
      Object.assign(D, {
        grip: PLAIN,
        tilt: (c, y) => {
          let t = T[c];
          if (!t) {
            const [x, z] = midOf(C.grid.map, c),
              h = C.land.y(m, x, z),
              up = h === null ? null : C.land.tilt(m, x, z);
            T[c] = t = [h, up && (up[0] || up[1]) ? up : null];
          }
          return t[0] !== null && Math.abs(y - t[0]) < 1e-6 ? t[1] : null;
        },
      });
  // 외운 것이 아직 맞는지는 길을 정하는 것들의 내용으로 안다. 누가 고쳤는지 따로 알릴 필요가 없다
  const print = (m) => {
    let a = 17,
      b = 0;
    const add = (v) => {
      a = (Math.imul(a, 31) + v) | 0;
      b = (Math.imul(b ^ v, 0x85ebca6b) + 7) | 0;
    };
    /* 길에 걸리는 것만. 빵이 옮겨졌다고 지도를 다시 만들지 않는다 */ for (const i of C.bars) if (m.on[i] !== 1) add(i + 1);
    for (const o of m.more)
      if (o.n > 0 && !o.hung && C.form(o).bars) {
        add(o.id);
        if (o.shape) for (const c of JSON.stringify(o.shape)) add(c.charCodeAt(0));
        for (const v of o.p) add(Math.round(v * 1000));
        for (const v of o.q ?? []) add(Math.round(v * 1000));
      }
    for (const f of m.fails) if (f.do === 'go') for (const v of f.p) add(Math.round(v * 1000) + 3);
    /* 땅이 파였거나 물이 불었다고 본 데 */ for (const c of C.land.bars(m)) {
      add(c + 5);
      add(m.land[c][1] ?? -(m.land[c][0] > 90));
    }
    return a * 4294967296 + b;
  };
  const over = (m) => {
    const key = print(m),
      c = O.get(m) ?? ((b) => b && [...b])(SAME.get(m.more));
    if (c && c[0] === key) {
      if (!O.has(m)) {
        c[1] = strideMap(c[1], m.tall);
        O.set(m, c);
      }
      return c[1];
    }
    const gone = new Set();
    for (const i of C.bars) if (m.on[i] !== 1) gone.add(i);
    const more = m.more.filter((o) => o.n > 0 && !o.hung && C.form(o).bars).map((o) => [C.placed(o, o.p, o.q), false]),
      /* 전에 막혔던 데 */ stop = m.fails.filter((f) => f.do === 'go').map((f) => cellOf(C.grid.map, f.p[0], f.p[2])).filter((c) => c >= 0),
      L = C.land.bars(m),
      land = L.length ? { cells: C.land.paths(L), y: (x, z) => C.land.y(m, x, z), deep: (x, z) => C.land.deep(m, x, z) } : undefined,
      T = L.length ? [] : FIRST,
      D = strideMap(sloped(C.grid.other(gone, more, stop, land), m, T), m.tall);
    O.set(m, [key, D, null, null, stop.length ? ((open) => () => (open ??= sloped(C.grid.other(gone, more, [], land), m, T)))(null) : null]);
    SAME.set(m.more, O.get(m));
    return D;
  };
  // 방금 본, 가만히 있는 사람들. 걷는 사람은 곧 지나가므로 길을 막는다고 여기지 않는다. 누운 사람은 넘어간다
  const still = (m) => M.bodies(m).filter((q) => m.t - q.t < SEEN && !m.movers.some((o) => (o.v[0] || o.v[1]) && (o.p[0] - q.p[0]) * (o.p[0] - q.p[0]) + (o.p[2] - q.p[2]) * (o.p[2] - q.p[2]) < 0.09));
  const stand = (m) => still(m).filter((q) => !stepOver(q.pose));
  const shut = (m, F) => {
    const D = over(m),
      me = m.self.p,
      my = cellOf(C.grid.map, me[0], me[2]),
      key = my + ' ' + JSON.stringify(F.map((q) => q.p)),
      c = O.get(m);
    if (c[2] === key) return c[3];
    const L = [];
    for (const q of F) {
      const c = cellOf(C.grid.map, q.p[0], q.p[2]),
        /* 벌써 붙어 서 있으면 지금보다 다가가는 데만 막힌다 */ [x, z] = midOf(C.grid.map, my),
        near = Math.min(NEAR * NEAR, (q.p[0] - x) * (q.p[0] - x) + (q.p[2] - z) * (q.p[2] - z) - 1e-6);
      for (let j = -3; j <= 3; j++)
        for (let i = -3; i <= 3; i++) {
          const n = c + j * N + i;
          if (n < 0 || n >= N * N || n === my) continue;
          const [a, b] = midOf(C.grid.map, n);
          if ((a - q.p[0]) * (a - q.p[0]) + (b - q.p[2]) * (b - q.p[2]) < near) L.push([n, []]);
        }
    }
    c[2] = key;
    return (c[3] = mapWith(D, L));
  };
  // 이 길이 그 사람 몸에 걸리나
  const by = (a, P, q) => {
    let p = a;
    for (const b of P) {
      const x = b[0] - p[0],
        z = b[2] - p[2],
        n = x * x + z * z,
        s = n < 1e-9 ? 0 : Math.max(0, Math.min(1, ((q[0] - p[0]) * x + (q[2] - p[2]) * z) / n)),
        u = p[0] + x * s - q[0],
        v = p[2] + z * s - q[2];
      if (u * u + v * v < 0.15) return true;
      p = b;
    }
    return false;
  };
  // 벽이나 가구에 붙어 서 있으면 먼저 어디로 떨어지나. 걷는 법칙과 같은 식으로, 있다고 믿는 것들에 더 붙지 않고 갈 수 있는 가장 가까운 디딜 데
  const loose = (m, p) => {
    const g = C.grid.map,
      D = over(m),
      c = cellOf(g, p[0], p[2]);
    if (c < 0 || stepOn(D, c, p[1]) !== null) return p;
    if (floorsOf(D, c).length) return afloat(m, D, p) ?? p;
    const by = (L) => L.filter((b) => Math.abs(b.c[0] - p[0]) - b.e[0] < SHIFT + 0.3 && Math.abs(b.c[2] - p[2]) - b.e[2] < SHIFT + 0.3),
      B = [...C.bars.filter((i) => m.on[i] === 1).flatMap((i) => by(C.first[i].boxes)), ...m.more.filter((o) => o.n > 0 && !o.hung && C.form(o).bars).flatMap((o) => by(C.placed(o, o.p, o.q)))],
      R = Math.ceil(SHIFT / g.C),
      L = [];
    for (let j = -R; j <= R; j++)
      for (let i = -R; i <= R; i++) {
        const q = c + j * N + i,
          h = q < 0 || q >= N * N ? null : stepOn(D, q, p[1]);
        if (h === null) continue;
        const [x, z] = midOf(g, q);
        L.push([(x - p[0]) * (x - p[0]) + (z - p[2]) * (z - p[2]), q, [x, h, z]]);
      }
    L.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return L.find(([d, , b]) => d <= SHIFT * SHIFT && slide(B, p, b, p[1]) >= 1)?.[2] ?? afloat(m, D, p) ?? p;
  };
  // 발밑에 디딜 데가 없는데 물에 떠 있으면 물이 받치므로, 멀어도 가장 가까운 디딜 데까지 곧게 갈 수 있다. 길은 거기서부터다
  const afloat = (m, D, p) => {
    const a = C.land.deep(m, p[0], p[2]) > 0 ? nearest(D, p) : null;
    return a && ((c) => [c[0], a[1], c[1]])(midOf(C.grid.map, a[0]));
  };
  // 서 있는 사람을 돌아서 찾고, 돌아갈 데가 없으면 그 사람이 비킬 줄로 알고 찾는다
  const find = (m, p, close, may) => {
    const from = start(m).p,
      a = loose(m, from),
      P = seek(m, a, p, close, may);
    return P && a !== from ? [a, ...P] : P;
  };
  const seek = (m, a, p, close, may) => {
    const F = stand(m),
      P0 = route(over(m), a, p, close, may),
      again = P0 ? null : O.get(m)[4],
      /* 다른 길이 없으면 전에 막혔던 데로도 다시 가 본다 */ P = P0 ?? (again ? route(strideMap(again(), m.tall), a, p, close, may) : null);
    /* 길에 사람이 없으면 돌아갈 까닭도 없다 */ return P && F.length && F.some((q) => by(a, P, q.p)) ? route(shut(m, F), a, p, close, may, lengthOf(a, P) * 1.5 + AROUND) || P : P;
  };
  // 몸을 여기서 저기로 옮겨 앉거나 눕거나 설 틈이 있나. 믿는 벽들 사이로 가슴 높이로 트였나
  const clear = (m, a, b, B = M.blocks(m)) => {
    const y = Math.max(a[1], b[1]) + 0.9,
      p = [a[0], y, a[2]],
      q = [b[0], y, b[2]];
    return !between(C.see, p, q, B.skip) && !(B.more && between(B.more, p, q));
  };
  // 어디서부터 걷나. 눕거나 앉아 있으면 먼저 곁에 내려선다. { p 걷기 시작할 데, off 내려설 데, via 그 앞에 옮겨 앉을 데 }
  const start = (m) => {
    const p = m.self.p,
      g = C.grid.map,
      D = over(m);
    /* 남에게 업혔으면 내려선 바닥에서부터다 */ if (m.self.borne) return { p: [p[0], C.y(p[0], p[2]) ?? p[1], p[2]] };
    if (m.self.pose === 'stand' || m.self.pose === 'crawl') return { p };
    /* 사람이 서 있는 데와 방금 안 됐던 데는 뺀다 */ const full = [...M.bodies(m).filter((q) => m.t - q.t < 60).map((q) => q.p), ...m.fails.filter((f) => f.do === 'pose' && m.t - f.t < 120).map((f) => f.p)],
      /* 거기 서려다 안 됐던 데는 그만큼 먼 셈이다 */ balked = m.fails.filter((f) => f.do === 'up'),
      /* 잊는 만큼은 십오 분마다 센다. 이어 살아도 같은 셈이 나오게 */ at = Math.floor(m.t / 900) * 900,
      far = (x, z) => Math.max(1, ...balked.filter((f) => (x - f.p[0]) * (x - f.p[0]) + (z - f.p[2]) * (z - f.p[2]) < 0.09).map((f) => odds(f, Math.max(f.t, at)))),
      memo = O.get(m),
      key = JSON.stringify([p, full, balked, balked.length ? at : 0]);
    if (memo[5] === key) return memo[6];
    // 앉은 채 a 에서 옮겨 갈 수 있는 바닥들 [거리의 제곱, 칸, x, 높이, z]. 가까운 차례로
    // low 이보다 낮은 데만(m, a 의 높이에서). 내려설 때는 앉은 데보다 낮은 바닥이고, 옮겨 앉을 때는 같은 높이도 된다
    const near = (a, low) => {
      const c = cellOf(g, a[0], a[2]),
        R = 7,
        L = [];
      for (let j = -R; j <= R; j++)
        for (let i = -R; i <= R; i++) {
          const q = c + j * N + i;
          if (q < 0 || q >= N * N) continue;
          const [x, z] = midOf(g, q),
            d = (x - a[0]) * (x - a[0]) + (z - a[2]) * (z - a[2]);
          if (d > SHIFT * SHIFT || full.some((s) => (x - s[0]) * (x - s[0]) + (z - s[2]) * (z - s[2]) < 0.18)) continue;
          /* 몸을 옮길 틈이 있어야 한다: 앉고 누울 때와 같은 자로, 가슴 높이로 트였나 본다 */ for (const h of floorsOf(D, q)) if (h <= Math.max(a[1] + low, C.y(x, z) + 0.12) && h > a[1] - 1 && clear(m, a, [x, h, z])) L.push([(d + 0.01) * far(x, z), q, x, h, z]);
        }
      return L.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[3] - b[3]);
    };
    const L = near(p, -0.1);
    /* 걸어 나가면 가장 넓은 데로 이어지는 바닥으로, 그 가운데 가장 가까운 데로. 침대의 낮은 틀도 디딜 수는 있지만 거기서는 아무 데도 못 간다 */ let b = null,
      most = 0;
    for (const [, q, x, h, z] of L) {
      const r = roomOf(D, q, h, ROOM);
      if (r <= most) continue;
      most = r;
      b = [x, h, z];
      if (r >= ROOM - 1e-9) break;
    }
    /* 곧바로 내려설 데가 막다른 데뿐이면(구석의 침대) 옆 침대로 한 번 옮겨 앉아 내려선다 */ let via = null;
    if (most < ROOM - 1e-9)
      for (const [, , x, h, z] of near(p, 0.05)) {
        const t = near([x, h, z], -0.1).find(([, q, , k]) => roomOf(D, q, k, ROOM) >= ROOM - 1e-9);
        if (!t) continue;
        via = [x, h, z];
        b = [t[2], t[3], t[4]];
        break;
      }
    memo[5] = key;
    return (memo[6] = b ? { p: b, off: b, ...(via ? { via } : {}) } : { p });
  };
  const lost = (m, P, ...q) => {
    if (P === null) LOST.set(m, q);
    return P;
  };
  const api = {
    // 앉거나 누운 데서 일어설 틈이 없나. 그러면 어디로도 길이 안 나오지만, 저기가 막힌 것은 아니다
    pinned: (m) => m.self.pose !== 'stand' && m.self.pose !== 'crawl' && !start(m).off,
    // p 에 손이 닿는 데까지. self 는 집으려는 그것(처음 표의 몇째나 따로 적은 것)
    // L 은 거기 놓으려는 것의 상자들. 제 몸이 선 데에는 못 놓으므로 비켜 선다
    reach: (m, c, self = {}, L = []) => lost(m, api.touch(m, c, self, L), 'reach', c, 0, self),
    // ok(x, h, z) 를 주면 그런 데에만 선다
    touch: (m, c, self = {}, L = [], ok) => {
      const PUT = L.map((b) => [foot(b), b.c[1] - b.e[1], b.c[1] + b.e[1]]),
        B = M.blocks(m),
        /* 속이 트인 그릇이면 가운데가 아니라 가장자리에서 손을 넣는다 */ pot = self.i !== undefined ? C.first[self.i] : self.id !== undefined ? m.more.find((o) => o.id === self.id) : null,
        r = pot && mouthed(pot) ? hollow(pot.boxes ?? C.placed(pot, pot.p, pot.q), c) : 0,
        may = (x, h, z) => {
          if (ok && !ok(x, h, z)) return false;
          const s = shoulderOf([x, h, z], 'stand', m.tall),
            p = rim(c, r, x, z);
          const no = (b) => b && !under(b, p) && (self.i === undefined || b.i !== self.i) && (self.id === undefined || b.of !== self.id);
          return p[1] <= s[1] + armOf(m.tall) && p[1] >= h - STOOP && !PUT.some(([f, lo, hi]) => hi > h + 0.05 && lo < h + m.tall && apart(f, x, z) < WAIST) && !no(between(C.see, s, p, B.skip)) && !(B.more && no(between(B.more, s, p)));
        };
      /* 누가 서거나 앉은 데는 뺀다. 남은 데가 없으면 그 사람이 비킬 줄로 알고 간다 */ const F = still(m),
        room = (x, h, z) => !F.some((q) => (x - q.p[0]) * (x - q.p[0]) + (z - q.p[2]) * (z - q.p[2]) < NEAR * NEAR);
      return (F.length ? find(m, c, armOf(m.tall) - 0.12 + r, (x, h, z) => room(x, h, z) && may(x, h, z)) : null) ?? find(m, c, armOf(m.tall) - 0.12 + r, may);
    },
    // p 에 있는 그것(L 상자들)이 서서 보이는 데까지. 손이 닿는 데와 다르다: 벽감 속은 바로 앞에서 덮개에 가린다
    look: (m, p, L) => {
      const B = M.blocks(m),
        P = points(L);
      return lost(m, find(m, p, PEEK, (x, h, z) => ((e) => P.some((q) => M.clear(m, B, e, q, L)))(eyeOf([x, h, z], 'stand', m.tall))), 'near', p, PEEK);
    },
    // 지금 선 데서, 믿는 것들 사이로 저 상자들이 보이나. 살필 만한 거리에서만
    sees: (m, L) => {
      const e = eyeOf(m.self.p, m.self.pose, m.tall),
        B = M.blocks(m);
      return points(L).some((q) => (q[0] - e[0]) * (q[0] - e[0]) + (q[2] - e[2]) * (q[2] - e[2]) < PEEK * PEEK * 1.2 && M.clear(m, B, e, q, L));
    },
    // 그 점까지. 못 가면 null
    start,
    near: (m, p, d, ok) => lost(m, find(m, p, d, ok), 'near', p, d),
    // 방금 고르다가 길이 안 나온 물음. 읽으면 비운다. 막힌 것이 없었으면 null
    lost: (m) => {
      const q = LOST.get(m) ?? null;
      LOST.delete(m);
      return q;
    },
    // 그때 안 나오던 길이 지금 믿는 땅에서는 나오나
    opened: (m, [how, p, d, self]) => {
      const P = how === 'reach' ? api.touch(m, p, self, []) : find(m, p, d);
      return P !== null;
    },
    // 믿는 땅의 자국. 달라지지 않았으면 같은 물음에 같은 길이 나온다
    print,
    // 저 위에 앉거나 누울 수 있는 곁까지. 옮겨 앉는 법칙과 같은 거리이고, 가슴 높이로 트여 있어야 한다
    beside: (m, p) => {
      const B = M.blocks(m);
      return lost(m, find(m, p, SHIFT, (x, h, z) => clear(m, [x, h, z], p, B)), 'near', p, SHIFT);
    },
    // 이 길의 첫머리를 막고 선 사람이 있나
    held: (m, P) => {
      const p = m.self.p,
        u = heading(p, P);
      return !!u && stand(m).some((o) => {
        const a = o.p[0] - p[0],
          b = o.p[2] - p[2],
          s = a * u[0] + b * u[1];
        return s > 0.05 && s < 1 && Math.abs(a * u[1] - b * u[0]) < 0.35;
      });
    },
    // 가던 길을 지금 선 데서 잇는다. 다음 점까지 곧게 트였으면 그대로, 아니면 끝까지 다시 찾는다
    rejoin: (m, P) => {
      const L = ahead(P, m.self.p);
      return straight(over(m), m.self.p, L[0]) !== null ? L : (find(m, P.at(-1), 0) ?? L);
    },
    // 두 점 사이가 곧게 트였으면 닿은 데, 아니면 null
    step: (m, from, a) => {
      const y = straight(over(m), from, a);
      return y === null ? null : [a[0], y, a[2]];
    },
    // 점 a 를 거쳐, 가던 길 P 의 아직 안 간 데로 잇는다. 여기서(from 을 주면 거기서) a 까지 곧게 안 트였으면 null
    past: (m, a, P, from = m.self.p) => {
      const D = over(m),
        y = straight(D, from, a);
      if (y === null) return null;
      const b = [a[0], y, a[2]],
        L = ahead(P, b);
      return [b, ...(straight(D, b, L[0]) !== null ? L : (route(D, b, P.at(-1)) ?? L))];
    },
    // 그 점에 이 높이로 평평한 바닥이 있고 아무도 없나
    flat: (m, x, y, z) => {
      const c = cellOf(C.grid.map, x, z);
      return c >= 0 && floorsOf(shut(m, still(m)), c).some((h) => Math.abs(h - y) < 0.12);
    },
    // 지금 있는 데서 걸어서 d 안의, ok 인 가장 가까운 데까지
    off: (m, d, ok) => ((a) => route(shut(m, still(m)), a, a, d, ok, d * 3))(start(m).p),
    // 오는 것 q 의 앞길에서 비켜설 가장 가까운 데까지의 길. 문간이면 문간을 벗어난다. 없으면 null
    aside: (m, q) => {
      const /* 걷고 있으면 걷는 쪽, 막혀 섰으면 보고 선 쪽이 그 앞길이다 */ v = q.v[0] || q.v[1] ? q.v : q.dir,
        n = v ? Math.sqrt(v[0] * v[0] + v[1] * v[1]) : 0,
        /* 옆으로 안 가는 것의 앞길은 줄이 아니라 그 밑의 한 점이다. 내가 거기 있을 때만 비킬 데가 있다 */ down = n < 0.1;
      if (down && !((q.p[0] - m.self.p[0]) * (q.p[0] - m.self.p[0]) + (q.p[2] - m.self.p[2]) * (q.p[2] - m.self.p[2]) < 4 * SELF * SELF)) return null;
      const u = down ? null : [v[0] / n, v[1] / n],
        /* 내 몸 반과 그것의 반. 물건의 크기는 생김새로 안다 */ room = SELF + (q.like === undefined ? SELF : C.form(q).wide / 2),
        off = (d) =>
          api.off(m, d, (x, y, z) => {
            const a = x - q.p[0],
              b = z - q.p[2];
            /* 그것이 지나갈 줄에서 몸 둘만큼 떨어진 데. 등 뒤로 돌아가지는 않는다 */ return !u ? a * a + b * b >= room * room : Math.abs(a * u[1] - b * u[0]) >= room && a * u[0] + b * u[1] > 0.2;
          });
      /* 곁에 비켜설 데가 없으면 온 쪽으로 물러나 넓은 데서 비켜선다 */ return off(1.4) ?? off(BACK);
    },
    map: over,
  };
  return api;
};
