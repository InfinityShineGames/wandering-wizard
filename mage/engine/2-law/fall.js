import { spin } from '../0-kernel/shape.js';
// 떨어짐. 놓인 것 밑에 아무것도 없으면 내려가기 시작하고, 닿는 초에 그 면에 놓인다. 까닭은 묻지 않는다
export const needs = { read: ['things.of', 'things.at', 'things.kg', 'things.form', 'things.near', 'things.still', 'things.seat', 'things.on', 'bodies.of', 'time.now', 'from.rests', 'from.floors', 'from.tied'], submit: ['things.move', 'news.put'], on: ['things.place', 'joins', 'ground'] };
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const drop = (o, t) => {
    const w = things.at(o.k, t),
      p = w.p,
      s = from.floors(p[0], p[2], o.k).find((y) => y.y <= p[1] + 0.03);
    if (!s || p[1] - s.y < 0.03) return;
    const h = p[1] - s.y,
      sec = Math.sqrt((2 * h) / 9.8);
    submit([['things.move', o.k, o.n, o.at, { way: [p, [p[0], s.y, p[2]]], from: t, v: h / sec, end: t + Math.max(1, Math.ceil(sec)), q: w.q, falls: 1 }]], o.k);
  };
  return {
    // moved: [{ k, from 떠난 자리 }]
    run: (moved) => {
      const t = time.now(),
        S = new Set(),
        around = (p, r) => {
          for (const n of things.near(p, r, t)) if (things.still(n.k)) S.add(n.k);
        };
      for (const m of moved) {
        const o = things.of(m.k),
          r = o ? things.form(m.k).reach : 0.6;
        if (o && things.still(m.k)) S.add(m.k);
        if (m.from?.p) {
          const b = m.from.on === undefined ? { p: [0, 0, 0], q: [0, 0, 0, 1] } : things.of(m.from.on) && things.at(m.from.on, t);
          if (b) around(m.from.on === undefined ? m.from.p : spin(b.q, m.from.p).map((v, i) => v + b.p[i]), r);
        }
      }
      for (const k of [...S].sort((a, b) => a - b)) {
        const o = things.of(k);
        /* 매인 것이 버티는지는 이어짐의 법칙이 센다 */ if (bodies.of(k) || from.tied(k) || o.at.hung !== undefined || o.at.twig !== undefined) continue;
        if (!from.rests(k).length) drop(o, t);
      }
    },
    // 떨어지던 것이 닿는 초
    land: (k) => {
      const o = things.of(k),
        t = time.now(),
        w = o.at.way,
        p = w.at(-1),
        kg = things.kg(k),
        s = from.floors(p[0], p[2], k).find((y) => y.y <= p[1] + 0.03);
      submit(
        [
          ['things.move', k, o.n, o.at, things.seat(s ? s.k : 0, p, o.at.q, t)],
          ['news.put', { t, kind: 'event', p, what: { like: o.kind, n: o.n, fell: w[0][1] - p[1] }, loud: Math.min(1, 0.05 * kg * (w[0][1] - p[1])) }],
        ],
        k,
      );
    },
  };
};
