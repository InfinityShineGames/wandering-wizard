// 몸이 식고 데워진다. 추위는 몸이 낸 열과 나간 열의 차이가 쌓인 것이고, 더위는 땀으로 나간 물이다. 자는 몸도 같다
// 나가는 열은 몸의 겉과 바깥 사이의 길(1-world/2-from/mantle.js)이 센다. 닿은 것이 뜨겁든 차든 그것의 지금 온도까지의 길이다. 그것이 얻고 잃는 쪽은 heat 가 같은 길로 센다
import { chance } from '../0-kernel/rand.js';
import { points } from '../0-kernel/body.js';
import { chills, sum } from '../0-kernel/heat.js';
import { latent } from '../0-kernel/steam.js';
import { CORE } from '../1-world/2-from/mantle.js';
import { FLESH } from '../1-world/2-from/cloak.js';
import { LUNG } from '../0-kernel/toil.js';
export const needs = {
  read: ['things.of', 'things.dry', 'bodies.all', 'time.now', 'time.seed', 'from.cloak', 'from.mantle'],
  submit: ['bodies.need', 'bodies.ail'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 더워서 피가 겉으로 몰린 살이 막는 만큼 */ FLUSH = 0.03,
  /* 여느 하루의 땀은 목마름에 벌써 들어 있다(W/㎡) · 땀으로 식힐 수 있는 끝 */ USUAL = 60,
  SWEAT = 300,
  /* 땀이 마르는 살 겉의 온도(도) */ SKIN = 33;
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const one = (O, b, T, t) => {
    const w = from.mantle.skin(b.k),
      A = w.A,
      /* 살이 r 만큼 막을 때 겉 1㎡ 에서 나가는 열(W). 닿은 것의 지금 온도까지의 길이다 */ L = from.mantle.ways(b.k, w),
      out = (r) => sum(L.map((x) => (x.S * (CORE - x.T)) / (r + x.R))) / A,
      /* 추위 1 에 드는 열(J)을 겉 1㎡ 로 나눈 것. 가벼운 몸은 겉에 견주어 담은 열이 적다 */ debt = chills(things.dry(b.k), from.cloak.of(things.of(b.k)).c) / A,
      /* 앞의 한 분에 태워 몸을 데운 것(떤 것까지)에서 숨과 살로 스며 나가는 몫을 뺀 것(W/㎡) */ M = (b.warm * (1 - LUNG)) / A,
      net = M - out(FLESH),
      d = cl((-net * T) / debt, -b.g.cold, 100 - b.g.cold),
      /* 추위가 다 가시고도 남는 열은 땀으로 나간다 */ sweat = b.g.cold + d > 0.01 ? 0 : Math.max(0, M - out(FLUSH)),
      need = { cold: d };
    if (sweat > USUAL) need.thirst = (((Math.min(SWEAT, sweat) - USUAL) * A * T) / latent(SKIN)) * points(things.dry(b.k)).L;
    if (sweat > SWEAT) need.tired = ((sweat - SWEAT) * T) / debt;
    O.push(['bodies.need', b.k, need]);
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
