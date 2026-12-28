// 두 점 사이에 무엇이 있나. 빛도 떨림도 열도 바람도 비도 이 하나에 묻고, 저마다의 물성으로 읽는다
// 거르지 않는다: 크든 작든, 산 몸이든, 매달렸든 쥐었든 날아가든, 흐르는 것이든, 땅이든 길에 걸린 것은 다 나온다. 무엇이 무엇을 막는지는 묻는 쪽의 일이다
import { along, cells, put, take } from '../../0-kernel/sight.js';
// 땅은 길을 따라 이만큼마다 본다(m) · 땅의 가장 높은 데를 적어 두는 칸(m, sight 의 칸과 같다). 잠정
const STEP = 0.25,
  CELL = 2;
export const make = ({ things, bodies, ground, kinds, truth, now, rev, floor }) => {
  const STILL = new Map() /* 멈춰 있는 것 */,
    OF = new Map() /* 번호 → 멈춰 있는 것의 상자들 */,
    TOP = new Map() /* 칸마다 땅의 가장 높은 데 */;
  let seen = -1,
    soil = -1,
    turned = 0 /* 멈춰 있는 것이 바뀐 판 */,
    stir = null /* { rev, t, G } 움직이는 것과 거기 딸린 것 */;
  const boxes = (k) => things.boxes(k, now()).map((b, i) => ({ ...b, k, i }));
  // 자리가 바뀐 것만 다시 적는다
  const fresh = () => {
    const s = seen < 0 ? null : things.moved(seen);
    if (s && !s.ks.length) return;
    if (!s) {
      STILL.clear();
      OF.clear();
    }
    for (const k of s ? new Set(s.ks) : things.all().map((o) => o.k)) {
      for (const b of OF.get(k) ?? []) take(STILL, b);
      OF.delete(k);
      if (!things.of(k) || !things.still(k)) continue;
      const L = boxes(k);
      for (const b of L) put(STILL, b);
      OF.set(k, L);
    }
    seen = s ? s.to : things.last();
    turned++;
  };
  // 가는 중인 것과 손에 쥔 것 · 등에 진 것, 거기 얹힌 것까지. 입은 것은 몸과 한 데다
  const moving = () => {
    const t = now(),
      r = rev();
    if (stir && stir.rev === r && stir.t === t) return stir.G;
    const G = new Map(),
      S = new Set(),
      add = (k) => {
        if (S.has(k) || things.still(k)) return;
        S.add(k);
        for (const b of boxes(k)) put(G, b);
        with_(k);
      },
      with_ = (k) => {
        for (const o of things.kept(k)) if (o.at.hand || o.at.back !== undefined || o.at.p) add(o.k);
      };
    for (const k of things.ways()) add(k);
    for (const b of bodies.all()) with_(b.k);
    stir = { rev: r, t, G };
    return G;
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
  // 땅에 묻힌 토막들 [들어간 몫, 나온 몫]
  const buried = (a, b, n) => {
    const L = [];
    let from = null;
    const at = (s) => (ground.y(a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s) ?? -Infinity) - (a[1] + (b[1] - a[1]) * s) > 1e-6;
    cells(a, b, (c, i, j, pi, pj, t0, t1) => {
      if (Math.min(a[1] + (b[1] - a[1]) * t0, a[1] + (b[1] - a[1]) * t1) < high(c, i, j) + 0.05) {
        const N = Math.max(1, Math.ceil(((t1 - t0) * n) / STEP));
        for (let q = 0; q < N; q++) {
          const s = t0 + ((t1 - t0) * (q + 0.5)) / N,
            half = (t1 - t0) / N / 2;
          if (at(s)) from ??= s - half;
          else if (from !== null) {
            L.push([from, s - half]);
            from = null;
          }
        }
      } else if (from !== null) {
        L.push([from, t0]);
        from = null;
      }
    });
    if (from !== null) L.push([from, 1]);
    return L;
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
      const K = kinds[things.of(x.k).kind],
        p = things.form(x.k).parts[x.i];
      return one(x.k, x.i, s, e, truth.mats[p?.mat ?? K.mat].dens, p?.fill ?? K.fill ?? 1, x);
    };
    if (only !== 'stir') {
      fresh();
      along(STILL, a, b, hit);
      if (!done && !off?.(0)) for (const [s, e] of buried(a, b, n)) if (one(0, 0, s, e, ground.dens, 1, null)) break;
    }
    if (!done && only !== 'still') along(moving(), a, b, hit);
    /* 같은 데서 만나는 것은 번호가 아니라 두께와 무게와 자리로 가른다 */ return L.sort((x, y) => x.in - y.in || x.out - y.out || x.kg - y.kg || (x.b && y.b ? x.b.c[0] - y.b.c[0] || x.b.c[1] - y.b.c[1] || x.b.c[2] - y.b.c[2] : 0) || x.i - y.i);
  };
  return Object.assign(between, {
    // 멈춰 있는 것이나 땅이 바뀐 판. 그대로면 only: 'still' 의 답도 그대로다
    changed: () => (fresh(), turned + floor()),
  });
};
