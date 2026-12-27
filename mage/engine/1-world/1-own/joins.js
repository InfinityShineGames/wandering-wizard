// 이어짐. 무엇의 어디와 무엇의 어디가 무엇으로 이어졌나. 저마다의 안쪽 자리로 적어, 물건이 움직이면 따라간다
const freeze = (o) => Object.freeze({ ...o, pa: Object.freeze([...o.pa]), pb: Object.freeze([...o.pb]), by: Object.freeze({ ...o.by }) });
export const make = () => {
  const M = new Map(),
    OF = new Map(),
    WAS = new Map() /* 방금 푼 것. 무엇이 풀렸는지 그 초에 묻는 법칙이 본다. 저장하지 않는다 */;
  let R = 0;
  const link = (j, on) => {
    for (const k of [j.a, j.b]) {
      if (!k) continue;
      if (on) (OF.get(k) ?? OF.set(k, new Set()).get(k)).add(j.i);
      else OF.get(k)?.delete(j.i);
    }
  };
  return {
    read: {
      of: (k) => [...(OF.get(k) ?? [])].sort((a, b) => a - b).map((i) => M.get(i)),
      all: () => [...M.values()],
      get: (i) => M.get(i) ?? null,
      was: (i) => WAS.get(i) ?? null,
    },
    /* 새 번호를 받는 것 */ fresh: ['tie'],
    can: { tie: (j) => j.a > 0 && j.a !== j.b, untie: (i) => M.has(i), turn: (i) => M.has(i) },
    do: {
      tie: (j, i) => {
        const o = freeze({ ...j, i });
        M.set(i, o);
        link(o, 1);
        R++;
      },
      untie: (i) => {
        link(M.get(i), 0);
        if (WAS.size > 256) WAS.clear();
        WAS.set(i, M.get(i));
        M.delete(i);
        R++;
      },
      // 더 감거나, 느슨해지거나, 부러져 다른 도막의 것이 된다
      turn: (i, d) => {
        const was = M.get(i);
        link(was, 0);
        const o = freeze({ ...was, ...d, by: { ...was.by, ...d.by } });
        M.set(i, o);
        link(o, 1);
        R++;
      },
    },
    rev: () => R,
    save: () => [...M.values()],
    load: (L) => {
      M.clear();
      OF.clear();
      for (const j of L) {
        const o = freeze(j);
        M.set(o.i, o);
        link(o, 1);
      }
      R++;
    },
  };
};
