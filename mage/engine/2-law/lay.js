// 얹기. 손에 든 것을 저 점에, 무엇의 속에, 누구의 손에 놓는다. 실제로 닿는 데까지 내려놓는다
export const needs = { read: ['things.of', 'things.in', 'things.form', 'things.seat', 'time.now', 'from.find', 'from.can', 'from.floors'], submit: ['things.move', 'things.let'] };
export const make = (read, submit) => {
  const { things, time, from } = read;
  // 그 속에 더 들어갈 L
  const room = (k) => {
    const f = things.form(k);
    return f.holds - things.in(k).reduce((s, o) => s + bulk(o.k, o.n), 0);
  };
  const bulk = (k, n) => {
    const f = things.form(k);
    return f.flows ? n : n * f.boxes.reduce((s, b) => s + 8000 * b.h[0] * b.h[1] * b.h[2], 0);
  };
  return {
    begin: () => {},
    due: () => 1,
    wants: () => [],
    done: (g, who) => {
      const f = from.find(who, g.what);
      if (!f) return;
      /* 여럿이 쥔 것은 제 손만 뗀다. 남의 손에 있는 채로 놓이지 않는다 */ const o = things.of(f.k),
        put = (n, at) => submit(o.at.hand.length > 1 ? [['things.let', f.k, who, at]] : [['things.move', f.k, n, o.at, at]], who),
        n = Math.min(g.n ?? o.n, o.n),
        to = g.to;
      if (to.in) {
        const c = from.find(who, to.in);
        if (!c || !things.form(c.k).holds) return;
        const one = bulk(f.k, 1),
          m = things.form(f.k).flows ? Math.min(n, room(c.k)) : Math.min(n, Math.floor(room(c.k) / one + 1e-9));
        if (m > 0) put(m, { in: c.k });
        return;
      }
      if (!to.p || !from.can(who, to.p, { k: f.k })) return;
      /* 가리킨 높이보다 조금 위에서 내려놓아 가장 먼저 닿는 면 */ const s = from.floors(to.p[0], to.p[2], f.k).find((y) => y.y <= to.p[1] + 0.15);
      if (s) put(n, things.seat(s.k, [to.p[0], s.y, to.p[2]], to.q, time.now()));
    },
  };
};
