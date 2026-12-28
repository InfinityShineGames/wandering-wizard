// 몸이 식고 데워진다. 추위는 몸이 낸 열과 나간 열의 차이가 쌓인 것이고, 더위는 땀으로 나간 물이다. 자는 몸도 같다
// 겉의 조각마다 바깥으로 나가는 길을 센다: 살과 입은 것과 덮은 것과 깐 것의 두께, 그 밖의 바람과 하늘과 땅. 무엇을 두르고 무엇에 파묻혔는지는 묻지 않는다. 곁에 누운 산 몸 쪽으로는 나가지 않는다
import { chance } from '../0-kernel/rand.js';
import { points } from '../0-kernel/body.js';
import { breezy, DEBT, heavens, loses, sum } from '../0-kernel/heat.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.dry', 'things.form', 'things.worn', 'things.pose', 'bodies.of', 'bodies.all', 'time.now', 'time.seed', 'sky.air', 'sky.sun', 'sky.rain', 'sky.fog', 'ground.y', 'ground.level', 'from.covers', 'from.breeze', 'from.clear', 'from.burn', 'from.cloak'],
  submit: ['bodies.need', 'bodies.ail', 'bodies.wake'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 몸속의 온도(도) · 가만히 앉은 몸이 내는 열(W/㎡, 1 met). 자면 0.8, 서면 1.2, 손을 쓰면 2, 걷고 뛰면 걸음의 빠르기만큼(Compendium · ASHRAE 55) · 숨과 살로 스며 나가는 물이 가져가는 몫 */ CORE = 36.5,
  MET = 58.2,
  LUNG = 0.25,
  /* 살이 막는 만큼(㎡·도/W): 추워서 피가 겉에서 물러난 때와 더워서 겉으로 몰린 때. 맨몸이 28도에서, 옷 한 벌(1 clo = 0.155)이 21도에서 편한 데 맞는다 */ FLESH = 0.11,
  FLUSH = 0.03,
  /* 입은 것 한 겹 밑에 갇힌 공기가 막는 만큼. 얇은 옷 한 겹이 0.2 ~ 0.25 clo 다 · 틈의 공기는 1cm 까지가 막는다 */ LAYER = 0.03,
  GAP = 0.01,
  STILL = 0.026,
  /* 몇 시간 누워 데운 땅이 막는 만큼 · 물속에서 살이 내주는 열(W/㎡·도) · 젖은 겉은 바람에 이만큼 더 내준다(김의 열, Lewis) */ EARTH = 0.15,
  WATER = 150,
  DAMP = 2.1,
  /* 한낮의 볕(W/㎡) 가운데 몸이 받는 몫 · 불을 보는 쪽의 몫 */ SUN = 800 * 0.7,
  SIDE = 0.3,
  /* 둘러막힌 방의 흙벽이 하루의 출렁임을 이만큼으로 줄인다 · 방을 1도 데우는 데 드는 열(W): 문과 박공이 트인 집. 잠정 */ WALL = 0.4,
  ROOM = 400,
  NEAR = 5,
  /* 추위 1 마다 떨어서 더 내는 열(W/㎡). 끝까지 떨면 가만히 있을 때의 세 곱절이다 */ SHIVER = 1.2,
  /* 여느 하루의 땀은 목마름에 벌써 들어 있다(W/㎡) · 땀으로 식힐 수 있는 끝 · 땀 1kg 이 가져가는 열(J) · 1kcal 의 열(J) */ USUAL = 60,
  SWEAT = 300,
  STEAM = 2.43e6,
  KCAL = 4184,
  /* 이 둘레 안에서 감싼 것을 본다(m) · 자다가도 추워서 깨는 만큼. 잠정 */ WRAP = 0.3,
  ROUSE = 60;
export const make = (read, submit, truth) => {
  const { things, bodies, time, sky, ground, from } = read;
  // 그 데의 공기: 바깥의 기온과, 둘러막힌 만큼 벽과 불이 고르는 온도
  const room = (p, t, shut) => {
    const out = sky.air(t),
      mean = (sky.air(43200) + sky.air(0)) / 2;
    if (shut < 0.05) return out;
    let W = 0;
    for (const f of from.burn.fires()) {
      const x = f.p[0] - p[0],
        z = f.p[2] - p[2];
      if (x * x + z * z < NEAR * NEAR && Math.abs(f.p[1] - p[1]) < 3 && from.clear([p[0], p[1] + 1.5, p[2]], [f.p[0], p[1] + 1.5, f.p[2]])) W += f.W;
    }
    return out + shut * ((1 - WALL) * (mean - out) + (0.7 * W) / ROOM);
  };
  const one = (O, b, T, t) => {
    const o = things.of(b.k),
      p = things.at(b.k, t).p,
      f = things.form(b.k),
      tall = f.hi[1] - f.lo[1],
      lid = from.covers([p[0], p[1] + 1.2, p[2]]),
      open = from.breeze.open(p),
      air = room(p, t, (1 - open) * lid),
      /* 바닥 가까이는 바람이 느리다 */ wind = from.breeze.at(p) * Math.max(0.25, Math.min(1, 0.25 + 0.85 * (tall / 2))),
      hc = breezy(wind),
      hr = (loses(33, air) - 8 * (33 - air)) / Math.max(1, 33 - air),
      y = ground.level(p[0], p[2]),
      { q } = from.burn.warmth([p[0], p[1] + tall / 2, p[2]], 0.2, b.k),
      sun = SUN * sky.sun(t) * (1 - lid),
      /* 비구름과 안개는 땅의 빛을 도로 내려보낸다 */ sky0 = sky.rain() || sky.fog() ? 0 : (loses(air, heavens(air)) - 8 * (air - heavens(air))) * (1 - lid),
      C = from.cloak.around(b.k, t, WRAP, WRAP, 1),
      A = C.L.reduce((s, x) => s + x.S, 0);
    /* 입은 것은 온몸에 고루 펴진다. 젖으면 덜 막는다 */ const on = things.worn(b.k),
      cloth = sum(on.map((w) => ((m) => things.dry(w.k) / (m.dens * A) / m.lead + LAYER * (1 - (w.s.wet ?? 0)))(from.cloak.of(w)))),
      wet = Math.max((o.s.wet ?? 0) * (on.length ? 0.5 : 1), ...on.map((w) => w.s.wet ?? 0));
    // 겉 조각마다 [몫, 바깥의 온도, 살 밖이 막는 만큼]
    const L = C.L.map(({ a, n, S, H }) => {
      if (y !== null && y > a[1]) return [S / A, sky.air(0) * 0.5 + sky.air(43200) * 0.5, 1 / WATER];
      let R = cloth,
        at = 0,
        warm = 0,
        shut = 0;
      for (const { k, gap, thick } of H) {
        R += Math.min(GAP, Math.max(0, gap - at)) / STILL;
        at = gap + thick;
        const x = bodies.of(k);
        if (x) {
          if (x.alive && gap < 0.1) warm = 1;
          break;
        }
        /* 살보다 뜨거운 것에 닿은 데는 heat 가 센다 */ if (gap < 0.03 && (things.of(k).s.heat ?? 0) > 33) {
          warm = 1;
          break;
        }
        R += thick / from.cloak.of(things.of(k)).lead;
        shut = 1;
      }
      if (warm) return [0, 0, 1];
      const g = ground.y(a[0], a[2]);
      if (n[1] < -0.3 && g !== null && a[1] - at - 0.03 <= g) return [S / A, (sky.air(0) + sky.air(43200)) / 2, R + EARTH];
      /* 무엇에 덮인 겉에는 바람이 바로 닿지 않는다. 젖은 겉은 김의 열까지 내준다 */ const h = (shut ? Math.max(3.1, hc * 0.5) : hc) * (1 + (shut ? 0 : DAMP * wet)) + hr,
        up = Math.max(0, n[1]),
        side = 1 - Math.abs(n[1]);
      return [S / A, air + (sun * (0.6 * up + 0.25 * side) + (n[1] > -0.5 ? SIDE * q : 0) - sky0 * (up + 0.5 * side)) / h, R + 1 / h];
    });
    const out = (r) => L.reduce((s, [w, T0, R]) => s + (w * (CORE - T0)) / (r + R), 0),
      met = b.asleep ? 0.8 : b.feet ? 1 + 5 * Math.min(1, b.feet.pace ?? 0.3) : b.hands && b.hands.act.do !== 'rest' ? 2 : things.pose(b.k) === 'stand' ? 1.2 : 1,
      M = MET * met * (1 - LUNG),
      net = M + SHIVER * b.g.cold - out(FLESH),
      d = cl((-net * T) / DEBT, -b.g.cold, 100 - b.g.cold),
      /* 추위가 다 가시고도 남는 열은 땀으로 나간다 */ sweat = b.g.cold + d > 0.01 ? 0 : Math.max(0, M - out(FLUSH)),
      need = { cold: d };
    if (b.g.cold > 1) need.hunger = ((SHIVER * b.g.cold * A * T) / KCAL) * points(things.dry(b.k)).kcal;
    if (sweat > USUAL) need.thirst = (((Math.min(SWEAT, sweat) - USUAL) * A * T) / STEAM) * points(things.dry(b.k)).L;
    if (sweat > SWEAT) need.tired = ((sweat - SWEAT) * T) / DEBT;
    O.push(['bodies.need', b.k, need]);
    if (b.asleep && b.g.cold < ROUSE && b.g.cold + d >= ROUSE) O.push(['bodies.wake', b.k, t]);
    /* 떤 만큼 앓는다 */ if (b.g.cold > 45 && chance(time.seed(), t, b.key, '앓음') < ((1 + (b.g.cold - 45) * 0.06 + b.g.tired * 0.02) / 1000) * (T / 60)) {
      const ill = 18 + (b.g.cold - 45) * 0.8 + 16 * chance(time.seed(), t, b.key, '앓음', 1);
      if (ill > b.sick) O.push(['bodies.ail', b.k, ill - b.sick]);
    }
  };
  return {
    run: (T) => {
      const t = time.now(),
        O = [];
      for (const b of bodies.all()) if (b.alive) one(O, b, T, t);
      if (O.length) submit(O, 0);
    },
  };
};
