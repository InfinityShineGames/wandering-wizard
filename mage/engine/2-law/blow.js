// 센 바람이 손에 쥔 것을 채 간다. 바람을 받는 넓이만큼 당기고 손아귀가 버틴다. 놓인 것을 옮기고 넘어뜨리는 것은 받침의 법칙(strain)이 같은 힘으로 센다
export const needs = {
  read: ['things.at', 'things.held', 'bodies.all', 'time.now', 'sky.wind', 'from.currents'],
  submit: ['things.let'],
};
// 한 시간에 한 번 몰아친다 · 몰아칠 때의 몫 · 이보다 약한 바람은 아무것도 못 채 간다(m/s) · 손아귀가 버티는 힘(N): 여린 손과, 힘 1마다. 옛 엔진의 값
const HOUR = 3600,
  AT = 2700,
  GUST = 1.25,
  LEAST = 6.5,
  HAND = 25,
  GRIP = 54;
export const make = (read, submit) => {
  const { things, bodies, time, sky, from } = read;
  return {
    run: () => {
      const t = time.now();
      if (t % HOUR !== AT || sky.wind() < LEAST) return;
      for (const b of bodies.all())
        for (const o of things.held(b.k)) {
          if (o.at.hand.length > 1) continue;
          const F = from.currents(o.k, sky.wind() * GUST).reduce((s, [, f, wet]) => (wet ? s : [s[0] + f[0], s[1] + f[1], s[2] + f[2]]), [0, 0, 0]);
          if (Math.sqrt(F[0] * F[0] + F[1] * F[1] + F[2] * F[2]) * o.n <= HAND + GRIP * b.strong) continue;
          const w = things.at(o.k, t);
          submit([['things.let', o.k, b.k, { p: w.p, q: w.q }]], b.k);
        }
    },
  };
};
