// 땅에 대해 믿는 것. 처음 땅에서 달라진 것을 본 칸만 따로 적는다. 다시 보았는데 처음과 같으면 지운다. 못 본 사람은 처음대로 믿는다
import { heightAt } from '../0-land/height.js';
import { WADE } from '../0-kernel/grid.js';
import { lean } from '../0-kernel/rub.js';
export const make = (known) => {
  const { ground } = known,
    { N, C } = ground,
    half = (N * C) / 2,
    P = ground.path,
    /* 2m 바닥 칸 → 그 안의 땅 칸들 */ R = Math.ceil((2 * half) / 2),
    mid = (c) => [((c % N) + 0.5) * C - half, (Math.floor(c / N) + 0.5) * C - half],
    room = (c) => {
      const [x, z] = mid(c);
      return Math.min(R - 1, Math.floor((z + half) / 2)) * R + Math.min(R - 1, Math.floor((x + half) / 2));
    };
  const cellOf = (x, z) => {
      const i = Math.floor((x + half) / C),
        j = Math.floor((z + half) / C);
      return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
    },
    cm = (m, c) => m.land?.[c]?.[1] ?? ground.y[c],
    wet = (m, c) => m.land?.[c]?.[0] ?? Math.max(0, ground.water[c]);
  // 길을 바꾸는 칸만: 높이가 다르거나, 건널 수 있는 깊이를 넘나들었다
  const bars = (m) => Object.keys(m.land ?? {}).filter((c) => m.land[c][1] !== null || m.land[c][0] / 100 > WADE !== ground.water[c] / 100 > WADE).map(Number);
  const api = {
    size: 2 * half,
    cellOf,
    mid,
    // 둘러본 것으로 고쳐 적는다. m.land { 칸: [물 cm, 높이 cm 나 null, 본 때] }
    round: (m, v) => {
      const seen = new Set();
      m.land ??= {};
      for (const [a, n, w, y] of v.land ?? [])
        for (let c = a; c < a + n; c++) {
          m.land[c] = [w, y ?? null, v.t];
          seen.add(c);
        }
      const see = new Set(v.floor.filter(([c, , hid]) => hid !== 0 && c < R * R).map(([c]) => c));
      for (const c in m.land) if (!seen.has(+c) && see.has(room(+c))) delete m.land[c];
    },
    // 믿는 높이와 물의 깊이(m)
    y: (m, x, z) => {
      if (Math.abs(x) > half || Math.abs(z) > half) return null;
      /* 네 칸 가운데 하나라도 다르게 믿으면 그 값으로 잰다 */ const i = Math.max(0, Math.min(N - 2, Math.floor((x + half) / C - 0.5))),
        j = Math.max(0, Math.min(N - 2, Math.floor((z + half) / C - 0.5))),
        c = j * N + i,
        L = {};
      for (const q of [c, c + 1, c + N, c + N + 1]) L[q] = cm(m, q);
      return heightAt(ground, x, z, L);
    },
    // 믿는 땅의 기울기. 걷는 법칙이 참 땅에서 재는 그 식이다: 딛은 땅 칸과 그 이웃으로
    tilt: (m, x, z) => lean((a, b) => api.y(m, a, b), ...mid(cellOf(x, z)), C),
    deep: (m, x, z) => {
      const c = cellOf(x, z);
      return c < 0 ? 0 : wet(m, c) / 100;
    },
    wet,
    cm,
    bars,
    // 그 칸들에 걸친 길 칸
    paths: (L) => {
      const H = (P.N * P.C) / 2,
        S = new Set();
      for (const c of L) {
        const [x, z] = mid(c);
        for (let j = Math.max(0, Math.floor((z - C + H) / P.C)); j <= Math.min(P.N - 1, Math.floor((z + C + H) / P.C)); j++) for (let i = Math.max(0, Math.floor((x - C + H) / P.C)); i <= Math.min(P.N - 1, Math.floor((x + C + H) / P.C)); i++) S.add(j * P.N + i);
      }
      return S;
    },
  };
  return api;
};
