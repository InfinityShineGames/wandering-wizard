// 살에 닿는 것과 막힌 숨과 아픔. 비, 바람, 불의 뜨거움, 물, 모자란 숨은 닿기 시작하고 그치고 눈에 띄게 달라질 때 한 번씩, 아픔은 있는 동안 한 분마다도 느낀다. 하던 일은 그래서 끊긴다
// 자는 사람은 지금 느끼고 닿은 것을 다 더한 것이 졸음을 이길 때만 깨고, 깬 때에만 느낀다. 저절로 깨는 것도 여기 하나다. 앞에 무엇을 느꼈는지는 묻지 않는다
import { breath } from '../0-kernel/body.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.form', 'bodies.all', 'time.now', 'sky.rain', 'ground.run', 'from.rain', 'from.air', 'from.burn', 'from.deep', 'from.feels'],
  submit: ['bodies.feel', 'bodies.told', 'bodies.wake'],
  on: ['sky.turn', 'fire.light', 'ground', 'bodies.gasp', 'bodies.sear'],
};
const r2 = (v) => Math.round(v * 100) / 100,
  /* 이만큼부터 느낀다: 따뜻함(W/㎡) · 비(시간당 mm) · 바람(m/s) · 물(m) · 모자란 숨 · 아픔(0 ~ 100). 잠정 */ LEAST = { pain: 5, hot: 60, rain: 0.5, wind: 6, water: 0.03, breath: 5 };
export const make = (read, submit) => {
  const { things, bodies, time, sky, ground, from } = read;
  // 앞에 알린 세기의 두 배나 절반을 넘으면 눈에 띈다
  const tell = (b, what, v, more, ops, still) => {
    const was = b.told[what],
      on = v >= LEAST[what];
    if (!on && was === undefined) return;
    if (on && !still && was !== undefined && v < was * 2 && v > was / 2) return;
    ops.push(['bodies.told', b.k, what, on ? v : undefined], ['bodies.feel', b.k, { what, n: on ? r2(v) : 0, ...(on ? more : {}) }]);
  };
  const one = (O, b, t, minute) => {
    const p = things.at(b.k, t).p,
      { lo, hi } = things.form(b.k),
      head = [p[0], p[1] + hi[1], p[2]],
      { q, dir } = from.burn.warmth(/* 몸의 한가운데에서, 위에서 본 넓이만 한 몸이 받는다 */ [p[0], p[1] + (lo[1] + hi[1]) / 2, p[2]], Math.sqrt((hi[0] - lo[0]) * (hi[2] - lo[2])) / 2, b.k),
      air = from.air(b.k),
      /* 가장 아픈 데 */ sore = Object.values(b.sear ?? {}).reduce((a, x) => (x.p > (a?.p ?? 0) ? x : a), null),
      now = {
        hot: [q, { dir: dir?.map(r2) }],
        rain: [sky.rain() ? sky.rain() * from.rain.at(head) : 0],
        /* 걷고 뛰면 제가 가는 만큼 더 스친다 */ wind: [air.v, { dir: [air.dir[0], air.dir[2]].map(r2) }],
        breath: [breath(b.gasp, t).v],
        water: [from.deep(p), { run: ground.run(p[0], p[2]).map(r2) }],
        pain: [100 * (sore?.p ?? 0), { where: sore?.w }],
      };
    if (!from.feels.up(b.k, Object.fromEntries(Object.entries(now).map(([n, x]) => [n, x[0]])))) return;
    if (b.asleep) O.push(['bodies.wake', b.k, t]);
    /* 아픔은 있는 동안 한 분마다 다시 느낀다 */ for (const n in now) tell(b, n, now[n][0], now[n][1] ?? {}, O, minute && n === 'pain');
  };
  return {
    run: (moved, names) => {
      const t = time.now(),
        O = [];
      for (const b of bodies.all()) if (b.alive) one(O, b, t, !names);
      if (O.length) submit(O, 0);
    },
  };
};
