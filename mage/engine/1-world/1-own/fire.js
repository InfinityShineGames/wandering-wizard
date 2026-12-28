// 타는 불. 무엇에 붙었고 얼마나 세고 어느 불에서 옮았나. 무엇이 얼마나 탔는지는 그 물건의 상태(burnt)에 있다
const freeze = (o) => Object.freeze({ ...o });
export const make = () => {
  const M = new Map();
  let R = 0;
  return {
    read: {
      // { k 타는 물건의 번호, W 세기, t 붙은 때, from 옮아 온 불의 번호나 0, on 겉 가운데 붙은 몫 · hot 붙은 겉의 온도 · at 그것을 적을 때 통째의 온도(셋은 번지는 동안만 있다. 없으면 온 겉이 붙어 통째의 온도다), ember 0 불꽃 · 1 불꽃 없이 타 들어간다 · 2 숯만 탄다 }. 얼마나 뜨거운지는 그 물건의 상태(heat)에 있다
      of: (k) => M.get(k) ?? null,
      all: () => [...M.values()].sort((a, b) => a.k - b.k),
    },
    can: { light: (o) => o.k > 0 && !M.has(o.k), turn: (k) => M.has(k), out: (k) => M.has(k) },
    do: {
      light: (o) => {
        M.set(o.k, freeze({ W: 0, from: 0, ...o }));
        R++;
      },
      // 세기가 달라지거나 숯이 된다
      turn: (k, d) => {
        M.set(k, freeze({ ...M.get(k), ...d }));
        R++;
      },
      out: (k) => {
        M.delete(k);
        R++;
      },
    },
    rev: () => R,
    save: () => [...M.values()].sort((a, b) => a.k - b.k),
    load: (L) => {
      M.clear();
      for (const o of L) M.set(o.k, freeze(o));
      R++;
    },
  };
};
