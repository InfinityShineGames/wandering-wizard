// 몸이 식고 데워지고 덴다. 바람과 젖음과 밤기운이 식히고, 움직임과 볕과 불이 데운다. 오래 떨면 앓고, 너무 뜨거우면 덴다
import { chance } from '../0-kernel/rand.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.held', 'things.form', 'bodies.all', 'time.now', 'time.seed', 'sky.air', 'sky.sun', 'sky.wind', 'from.covers', 'from.breeze', 'from.burn'],
  submit: ['bodies.need', 'bodies.ail', 'bodies.hurt', 'bodies.wake'],
};
const cl = (x, a, b) => Math.max(a, Math.min(b, x)),
  /* 여느 날의 바람(m/s). 이보다 센 만큼 춥다 */ FAIR = 4.5,
  /* 살이 데기 시작하는 열(W/㎡) · 데는 만큼을 세는 바탕. 맨살의 아픔 문턱이 2kW 안팎이다. 옛 엔진의 값 */ BURN = 2600,
  PAIN = 2000,
  /* 1kW 넘는 분마다 데는 몫(%) · 깨어 움직일 수 있으면 몇 초 만에 몸을 뺀다. 옛 엔진의 값 */ DEEP = 2.2,
  FREE = 0.25,
  /* 손에 쥔 것이 이보다 뜨거우면 손이 덴다(도) · 긴 것은 식은 쪽을 쥔다(m) */ GRIP = 60,
  LONG = 0.35,
  /* 자다가도 추워서 깨는 만큼. 잠정 */ ROUSE = 60;
export const make = (read, submit) => {
  const { things, bodies, time, sky, from } = read;
  return {
    run: (T) => {
      const m = T / 60,
        t = time.now(),
        O = [];
      for (const b of bodies.all()) {
        if (!b.alive) continue;
        const p = things.at(b.k, t).p,
          low = b.asleep || things.pose(b.k) === 'lie',
          lid = from.covers([p[0], p[1] + 1.2, p[2]]),
          /* 벽이 막은 만큼 바람이 덜 들고, 위가 트이면 그래도 식는다 */ air = Math.max(from.breeze.open(p), 0.35 * (1 - lid)),
          wet = things.of(b.k).s.wet ?? 0,
          { q } = from.burn.warmth([p[0], p[1] + (low ? 0.2 : 0.8), p[2]], low ? 0.35 : 0.2, b.k),
          act = b.feet || (b.hands && b.hands.act.do !== 'rest') ? 1 : 0,
          /* 22도에서 0.03, 12도에서 0.08. 옛 엔진의 낮과 밤 */ cold =
            (0.03 + 0.005 * Math.max(0, 22 - sky.air(t)) + 0.05 * cl((sky.wind() - FAIR) / FAIR, 0, 1.5)) * (air < 0.3 ? 0 : air) + wet * (0.18 + 0.1 * air) - (b.asleep ? 0.12 : 0) - (act ? 0.14 : 0),
          d = cl((cold - 0.1 - 0.05 * sky.sun(t) * (1 - lid) - q * 0.006) * m, -b.g.cold, 100 - b.g.cold),
          ops = [['bodies.need', b.k, { cold: d }]];
        if (b.asleep && b.g.cold < ROUSE && b.g.cold + d >= ROUSE) ops.push(['bodies.wake', b.k, t]);
        /* 떤 만큼 앓는다 */ if (b.g.cold > 45 && chance(time.seed(), t, b.key, '앓음') < ((1 + (b.g.cold - 45) * 0.06 + b.g.tired * 0.02) / 1000) * m) {
          const ill = 18 + (b.g.cold - 45) * 0.8 + 16 * chance(time.seed(), t, b.key, '앓음', 1);
          if (ill > b.sick) ops.push(['bodies.ail', b.k, ill - b.sick]);
        }
        const move = !b.asleep && b.sick < 66;
        if (q > BURN) {
          const n = ((q - PAIN) / 1000) * (move ? FREE : 1) * m;
          ops.push(['bodies.hurt', b.k, 'body', DEEP * n], ['bodies.hurt', b.k, 'arm', DEEP * n * 1.6]);
        }
        for (const o of things.held(b.k)) {
          const f = things.form(o.k);
          if ((o.s.heat ?? 0) > GRIP && f.wide < LONG) ops.push(['bodies.hurt', b.k, 'arm', Math.min(20, (o.s.heat - GRIP) / 10) * (move ? FREE : 1) * m]);
        }
        O.push(...ops);
      }
      if (O.length) submit(O, 0);
    },
  };
};
