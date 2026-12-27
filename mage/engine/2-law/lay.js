// 얹기. 손에 든 것을 저 점에, 무엇의 속에, 누구의 손에 놓는다. 실제로 닿는 데까지 내려놓는다
export const needs = { read: ['things.of', 'things.form', 'things.room', 'things.bulk', 'things.seat', 'time.now', 'from.find', 'from.can', 'from.floors'], submit: ['things.move', 'things.let'] };
export const make = (read, submit) => {
  const { things, time, from } = read;
  return {
    begin: () => {},
    due: () => 1,
    wants: () => [],
    done: (g, who, got) => {
      const f = from.find(who, g.what);
      if (!f) return false;
      /* 여럿이 쥔 것은 제 손만 뗀다. 남의 손에 있는 채로 놓이지 않는다 */ const o = things.of(f.k),
        put = (n, at) => submit(o.at.hand.length > 1 ? [['things.let', f.k, who, at]] : [['things.move', f.k, n, o.at, at]], who),
        n = Math.min(g.n ?? o.n, o.n),
        to = g.to;
      if (to.in) {
        const c = from.find(who, to.in);
        if (!c || !things.form(c.k).holds) return false;
        const one = things.bulk(f.k, 1),
          most = (things.room(c.k) * (got.find((w) => w.on === '속' + c.k)?.share ?? 1)) / one,
          m = Math.min(n, things.form(f.k).flows ? most : Math.floor(most + 1e-9));
        if (m <= 0) return false;
        put(m, { in: c.k });
        return;
      }
      if (!to.p || !from.can(who, to.p, { k: f.k })) return false;
      /* 가리킨 높이보다 조금 위에서 내려놓아 가장 먼저 닿는 면 */ const s = from.floors(to.p[0], to.p[2], f.k).find((y) => y.y <= to.p[1] + 0.15);
      if (!s) return false;
      put(n, things.seat(s.k, [to.p[0], s.y, to.p[2]], to.q, time.now()));
    },
  };
};
