// 손을 편다. 쥐고 있던 것은 그 손 밑으로 떨어지기 시작한다
export const needs = { read: ['things.of', 'things.at', 'time.now', 'from.find'], submit: ['things.move'] };
export const make = (read, submit) => {
  const { things, time, from } = read;
  return {
    begin: () => {},
    due: () => 1,
    wants: () => [],
    done: (g, who) => {
      const f = from.find(who, g.what);
      if (!f) return;
      const o = things.of(f.k),
        L = o.at.hand.filter((k) => k !== who),
        w = things.at(f.k, time.now());
      submit([['things.move', f.k, Math.min(g.n ?? o.n, o.n), o.at, L.length ? { hand: L, i: o.at.i } : { p: w.p, q: w.q }]], who);
    },
  };
};
