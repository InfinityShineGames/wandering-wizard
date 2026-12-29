// 보인 땅 가운데 처음과 다른 데: 파이거나 돋은 높이와, 불거나 준 물. 그리고 하늘: 비와 바람과 안개
import { catches, floorCells } from '../../0-kernel/sight.js';
import { blur, gist, grain } from '../../0-kernel/gist.js';
import { POINT } from '../../0-kernel/blood.js';
import { sum } from '../../0-kernel/heat.js';
import { LUNG, rests } from '../../0-kernel/toil.js';
import { dist } from './marks.js';
export const needs = { read: ['ground.differs', 'ground.midOf', 'ground.low', 'ground.depth', 'ground.dug', 'ground.y', 'sky.rain', 'sky.fog', 'sky.sun', 'from.light', 'things.of', 'things.dry', 'bodies.of', 'from.see', 'from.air', 'from.burn', 'from.rain', 'from.mantle', 'from.bonds', 'from.blood'] };
// 이만큼 달라진 높이는 눈에 띈다(m) · 물의 깊이를 어림하는 눈금(cm). 잠정
const SEEM = 0.03,
  STEP = 5,
  /* 살은 눈과 상관없이 본디 어긋나는 만큼만 */ SKIN = grain(blur()),
  /* 공기가 차고 더운 것은 훨씬 잘게 안다: 24도에서 0.38도만 달라도 안다(Battistel 외 2023). 맨몸 어른이 14도에서 식는 빠르기로는 백에 셋이라, 가장 고운 결이 된다 */ AIR = grain(0.03),
  /* 추위가 한 시간에 이만큼도 안 달라지면 차지도 덥지도 않다(점) */ MILD = 1;
export const make = ({ ground, sky, things, bodies, from }, truth, known) => {
  // 공기에 살이 식는 빠르기(한 시간에 추위 몇 점). 가만히 있는 몸이 내는 열과, 입은 것과 바람과 젖은 만큼을 지나 공기로 나가는 열의 차이다. 가벼운 몸은 빨리 식는다. 볕과 불은 따로 느낀다
  const cools = (k) => {
    const s = from.mantle.skin(k),
      { T, C } = from.blood.now(k),
      out = sum(from.mantle.ways(k, { ...s, W: 0, Q: 0 }).map((x) => (x.S * (T[0] - x.T)) / (from.bonds.half(k) + x.R))) - rests(things.dry(k), 0, bodies.of(k).age) * (1 - LUNG),
      v = (out * 3600) / (C * POINT);
    return Math.abs(v) < MILD ? 0 : gist(v, 100, AIR);
  };
  const half = (known.ground.N * known.ground.C) / 2,
    { at } = floorCells(half, ground.y),
    N = known.ground.N;
  return {
    near: ({ k, t, w, sl }) => {
      const mm = sky.rain(),
        { q } = from.burn.warmth([w.p[0], w.p[1] + 0.8, w.p[2]], 0.2, k);
      return {
        /* 자면 모른다. 비는 지붕 밑에서도 들린다. light 하늘의 밝기(불빛은 안 든다. 내 자리의 밝기는 밖의 light) · chill 공기에 살이 식는 빠르기 · warm 불에서 오는 열(W/㎡) */ weather: sl ? null : { rain: mm === 0 ? 0 : mm < 7 ? 1 : mm < 18 ? 2 : 3, wind: gist(from.air(k).v, 1, SKIN), fog: gist(sky.fog(), 1, SKIN), sun: sky.sun(t) > 0.5 ? 1 : 0, light: gist(from.light.outside(), 1, SKIN), wets: mm && from.rain.at([w.p[0], w.p[1] + 1.6, w.p[2]]) > 0 ? 1 : 0, warm: q < 5 ? 0 : gist(q, 100, SKIN), chill: cools(k) },
      };
    },
    // [첫 칸, 이어진 수, 물(cm), 높이(cm, 달라졌을 때만)]
    round: ({ k, t, e, tiles }) => {
      const L = [],
        lit = new Map();
      for (const [c, b, z] of from.see.floor(e, t, k, tiles)) if (z !== 0 && b) lit.set(c, b);
      for (const c of ground.differs()) {
        const [x, z] = ground.midOf(c);
        /* 물과 파인 데는 바닥 한 칸만 한 것이다 */ if (!catches(dist([x, e[1], z], e), 2, lit.get(at(x, z)) ?? 0)) continue;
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
