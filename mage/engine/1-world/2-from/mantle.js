// 드러난 겉과 바깥 사이. 스치는 바람, 볕, 맑은 밤의 하늘, 멀리서 비치는 불이 겉의 조각마다 얼마나 데려가고 얼마나 주나. 몸이든 덮은 것이든 깐 것이든 같다
import { breezy, heavens, loses, sum } from '../../0-kernel/heat.js';
import { FLESH } from './cloak.js';
// 몸속의 온도(도)
export const CORE = 36.5;
const /* 몇 시간 누워 데운 땅이 막는 만큼(㎡·도/W) · 물속에서 살이 내주는 열(W/㎡·도) · 젖은 살은 바람에 이만큼 더 내준다(김의 열, Lewis) */ EARTH = 0.15,
  WATER = 150,
  DAMP = 2.1,
  /* 한낮의 볕(W/㎡) 가운데 겉이 받는 몫 · 하늘을 보는 넓이에 볕이 드는 몫(누운 겉 0.6, 선 겉 0.25 의 사이) · 불을 보는 쪽의 몫 */ SUN = 800 * 0.7,
  BEAM = 0.55,
  SIDE = 0.3,
  /* 가까이서 가린 것은 겉이 벌써 보았다. 이보다 위의 것을 덮은 것으로 센다(m) */ SEEN = 1,
  /* 산 몸이 둘레에 비추는 겉의 온도(도). 맨살 33과 옷 겉 20 사이. 잠정 */ COAT = 26;
