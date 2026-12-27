// 타는 불. 무엇에 붙었고 얼마나 세고 어느 불에서 옮았나. 무엇이 얼마나 탔는지는 그 물건의 상태(burnt)에 있다
const freeze = (o) => Object.freeze({ ...o });
export const make = () => {
  const M = new Map();
  let R = 0;
  return {
    read: {
      // { k 타는 물건의 번호, W 세기, t 붙은 때, from 옮아 온 불의 번호나 0, damp 물에 앗긴 열(J), ember 불꽃 없이 숯만 탄다, buried 재에 묻혔다 }
      of: (k) => M.get(k) ?? null,
      all: () => [...M.values()].sort((a, b) => a.k - b.k),
    },
    can: { light: (o) => o.k > 0 && !M.has(o.k), turn: (k) => M.has(k), damp: (k) => M.has(k), out: (k) => M.has(k) },
    do: {
      light: (o) => {
        M.set(o.k, freeze({ W: 0, from: 0, damp: 0, ...o }));
        R++;
      },
      // 세기가 달라지거나 숯이 되거나 재에 묻힌다
      turn: (k, d) => {
        M.set(k, freeze({ ...M.get(k), ...d }));
        R++;
      },
      // 물이나 비가 열을 앗아 간다. 0 밑으로는 내려가지 않는다
      damp: (k, J) => {
        const o = M.get(k);
        M.set(k, freeze({ ...o, damp: Math.max(0, o.damp + J) }));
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
