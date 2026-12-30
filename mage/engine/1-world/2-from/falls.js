// 떨어지는 물이 무엇을 만나나. 비도 쏟은 물도 여기 하나를 지난다. 위에서 본 땅을 눈금으로 나누고, 높은 낯부터 저마다 받을 수 있는 만큼 받는다
// 남은 물은 엮고 짠 것이면 틈으로 곧게 지나가고, 막힌 낯이면 가장자리로 흘러 거기서 떨어진다. 재기만 한다
import { flow } from '../../0-kernel/share.js';
import { sum } from '../../0-kernel/heat.js';
import { drains } from '../../0-kernel/seep.js';
/* 눈금(m) */ export const DOT = 0.1;
const WATER = 1000,
  /* 막힌 낯에 떨어진 물은 이만한 두께까지 퍼져 머문다(m). 물이 제 무게와 겉의 당김을 견주는 길이 √(γ/ρg) */ FILM = 0.0027,
  /* 옆으로 흘러내리는 물의 두께(m). 너비 1m에 1초 0.1kg이 흐를 때(Nusselt 1916) */ RUN = 0.0003,
  /* 높이가 이만큼 안이면 한 층이다(m) · 떨어진 데서 이만큼은 튀어 오른다(m). 잠정 */ EVEN = 0.02,
  SPLASH = 0.1,
  /* 한 층에서 옆의 낯으로 넘어가기를 이만큼까지 따라간다 */ TURNS = 12,
  HALF = 32768;
