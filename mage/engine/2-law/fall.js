import { spin } from '../0-kernel/shape.js';
// 떨어짐. 놓인 것 밑에 아무것도 없으면 내려가기 시작하고, 닿는 초에 그 면에 놓인다. 까닭은 묻지 않는다
export const needs = { read: ['things.of', 'things.at', 'things.kg', 'things.form', 'things.boxes', 'things.near', 'things.still', 'things.seat', 'things.on', 'bodies.of', 'time.now', 'from.borne', 'from.gap', 'from.base', 'from.tied', 'from.float'], submit: ['things.move', 'news.put'], on: ['things.place', 'joins', 'ground'] };
export const make = (read, submit) => {
  const { things, bodies, time, from } = read;
  const drop = (o, t) => {
    const w = things.at(o.k, t),
      p = w.p,
      /* 물에 뜨는 것은 물낯까지만 내려간다 */ y = from.float.at(o.k, p),
      /* 모양의 어디든 먼저 닿는 데까지 */ gap = from.gap(o.k, things.boxes(o.k, t)),
      h = y === null ? gap : Math.min(gap ?? Infinity, p[1] - y);
    if (h === null || h < 0.03) return null;
    const sec = Math.sqrt((2 * h) / 9.8);
    return [['things.move', o.k, o.n, o.at, { way: [p, [p[0], p[1] - h, p[2]]], from: t, v: h / sec, end: t + Math.max(1, Math.ceil(sec)), q: w.q, falls: 1 }]];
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
      /* 받침을 잃은 것을 모두 본 뒤에 한꺼번에 떨어뜨린다. 하나씩 하면 밑의 것과 그 위의 것이 함께 내려가는지가 번호를 탄다 */ const L = [];
      for (const k of [...S].sort((a, b) => a - b)) {
        const o = things.of(k);
        /* 매인 것이 버티는지는 이어짐의 법칙이 센다 */ if (from.tied(k) || o.at.hung !== undefined || o.at.twig !== undefined) continue;
        /* 몸도 같다: 발밑이 없어지면 떨어진다 */ if (!from.borne(k)) L.push([k, drop(o, t)]);
      }
      for (const [k, ops] of L) if (ops) submit(ops, k);
    },
    // 떨어지던 것이 닿는 초
    land: (k) => {
      const o = things.of(k),
        t = time.now(),
        w = o.at.way,
        p = w.at(-1),
        kg = things.kg(k);
      submit(
        [
          ['things.move', k, o.n, o.at, things.seat(from.base(k, p, o.at.q), p, o.at.q, t)],
          ['news.put', { t, kind: 'event', p, what: { like: o.kind, n: o.n, fell: w[0][1] - p[1] }, loud: Math.min(1, 0.05 * kg * (w[0][1] - p[1])) }],
        ],
        k,
      );
    },
  };
};
