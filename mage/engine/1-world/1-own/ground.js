// 땅. 처음 높이에서 달라진 만큼과 칸마다의 물과 흙에 밴 물. 처음 높이는 자료에 있고 여기에는 달라진 것만 있다
// 물은 하늘에서 온 것도 동이에서 쏟은 것도 같은 물이다. 도랑도 웅덩이도 모른다
import { WADE } from '../../0-kernel/grid.js';
import { drags } from '../../0-kernel/sound.js';
import { order, spread, levels, speed } from '../../0-kernel/water.js';
// 깊이가 이만큼 달라졌으면 물이 불거나 준 것이다(m) · 벽에 막힌 데와 트인 데가 넘친 물로 한 분에 차오르는 만큼(m) · 더 흐를 것이 없다고 보는 양(칸마다의 깊이의 합, m) · 한 분에 가장 많이 퍼뜨리는 수. 옛 엔진의 값
const SEEM = 0.03,
  INTO = 0.012,
  OVER = 0.1,
  STILL = 0.6,
  RUNS = 16,
  /* 깊은 데로 빠지는 물은 스미는 빠르기의 이만한 몫. 옛 엔진의 풀밭 값 */ DEEP = 1 / 18;

// ground { N 한 줄의 칸, C 한 칸(m), y 칸 가운데의 높이(cm), water 칸마다의 물 깊이(cm), wet 물의 이름, waters 물마다, rain 하늘에서 오는 물, soil 흙의 이름, path 길 지도 }
export const make = ({ known: { ground: land }, truth = {} }) => {
  const { N, C } = land,
    NN = N * N,
    /* 땅을 이루는 흙의 무게(kg/m³). 파낸 흙과 쌓은 흙의 무게를 맞춘다 */ dens = truth.mats?.[truth.ground?.mat]?.dens ?? 1600,
    KG = C * C * 1000 /* 물 1m 깊이의 무게 */,
    half = (N * C) / 2,
    T = truth.ground ?? {},
    why = truth.why ?? {},
    D = new Float64Array(NN) /* 파이고 쌓인 만큼 */,
    W = new Float64Array(NN) /* 물의 깊이 */,
    G = new Float64Array(NN) /* 흙에 밴 물(m) */,
    W0 = new Float64Array(NN),
    IN = new Float64Array(NN) /* 한 분에 스미는 만큼(m) */,
    HOLD = new Float64Array(NN),
    F = new Float64Array(NN),
    FED = new Float64Array(NN) /* 땅심: 질소가 본디보다 많고 적은 만큼(kg) */,
    /* 0 땅 · 1 흐르는 물길 · 2 땅의 끝과 섬 밖 */ KIND = new Uint8Array(NN),
    /* 지난 한 분에 물이 떨어지며 잃은 것(m²) · 물이 바뀐 판 */ LOSS = new Float64Array(NN),
    R = { wall: 0, floor: 0, wet: 0 },
    /* 디딜 면이나 물이 막는 데가 바뀐 칸을 난 차례로. 저장하지 않는다 */ LOG = { from: 0, L: [] };
  for (let c = 0; c < NN; c++) {
    const s = T.soils?.[land.soil[c]];
    if (land.water) W0[c] = Math.max(0, land.water[c] / 100);
    if (land.y[c] <= -9999) KIND[c] = 2;
    if (!s) continue;
    IN[c] = s.in / 60000;
    HOLD[c] = s.hold / 1000;
    F[c] = s.film / 1000;
  }
  // 이름난 물마다: 흘러 지나가는 물(flows)과 솟는 물(springs)
  const BODY = (land.waters ?? []).map((w) => {
      const cells = w.runs.flatMap(([a, n]) => Array.from({ length: n }, (_, i) => a + i));
      if (w.flows) for (const c of cells) KIND[c] = 1;
      return { ...w, cells, day: (truth.grow ?? []).find((g) => g.water && g.kind === w.kind)?.day ?? 0 };
    }),
    river = BODY.find((w) => w.flows && T.stream) ?? null;
  for (let i = 0; i < N; i++) for (const c of [i, NN - N + i, i * N, i * N + N - 1]) if (!KIND[c]) KIND[c] = 2;
  const cellOf = (x, z) => {
      const i = Math.floor((x + half) / C),
        j = Math.floor((z + half) / C);
      return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
    },
    base = (c) => land.y[c] / 100 + D[c];
  // 물길을 가로지르는 줄. 흐르는 쪽이 z 면 줄이 x 로 놓인다
  const across = river
      ? ((d) => {
          const along = Math.abs(d[2]) >= Math.abs(d[0]) ? 1 : 0,
            down = (along ? d[2] : d[0]) >= 0,
            at = (i, k) => {
              const n = down ? i : N - 1 - i;
              return along ? n * N + k : k * N + n;
            },
            On = new Set(river.cells);
          return Array.from({ length: N }, (_, i) => {
            const K = Array.from({ length: N }, (_, k) => k).filter((k) => On.has(at(i, k)));
            return K.length ? { cell: (k) => at(i, k), a: K[0], b: K.at(-1), dir: along ? [0, down ? 1 : -1] : [down ? 1 : -1, 0] } : null;
          }).filter(Boolean);
        })(river.flows)
      : [],
    row = new Map(across.flatMap((r, i) => Array.from({ length: N }, (_, k) => [r.cell(k), i])));
  const solve = (q, y) => levels(across.map((r) => ({ y: Array.from({ length: N }, (_, k) => y(r.cell(k))), a: r.a, b: r.b })), { q, C, slope: T.stream.slope, rough: T.stream.rough, plain: T.stream.plain });
  /* 처음 땅의 물낯이 정본이다. 셈한 물낯은 처음 것과의 차이만 쓴다 */ const H0 = river ? solve(Math.round(T.stream.q * 12) / 12, (c) => land.y[c] / 100) : null;
  let UP = [] /* 산과 비탈에 내려 아직 오는 중인 물(m³) */,
    Q = 0,
    LV = null /* 줄마다의 물낯. 흐르는 양과 바닥에서 나오는 값 */,
    sig = null,
    O = null,
    Z = null;
  const flow = () => {
    const s = river ? Math.round(Q * 12) + '|' + bed : '';
    if (LV && s === sig) return LV;
    sig = s;
    LV = river ? solve(Math.round(Q * 12) / 12, base).map((o, i) => ({ ...o, h: Math.round((river.top / 100 + o.h - H0[i].h) * 1e4) / 1e4 })) : [];
    return LV;
  };
  let bed = 0 /* 바닥이 바뀐 횟수 */;
  const fill = () => {
    D.fill(0);
    W.set(W0);
    for (let c = 0; c < NN; c++) G[c] = KIND[c] ? 0 : HOLD[c] * (T.damp ?? 0);
    UP = [0, ...(T.draws ?? []).map(() => 0)];
    Q = T.stream?.q ?? 0;
    LV = O = Z = null;
    bed++;
  };
  fill();
  /* 처음 땅에 맞춘 판: 넓이와 기울기 */ const LAND = (() => {
    let n = 0,
      s = [0, 0, 0],
      q = [0, 0, 0, 0, 0];
    for (let c = 0; c < NN; c++) {
      if (land.y[c] <= -9999) continue;
      const x = ((c % N) + 0.5) * C - half,
        z = (Math.floor(c / N) + 0.5) * C - half,
        h = land.y[c] / 100;
      n++;
      s = [s[0] + x, s[1] + z, s[2] + h];
      q = [q[0] + x * x, q[1] + z * z, q[2] + x * z, q[3] + x * h, q[4] + z * h];
    }
    const [xx, zz, xz, xh, zh] = [q[0] - (s[0] * s[0]) / n, q[1] - (s[1] * s[1]) / n, q[2] - (s[0] * s[1]) / n, q[3] - (s[0] * s[2]) / n, q[4] - (s[1] * s[2]) / n],
      d = xx * zz - xz * xz;
    return { n, tilt: d > 0 ? [(xh * zz - zh * xz) / d, (zh * xx - xh * xz) / d] : [0, 0] };
  })();
  const lay = () => {
    Z ??= Float64Array.from({ length: NN }, (_, c) => base(c));
    O ??= order(Z);
  };
  const log = (c) => {
    LOG.L.push(c);
    if (LOG.L.length > 8192) {
      LOG.L.splice(0, 4096);
      LOG.from += 4096;
    }
  };
  // 가운데가 둘레 r 안에 드는 칸들. 적어도 그 점의 칸 하나
  const round = (x, z, r) => {
    const L = [],
      c0 = cellOf(x, z);
    for (let i = Math.floor((x - r + half) / C); i <= Math.floor((x + r + half) / C); i++)
      for (let j = Math.floor((z - r + half) / C); j <= Math.floor((z + r + half) / C); j++) {
        const a = (i + 0.5) * C - half - x,
          b = (j + 0.5) * C - half - z;
        if (i >= 0 && j >= 0 && i < N && j < N && a * a + b * b <= r * r) L.push(j * N + i);
      }
    return L.length || c0 < 0 ? L : [c0];
  };
  // 그 점을 덮은 물 [든 칸, 물낯의 높이]. 땅은 이웃 칸까지 비스듬히 이어지므로, 옆 칸의 물은 제 바닥에서 올라오는 기슭을 물낯까지 덮는다
  const over = (x, z) => {
    const c = cellOf(x, z);
    if (c < 0) return null;
    const i = c % N,
      j = (c - i) / N,
      p = x + half > (i + 0.5) * C ? 1 : -1,
      q = z + half > (j + 0.5) * C ? N : -N;
    let best = null;
    if (W[c] > 0) {
      /* 비탈에 내린 얇은 물은 고이지 않고 땅을 따라 덮는다. 칸의 높이로 재면 낮은 쪽이 깊은 물이 되어 빗속의 자루가 뜬다 */ const y = read.y(x, z);
      best = [c, base(c) - y > W[c] ? y + W[c] : base(c) + W[c]];
    }
    for (const n of [c + p, c + q, c + p + q]) {
      if (n < 0 || n >= NN || Math.abs((n % N) - i) > 1 || !(W[n] > F[n])) continue;
      const y = read.y(x, z),
        top = base(n) + W[n];
      if (base(n) < y && top > y && (!best || top > best[1])) best = [n, top];
    }
    return best;
  };
  const read = {
    N,
    C,
    half,
    path: land.path,
    cellOf,
    midOf: (c) => [((c % N) + 0.5) * C - half, (Math.floor(c / N) + 0.5) * C - half],
    // 네 칸의 가운데를 이은 면. 땅 밖이면 null
    y: (x, z) => {
      const u = (x + half) / C - 0.5,
        v = (z + half) / C - 0.5;
      if (u < -0.5 || v < -0.5 || u > N - 0.5 || v > N - 0.5) return null;
      const i = Math.max(0, Math.min(N - 2, Math.floor(u))),
        j = Math.max(0, Math.min(N - 2, Math.floor(v))),
        f = Math.max(0, Math.min(1, u - i)),
        g = Math.max(0, Math.min(1, v - j)),
        c = j * N + i;
      return (base(c) * (1 - f) + base(c + 1) * f) * (1 - g) + (base(c + N) * (1 - f) + base(c + N + 1) * f) * g;
    },
    // 그 점의 물의 깊이(m)
    water: (x, z) => {
      const y = read.level(x, z);
      return y === null ? 0 : Math.max(0, y - read.y(x, z));
    },
    // 칸 하나: 바닥의 높이 · 물의 깊이 · 흙이 젖은 만큼(0 ~ 1)
    low: base,
    depth: (c) => W[c],
    damp: (c) => (HOLD[c] ? G[c] / HOLD[c] : 0),
    // 여기 뿌리가 마실 물기 0 ~ 1. 흙은 가득의 3분의 1까지만 붙들고 나머지는 깊은 데로 빠지므로, 붙들 만큼 다 붙든 것이 1이다. 물이 고인 데도 1
    moist: (x, z) => {
      const c = cellOf(x, z);
      return c < 0 ? 0 : KIND[c] || W[c] > F[c] ? 1 : HOLD[c] ? Math.min(1, (G[c] * 3) / HOLD[c]) : 0;
    },
    // 흙에 붙어 흐르지 않는 막보다 두꺼운 물이 있나
    runny: (c) => c >= 0 && W[c] > F[c],
    // 물낯의 높이(m). 물이 없으면 null
    level: (x, z) => over(x, z)?.[1] ?? null,
    // 그 점을 덮은 물이 든 칸. 없으면 -1
    under: (x, z) => over(x, z)?.[0] ?? -1,
    // 여기 물이 흘러가는 쪽과 빠르기(m/s) [x, z]. 고인 물은 0
    run: (x, z) => {
      const c = cellOf(x, z);
      if (c < 0 || W[c] < 0.02) return [0, 0];
      const i = row.get(c);
      if (i !== undefined && river) {
        const L = flow()[i],
          r = across[i],
          at = r.dir[0] ? Math.floor(c / N) : c % N,
          v = at >= L.l && at <= L.r ? speed(W[c], L.s, at < r.a || at > r.b ? T.stream.plain : T.stream.rough) : 0;
        return [r.dir[0] * v, r.dir[1] * v];
      }
      /* 흐르는 수치가 없는 강은 느리게 흐른다. 잠정 */ const w = KIND[c] === 1 ? BODY.find((b) => b.cells.includes(c)) : null;
      return w ? [w.flows[0] * 0.4, w.flows[2] * 0.4] : [0, 0];
    },
    // 그 칸의 물이 무슨 물이고 몇 kg인가
    pool: (c) => (W[c] > 0 ? { kind: land.wet?.[c] ?? land.rain, kg: W[c] * KG, top: base(c) + W[c] } : null),
    soil: (x, z) => {
      const c = cellOf(x, z);
      return c < 0 ? null : land.soil[c];
    },
    // 지금 처음과 눈에 띄게 다른 칸들: 높이나 물
    differs: () => {
      const L = [];
      for (let c = 0; c < NN; c++) if (Math.abs(D[c]) > SEEM || Math.abs(W[c] - W0[c]) > (W0[c] ? 0.1 : SEEM)) L.push(c);
      return L;
    },
    dug: (c) => D[c],
    // 둘레 r 안의 땅심(kg)
    fed: (x, z, r = 0) => round(x, z, r).reduce((s, c) => s + FED[c], 0),
    dens,
    // 흐르는 물이 있는 칸마다 [칸, 잃는 힘(W)]. 물길은 바닥에 쓸리는 만큼, 그 밖은 낮은 데로 떨어진 만큼
    rushes: () => {
      const L = [];
      for (let c = 0; c < NN; c++) {
        if (KIND[c] === 1) {
          const [x, z] = read.run(((c % N) + 0.5) * C - half, (Math.floor(c / N) + 0.5) * C - half);
          if (x || z) L.push([c, drags(Math.sqrt(x * x + z * z)) * C * C]);
        } else if (LOSS[c] > 1e-7) L.push([c, (LOSS[c] * KG * 9.8) / 60]);
      }
      return L;
    },
    // 땅의 넓이(㎡) · 땅이 오르는 쪽과 기울기 [x, z]. 칸마다의 높이에 판을 하나 맞춘 것
    wide: () => LAND.n * C * C,
    tilt: () => LAND.tilt,
    // 개울에 흐르는 양(m³/s)
    flows: () => Q,
    total: () => {
      let n = 0,
        m = 0;
      for (let c = 0; c < NN; c++) {
        n += W[c] + G[c];
        /* 처음 땅에서 달라진 만큼의 흙 */ m += D[c];
      }
      return n * KG + m * C * C * dens;
    },
    since: (i) => (i < LOG.from ? null : { cells: LOG.L.slice(i - LOG.from), to: LOG.from + LOG.L.length }),
    end: () => LOG.from + LOG.L.length,
  };
  /* 건널 수 있는 깊이를 넘나든 때만 길이 달라진다 */ const wade = (c, was) => {
    if (was > WADE !== W[c] > WADE) {
      R.wall++;
      log(c);
    }
  };
  return {
    read,
    can: {
      dig: (c) => c >= 0 && c < NN,
      // L 이 0보다 작으면 떠내는 것
      pour: (c, L) => c >= 0 && c < NN && W[c] * KG + L >= -1e-6,
      bake: (c) => c >= 0 && c < NN,
      feed: () => true,
    },
    do: {
      dig: (c, m) => {
        R.wet++;
        D[c] += m;
        R.floor++;
        bed++;
        LV = O = Z = null;
        log(c);
      },
      pour: (c, L) => {
        R.wet++;
        const was = W[c];
        W[c] = Math.max(0, was + L / KG);
        wade(c, was);
      },
      // 둘레 r 안의 땅에 질소가 kg 만큼 들거나 빠진다
      feed: (x, z, r, kg) => {
        const L = round(x, z, r);
        for (const c of L) FED[c] += kg / L.length;
      },
      // 열이 고인 물과 흙을 말린다(kg)
      bake: (c, L) => {
        R.wet++;
        const a = Math.min(W[c], L / KG),
          b = Math.min(G[c], L / KG - a),
          was = W[c];
        W[c] -= a;
        G[c] -= b;
        wade(c, was);
        return { [why.air]: -(a + b) * KG };
      },
      // 물이 한 분을 산다. mm 한 시간에 내리는 비 · lands 칸마다 땅에 닿은 비(kg. 없으면 고루) · E S 벽이 가른 데 · dry 마르는 두께(m). 바깥과 드나든 것을 까닭마다 돌려준다
      flow: ({ mm = 0, lands, E, S, dry } = {}) => {
        const n = { rain: 0, come: 0, gone: 0, deep: 0, air: 0 },
          was = Float64Array.from(W),
          r = mm / 60000;
        LOSS.fill(0);
        R.wet++;
        if (r)
          for (let c = 0; c < NN; c++) {
            const m = lands ? lands[c] / KG : r;
            W[c] += m;
            n.rain += m;
          }
        // 산과 비탈에 내린 비가 늦게 내려온다
        const S0 = T.stream;
        if (river) {
          if (mm > S0.keep) UP[0] += ((mm - S0.keep) / 60000) * S0.m2;
          const m = UP[0] * S0.lag;
          UP[0] = UP[0] - m < 1 ? 0 : UP[0] - m;
          Q = S0.q + m / 60;
        }
        (T.draws ?? []).forEach((d, i) => {
          if (mm > d.keep) UP[i + 1] += ((mm - d.keep) / 60000) * d.m2;
          const m = UP[i + 1] * d.lag;
          if (m < 0.002) return void (UP[i + 1] = 0);
          UP[i + 1] -= m;
          const c = cellOf(...d.at);
          W[c] += m / 2 / (C * C);
          W[c - 1] += m / 2 / (C * C);
          n.come += m / (C * C);
        });
        // 솟는 물은 제 물낯까지 찬다
        for (const b of BODY)
          if (b.springs) {
            const top = b.top / 100;
            let left = b.day / 1440 / KG;
            for (const c of b.cells) {
              const m = Math.min(left / b.cells.length, Math.max(0, top - base(c) - W[c]));
              W[c] += m;
              n.come += m;
            }
          }
        // 물길은 제 물낯까지. 둑을 넘으면 둑 밖으로 차오른다
        const level = (c, h, most) => {
          const m = Math.min(most, h - base(c)) - W[c];
          if (m > 0) n.come += m;
          else n.gone -= m;
          W[c] += m;
        };
        if (river)
          flow().forEach((L, i) => {
            const A = across[i],
              wall = (k, d) => {
                const c = A.cell(k),
                  e = A.cell(k + d);
                return A.dir[0] ? S?.[Math.min(c, e)] : E?.[Math.min(c, e)];
              };
            for (let k = A.a; k <= A.b; k++) level(A.cell(k), Math.max(L.h, base(A.cell(k))), Infinity);
            for (const [k0, end, d] of [
              [A.a, L.l, -1],
              [A.b, L.r, 1],
            ]) {
              let most = OVER;
              for (let k = k0; k !== end && (end - k) * d > 0; k += d) {
                if (wall(k, d)) most = INTO;
                const c = A.cell(k + d);
                if (KIND[c] === 2) break;
                if (L.h > base(c) + W[c]) level(c, L.h, W[c] + most);
              }
            }
          });
        for (const b of BODY) if (b.flows && b !== river) for (const c of b.cells) level(c, Math.max(b.top / 100, base(c)), Infinity);
        // 스민다
        let any = 0;
        for (let c = 0; c < NN; c++) {
          if (!W[c] || KIND[c] === 1) continue;
          const s = Math.max(0, Math.min(IN[c], W[c], HOLD[c] - G[c]));
          W[c] -= s;
          G[c] += s;
          if (W[c] > F[c]) any = 1;
        }
        // 흐른다
        if (any) {
          lay();
          for (let i = 0; i < RUNS; i++) if (spread({ N, O, Z, W, F, STAY: KIND, E, S, LOSS }) < STILL) break;
        }
        // 땅의 끝에 닿은 물은 떠난다. 깊은 데로 빠지고 마른다
        for (let c = 0; c < NN; c++) {
          if (KIND[c] === 1) continue;
          if (KIND[c] === 2) {
            n.gone += W[c];
            W[c] = 0;
            continue;
          }
          if (G[c] * 3 > HOLD[c]) {
            const m = Math.min(G[c], IN[c] * DEEP);
            G[c] -= m;
            n.deep += m;
          }
          const m = Math.min(W[c] || G[c], dry ? dry.L[Math.floor(Math.floor(c / N) / dry.n) * Math.ceil(N / dry.n) + Math.floor((c % N) / dry.n)] : 0);
          if (W[c]) W[c] -= m;
          else G[c] -= m;
          n.air += m;
        }
        for (let c = 0; c < NN; c++) if (W[c] !== was[c]) wade(c, was[c]);
        return { [why.rain]: n.rain * KG, [why.come]: n.come * KG, [why.gone]: -n.gone * KG, [why.deep]: -n.deep * KG, [why.air]: -n.air * KG };
      },
    },
    rev: (w) => R[w],
    // 같은 값이 이어진 만큼을 한 줄로 [값, 칸의 수]. 달라진 데가 없으면 비어 있다
    save: () => {
      const run = (A) => {
        const L = [];
        for (let i = 0; i < NN; ) {
          let j = i + 1;
          while (j < NN && A[j] === A[i]) j++;
          L.push(j - i > 1 ? [A[i], j - i] : A[i]);
          i = j;
        }
        return L;
      };
      return { up: UP, q: Q, dug: run(D), water: run(W), damp: run(G), fed: run(FED), fell: run(LOSS) };
    },
    load: (o) => {
      const put = (A, L) => {
        let i = 0;
        for (const v of L) {
          const [x, n] = Array.isArray(v) ? v : [v, 1];
          A.fill(x, i, i + n);
          i += n;
        }
      };
      fill();
      UP = [...o.up];
      Q = o.q;
      put(D, o.dug);
      put(W, o.water);
      put(G, o.damp);
      put(FED, o.fed ?? [[0, NN]]);
      LOSS.fill(0);
      put(LOSS, o.fell ?? []);
      R.wet++;
      R.wall++;
      R.floor++;
      LOG.from += LOG.L.length + 1;
      LOG.L = [];
    },
  };
};
