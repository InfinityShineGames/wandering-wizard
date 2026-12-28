// 보인 땅 가운데 처음과 다른 데: 파이거나 돋은 높이와, 불거나 준 물. 그리고 하늘: 빗소리와 바람과 안개
import { floorCells } from '../../0-kernel/sight.js';
import { r2, dist } from './marks.js';
export const needs = { read: ['ground.differs', 'ground.midOf', 'ground.low', 'ground.depth', 'ground.dug', 'ground.y', 'ground.run', 'sky.rain', 'sky.wind', 'sky.fog', 'sky.sun', 'from.see', 'from.breeze', 'from.burn', 'from.rain'] };
// 이만큼 달라진 높이는 눈에 띈다(m) · 물의 깊이를 어림하는 눈금(cm) · 흐르는 물의 소리가 닿는 거리(m) · 그 소리의 크기. 잠정
const SEEM = 0.03,
  STEP = 5,
  EAR = 25,
  RUSH = 0.25;
export const make = ({ ground, sky, from }, truth, known) => {
  const half = (known.ground.N * known.ground.C) / 2,
    { at } = floorCells(half, ground.y),
    N = known.ground.N,
    /* 흐르는 물이 어디 있나: 줄마다 한 칸 */ RUN = (known.ground.waters ?? []).filter((w) => w.flows).flatMap((w) => w.runs.filter((_, i) => i % 4 === 0).map(([a, n]) => a + (n >> 1)));
  return {
    near: ({ k, t, w, sl }) => {
      const mm = sky.rain(),
        { q } = from.burn.warmth([w.p[0], w.p[1] + 0.8, w.p[2]], 0.2, k),
        heard = [];
      let c = -1,
        d = EAR;
      for (const i of RUN) {
        const [x, z] = ground.midOf(i),
          n = Math.sqrt((x - w.p[0]) * (x - w.p[0]) + (z - w.p[2]) * (z - w.p[2]));
        if (n < d) {
          d = n;
          c = i;
        }
      }
      if (c >= 0 && !sl) {
        const [x, z] = ground.midOf(c),
          v = ground.run(x, z),
          loud = (RUSH * Math.sqrt(v[0] * v[0] + v[1] * v[1])) / (1 + (d * d) / 60);
        if (loud > 0.02) heard.push({ from: [r2(x - w.p[0]), r2(z - w.p[2])], loud: r2(loud), noise: 'water' });
      }
      return {
        heard,
        /* 자면 모른다. 비는 지붕 밑에서도 들린다 */ weather: sl ? null : { rain: mm === 0 ? 0 : mm < 7 ? 1 : mm < 18 ? 2 : 3, wind: Math.round(from.breeze.at(w.p)), fog: r2(sky.fog()), sun: sky.sun(t) > 0.5 ? 1 : 0, wets: mm && from.rain.at([w.p[0], w.p[1] + 1.6, w.p[2]]) > 0 ? 1 : 0, warm: Math.round(q / 10) * 10 },
      };
    },
    // [첫 칸, 이어진 수, 물(cm), 높이(cm, 달라졌을 때만)]
    round: ({ t, e }) => {
      const L = [],
        lit = new Map();
      for (const [c, b, z] of from.see.floor(e, t)) if (z !== 0 && b > 0.05) lit.set(c, 1);
      for (const c of ground.differs()) {
        const [x, z] = ground.midOf(c);
        if (!lit.has(at(x, z)) || dist([x, e[1], z], e) > 40) continue;
        const w = Math.round((ground.depth(c) * 100) / STEP) * STEP,
          y = Math.abs(ground.dug(c)) > SEEM ? Math.round(ground.low(c) * 100) : null,
          o = L.at(-1);
        if (o && o[0] + o[1] === c && c % N && o[2] === w && (o[3] ?? null) === y) o[1]++;
        else L.push(y === null ? [c, 1, w] : [c, 1, w, y]);
      }
      return { land: L };
    },
  };
};
