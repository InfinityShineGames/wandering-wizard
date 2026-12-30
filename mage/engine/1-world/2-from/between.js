// 두 점 사이에 무엇이 있나. 빛도 떨림도 열도 바람도 비도 이 하나에 묻고, 저마다의 물성으로 읽는다
// 거르지 않는다: 크든 작든, 산 몸이든, 매달렸든 쥐었든 날아가든, 흐르는 것이든, 땅이든 길에 걸린 것은 다 나온다. 무엇이 무엇을 막는지는 묻는 쪽의 일이다
import { along, cells, left, put, sheer, take, veils } from '../../0-kernel/sight.js';
// 땅은 길을 따라 이만큼마다 본다(m) · 땅의 가장 높은 데를 적어 두는 칸(m, sight 의 칸과 같다). 잠정
const STEP = 0.25,
  CELL = 2,
  EARTH = Object.freeze({ k: 0 }) /* 땅. 뺄 번호에 0 이 있으면 땅도 안 본다 */;
export const make = ({ things, bodies, ground, kinds, truth, mesh, now, rev, floor }) => {
  const STILL = new Map() /* 멈춰 있는 것 */,
    OF = new Map() /* 번호 → 멈춰 있는 것의 상자들 */,
    TOP = new Map() /* 칸마다 땅의 가장 높은 데 */,
    LOG = { from: 0, L: [] } /* 멈춰 있는 것 가운데 사라지거나 생긴 상자들을 난 차례로. 붙들어 둔 답을 고치는 쪽이 읽는다. 저장하지 않는다 */;
  let seen = -1,
    soil = -1,
    dug = -1 /* LOG 를 적던 때의 땅의 판 */,
    stir = null /* { rev, t, G } 움직이는 것과 거기 딸린 것 */;
  const boxes = (k) => {
    const K = kinds[things.of(k).kind],
      P = things.form(k).parts;
    return things.boxes(k, now()).map((b, i) => ({ ...b, k, i, fill: P[i]?.fill ?? K.fill ?? 1, dens: truth.mats[P[i]?.mat ?? K.mat].dens }));
  };
  const note = (b) => {
    LOG.L.push(b);
    if (LOG.L.length > 4096) {
      LOG.L.splice(0, 2048);
      LOG.from += 2048;
    }
  };
  // 자리가 바뀐 것만 다시 적는다
  const fresh = () => {
    const s = seen < 0 ? null : things.moved(seen);
    if (s && !s.ks.length) return;
    if (!s) {
      STILL.clear();
      OF.clear();
    }
    /* 받치던 것이 옮겨지면 그 위의 것도 함께 옮겨진다 */ const S = new Set(),
      all = (k) => {
        if (S.has(k)) return;
        S.add(k);
        for (const o of things.kept(k)) if (o.at.on === k) all(o.k);
      };
    for (const k of s ? s.ks : things.all().map((o) => o.k)) all(k);
    for (const k of S) {
      for (const b of OF.get(k) ?? []) {
        take(STILL, b);
        note(b);
      }
      OF.delete(k);
      if (!things.of(k) || !things.still(k)) continue;
      const L = boxes(k);
      for (const b of L) {
        put(STILL, b);
        note(b);
      }
      OF.set(k, L);
    }
    seen = s ? s.to : things.last();
  };
  // LOG 의 끝. 땅이 달라졌으면 앞의 것은 다 버린다
  const last = () => {
    fresh();
    if (dug !== floor()) {
      dug = floor();
      LOG.from += LOG.L.length + 1;
      LOG.L = [];
    }
    return LOG.from + LOG.L.length;
  };
  // 가는 중인 것과 손에 쥔 것 · 등에 진 것, 거기 얹힌 것까지. 입은 것은 몸과 한 데다
  const moving = () => {
    const t = now(),
      r = rev();
    if (stir && stir.rev === r && stir.t === t) return stir.G;
    const G = new Map(),
      B = [],
      S = new Set(),
      add = (k) => {
        if (S.has(k) || things.still(k)) return;
        S.add(k);
        for (const b of boxes(k)) put(G, b), B.push([...b.c, 1.001 * (b.h[0] * b.h[0] + b.h[1] * b.h[1] + b.h[2] * b.h[2]) + 1e-6]);
        with_(k);
      },
      with_ = (k) => {
        for (const o of things.kept(k)) if (o.at.hand || o.at.back !== undefined || o.at.p) add(o.k);
      };
    for (const k of things.ways()) add(k);
    for (const b of bodies.all()) with_(b.k);
    stir = { rev: r, t, G, B };
    return G;
  };
  // 움직이는 것 가운데 이 길에 닿을 만한 것이 하나라도 있나. 저마다 다 담는 공으로 본다
  const grazes = (a, p) => {
    moving();
    const x = p[0] - a[0],
      y = p[1] - a[1],
      z = p[2] - a[2],
      n = x * x + y * y + z * z;
    for (const [cx, cy, cz, rr] of stir.B) {
      const u = cx - a[0],
        v = cy - a[1],
        w = cz - a[2],
        s = n > 0 ? Math.max(0, Math.min(1, (u * x + v * y + w * z) / n)) : 0;
      if ((u - s * x) * (u - s * x) + (v - s * y) * (v - s * y) + (w - s * z) * (w - s * z) <= rr) return true;
    }
    return false;
  };
  const high = (c, i, j) => {
    if (soil !== floor()) {
      TOP.clear();
      soil = floor();
    }
    let y = TOP.get(c);
    if (y === undefined) {
      y = -Infinity;
      for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) y = Math.max(y, ground.y(Math.min(ground.half, Math.max(-ground.half, (i + a / 4) * CELL)), Math.min(ground.half, Math.max(-ground.half, (j + b / 4) * CELL))) ?? -Infinity);
      TOP.set(c, y);
    }
    return y;
  };
  // 이 길의 s 몫에서 땅에 얼마나 묻혔나(m). 떠 있으면 0보다 작다
  const depth = (a, b, s) => (ground.y(a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s) ?? -Infinity) - (a[1] + (b[1] - a[1]) * s);
  // 땅에 묻힌 토막들 [들어간 몫, 나온 몫]. 짚은 데와 짚은 데의 사이는 곧은 비탈로 친다. first 를 주면 처음 묻힌 데 하나만
  const buried = (a, b, first) => {
    const L = [],
      n = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2]));
    let from = null,
      s0 = 0,
      u0 = null /* 바로 앞에서 짚은 데와 거기의 깊이 */;
    cells(a, b, (c, i, j, pi, pj, t0, t1) => {
      if (Math.min(a[1] + (b[1] - a[1]) * t0, a[1] + (b[1] - a[1]) * t1) >= high(c, i, j) + 0.05) {
        if (from !== null) L.push([from, t0]);
        from = null;
        u0 = null;
        return false;
      }
      const N = Math.max(1, Math.ceil(((t1 - t0) * n) / STEP));
      for (let q = u0 === null ? 0 : 1; q <= N; q++) {
        const s = t0 + ((t1 - t0) * q) / N,
          u = depth(a, b, s),
          at = u0 === null || u0 > 0 === u > 0 || u0 === -Infinity || u === -Infinity ? s : s0 + ((s - s0) * u0) / (u0 - u);
        if (u > 0 && from === null) {
          from = at;
          if (first) return true;
        } else if (u <= 0 && from !== null) {
          L.push([from, at]);
          from = null;
        }
        s0 = s;
        u0 = u;
      }
      return false;
    });
    if (from !== null) L.push([from, 1]);
    return L;
  };
  // 그 몫 앞에서 땅에 묻히나
  const sinks = (a, b, till) => {
    const L = buried(a, b, 1);
    return L.length > 0 && L[0][0] < till;
  };
  // a 에서 b 로 가는 길에 걸린 것 모두, 만나는 차례로
  //   [{ k 번호(땅은 0), i 그것의 몇째 조각, in 들어간 데(a 에서 m), out 나온 데(m), thick 두께(m), kg 길이 지나는 1㎡의 무게, fill 찬 몫, b 그 상자 }]
  // o { but 빼고 볼 것(번호나 번호들. 보는 이와 보려는 것) · least 크기 ÷ a 에서의 거리가 이보다 작은 것은 보지 않는다(눈의 끝처럼 묻는 쪽이 가르지 못하는 것)
  //     only 'still' 멈춰 있는 것과 땅만(changed() 가 그대로인 동안 답이 같다) · 'stir' 움직이는 것만 · until(하나) 참이면 거기서 그친다(차례는 지켜지지 않는다) }
  const between = (a, b, { but, least = 0, only, until } = {}) => {
    const L = [],
      n = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2])),
      off = but === undefined ? null : Array.isArray(but) ? (k) => but.includes(k) : (k) => k === but;
    let done = false;
    const one = (k, i, s, e, dens, fill, box) => {
      const o = { k, i, in: s * n, out: e * n, thick: (e - s) * n, kg: (e - s) * n * dens * fill, fill, b: box };
      L.push(o);
      return (done = !!until?.(o));
    };
    if (!(n > 1e-9)) return L;
    const hit = (x, s, e) => {
      if (off?.(x.k)) return false;
      if (least) {
        const u = x.c[0] - a[0],
          v = x.c[1] - a[1],
          w = x.c[2] - a[2],
          z = 2 * Math.max(x.h[0], x.h[1], x.h[2]);
        if (z * z < least * least * (u * u + v * v + w * w)) return false;
      }
      return one(x.k, x.i, s, e, x.dens, x.fill, x);
    };
    if (only !== 'stir') {
      fresh();
      along(STILL, a, b, hit);
      if (!done && !off?.(0)) for (const [s, e] of buried(a, b)) if (one(0, 0, s, e, ground.dens, 1, null)) break;
    }
    if (!done && only !== 'still') along(moving(), a, b, hit);
    /* 같은 데서 만나는 것은 번호가 아니라 두께와 무게와 자리로 가른다 */ return L.sort((x, y) => x.in - y.in || x.out - y.out || x.kg - y.kg || (x.b && y.b ? x.b.c[0] - y.b.c[0] || x.b.c[1] - y.b.c[1] || x.b.c[2] - y.b.c[2] : 0) || x.i - y.i);
  };
  // a 에서 p 를 볼 때 사이의 것들을 지나고 남는 빛의 몫 0 ~ 1. 빛이 거꾸로 와도 같다. 눈도 불빛도 하늘빛도 이것으로 가린다
  // o { sky 보려는 것(하늘이면 그 쪽의 하늘)이 차지하는 넓이(1m 앞에 옮겨 놓은 ㎡) · but 빼고 볼 것 · till 여기까지의 것만(몫) · inside p 를 담고 있는 것도 뺀다(거기서 난 일은 그것의 일이다) · only 위와 같다 }
  const thru = (b, thick) => sheer(b.fill, thick, mesh(b.k));
  const passes = (a, p, { sky, but, till = 0.999, only, inside }) => {
    if (only === 'stir' && !grazes(a, p)) return 1;
    const o = { sky, till, thru, inside, skip: but === undefined ? null : Array.isArray(but) ? (but.length ? (b) => but.includes(b.k) : null) : (b) => b.k === but };
    let L = null;
    if (only !== 'stir') {
      fresh();
      L = veils(STILL, a, p, o);
      if (!L || (!o.skip?.(EARTH) && sinks(a, p, till))) return 0;
    }
    if (only !== 'still') {
      const G = moving(),
        M = G.size ? veils(G, a, p, o) : [];
      if (!M) return 0;
      L = L?.length ? [...L, ...M] : M;
    }
    return left(L);
  };
  return Object.assign(between, {
    passes,
    // 무엇이든 자리나 땅이 바뀐 판
    turns: () => rev() + ':' + floor(),
    // 움직이거나 쥔 것이 하나라도 있나
    stirs: () => moving().size > 0,
    // 멈춰 있는 것이나 땅이 바뀐 판. 그대로면 only: 'still' 의 답도 그대로다
    changed: last,
    // 멈춰 있는 것들의 상자 모두. k 를 주면 그것의 것만
    boxes: (k) => (fresh(), k === undefined ? [...OF.values()].flat() : (OF.get(k) ?? [])),
    // 그 판 뒤로 사라지거나 생긴 상자들. 너무 오래됐거나 땅이 달라졌으면 null: 처음부터 다시 센다
    since: (i) => (last() < i || i < LOG.from ? null : LOG.L.slice(i - LOG.from)),
  });
};
