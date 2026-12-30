// 막힌 데의 공기에 실린 것. 어느 칸에 무엇이 얼마나 들었나만 쥔다. 칸이 어디인지는 2-from/cells 가, 어떻게 드나드는지는 공기의 법칙(2-law/vent)이 안다
const freeze = (o) => Object.freeze({ ...o, C: Object.freeze([...o.C]), smells: Object.freeze({ ...o.smells }) });
export const make = () => {
  let L = [],
    AT = new Map() /* 땅의 칸 → 그 공기 */,
    UP = new Map() /* 땅의 칸 → 지난 셈 뒤로 그 위에서 마른 물(kg) */,
    R = 0;
  const put = (S) => {
    L = S.map(freeze);
    AT = new Map(L.flatMap((o) => o.C.map((c) => [c, o])));
    R++;
  };
  return {
    read: {
      // [{ C 땅의 칸들, used 산소 가운데 쓴 몫 0 ~ 1, damp 바깥보다 더 든 김(kg/㎥), smells { 냄새: 진하기(1이면 겨우 맡는다) } }]. 바깥 공기와 같은 데는 없다
      all: () => L,
      // 그 땅의 칸의 공기. 바깥과 같으면 null
      of: (c) => AT.get(c) ?? null,
      up: () => [...UP],
      // 그 땅의 칸 위에서 지난 셈 뒤로 마른 물(kg)
      rising: (c) => UP.get(c) ?? 0,
    },
    can: { turn: (S) => S.every((o) => o.C.length && o.used >= 0 && o.used <= 1) },
    do: {
      turn: (S) => {
        put(S);
        UP.clear();
      },
      // 그 땅의 칸 위에서 물이 말랐다(kg). 0보다 작으면 공기에서 든 것이다
      steam: (c, kg) => void UP.set(c, (UP.get(c) ?? 0) + kg),
    },
    rev: () => R,
    save: () => ({ L, UP: [...UP] }),
    load: ({ L: S, UP: U } = { L: [], UP: [] }) => {
      put(S);
      UP = new Map(U);
    },
  };
};
