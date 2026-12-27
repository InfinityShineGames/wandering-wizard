// 땅. 처음 높이에서 달라진 만큼과 칸마다의 물. 처음 높이는 자료에 있고 여기에는 달라진 것만 있다
// land { half 땅의 반(m), cell 한 칸(m), y 칸 가운데의 높이들, water 칸마다의 물 높이(없으면 null), soil 흙의 이름 }
export const make = ({ known: { land } }) => {
  const C = land.cell,
    N = Math.round((2 * land.half) / C),
    D = new Float64Array(N * N) /* 파이고 쌓인 만큼 */,
    W = new Float64Array(N * N) /* 물의 깊이 */,
    R = { wall: 0, floor: 0 };
  let touched = new Set();
  const cellOf = (x, z) => {
      const i = Math.floor((x + land.half) / C),
        j = Math.floor((z + land.half) / C);
      return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
    },
    base = (c) => land.y[c] + D[c];
  const fill = () => {
    D.fill(0);
    W.fill(0);
    if (land.water) for (let c = 0; c < N * N; c++) if (land.water[c] != null) W[c] = Math.max(0, land.water[c] - land.y[c]);
  };
  fill();
  const read = {
    N,
    C,
    half: land.half,
    cellOf,
    midOf: (c) => [((c % N) + 0.5) * C - land.half, (Math.floor(c / N) + 0.5) * C - land.half],
    // 네 칸의 가운데를 이은 면. 땅 밖이면 null
    y: (x, z) => {
      const u = (x + land.half) / C - 0.5,
        v = (z + land.half) / C - 0.5;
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
    soil: (x, z) => {
      const c = cellOf(x, z);
      return c < 0 ? null : land.soil[c];
    },
    // 처음과 달라진 칸들
    cells: () => [...touched].sort((a, b) => a - b),
    dug: (c) => D[c],
    total: () => {
      let n = 0;
      for (let c = 0; c < N * N; c++) n += W[c];
      return n * C * C * 1000;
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
        if (Math.floor(was / 0.1) !== Math.floor(W[c] / 0.1)) R.wall++;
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
