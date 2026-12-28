// 드러난 겉과 바깥 사이. 스치는 바람, 볕, 맑은 밤의 하늘, 멀리서 비치는 불이 겉의 조각마다 얼마나 데려가고 얼마나 주나. 몸이든 덮은 것이든 깐 것이든 같다
import { breezy, heavens, loses, sum } from '../../0-kernel/heat.js';
import { FLESH } from './cloak.js';
// 몸속의 온도(도)
export const CORE = 36.5;
const /* 몇 시간 누워 데운 땅이 막는 만큼(㎡·도/W) · 물속에서 살이 내주는 열(W/㎡·도) · 젖은 살은 바람에 이만큼 더 내준다(김의 열, Lewis) */ EARTH = 0.15,
  WATER = 150,
  DAMP = 2.1,
  /* 한낮의 볕(W/㎡) 가운데 겉이 받는 몫 · 불을 보는 쪽의 몫 */ SUN = 800 * 0.7,
  SIDE = 0.3;
export const make = ({ things, bodies, time, sky, ground, covers, breeze, burn, cloak, room, bonds }) => {
  // k 의 드러난 겉 { A 겉넓이, open 드러난 넓이, air 둘레의 공기(도), hc 바람이 데려가는 열(W/㎡·도), W 볕이 주고 하늘이 앗는 열(W), Q 멀리서 비치는 불이 주는 열(W), soil 땅에 닿은 넓이, earth 땅의 온도, sea 물에 잠긴 넓이 }
  const skin = (k) => {
    const t = time.now(),
      p = things.at(k, t).p,
      f = things.form(k),
      tall = f.hi[1] - f.lo[1],
      V = bonds.view(k),
      lid = covers([p[0], p[1] + 1.2, p[2]]),
      air = room.at(p, t),
      y = ground.level(p[0], p[2]),
      { q } = burn.warmth([p[0], p[1] + tall / 2, p[2]], 0.2, k),
      sun = SUN * sky.sun(t) * (1 - lid),
      /* 비구름과 안개는 땅의 빛을 도로 내려보낸다 */ night = (loses(air, heavens(air)) - 8 * (air - heavens(air))) * (1 - lid) * (1 - sky.veil());
    let open = 0,
      W = 0,
      Q = 0,
      sea = 0;
    for (const { a, n, S } of V.open) {
      if (y !== null && y > a[1]) {
        sea += S;
        continue;
      }
      const up = Math.max(0, n[1]),
        side = 1 - Math.abs(n[1]);
      open += S;
      W += S * (sun * (0.6 * up + 0.25 * side) - night * (up + 0.5 * side));
      if (n[1] > -0.5) Q += S * SIDE * q;
    }
    return {
      A: V.A,
      open,
      air,
      /* 바닥 가까이는 바람이 느리다 */ hc: breezy(breeze.at(p) * Math.max(0.25, Math.min(1, 0.25 + 0.85 * (tall / 2)))),
      W,
      Q,
      soil: V.soil,
      earth: (sky.air(0) + sky.air(43200)) / 2,
      sea,
    };
  };
  // 한 데만 데워진 것의 [그 데의 온도, 나머지의 온도]. 적힌 heat 는 통째의 가운데 온도이고 spot 은 그 데가 거기서 벗어난 만큼이다. part 그 데의 몫. 나머지가 제 온도와 둘레의 공기 사이를 벗어날 만큼 벗어나지는 못한다
  const split = (k, part) => {
    const s = things.of(k).s,
      air = sky.air(time.now()),
      T = s.heat ?? air,
      q = 1 - part,
      x = Math.max((T - q * Math.max(air, T)) / part, Math.min((T - q * Math.min(air, T)) / part, T + (s.spot ?? 0)));
    return part < 1 ? [x, (T - part * x) / q] : [T, T];
  };
  // 산 몸에 닿은 것. 열이 옆으로 잘 안 퍼지는 것은 닿은 둘레만 데워지고 식는다 { S 몸에 닿은 넓이, part 그 둘레의 몫, lat 넓이로 친 몫, T 그 둘레의 온도, rest 나머지의 온도, w 그것의 겉 }
  const spot = (k) => {
    const S = sum(bonds.of(k).flatMap((x) => (bodies.of(x.k)?.alive ? [x.S] : []))),
      [lat, deep] = S ? bonds.share(k, S) : [1, 1],
      [T, rest] = split(k, lat * deep);
    return { S, part: lat * deep, lat, T, rest, w: things.still(k) ? skin(k) : null };
  };
  // 산 몸의 살에서 나가는 길들 [{ k 닿은 것(0이면 바깥), S 넓이, R 살 밖이 막는 만큼, T 그 바깥의 온도 }]. 닿은 것이 따로 온도를 지녔으면 그 온도다. 입은 것이 있으면 물에 잠긴 데 말고는 모두 그 안쪽 것에 먼저 닿는다
  const ways = (b, s = skin(b)) => {
    const L = [],
      on = cloak.layers(b);
    if (s.sea) L.push({ k: 0, S: s.sea, R: 1 / WATER, T: s.earth });
    if (on.length) return [...L, { k: on[0].k, S: s.A - s.sea, R: cloak.LAYER * (1 - (on[0].s.wet ?? 0)) + bonds.half(on[0].k), T: on[0].s.heat ?? s.air }];
    if (s.soil) L.push({ k: 0, S: s.soil, R: EARTH, T: s.earth });
    if (s.open) {
      /* 살보다 더운 공기에서는 빛으로도 들어온다. 살과 거의 같은 데서는 1도 벗어난 것으로 센다 */ const g = 33 - s.air,
        d = g > -1 && g < 1 ? (g < 0 ? -1 : 1) : g,
        h = s.hc * (1 + DAMP * (things.of(b).s.wet ?? 0)) + (loses(33, 33 - d) - 8 * d) / d;
      L.push({ k: 0, S: s.open, R: 1 / h, T: s.air + (s.W + s.Q) / (s.open * h) });
    }
    for (const x of bonds.of(b)) if (!bodies.of(x.k)?.alive) L.push({ k: x.k, S: x.S, R: x.R + bonds.half(x.k), T: things.of(x.k).s.heat === undefined ? s.air : spot(x.k).T });
    return L;
  };
  return { skin, split, spot, ways, FLESH, EARTH };
};
