// 떨어짐. 놓인 것 밑에 아무것도 없으면 내려가기 시작하고, 닿는 초에 그 면에 놓인다. 까닭은 묻지 않는다
export const needs = { read: ['things.of', 'things.at', 'things.form', 'things.near', 'things.ways', 'bodies.of', 'time.now', 'from.rests', 'from.floors'], submit: ['things.move', 'news.put'], on: ['things.place', 'things.gone'] };
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const drop = (o, t) => {
    const p = o.at.p,
      s = from.floors(p[0], p[2], o.k).find((y) => y.y <= p[1] + 0.03);
    if (!s || p[1] - s.y < 0.03) return;
    const h = p[1] - s.y,
      sec = Math.sqrt((2 * h) / 9.8);
    submit([['things.move', o.k, o.n, o.at, { way: [p, [p[0], s.y, p[2]]], from: t, v: h / sec, end: t + Math.max(1, Math.ceil(sec)), q: o.at.q, falls: 1 }]], o.k);
  };
  return {
    // moved: [{ k, from 떠난 자리 }]
    run: (moved) => {
      const t = time.now(),
        S = new Set();
      for (const m of moved) {
        const o = things.of(m.k);
        if (o?.at.p) S.add(m.k);
        if (m.from?.p) for (const n of things.near(m.from.p, o ? things.form(m.k).reach : 0.6, t)) if (n.at.p) S.add(n.k);
      }
      for (const k of [...S].sort((a, b) => a - b)) {
        const o = things.of(k);
        if (!o?.at.p || o.at.hung !== undefined || o.at.twig !== undefined || bodies.of(k)) continue;
        if (!from.rests(k).length) drop(o, t);
      }
    },
    // 떨어지던 것이 닿는 초
    land: (k) => {
      const o = things.of(k),
        t = time.now(),
        w = o.at.way,
        p = w.at(-1),
        kg = o.n;
      submit(
        [
          ['things.move', k, o.n, o.at, { p, ...(o.at.q ? { q: o.at.q } : {}) }],
          ['news.put', { t, kind: 'event', p, what: { like: o.kind, n: o.n, fell: w[0][1] - p[1] }, loud: Math.min(1, 0.05 * kg * (w[0][1] - p[1])) }],
        ],
        k,
      );
    },
  };
};
