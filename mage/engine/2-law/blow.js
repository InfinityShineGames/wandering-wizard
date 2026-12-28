// 쥔 것에 걸리는 힘과 쥔 손이 버티는 힘. 제 무게와 바람과 물이 당기는 것을 모두 더해, 쥔 손들이 버티는 것을 모두 더한 것과 견준다. 넘으면 손에서 빠진다. 무엇이 당기는지는 묻지 않는다
// 들고 있던 무게가 달라진 초는 carry 가 본다. 여기는 바람과 물이 한 분 사이에 몰아치는 만큼이다
export const needs = {
  read: ['things.of', 'things.at', 'things.held', 'things.load', 'bodies.of', 'bodies.all', 'time.now', 'sky.wind', 'from.currents', 'from.bearing'],
  submit: ['things.let'],
};
import { clasp, FULL, might } from '../1-world/2-from/pushes.js';
// 한 분 사이에 몰아치는 바람은 가운데 바람의 이만큼 세다(옛 엔진의 값. 잰 값 1.3 ~ 1.5의 밑)
const GUST = 1.25,
  G = 9.8;
export const make = (read, submit) => {
  const { things, bodies, time, sky, from } = read;
  // 이 손이 무게를 버티고도 더 쥐고 있는 힘(N). 버티는 무게까지 온 힘을 넘지는 못한다
  const spare = (h) => {
    const b = bodies.of(h),
      a = b.hands?.act;
    return Math.max(0, Math.min(clasp(b, a?.do === 'force' ? a.size : undefined), FULL * might(b) - from.bearing(h) * G));
  };
  return {
    run: () => {
      const t = time.now(),
        L = new Set(bodies.all().flatMap((b) => things.held(b.k).map((o) => o.k)));
      for (const k of L) {
        const o = things.of(k),
          /* 물과 함께 떠가는 손의 것은 물이 당기지 않는다 */ with0 = o.at.hand.some((h) => things.of(h).at.way?.floats),
          W = things.load(k) * G,
          P = from.currents(k, sky.wind() * GUST).filter((x) => !(x[2] && with0));
        if (!P.length) continue;
        const F = P.reduce((s, [, f]) => [s[0] + f[0] * o.n, s[1] + f[1], s[2] + f[2] * o.n], [0, -W, 0]);
        if (Math.sqrt(F[0] * F[0] + F[1] * F[1] + F[2] * F[2]) <= W + o.at.hand.reduce((s, h) => s + spare(h), 0)) continue;
        const w = things.at(k, t);
        for (const h of o.at.hand) submit([['things.let', k, h, { p: w.p, q: w.q }]], h);
      }
    },
  };
};
