// 몸이 식고 데워진다. 추위는 몸이 낸 열과 나간 열의 차이가 쌓인 것이고, 더위는 땀으로 나간 물이다. 자는 몸도 같다
// 나가는 열은 몸의 겉과 바깥 사이의 길(1-world/2-from/mantle.js)이 센다. 닿은 것이 뜨겁든 차든 그것의 지금 온도까지의 길이다. 그것이 얻고 잃는 쪽은 heat 가 같은 길로 센다
import { chance } from '../0-kernel/rand.js';
import { points } from '../0-kernel/body.js';
import { chills, sum } from '../0-kernel/heat.js';
import { CORE } from '../1-world/2-from/mantle.js';
import { FLESH } from '../1-world/2-from/cloak.js';
import { LUNG, MET } from '../1-world/2-from/room.js';
export const needs = {
  read: ['things.of', 'things.dry', 'things.pose', 'bodies.all', 'time.now', 'time.seed', 'from.cloak', 'from.mantle'],
  submit: ['bodies.need', 'bodies.ail', 'bodies.wake'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 더워서 피가 겉으로 몰린 살이 막는 만큼 */ FLUSH = 0.03,
  /* 추위 1 마다 떨어서 더 내는 열(W/㎡). 끝까지 떨면 가만히 있을 때의 세 곱절이다 */ SHIVER = 1.2,
  /* 여느 하루의 땀은 목마름에 벌써 들어 있다(W/㎡) · 땀으로 식힐 수 있는 끝 · 땀 1kg 이 가져가는 열(J) · 1kcal 의 열(J) */ USUAL = 60,
  SWEAT = 300,
  STEAM = 2.43e6,
  KCAL = 4184,
  /* 자다가도 추워서 깨는 만큼. 잠정 */ ROUSE = 60;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const one = (O, b, T, t) => {
    const w = from.mantle.skin(b.k),
      A = w.A,
      /* 살이 r 만큼 막을 때 겉 1㎡ 에서 나가는 열(W). 닿은 것의 지금 온도까지의 길이다 */ L = from.mantle.ways(b.k, w),
      out = (r) => sum(L.map((x) => (x.S * (CORE - x.T)) / (r + x.R))) / A,
      /* 추위 1 에 드는 열(J)을 겉 1㎡ 로 나눈 것. 가벼운 몸은 겉에 견주어 담은 열이 적다 */ debt = chills(things.dry(b.k), from.cloak.of(things.of(b.k)).c) / A,
      /* 자면 0.8, 서면 1.2, 손을 쓰면 2, 걷고 뛰면 걸음의 빠르기만큼(Compendium · ASHRAE 55) */ met = b.asleep ? 0.8 : b.feet ? 1 + 5 * Math.min(1, b.feet.pace ?? 0.3) : b.hands && b.hands.act.do !== 'rest' ? 2 : things.pose(b.k) === 'stand' ? 1.2 : 1,
      M = MET * met * (1 - LUNG),
      net = M + SHIVER * b.g.cold - out(FLESH),
      d = cl((-net * T) / debt, -b.g.cold, 100 - b.g.cold),
      /* 추위가 다 가시고도 남는 열은 땀으로 나간다 */ sweat = b.g.cold + d > 0.01 ? 0 : Math.max(0, M - out(FLUSH)),
      need = { cold: d };
    if (b.g.cold > 1) need.hunger = ((SHIVER * b.g.cold * A * T) / KCAL) * points(things.dry(b.k)).kcal;
    if (sweat > USUAL) need.thirst = (((Math.min(SWEAT, sweat) - USUAL) * A * T) / STEAM) * points(things.dry(b.k)).L;
    if (sweat > SWEAT) need.tired = ((sweat - SWEAT) * T) / debt;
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
