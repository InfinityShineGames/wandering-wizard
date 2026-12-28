// 몸의 온도가 벗어나면 앓고, 많이 벗어나면 심장이 멎는다. 온도 자체는 heat 가 여느 물건과 함께 푼다
import { chance } from '../0-kernel/rand.js';
export const needs = {
  read: ['bodies.all', 'time.now', 'time.seed', 'from.blood'],
  submit: ['bodies.ail', 'bodies.die'],
};
/* 속이 이보다 차거나 더우면 심장이 멎는다(도). 28도 밑에서는 심장이 제멋대로 떨고, 42도 위에서는 살이 굳기 시작한다 */ const STOPS = [28, 42.5],
  /* 이만큼 벗어나면 앓을 수 있다 */ BAD = 45;
export const make = (read, submit) => {
  const { bodies, time, from } = read;
  return {
    run: (T) => {
      const t = time.now();
      for (const b of bodies.all()) {
        if (!b.alive) continue;
        const { T: at, cold, heat } = from.blood.now(b.k),
          v = Math.max(cold, heat);
        if (at[1] < STOPS[0] || at[1] > STOPS[1]) {
          submit([['bodies.die', b.k, t, 'body']], b.k);
          continue;
        }
        if (v <= BAD || chance(time.seed(), t, b.key, '앓음') >= ((1 + (v - BAD) * 0.06 + b.g.tired * 0.02) / 1000) * (T / 60)) continue;
        const ill = 18 + (v - BAD) * 0.8 + 16 * chance(time.seed(), t, b.key, '앓음', 1);
        if (ill > b.sick) submit([['bodies.ail', b.k, ill - b.sick]], b.k);
      }
    },
  };
};
