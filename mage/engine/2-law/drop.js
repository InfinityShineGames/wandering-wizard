// 손을 편다. 쥐고 있던 것은 그 손 밑으로 떨어지기 시작한다
export const needs = { read: ['things.of', 'things.at', 'time.now', 'from.find', 'from.clear'], submit: ['things.let'] };
export const make = (read, submit) => {
  const { things, time, from } = read;
  return {
    begin: () => {},
    due: () => 1,
    wants: () => [],
    done: (g, who) => {
      const f = from.find(who, g.what);
      /* 제 손에 있는 것만 놓는다 */ if (!f || !things.of(f.k).at.hand?.includes(who)) return false;
      const t = time.now(),
        w = things.at(f.k, t),
        me = things.at(who, t).p,
        /* 손과 몸 사이에 벽이 있으면 팔을 거둔 채다 */ p = from.clear([me[0], w.p[1], me[2]], w.p) ? w.p : [me[0], w.p[1], me[2]];
      submit([['things.let', f.k, who, { p, q: w.q }, g.n]], who);
    },
  };
};
