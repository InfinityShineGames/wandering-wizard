// 때와 씨앗. 초는 정수이고, 세계가 서는 첫날 0시가 0이다
export const make = ({ seed = 1, t = 0 } = {}) => {
  let now = t,
    root = seed;
  return {
    read: { now: () => now, seed: () => root },
    can: {},
    do: { step: (s) => (now += s) },
    rev: () => 0,
    save: () => ({ t: now, seed: root }),
    load: (o) => {
      now = o.t;
      root = o.seed;
    },
  };
};
