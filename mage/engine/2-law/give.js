// 건네기. 두 사람의 손이 만나는 일이다: 내민 채로 있고, 그 손이 쥐는 초에 내 손을 뗀다. 안 받으면 안 간다
export const needs = { read: ['things.of', 'things.at', 'things.form', 'bodies.of', 'time.now', 'from.find'], submit: ['things.let', 'news.put'] };
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const what = (g, who) => {
    const f = from.find(who, g.what),
      o = f && things.of(f.k);
    return o?.at.hand?.includes(who) ? { k: f.k, o, n: Math.min(g.n ?? o.n, o.n) } : null;
  };
  // 내미는 상대
  const whom = (g, who) => {
    const q = g.to.hand === 1 ? who : from.find(who, g.to.hand, g.eyes)?.k;
    return q && bodies.of(q)?.alive ? q : null;
  };
  return {
    /* 뻗은 손은 다음 초에 눈에 들어온다 */ begin: (g, who) => {
      const x = what(g, who),
        q = whom(g, who),
        t = time.now();
      if (x && q) submit([['news.put', { t: t + 1, kind: 'deed', offer: 1, by: who, p: things.at(x.k, t).p, like: x.o.kind, n: x.n, wide: things.form(x.k).wide, a: { hand: [who], who: [who] }, b: { hand: [q], who: [q] }, loud: 0, far: 9 }]], who);
    },
    due: () => null,
    wants: (g, who) => {
      const x = what(g, who),
        q = whom(g, who);
      return x && q ? [{ on: x.k, kind: 'let', n: x.n, to: q }] : [];
    },
    // 그 손이 쥔 만큼 내 손을 뗀다. 남은 것은 아직 내민 채다
    sofar: (g, who, got) => {
      const w = got.find((o) => o.to !== undefined && o.n > 1e-9);
      if (!w) return g;
      submit([['things.let', w.on, who, null, w.n, w.to]], who);
      return { ...g, n: (g.n ?? things.of(w.on).n) - w.n };
    },
    /* 때가 다하도록 안 받았다 */ done: () => false,
  };
};
