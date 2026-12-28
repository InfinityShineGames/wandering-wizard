// 살에 닿는 것과 막힌 숨. 비, 바람, 불의 뜨거움, 물, 모자란 숨이 닿기 시작하고 그치고 눈에 띄게 달라질 때 한 번씩 느낀다. 하던 일은 그래서 끊기고, 자던 사람은 그래서 깬다
import { breath } from '../0-kernel/body.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.form', 'bodies.all', 'time.now', 'sky.rain', 'ground.run', 'from.rain', 'from.breeze', 'from.burn', 'from.deep'],
  submit: ['bodies.feel', 'bodies.told', 'bodies.wake'],
  on: ['sky.turn', 'fire.light', 'ground', 'bodies.gasp'],
};
const r2 = (v) => Math.round(v * 100) / 100,
  /* 이만큼부터 느낀다: 따뜻함(W/㎡) · 비(시간당 mm) · 바람(m/s) · 물(m) · 모자란 숨(0 ~ 100). 잠정 */ LEAST = { hot: 60, rain: 0.5, wind: 6, water: 0.03, breath: 5 },
  /* 자다가도 깨는 만큼. 맨살이 아픈 열은 1.5kW 안팎이다. 잠정 */ ROUSE = { hot: 1500, rain: 1, water: 0.06, breath: 10 };
export const make = (read, submit) => {
  const { things, bodies, time, sky, ground, from } = read;
  // 앞에 알린 세기의 두 배나 절반을 넘으면 눈에 띈다
  const tell = (b, what, v, more, ops) => {
    const was = b.told[what],
      on = v >= LEAST[what];
    if (!on && was === undefined) return;
    if (on && was !== undefined && v < was * 2 && v > was / 2) return;
    ops.push(['bodies.told', b.k, what, on ? v : undefined], ['bodies.feel', b.k, { what, n: on ? r2(v) : 0, ...(on ? more : {}) }]);
  };
  const one = (O, b, t) => {
    const p = things.at(b.k, t).p,
      low = things.pose(b.k) === 'lie',
      head = [p[0], p[1] + things.form(b.k).hi[1], p[2]],
      { q, dir } = from.burn.warmth([p[0], p[1] + (low ? 0.2 : 0.8), p[2]], low ? 0.35 : 0.2, b.k),
      air = from.breeze.on(b.k),
      ops = [];
    tell(b, 'hot', q, { dir: dir?.map(r2) }, ops);
    tell(b, 'rain', sky.rain() ? sky.rain() * from.rain.at(head) : 0, {}, ops);
    /* 걷고 뛰면 제가 가는 만큼 더 스친다 */ tell(b, 'wind', air.v, { dir: [air.dir[0], air.dir[2]].map(r2) }, ops);
    tell(b, 'breath', breath(b.gasp, t).v, {}, ops);
    tell(b, 'water', from.deep(p), { run: ground.run(p[0], p[2]).map(r2) }, ops);
    if (b.asleep && ops.some(([, , what, v]) => v >= ROUSE[what])) ops.push(['bodies.wake', b.k, t]);
    O.push(...ops);
  };
  return {
    run: () => {
      const t = time.now(),
        O = [];
      for (const b of bodies.all()) if (b.alive) one(O, b, t);
      if (O.length) submit(O, 0);
    },
  };
};
