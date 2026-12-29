// 쓰는 것이 닳는다. 날은 깔깔한 것에 일한 만큼 무뎌지고
export const needs = { read: ['things.of', 'things.kg', 'things.form', 'bodies.all', 'from.find'], submit: ['things.turn', 'things.shape', 'things.lose', 'things.gain'] };
// 날 하나가 다 무뎌지는 데 드는 분: 옛 엔진은 하루 일(1.6e5J)에 스물다섯에 하나였다. 어른이 한 분에 2400J이니 1667분 ÷ 깔깔한 만큼. 잠정
const DULL = 1667;
export const make = (read, submit, truth, known) => {
  const { things, bodies, from } = read;
  return {
    run: (T) => {
      const m = T / 60;
      for (const b of bodies.all()) {
        if (!b.alive) continue;
        const a = b.hands?.act;
        if (a?.do === 'force' && a.with) {
          const f = from.find(b.k, a.with),
            o = f && things.of(f.k),
            D = o && !o.marks?.chip && truth.kinds[o.kind]?.dull;
          if (D) {
            const x = typeof b.hands.on === 'number' ? things.of(b.hands.on) : null,
              grit = truth.mats[known.kinds[x?.kind]?.mat]?.gritty ?? 1,
              d = (m * grit * (a.size ?? 1)) / DULL;
            if ((o.s.worn ?? 0) + d < 1) submit([['things.turn', o.k, { worn: d }]], b.k);
            else {
              /* 닳은 만큼 가벼워지고 이가 빠진 자국이 남는다 */ const kg = things.form(o.k).kg,
                r = Math.max(0.1, 1 - D.kg / kg),
                K = known.kinds[o.kind],
                { worn, ...s } = o.s;
              void worn;
              submit([['things.lose', o.k, o.n, o.at, truth.why.wear], ['things.gain', { kind: o.kind, n: o.n, s, shape: (o.shape ?? K.parts).map((p) => ({ ...p, fill: (p.fill ?? K.fill ?? 1) * r })), marks: { ...o.marks, chip: 1 } }, o.at, truth.why.wear]], b.k);
            }
          }
        }
      }
    },
  };
};
