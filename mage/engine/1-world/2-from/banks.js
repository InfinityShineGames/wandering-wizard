// 벽이 물의 길을 가른 데. 이웃한 두 칸 사이에 벽이 서 있으면 물은 그 밑으로 더디게 샌다
import { between } from '../../0-kernel/sight.js';
export const make = ({ blocks, rev, ground }) => {
  let was = -1,
    M = null;
  // { E: 오른쪽 칸과의 사이, S: 아래쪽 칸과의 사이 }. 벽이 바뀌면 다시 센다
  return () => {
    if (was === rev()) return M;
    was = rev();
    const { N, C } = ground,
      E = new Uint8Array(N * N),
      S = new Uint8Array(N * N),
      G = blocks(),
      done = new Set();
    for (const L of G.values())
      for (const b of L) {
        if (done.has(b)) continue;
        done.add(b);
        const lo = b.c[1] - b.e[1];
        for (let x = b.c[0] - b.e[0] - C; x <= b.c[0] + b.e[0] + C; x += C)
          for (let z = b.c[2] - b.e[2] - C; z <= b.c[2] + b.e[2] + C; z += C) {
            const c = ground.cellOf(x, z);
            if (c < 0 || c % N === N - 1 || c >= N * (N - 1)) continue;
            const [a, d] = ground.midOf(c),
              y = ground.low(c) + 0.1;
            if (lo > y + 0.2) continue;
            if (!E[c] && between(G, [a, y, d], [a + C, y, d], null, 0.999, 1)) E[c] = 1;
            if (!S[c] && between(G, [a, y, d], [a, y, d + C], null, 0.999, 1)) S[c] = 1;
          }
      }
    return (M = { E, S });
  };
};
