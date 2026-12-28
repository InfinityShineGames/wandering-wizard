// 몸의 겉과 바깥 사이. 겉의 조각마다 살 · 입은 것 · 덮은 것 · 깐 것을 지나 바람과 하늘과 땅까지 가는 길 하나로 센다
// 몸에서 나가는 열도, 입은 것이 머물 온도도 이 길에서만 나온다. 무엇을 두르고 무엇에 파묻혔는지는 묻지 않는다. 곁에 누운 산 몸 쪽으로는 나가지 않는다
import { breezy, heavens, loses } from '../../0-kernel/heat.js';
import { FLESH } from './cloak.js';
// 몸속의 온도(도) · 틈의 공기는 1cm 까지가 막는다
export const CORE = 36.5;
const GAP = 0.01,
  STILL = 0.026,
  /* 몇 시간 누워 데운 땅이 막는 만큼 · 물속에서 살이 내주는 열(W/㎡·도) · 젖은 겉은 바람에 이만큼 더 내준다(김의 열, Lewis) */ EARTH = 0.15,
  WATER = 150,
  DAMP = 2.1,
  /* 한낮의 볕(W/㎡) 가운데 몸이 받는 몫 · 불을 보는 쪽의 몫 */ SUN = 800 * 0.7,
  SIDE = 0.3,
  /* 둘러막힌 방의 흙벽이 하루의 출렁임을 이만큼으로 줄인다 · 방을 1도 데우는 데 드는 열(W): 문과 박공이 트인 집. 잠정 */ WALL = 0.4,
  ROOM = 400,
  NEAR = 5,
  /* 이 둘레 안에서 감싼 것을 본다(m) · 이만큼 붙은 것은 닿은 것이다 */ WRAP = 0.3,
  TOUCH = 0.03;
export const make = ({ things, bodies, time, sky, ground, covers, breeze, clear, burn, cloak }) => {
  // 그 데의 공기: 바깥의 기온과, 둘러막힌 만큼 벽과 불이 고르는 온도
  const room = (p, t, shut) => {
    const out = sky.air(t),
      mean = (sky.air(43200) + sky.air(0)) / 2;
    if (shut < 0.05) return out;
    let W = 0;
    for (const f of burn.fires()) {
      const x = f.p[0] - p[0],
        z = f.p[2] - p[2];
      if (x * x + z * z < NEAR * NEAR && Math.abs(f.p[1] - p[1]) < 3 && clear([p[0], p[1] + 1.5, p[2]], [f.p[0], p[1] + 1.5, f.p[2]])) W += f.W;
    }
    return out + shut * ((1 - WALL) * (mean - out) + (0.7 * W) / ROOM);
  };
  // { A 겉넓이, out(r) 살이 r 만큼 막을 때 겉 1㎡ 에서 나가는 열(W), by(무엇) 그것에 닿은 겉에서 나가는 열, rest 입은 것이 머물 온도, to · from 입은 것이 1㎡ 1도에 바깥으로 · 몸으로 내주는 열 }
  return (k) => {
    const o = things.of(k),
      t = time.now(),
      p = things.at(k, t).p,
      f = things.form(k),
      tall = f.hi[1] - f.lo[1],
      lid = covers([p[0], p[1] + 1.2, p[2]]),
      open = breeze.open(p),
      air = room(p, t, (1 - open) * lid),
      soil = (sky.air(0) + sky.air(43200)) / 2,
      /* 바닥 가까이는 바람이 느리다 */ wind = breeze.at(p) * Math.max(0.25, Math.min(1, 0.25 + 0.85 * (tall / 2))),
      hc = breezy(wind),
      hr = (loses(33, air) - 8 * (33 - air)) / Math.max(1, 33 - air),
      y = ground.level(p[0], p[2]),
      { q } = burn.warmth([p[0], p[1] + tall / 2, p[2]], 0.2, k),
      sun = SUN * sky.sun(t) * (1 - lid),
      /* 비구름과 안개는 땅의 빛을 도로 내려보낸다 */ sky0 = sky.rain() || sky.fog() ? 0 : (loses(air, heavens(air)) - 8 * (air - heavens(air))) * (1 - lid),
      C = cloak.around(k, t, WRAP, WRAP, 1),
      A = C.L.reduce((s, x) => s + x.S, 0),
      on = things.worn(k),
      cloth = cloak.clad(k, A),
      wet = Math.max((o.s.wet ?? 0) * (on.length ? 0.5 : 1), ...on.map((w) => w.s.wet ?? 0));
    // 겉 조각마다 [몫, 바깥의 온도, 입은 것이 막는 만큼, 그 밖이 막는 만큼, 닿은 것]
    const L = C.L.map(({ a, n, S, H }) => {
      if (y !== null && y > a[1]) return [S / A, soil, 0, 1 / WATER];
      let R = 0,
        at = 0,
        shut = 0;
      for (const { k: i, gap, thick } of H) {
        R += Math.min(GAP, Math.max(0, gap - at)) / STILL;
        at = gap + thick;
        const x = bodies.of(i);
        if (x) {
          if (x.alive && gap < 0.1) return [0, 0, 0, 1];
          break;
        }
        R += thick / cloak.of(things.of(i)).lead;
        shut = 1;
      }
      const touch = H[0]?.gap < TOUCH ? H[0].k : 0,
        g = ground.y(a[0], a[2]);
      if (n[1] < -0.3 && g !== null && a[1] - at - TOUCH <= g) return [S / A, soil, cloth, R + EARTH, touch];
      /* 무엇에 덮인 겉에는 바람이 바로 닿지 않는다. 젖은 겉은 김의 열까지 내준다 */ const h = (shut ? Math.max(3.1, hc * 0.5) : hc) * (1 + (shut ? 0 : DAMP * wet)) + hr,
        up = Math.max(0, n[1]),
        side = 1 - Math.abs(n[1]);
      return [S / A, air + (sun * (0.6 * up + 0.25 * side) + (n[1] > -0.5 ? SIDE * q : 0) - sky0 * (up + 0.5 * side)) / h, cloth, R + 1 / h, touch];
    });
    const flux = ([, T0, c, R], r) => (CORE - T0) / (r + c + R),
      out = (r) => L.reduce((s, x) => s + x[0] * flux(x, r), 0);
    return {
      A,
      out,
      by: (i) => {
        const M = L.filter((x) => x[4] === i),
          w = M.reduce((s, x) => s + x[0], 0);
        return w > 0 ? M.reduce((s, x) => s + x[0] * flux(x, FLESH), 0) / w : out(FLESH);
      },
      rest: L.reduce((s, x) => s + x[0] * (CORE - flux(x, FLESH) * (FLESH + x[2] / 2)), 0),
      from: 1 / (FLESH + cloth / 2),
      to: L.reduce((s, x) => s + x[0] / (x[2] / 2 + x[3]), 0),
    };
  };
};
