// 살에 닿는 것과 막힌 숨과 아픔. 비, 바람, 불의 뜨거움, 물, 모자란 숨은 닿기 시작하고 그치고 눈에 띄게 달라질 때 한 번씩, 아픔은 있는 동안 줄곧 느낀다. 하던 일은 그래서 끊긴다
// 자는 사람은 지금 닿은 것이 다 더해져 잠의 깊이를 넘을 때만 느끼고 깬다. 앞에 무엇을 느꼈는지는 묻지 않는다
import { breath } from '../0-kernel/body.js';
import { clock, stir, wakes } from '../0-kernel/sleep.js';
export const needs = {
  read: ['things.of', 'things.at', 'things.pose', 'things.form', 'bodies.all', 'time.now', 'sky.rain', 'ground.run', 'from.rain', 'from.breeze', 'from.burn', 'from.deep'],
  submit: ['bodies.feel', 'bodies.told', 'bodies.wake'],
  on: ['sky.turn', 'fire.light', 'ground', 'bodies.gasp', 'bodies.sear'],
};
const r2 = (v) => Math.round(v * 100) / 100,
  /* 이만큼부터 느낀다: 따뜻함(W/㎡) · 비(시간당 mm) · 바람(m/s) · 물(m) · 모자란 숨(0 ~ 100). 잠정 */ LEAST = { hot: 60, rain: 0.5, wind: 6, water: 0.03, breath: 5 };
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
  const one = (O, b, t, aches) => {
    const p = things.at(b.k, t).p,
      low = things.pose(b.k) === 'lie',
      head = [p[0], p[1] + things.form(b.k).hi[1], p[2]],
      { q, dir } = from.burn.warmth([p[0], p[1] + (low ? 0.2 : 0.8), p[2]], low ? 0.35 : 0.2, b.k),
      air = from.breeze.on(b.k),
      /* 가장 아픈 데 */ sore = Object.values(b.sear ?? {}).reduce((a, x) => (x.p > (a?.p ?? 0) ? x : a), null),
      now = {
        hot: [q, { dir: dir?.map(r2) }],
        rain: [sky.rain() ? sky.rain() * from.rain.at(head) : 0],
        /* 걷고 뛰면 제가 가는 만큼 더 스친다 */ wind: [air.v, { dir: [air.dir[0], air.dir[2]].map(r2) }],
        breath: [breath(b.gasp, t).v],
        water: [from.deep(p), { run: ground.run(p[0], p[2]).map(r2) }],
      };
    if (b.asleep) {
      const v = { ...Object.fromEntries(Object.entries(now).map(([n, x]) => [n, x[0]])), pain: 100 * (sore?.p ?? 0) };
      if (!(stir(v) > 0) || !wakes(b.g.sleepy, clock(b.key, (t % 86400) / 3600, b.sun), stir({ ...b.g, ...v }))) return;
      O.push(['bodies.wake', b.k, t]);
    }
    for (const n in now) tell(b, n, now[n][0], now[n][1] ?? {}, O);
    if (sore && (aches || b.asleep) && !b.felt.some((f) => f.what === 'pain' && f.n >= 100 * sore.p)) O.push(['bodies.feel', b.k, { what: 'pain', where: sore.w, n: Math.round(1000 * sore.p) / 10 }]);
  };
  return {
    run: (moved, names) => {
      const t = time.now(),
        O = [],
        /* 아픔은 한 분마다와 새로 닿은 초에 */ hit = names && new Set(names.get('bodies.sear') ?? []);
      for (const b of bodies.all()) if (b.alive) one(O, b, t, !hit || hit.has(b.k));
      if (O.length) submit(O, 0);
    },
  };
};
