// 손이 한 일은 눈에 보인다. 물건이 손에 들리거나 손을 떠나거나 입과 몸으로 가면, 곁에 있는 사람의 눈에 닿을 소식이 된다
// 무엇이 어디서 어디로 갔는지뿐이다. 무슨 뜻으로 했는지도, 누구 것인지도 없다
export const needs = { read: ['things.of', 'things.at', 'things.form', 'bodies.of', 'time.now'], submit: ['news.put'], on: ['things.place'] };
// 남의 손놀림이 눈에 들어오는 가장 먼 데(m). 옛 엔진(world.emit)의 아홉 걸음
export const FAR = 9;
export const make = (read, submit) => {
  const { things, bodies, time } = read;
  // 자리 하나를 겉으로 보이는 대로. 몸이 끼어 있으면 who
  const side = (a, t) => {
    if (!a) return null;
    if (a.hand) return { hand: a.hand, who: a.hand };
    for (const w of ['gut', 'worn', 'back']) if (a[w] !== undefined) return { [w]: 1, who: [a[w]] };
    if (a.in !== undefined) {
      const c = things.of(a.in);
      return c ? { in: c.kind, p: things.at(a.in, t).p } : null;
    }
    if (a.p) return { p: a.on === undefined || !things.of(a.on) ? a.p : things.at(a.on, t).p };
    return a.twig !== undefined ? { p: a.p ?? null } : null;
  };
  return {
    run: (moves) => {
      const t = time.now();
      for (const m of moves) {
        const o = m.to === undefined ? null : things.of(m.to);
        if (!o || !m.from || (bodies.of(o.k) && o.at.back === undefined && m.from.back === undefined)) continue;
        const a = side(m.from, t),
          b = side(o.at, t);
        if (!a || !b || (!a.who && !b.who)) continue;
        /* 새로 손을 댄 이, 없으면 손을 뗀 이 */ const fresh = (b.who ?? []).filter((k) => !a.who?.includes(k)),
          by = (fresh.length ? fresh : (a.who ?? []).filter((k) => !b.who?.includes(k)))[0] ?? (b.gut || b.worn || b.back ? b.who[0] : undefined);
        if (by === undefined || !bodies.of(by)) continue;
        submit([['news.put', { t, kind: 'deed', by, p: things.at(by, t).p, like: o.kind, n: Math.round(m.n * 100) / 100, wide: things.form(o.k).wide, a, b, ...(bodies.of(o.k) ? { body: o.k } : {}), loud: 0, far: FAR }]], by);
      }
    },
  };
};
