// 났지만 아직 사람에게 닿지 않은 말과 일, 그리고 이어지고 있는 소리. 닿거나 그치면 지운다
const freeze = (o) => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    for (const k in o) freeze(o[k]);
    Object.freeze(o);
  }
  return o;
};
export const make = () => {
  let L = [],
    H = {};
  return {
    read: {
      // t 초까지 난 것. 난 차례가 아니라 내용의 차례로 준다
      due: (t) => L.filter((o) => o.t <= t).sort((a, b) => a.t - b.t || (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)),
      next: () => L.reduce((m, o) => Math.min(m, o.t), Infinity),
      hums: () => Object.values(H),
    },
    can: {},
    do: {
      put: (o) => {
        L = [...L, freeze(structuredClone(o))];
      },
      hum: (k, o) => {
        H = { ...H, [k]: freeze({ ...structuredClone(o), k }) };
      },
      hush: (k) => {
        const { [k]: _, ...rest } = H;
        H = rest;
      },
      clear: (t) => {
        L = L.filter((o) => o.t > t);
      },
    },
    rev: () => 0,
    save: () => ({ L, H }),
    load: (o) => {
      L = o.L.map((x) => freeze(structuredClone(x)));
      H = Object.fromEntries(Object.entries(o.H).map(([k, x]) => [k, freeze(structuredClone(x))]));
    },
  };
};
