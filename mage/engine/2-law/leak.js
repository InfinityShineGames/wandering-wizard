// 새는 것. 그릇 밖의 물은 서 있지 못하고 퍼진다. 쥔 물은 손가락 사이로, 천과 짚으로 엮은 그릇의 물은 밑으로 샌다. 넘친 것은 처음부터 담기지 않는다
export const needs = { read: ['things.of', 'things.all', 'things.at', 'things.visc', 'time.now'], submit: ['things.let', 'things.move'] };
// 한 움큼이 다 새는 동안 · 엮은 그릇 한 벌이 비는 동안(초). 잠정
const PALM = 20,
  WEAVE = 120;
export const make = (read, submit, truth, known) => {
  const { things, time } = read,
    { kinds } = known;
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
          sec = o.at.hand ? PALM : h && truth.mats[kinds[h.kind].mat].soft ? WEAVE : null;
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
