// 센 바람이 가벼운 것을 옮긴다. 바람을 받는 넓이만큼 밀리고, 바닥에 문지르는 만큼과 위에 얹힌 것이 버틴다. 쥔 것은 손이 버틴다
export const needs = {
  read: ['things.of', 'things.all', 'things.at', 'things.still', 'things.load', 'things.kept', 'things.held', 'bodies.of', 'time.now', 'sky.wind', 'sky.blows', 'ground.y', 'from.breeze', 'from.tied', 'from.clear', 'from.floors', 'from.rain'],
  submit: ['things.move', 'things.let'],
};
// 한 시간에 한 번 몰아친다 · 몰아칠 때의 몫 · 공기의 힘 ½ρCd · 놓인 것이 받는 몫 · 이보다 약한 바람은 아무것도 못 옮긴다(m/s) · 한 번에 가장 멀리(m). 옛 엔진의 값
const HOUR = 3600,
  AT = 2700,
  GUST = 1.25,
  AIR = 0.66,
  LOW = 0.35,
  LEAST = 6.5,
  FAR = 4;
export const make = (read, submit, truth) => {
  const { things, bodies, time, sky, ground, from } = read;
  const flies = (o, p, most) => {
    const d = sky.blows(),
      n = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 1,
      t = time.now(),
      /* 불려 가다 벽이나 둔덕에 막히면 거기 떨어진다 */ P = [p];
    for (let s = 0.4; s <= most + 1e-9; s += 0.4) {
      const x = p[0] + (d[0] / n) * s,
        z = p[2] + (d[1] / n) * s,
        a = P.at(-1),
        f = from.floors(x, z, o.k).find((q) => q.y <= a[1] + 0.1 && !bodies.of(q.k));
      if (!f || !from.clear([a[0], a[1] + 0.15, a[2]], [x, a[1] + 0.15, z])) break;
      P.push([x, Math.min(a[1], f.y), z]);
    }
    if (P.length < 2) return null;
    const L = P.reduce((s, q, i) => (i ? s + Math.sqrt((q[0] - P[i - 1][0]) * (q[0] - P[i - 1][0]) + (q[1] - P[i - 1][1]) * (q[1] - P[i - 1][1]) + (q[2] - P[i - 1][2]) * (q[2] - P[i - 1][2])) : 0), 0),
      sec = Math.sqrt((2 * L) / 9.8);
    return { way: P, from: t, v: L / sec, end: t + Math.max(1, Math.ceil(sec)), q: things.at(o.k, t).q, falls: 1 };
  };
  return {
    run: () => {
      const t = time.now(),
        v = sky.wind() * GUST;
      if (t % HOUR !== AT || sky.wind() < LEAST) return;
      for (const o of things.all()) {
        const K = truth.kinds[o.kind];
        if (!K?.air || K.alive || o.at.hung !== undefined || o.at.twig !== undefined || from.tied(o.k)) continue;
        const kg = things.load(o.k),
          who = o.at.hand?.length === 1 ? bodies.of(o.at.hand[0]) : null,
          p = things.at(o.k, t).p;
        if (!who && !things.still(o.k)) continue;
        if (from.breeze.lee(p, o.k)) continue;
        const F = AIR * K.air * v * v * (who ? o.n : LOW),
          hold = who ? 25 + 4.5 * who.strong * 12 : (K.rub ?? 0.6) * (kg / o.n) * 9.8;
        if (F <= hold || (!who && things.kept(o.k).length)) continue;
        const at = flies(o, p, Math.min(FAR, 0.4 + 2 * (F / hold - 1)));
        if (!at) continue;
        if (who) submit([['things.let', o.k, who.k, at]], who.k);
        else submit([['things.move', o.k, o.n, o.at, at]], o.k);
      }
    },
  };
};
