import { drains, pores } from '../0-kernel/seep.js';
// 새는 것. 그릇 밖의 물은 서 있지 못하고 퍼진다. 쥔 물은 손가락 사이로, 그릇의 물은 벽의 틈으로 고인 깊이만큼 눌려 샌다. 틈이 막힌 벽은 안 샌다. 넘친 것은 처음부터 담기지 않는다
export const needs = { read: ['things.of', 'things.all', 'things.at', 'things.visc', 'things.cave', 'things.form', 'things.in', 'time.now'], submit: ['things.let', 'things.move'] };
// 한 움큼이 다 새는 동안(초). 잠정
const PALM = 20;
export const make = (read, submit, truth, known) => {
  const { things, time } = read,
    { kinds } = known;
  // 그 그릇의 물이 벽의 틈으로 다 나가는 데 걸리는 초. 안 새면 null
  const holds = (h) => {
    const m = truth.mats[kinds[h.kind].mat],
      K = drains(m),
      q = K && things.cave(h.k);
    if (!q) return null;
    const /* 고인 물(㎥) · 바닥(㎡) · 깊이(m) · 벽의 두께(m) */ V = things.in(h.k).filter((o) => things.visc(o.k) !== undefined).reduce((s, o) => s + o.n / truth.mats[kinds[o.kind].mat].dens, 0),
      A = q.L / 1000 / (q.top - q.low),
      deep = Math.min(q.top - q.low, V / A),
      th = 2 * Math.min(...things.form(h.k).boxes.flatMap((b) => b.h)),
      /* 틈을 지나는 빠르기는 그냥 떨어지는 물보다 빠를 수 없다 */ v = Math.min((K * (deep + th)) / th, pores(m) * Math.sqrt(19.6 * deep));
    return V / (v * (A + 2 * Math.sqrt(A) * deep));
  };
  return {
    run: (T) => {
      const t = time.now();
      for (const o of things.all()) {
        const K = kinds[o.kind];
        if (!K.flows || things.visc(o.k) === undefined) continue;
        /* 그릇 없이 놓여 있으면 쏟아진 것이다: 그 자리에 도로 놓아 물의 법칙(puddle)이 받게 한다 */ if (o.at.p && o.at.twig === undefined) {
          submit([['things.move', o.k, o.n, o.at, { ...o.at }]], o.k);
          continue;
        }
        const h = o.at.in === undefined ? null : things.of(o.at.in),
          sec = o.at.hand ? PALM : h && holds(h);
        if (sec === null) continue;
        const p = things.at(o.k, t).p,
          /* 쥔 때부터 샌다 */ n = Math.min(o.n, (o.n * Math.min(T, o.at.hand ? Math.max(1, t - (o.at.i ?? 0)) : T)) / sec),
          to = { p: [p[0], p[1] - 0.05, p[2]] };
        if (o.at.hand) submit([['things.let', o.k, o.at.hand[0], to, n]], o.at.hand[0]);
        else submit([['things.move', o.k, n, o.at, to]], o.at.in);
      }
    },
  };
};
