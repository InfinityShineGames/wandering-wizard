// 손을 편다. 쥐고 있던 것은 그 손 밑으로 떨어지기 시작한다
export const needs = { read: ['things.at', 'time.now', 'from.find'], submit: ['things.let'] };
export const make = (read, submit) => {
  const { things, time, from } = read;
  return {
    begin: () => {},
    due: () => 1,
    wants: () => [],
    done: (g, who) => {
      const f = from.find(who, g.what);
      if (!f) return false;
      const w = things.at(f.k, time.now());
      submit([['things.let', f.k, who, { p: w.p, q: w.q }, g.n]], who);
    },
  };
};