export const make = ({ things, bodies, time, sky, ground, covers, breeze, burn, cloak, room, bonds }) => {
  // k 가 있는 데의 공기 { air 그 온도(도), hc 겉을 스치며 데려가는 열(W/㎡·도) }. 입고 지고 쥔 것은 그 몸이 있는 데의 것이다
  const around = (k) => {
    const o = things.of(k),
      h = o.at.worn ?? o.at.back ?? k;
    return { air: room.at(things.at(h, time.now()).p, time.now()), hc: breezy(breeze.over(h)) };
  };
  // 그 점에서 하늘을 보는 겉 1㎡ 가 볕에서 받고 맑은 밤하늘로 내주는 열(W). 멀리서 덮은 것(지붕, 나무)은 그만큼 가리고, 비구름과 안개는 땅의 빛을 도로 내려보낸다
  const glow = (p, air = room.at(p, time.now())) => (p ? 1 - covers(p) : 1) * (SUN * sky.sun(time.now()) * BEAM - (loses(air, heavens(air)) - 8 * (air - heavens(air))) * (1 - sky.veil()));
  // 놓여 있는 k 의 드러난 겉 { A 겉넓이, open 공기를 만나는 넓이, air · hc 위와 같다, W 볕이 주고 하늘이 앗는 열(W), Q 멀리서 비치는 불이 주는 열(W, 몸에만 — 물건의 것은 heat 가 센다), soil { S, R } 땅에 닿은 데, earth 땅의 온도, sea 물에 잠긴 넓이, self 저를 보는 넓이 }
  const skin = (k) => {
    const t = time.now(),
      p = things.at(k, t).p,
      f = things.form(k),
      tall = f.hi[1] - f.lo[1],
      V = bonds.view(k),
      { air, hc } = around(k),
      y = ground.level(p[0], p[2]),
      { q } = bodies.of(k) ? burn.warmth([p[0], p[1] + tall / 2, p[2]], 0.2, k) : { q: 0 };
    let open = 0,
      up = 0,
      Q = 0,
      sea = 0;
    for (const x of V.open) {
      if (y !== null && y > x.a[1]) {
        sea += x.S;
        continue;
      }
      open += x.S;
      up += x.up;
      if (x.n[1] > -0.5) Q += x.S * SIDE * q;
    }
    return { A: V.A, open: open + bonds.drafts(k), air, hc, /* 볕도 밤의 식음도 하늘을 보는 만큼이다. 멀리서 덮은 것(지붕, 나무)은 그만큼 가린다 */ W: up * glow([p[0], p[1] + f.lo[1] + SEEN, p[2]], air), Q, soil: V.soil, earth: (sky.air(0) + sky.air(43200)) / 2, sea, self: V.self };
  };
  // 한 데만 데워진 것의 [그 데의 온도, 나머지의 온도]. T 통째의 온도(담긴 것이 있으면 합친 것). 적힌 heat 는 통째의 가운데 온도이고 spot 은 그 데가 거기서 벗어난 만큼이다. part 그 데의 몫. 나머지가 제 온도와 둘레의 공기 사이를 벗어날 만큼 벗어나지는 못한다
  const split = (k, part, T = things.of(k).s.heat ?? sky.air(time.now())) => {
    const s = things.of(k).s,
      air = sky.air(time.now()),
      q = 1 - part,
      x = Math.max((T - q * Math.max(air, T)) / part, Math.min((T - q * Math.min(air, T)) / part, T + (s.spot ?? 0)));
    return part < 1 ? [x, (T - part * x) / q] : [T, T];
  };
  // 산 몸에 닿은 것. 열이 옆으로 잘 안 퍼지는 것은 닿은 둘레만 데워지고 식는다 { S 몸에 닿은 넓이, part 그 둘레의 몫, lat 넓이로 친 몫, T 그 둘레의 온도, rest 나머지의 온도, w 그것의 겉 }
  const spot = (k, mean) => {
    const S = sum(bonds.of(k).flatMap((x) => (bodies.of(x.k)?.alive ? [x.S] : []))),
      [lat, deep] = S ? bonds.share(k, S) : [1, 1],
      [T, rest] = split(k, lat * deep, mean);
    return { S, part: lat * deep, lat, T, rest, w: things.still(k) ? skin(k) : null };
  };
  // 산 몸의 살에서 나가는 길들 [{ k 닿은 것(0이면 바깥), S 넓이, R 살 밖이 막는 만큼, T 그 바깥의 온도 }]. 닿은 것이 따로 온도를 지녔으면 그 온도다. 입은 것이 있으면 물에 잠긴 데 말고는 모두 그 안쪽 것에 먼저 닿는다
  const ways = (b, s = skin(b)) => {
    const L = [],
      on = cloak.layers(b),
      temp = (x) => (things.of(x.k).s.heat === undefined ? s.air : spot(x.k).T),
      /* 떨어져 마주 보는 것이 비추는 열(W): 둘레보다 따뜻한 만큼 */ glow = sum(
        bonds.sees(b).flatMap((k) => {
          const T = !things.of(k) ? s.air : bodies.of(k)?.alive ? Math.max(s.air, COAT) : (things.of(k).s.heat ?? s.air);
          return Math.abs(T - s.air) > 0.5 ? [bonds.faces(b, k) * bonds.SHINE * (T - s.air)] : [];
        }),
      ),
      T = bonds.of(b).filter((x) => things.of(x.k).at.worn !== b && !bodies.of(x.k)?.alive),
      /* 손은 맨손이다 */ palm = T.filter((x) => things.of(x.k).at.hand?.includes(b)),
      held = sum(palm.map((x) => x.S));
    if (s.sea) L.push({ k: 0, S: s.sea, R: 1 / WATER, T: s.earth });
    for (const x of palm) L.push({ k: x.k, S: x.S, R: x.R + bonds.half(x.k), T: temp(x) });
    if (on.length) return [...L, { k: on[0].k, S: Math.max(0, s.A - s.sea - held), R: cloak.LAYER * (1 - (on[0].s.wet ?? 0)) + bonds.half(on[0].k), T: on[0].s.heat ?? s.air }];
    if (s.soil.S) L.push({ k: 0, S: s.soil.S, R: s.soil.R + EARTH, T: s.earth });
    const open = Math.max(0, s.open - held);
    if (open) {
      /* 살보다 더운 공기에서는 빛으로도 들어온다. 살과 거의 같은 데서는 1도 벗어난 것으로 센다 */ const g = 33 - s.air,
        d = g > -1 && g < 1 ? (g < 0 ? -1 : 1) : g,
        h = s.hc * (1 + DAMP * (things.of(b).s.wet ?? 0)) + (loses(33, 33 - d) - 8 * d) / d;
      L.push({ k: 0, S: open, R: 1 / h, T: s.air + (s.W + s.Q + glow) / (open * h) });
    }
    for (const x of T) if (!palm.includes(x)) L.push({ k: x.k, S: x.S, R: x.R + bonds.half(x.k), T: temp(x) });
    return L;
  };
  return { around, glow, skin, split, spot, ways, FLESH, EARTH, WATER };
};
