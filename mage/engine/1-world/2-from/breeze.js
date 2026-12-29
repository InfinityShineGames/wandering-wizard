// 그 점을 스치는 바람. 한 자리의 바람은 여기서 한 번만 센다: 하늘의 바람 × 바닥에서 높은 만큼 × 불어오는 쪽이 트인 만큼, 거기에 스스로 움직이는 빠르기를 뺀다
// 몸도 불도 젖은 것도 떠 있는 것도 땅의 물도 이 하나를 읽는다. 무엇이 읽는지는 모른다
import { along } from '../../0-kernel/sight.js';
import { ln } from '../../0-kernel/num.js';
const /* 바람의 쪽은 한 분 사이에도 흔들린다: 가운데와 양쪽 20도 [cos, sin, 그쪽으로 부는 몫]. 흔들림의 표준편차 14도. 잠정 */ SWAY = [[1, 0, 0.5], [0.9397, 0.342, 0.25], [0.9397, -0.342, 0.25]],
  /* 가린 것을 찾는 거리(m). 2m 담이 스무 곱절 뒤에서 덜 가리는 것이 5%다 · 맞붙은 것으로 보는 틈(m) */ FAR = 40,
  GAP = 0.1,
  /* 막힌 담 뒤의 바람: 담의 높이(좁으면 너비)의 r 곱절 떨어진 데에 r³ ÷ (r³ + WAKE) 만큼 든다. 5 · 10 · 15 · 20 곱절에서 잰 25 · 70 · 90 · 95%에 맞춘 것(Brandle · Finch, How Windbreaks Work, EC1763의 Solid fence) */ WAKE = 375,
  /* 하늘의 바람은 10m 높이에서 잰 것이다. 바닥의 거친 만큼(m, 풀밭 0.03 — Davenport · Wieringa 의 갈래)부터 높이의 로그로 세어진다(Prandtl). 땅마다 다른 거칠기는 아직 안 읽는다 */ MAST = 10,
  ROUGH = 0.03,
  FULL = ln(1 + MAST / ROUGH),
  /* 마르는 식이 읽는 바람의 높이(m) */ TWO = 2,
  /* 한 분 사이에 몰아치는 바람은 가운데 바람의 이만큼 세다(잰 값 1.3 ~ 1.5의 밑). 잠정 */ GUST = 1.25,
  /* 붙들어 두는 점의 수와 쪽의 수. 넘으면 버리고 다시 센다. 답은 그대로다 */ KEEP = 20000,
  WAYS = 40;
