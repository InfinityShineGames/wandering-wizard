// 땅. 처음 높이에서 달라진 만큼과 칸마다의 물. 처음 높이는 자료에 있고 여기에는 달라진 것만 있다
import { WADE } from '../../0-kernel/grid.js';
// ground { N 한 줄의 칸, C 한 칸(m), y 칸 가운데의 높이(cm), water 칸마다의 물 깊이(cm), soil 흙의 이름, path 길 지도 }
export const make = ({ known: { ground: land }, truth }) => {
  const { N, C } = land,
    /* 땅을 이루는 흙의 무게(kg/m³). 파낸 흙과 쌓은 흙의 무게를 맞춘다 */ dens = truth?.mats?.[truth.ground?.mat]?.dens ?? 1600,
    half = (N * C) / 2,
    D = new Float64Array(N * N) /* 파이고 쌓인 만큼 */,
    W = new Float64Array(N * N) /* 물의 깊이 */,
    R = { wall: 0, floor: 0 };
  let touched = new Set();
  const cellOf = (x, z) => {
      const i = Math.floor((x + half) / C),
        j = Math.floor((z + half) / C);
      return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
    },
    base = (c) => land.y[c] / 100 + D[c];
  const fill = () => {
    D.fill(0);
    W.fill(0);
    if (land.water) for (let c = 0; c < N * N; c++) W[c] = Math.max(0, land.water[c] / 100);
  };
  fill();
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
    water: (x, z) => {
      const c = cellOf(x, z);
      return c < 0 ? 0 : W[c];
    },
    // 그 칸의 물이 무슨 물이고 몇 kg인가
    pool: (c) => (W[c] > 0 ? { kind: land.wet?.[c] ?? land.rain, kg: W[c] * C * C * 1000, top: base(c) + W[c] } : null),
    soil: (x, z) => {
      const c = cellOf(x, z);
      return c < 0 ? null : land.soil[c];
    },
    // 처음과 달라진 칸들
    cells: () => [...touched].sort((a, b) => a - b),
    dug: (c) => D[c],
    dens,
    total: () => {
      let n = 0,
        m = 0;
      for (let c = 0; c < N * N; c++) n += W[c];
      /* 처음 땅에서 달라진 만큼의 흙 */ for (const c of touched) m += D[c];
      return n * C * C * 1000 + m * C * C * dens;
    },
  };
  const mark = (c) => {
    touched.add(c);
    R.floor++;
    R.wall++;
  };
  return {
    read,
    can: {
      dig: (c) => c >= 0 && c < N * N,
      // L 이 0보다 작으면 떠내는 것
      pour: (c, L) => c >= 0 && c < N * N && W[c] * C * C * 1000 + L >= -1e-6,
    },
    do: {
      dig: (c, m) => {
        D[c] += m;
        mark(c);
      },
      pour: (c, L) => {
        const was = W[c];
        W[c] = Math.max(0, was + L / (C * C * 1000));
        touched.add(c);
        /* 건널 수 있는 깊이를 넘나든 때만 길이 달라진다 */ if (was > WADE !== W[c] > WADE) R.wall++;
      },
    },
    rev: (w) => R[w],
    save: () => read.cells().map((c) => [c, D[c], W[c]]),
    load: (L) => {
      fill();
      touched = new Set();
      for (const [c, d, w] of L) {
        D[c] = d;
        W[c] = w;
        touched.add(c);
      }
      R.wall++;
      R.floor++;
    },
  };
};