export const dot = (x, z) => (Math.floor(x / DOT) + HALF) * 65536 + Math.floor(z / DOT) + HALF;
// 눈금의 가운데 [x, z]
export const mid = (q) => ((i) => [(i - HALF + 0.5) * DOT, (q - i * 65536 - HALF + 0.5) * DOT])(Math.floor(q / 65536));
// 물 kg 이 막힌 낯 위에서 퍼지는 반지름(m) · 떨어지는 동안의 반지름(m, 공 하나의 크기)
export const spreads = (kg) => Math.sqrt(kg / (WATER * FILM * 3.1416));
export const make = ({ things, bodies, soak, time, truth, known }) => {
  const /* sec 초 동안 그 낯 ㎡ 의 틈으로 지나갈 수 있는 물(kg) */ lets = (o, area, sec) => WATER * drains(truth.mats[known.kinds[o.kind].mat]) * area * sec,
    water = (o) => things.visc(o.k) !== undefined,
    SEEN = new WeakMap();
  // 위에서 본 낯들 [{ y 높이, lo 밑, P [[눈금, 덮은 몫]], ring 가장자리의 눈금 }]
  const faces = (k) => {
    const B = things.boxes(k, time.now());
    if (SEEN.has(B)) return SEEN.get(B);
    const L = [];
    for (const b of B) {
      const y = b.c[1] + b.e[1],
        /* 기운 것은 위에서 본 만큼만 덮는다 */ s = Math.min(1, (b.h[1] * b.h[2] * Math.abs(b.u[1]) + b.h[0] * b.h[2] * Math.abs(b.v[1]) + b.h[0] * b.h[1] * Math.abs(b.w[1])) / Math.max(1e-9, b.e[0] * b.e[2]));
      let f = L.find((q) => Math.abs(q.y - y) < EVEN / 2);
      if (!f) L.push((f = { y, lo: Infinity, M: new Map(), tilt: null }));
      f.lo = Math.min(f.lo, b.c[1] - b.e[1]);
      const [x0, x1, z0, z1] = [b.c[0] - b.e[0], b.c[0] + b.e[0], b.c[2] - b.e[2], b.c[2] + b.e[2]];
      for (let i = Math.floor(x0 / DOT); i * DOT < x1; i++)
        for (let j = Math.floor(z0 / DOT); j * DOT < z1; j++) {
          const a = (s * Math.max(0, Math.min(x1, (i + 1) * DOT) - Math.max(x0, i * DOT)) * Math.max(0, Math.min(z1, (j + 1) * DOT) - Math.max(z0, j * DOT))) / (DOT * DOT),
            q = (i + HALF) * 65536 + j + HALF;
          if (a > 1e-6) f.M.set(q, Math.min(1, (f.M.get(q) ?? 0) + a));
        }
    }
    const out = L.map(({ y, lo, M }) => {
      const ring = new Set();
      for (const q of M.keys()) for (const n of [q + 1, q - 1, q + 65536, q - 65536]) if (!M.has(n)) ring.add(n);
      return { y, lo, P: [...M], ring: [...ring] };
    });
    SEEN.set(B, out);
    return out;
  };
  // 한 낯에서 차례로 만나는 것들. 산 몸은 진 것과 쥔 것, 겉에 입은 것부터. 우묵한 것은 그 속에 든 것이 먼저이고 남은 것이 고인다(pit)
  const chain = (o, y) => {
    if (bodies.of(o.k)) {
      const L = things.kept(o.k);
      return [L.filter((x) => x.at.back !== undefined || x.at.hand), ...things.worn(o.k).sort((a, b) => (b.at.i ?? 0) - (a.at.i ?? 0) || things.dry(b.k) - things.dry(a.k)).map((x) => [x]), [o]].filter((x) => x.length);
    }
    const h = things.still(o.k) ? things.cave(o.k) : null;
    if (!h?.mouth || y > things.at(o.k, time.now()).p[1] + h.top - 0.005) return [[o]];
    const L = things.in(o.k).filter((x) => !water(x));
    return [...(L.length ? [L] : []), ...(lets(o, 1, 1) ? [[o]] : []), 'pit'];
  };
  // 이것이 sec 초 동안 닿은 물을 얼마나 받을 수 있나(kg): 100도까지 식으며 김이 될 만큼과, 스밀 만큼이나 겉에 머물 만큼. area 물이 머무는 낯(㎡), side 흘러내리는 옆(㎡)
  const wants = (k, sec, area, side) => {
    const o = things.of(k),
      full = things.sips(k),
      held = full * (o.s.wet ?? 0);
    const { steam, film } = soak.takes(k, sec, Math.min(1, (area + side) / (things.form(k).skin * o.n)));
    return steam + Math.min(full - held, Math.max(film, WATER * (FILM * area + RUN * side) - held));
  };
  return {
    faces,
    // 물 J [{ W 눈금마다의 kg(여기서 준다), top 떨어지기 시작한 높이, over · under 눈금마다 이 높이보다 위의 것만 · 밑의 것만 만난다, at 쏟은 데 [x, z], kg }]가 L 의 것들을 sec 초 동안 만난다
    // got 벌써 받은 것. 돌려주는 것 { got Map → { k, pit, kg, by 물마다의 kg, c 만난 눈금 }, past [{ k 산 몸, by 물마다 그 위를 지나간 kg }] }. 남은 것은 W 에 있다
    meet: (J, L, sec, got = new Map()) => {
      const past = [],
        meets = (j, q, f) => !(j.over?.get(q) > f.y) && f.lo <= (j.under?.get(q) ?? j.top) + SPLASH,
        F = L.flatMap((o) => faces(o.k).map((f) => ({ o, ...f }))).sort((a, b) => b.y - a.y || a.P[0][0] - b.P[0][0] || a.P.length - b.P.length);
      const step = (f) => {
        const S = J.map((j) => {
            let s = 0;
            for (const [q, a] of f.P) if (j.W.has(q) && meets(j, q, f)) s += j.W.get(q) * a;
            return s;
          }),
          all = sum([...S]);
        if (all < 1e-9) return 0;
        let spot = 0;
        for (const [q, a] of f.P) if (J.some((j) => j.W.get(q) > 0)) spot += a * DOT * DOT;
        const wide = Math.max(spot, ...J.map((j, i) => (S[i] > 0 && j.at && f.y < j.top + EVEN ? ((r) => sum(f.P.filter(([q]) => ((m) => (m[0] - j.at[0]) * (m[0] - j.at[0]) + (m[1] - j.at[1]) * (m[1] - j.at[1]) < r * r)(mid(q))).map((x) => x[1])) * DOT * DOT)(spreads(j.kg)) : 0))),
          side = 2 * Math.sqrt(3.1416 * spot) * Math.max(0, Math.min(f.y, Math.max(...J.map((j, i) => (S[i] > 0 ? j.top + SPLASH : -Infinity)))) - f.lo);
        if (bodies.of(f.o.k)) past.push({ k: f.o.k, by: S });
        let left = all;
        const put = (key, k, pit, n) => {
          const g = got.get(key) ?? got.set(key, { k, pit, kg: 0, by: J.map(() => 0), c: f.P[0][0] }).get(key);
          g.kg += n;
          S.forEach((s, i) => (g.by[i] += (n * s) / all));
          left -= n;
        };
        for (const Q of (f.chain ??= chain(f.o, f.y))) {
          if (left < 1e-9) break;
          if (Q === 'pit') {
            /* 새는 것보다 많이 든 만큼만 고인다 */ const n = Math.min(left - lets(f.o, wide, sec), Math.max(0, things.room(f.o.k)) * (WATER / 1000) - (got.get('p' + f.o.k)?.kg ?? 0));
            if (n > 1e-9) put('p' + f.o.k, f.o.k, 1, n);
            continue;
          }
          const R = Q.map((x) => ({ k: x.k, n: Math.max(0, wants(x.k, sec, wide, side) - (got.get(x.k)?.kg ?? 0)) })).sort((a, b) => a.n - b.n),
            G = flow(left, R.map((r, by) => ({ by, n: r.n, rate: r.n })));
          R.forEach((r, i) => G.get(i) > 1e-9 && put(r.k, r.k, 0, G.get(i)));
        }
        const rest = left / all,
          /* 틈으로 지나가는 몫. 나머지는 가장자리로 흐른다 */ thru = left > 1e-9 ? Math.min(1, lets(f.o, wide, sec) / left) : 1;
        J.forEach((j, i) => {
          if (!(S[i] > 0)) return;
          let off = 0;
          for (const [q, a] of f.P) {
            const w = j.W.get(q);
            if (!w || !meets(j, q, f)) continue;
            j.W.set(q, w * (1 - a) + w * a * rest * thru);
            off += w * a * rest * (1 - thru);
          }
          if (off > 0) for (const q of f.ring) j.W.set(q, (j.W.get(q) ?? 0) + off / f.ring.length);
        });
        return left * (1 - thru);
      };
      for (let i = 0; i < F.length; ) {
        let n = i + 1;
        while (n < F.length && F[i].y - F[n].y < EVEN) n++;
        /* 막힌 낯에서 넘친 물은 같은 층의 옆 낯으로도 간다 */ for (let r = 0; r < (n > i + 1 ? TURNS : 1); r++) {
          let on = 0;
          for (let m = i; m < n; m++) on += step(F[m]);
          if (on < 1e-6) break;
        }
        i = n;
      }
      return { got, past };
    },
  };
};