const rise = (h) => ln(1 + Math.max(0.01, h) / ROUGH) / FULL;
// pass(상자, 지나는 두께, 바람의 빠르기) 성긴 것을 지나온 바람의 몫(2-from/bonds 의 through) · fill(상자) 찬 몫 · alike(상자, 상자) 찬 몫과 재질이 같나
export const make = ({ blocks, rev, sky, things, time, ground, pass, fill, alike }) => {
  let was = -1,
    M = new Map(),
    N = M,
    to = [];
  // q 에서 d 쪽으로 맞붙은 것들이 이어지는 만큼(m). R 까지만 본다
  const run = (q, d, R, off) => {
    const S = [];
    along(blocks(), q, q.map((v, i) => v + d[i] * R), (b, s, e) => void (off(b) || S.push([s * R, e * R])));
    let end = 0;
    for (const [s, e] of S.sort((x, y) => x[0] - y[0])) {
      if (s > end + GAP) break;
      end = Math.max(end, e);
    }
    return Math.min(R, end);
  };
  // p 에서 불어오는 쪽 [x, z] 을 보아 막고 선 덩이들 [[막혔어도 도로 드는 몫 0 ~ 1, 맞붙은 [상자, 그와 같은 것끼리 더한 지나는 두께]들]]. 그 크기에 견주어 가까운 만큼 덜 든다
  const lets = (p, x, z, off) => {
    const S = [];
    along(blocks(), p, [p[0] + x * FAR, p[1], p[2] + z * FAR], (b, s, e) => void (off(b) || S.push([s * FAR, e * FAR, b])));
    const L = [];
    let end = -1,
      mass = [];
    for (const [s, e, b] of S.sort((u, v) => u[0] - v[0] || u[1] - v[1])) {
      /* 앞의 것에 맞붙은 것은 한 덩이다 */ if (s <= end + GAP) {
        end = Math.max(end, e);
        mass.push([b, e - s]);
        continue;
      }
      end = e;
      const c = (s + e) / 2,
        q = [p[0] + x * c, p[1], p[2] + z * c],
        foot = Math.max(0, q[1] - (ground.y(q[0], q[2]) ?? q[1])),
        tall = run(q, [0, 1, 0], FAR / 4, off) + (foot > 0 ? run(q, [0, -1, 0], foot, off) : 0),
        /* 옆으로는 막은 면을 따라 잰다. 길에서 비스듬히 보이는 만큼만 가린다 */ [a, w] = [[b.u, b.h[0]], [b.v, b.h[1]], [b.w, b.h[2]]].map(([a, h]) => [a, Math.abs(a[2] * x - a[0] * z) * h]).reduce((m, o) => (o[1] > m[1] ? o : m)),
        seen = Math.abs(a[2] * x - a[0] * z),
        size = w > 0 ? Math.min(tall, (run(q, a, tall / seen, off) + run(q, a.map((v) => -v), tall / seen, off)) * seen) : 0,
        r = s / Math.max(1e-3, size),
        back = (r * r * r) / (r * r * r + WAKE);
      mass = [[b, e - s]];
      if (back < 0.999) L.push([back, mass]);
    }
    /* 두께는 자리와 재질만 보므로 여기서 한 번 더해 둔다 */ return L.map(([back, Q]) => [back, Q.map(([b]) => [b, Q.reduce((s, [c, th]) => (alike(b, c) ? s + th : s), 0)])]);
  };
  // 맞붙은 덩이를 지나온 몫. 같은 것을 여러 조각으로 붙여 놓아도 하나로 이은 것과 같다: 가장 빽빽한 것이 정하고, 두께는 같은 것끼리 더한다
  const leaks = (Q, V) => {
    let m = 1;
    /* 하나라도 꽉 막혔으면 더 볼 것이 없다 */ for (let i = 0; i < Q.length && m > 0; i++) m = Math.min(m, pass(Q[i][0], Q[i][1], V));
    return m;
  };
  // 불어 가는 쪽 d 의 바람이 그 점에 드는 몫. 덩이마다 앗기고, 성긴 것은 틈으로 지나온 만큼(V 거기 바람)이 더 든다. 옆과 불어 가는 쪽의 벽은 안 막는다. k 저는 저를 안 가린다
  const share = (p, k, d, V) => {
    if (was !== rev() || M.size > WAYS) {
      was = rev();
      M = new Map() /* 부는 쪽 → 점 → 막고 선 것들 */;
      to = [];
    }
    if (d[0] !== to[0] || d[1] !== to[1]) {
      to = d;
      N = M.get(d.join()) ?? M.set(d.join(), new Map()).get(d.join());
    }
    if (N.size > KEEP) N.clear();
    /* { L 흔들리는 쪽마다 [몫, 덩이들], ks 바람이 지나는 덩이의 것들, V · by · s 앞에 센 바람과 그것들의 상태와 답 } */ const make = () => {
      const L = SWAY.map(([c, n, w]) => [w, lets(p, -(d[0] * c - d[1] * n), -(d[1] * c + d[0] * n), (b) => b.k === k)]);
      return { L, ks: [...new Set(L.flatMap(([, S]) => S.flatMap(([, Q]) => (Q.some(([b]) => fill(b) >= 1) ? [] : Q.map(([b]) => b.k)))))], V: null, by: [], s: 0 };
    };
    let v;
    if (k) {
      /* 물건 하나의 점은 몇 안 된다. 글로 바꾸지 않고 그대로 견준다 */ const L = N.get(k) ?? N.set(k, []).get(k);
      v = L.find((x) => x.p[0] === p[0] && x.p[1] === p[1] && x.p[2] === p[2])?.v;
      if (!v) {
        if (L.length >= WAYS) L.length = 0;
        L.push({ p, v: (v = make()) });
      }
    } else {
      const key = p.join();
      v = N.get(key) ?? N.set(key, make()).get(key);
    }
    /* 성긴 것이 없으면 답이 하나고, 있으면 바람과 그것들의 상태가 그대로일 때 앞의 답이다 */ if (v.V !== null && (!v.ks.length || (v.V === V && v.ks.every((x, i) => things.of(x) === v.by[i])))) return v.s;
    v.V = V;
    v.by = v.ks.map(things.of);
    v.s = v.L.reduce((s, [w, L]) => s + w * L.reduce((m, [back, Q]) => m * (back + (1 - back) * leaks(Q, V)), 1), 0);
    return v.s;
  };
  // 점 p 를 스치는 공기 { v 빠르기(m/s), v2 같은 가림으로 2m 높이의 바람, dir 스치는 쪽 [x, y, z], gust 몰아칠 때의 빠르기 }. k 거기 있는 것(저를 가리지 않는다), go 그것이 가는 빠르기, sky · way 하늘의 바람과 쪽을 바꿔 물을 때
  const wind = (p, { k, go, sky: V = sky.wind(), way = sky.blows() } = {}) => {
    const n = Math.sqrt(way[0] * way[0] + way[1] * way[1]) || 1,
      u = [way[0] / n, way[1] / n],
      h = p[1] - Math.max(ground.y(p[0], p[2]) ?? p[1], ground.level(p[0], p[2]) ?? -Infinity),
      w = V > 0 ? V * share(p, k, u, V * rise(h)) : 0,
      by = (s) => [u[0] * s - (go?.[0] ?? 0), -(go?.[1] ?? 0), u[1] * s - (go?.[2] ?? 0)],
      fast = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]),
      a = by(w * rise(h)),
      v = fast(a);
    return { v, v2: fast(by(w * rise(TWO))), dir: v > 1e-9 ? a.map((x) => x / v) : [u[0], 0, u[1]], gust: fast(by(w * rise(h) * GUST)) };
  };
  // 그것의 가운데를 스치는 공기. 걷는 몸, 그 몸이 쥔 것, 떨어지는 것은 가는 만큼 더하거나 덜 스친다
  const on = (k) => {
    const t = time.now(),
      a = things.at(k, t).p,
      f = things.form(k);
    let by = k;
    for (let o = things.of(by); !o.at.way && !o.at.p; o = things.of(by)) by = o.at.worn ?? o.at.back ?? o.at.hand?.[0] ?? o.at.on ?? o.at.in ?? o.at.hung ?? o.at.gut ?? o.at.twig ?? o.at.smear;
    return wind([a[0], a[1] + (f.lo[1] + f.hi[1]) / 2, a[2]], { k, ...(things.of(by).at.way ? { go: things.at(by, t + 1).p.map((x, i) => x - things.at(by, t).p[i]) } : {}) });
  };
  return { wind, on };
};
