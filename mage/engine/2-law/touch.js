// 몸을 댄다. 손을 얹고 어깨를 감싸는 것이다. 물건은 하나도 안 움직이고, 닿은 사람이 살로 느낀다. 다정한지 성가신지는 느낀 사람이 안다
export const needs = { read: ['things.at', 'bodies.of', 'time.now', 'from.find', 'from.can'], submit: ['bodies.feel', 'news.put'] };
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  // 가슴 높이에 손이 닿아야 한다
  const near = (g, who) => {
    const f = from.find(who, g.to.hand, g.eyes),
      p = f && bodies.of(f.k) && things.at(f.k, time.now()).p;
    return p && from.can(who, [p[0], p[1] + 0.8, p[2]], { k: f.k }) ? f.k : null;
  };
  return {
    begin: () => {},
    due: () => 1,
    wants: (g, who) => {
      const q = near(g, who);
      return q ? [{ on: q, kind: 'whole', n: 1, d: 0, have: 99 }] : [];
    },
    done: (g, who, got) => {
      const q = near(g, who),
        t = time.now();
      if (!q || !got.length) return false;
      submit(
        [
          ['bodies.feel', q, { what: 'touch' }],
          ['news.put', { t, kind: 'deed', touch: 1, by: who, p: things.at(who, t).p, b: { hand: [q], who: [q] }, loud: 0, far: 9 }],
        ],
        who,
      );
    },
  };
};
