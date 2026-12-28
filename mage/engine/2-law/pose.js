// 자세. 앉고 눕고 선다. 몸도 자리를 차지하므로 남과 겹치면 물러난 데에 하고, 물러난 데에 받칠 것이 없으면 그 자세가 되지 않는다
import { overlap, boxOf, moved, facing, spin } from '../0-kernel/shape.js';
import { SHIFT } from '../0-kernel/body.js';
export const needs = { read: ['things.of', 'things.at', 'things.near', 'things.boxes', 'things.seat', 'things.load', 'bodies.of', 'joins.of', 'time.now', 'from.floors', 'from.up', 'from.clear', 'from.burden', 'from.lift', 'from.under'], submit: ['things.move', 'things.shape', 'bodies.feel'] };
export const make = (read, submit) => {
  const { things, bodies, joins, time, from } = read;
  // 어디에 어떻게 할 셈인가
  const plan = (g, who) => {
    const here = things.at(who, time.now()),
      q = g.dir ? facing(g.dir[0], g.dir[1]) : here.q,
      p = g.at ?? here.p,
      x = p[0] - here.p[0],
      z = p[2] - here.p[2];
    /* 한 걸음 안에서만 */ return x * x + z * z > SHIFT * SHIFT ? null : { p, q, from: here.p, shape: from.up(who, g.pose) };
  };
  return {
    begin: () => {},
    due: (g) => (g.pose === 'lie' ? 3 : 2),
    wants: (g, who) => {
      const m = plan(g, who);
      return m ? [{ on: 'room', kind: 'room', from: m.from, p: m.p, boxes: m.shape.map((o) => moved(boxOf(o), m.p, m.q)) }] : [];
    },
    done: (g, who, got) => {
      const m = plan(g, who),
        o = things.of(who),
        t = time.now();
      if (!m || !got.length) return false;
      /* 저를 누르는 것을 밀어낼 힘이 없으면 그대로 깔려 있다 */ const on = from.burden(who);
      if (on > from.lift(who)) {
        submit([['bodies.feel', who, { what: 'press', n: Math.round(on) }]], who);
        return false;
      }
      const p = got[0].p,
        here = m.from,
        s = from.floors(p[0], p[2], who).find((y) => y.y <= p[1] + 0.2 && y.y <= here[1] + 0.8 && !y.slight && !bodies.of(y.k) && /* 제 위에 얹힌 것은 저를 못 받친다 */ things.of(y.k)?.at.on !== who),
        /* 앉거나 누우면 몸의 밑이 다 얹혀야 한다. 단단한 것 속으로는 못 들어간다: 이미 끼여 있던 만큼까지는 된다 */ rests = g.pose === 'lie' || g.pose === 'sit',
        low = s && from.under.at(who, m.shape[0], [p[0], rests ? Math.min(p[1], here[1] + 0.6) : s.y, p[2]], m.q, !rests),
        was = low?.laps > from.under.SQUEEZE ? (from.under.of(who)?.laps ?? 0) : 0;
      if (low && ((rests && !low.holds) || low.laps > Math.max(from.under.SQUEEZE, was + 0.01))) return false;
      /* 가슴 높이로 곧게 트여 있어야 한다: 벽 너머에 앉을 수 없다 */ if (!s || s.y < p[1] - 0.3 || !from.clear([here[0], Math.max(here[1], s.y) + 0.9, here[2]], [p[0], Math.max(here[1], s.y) + 0.9, p[2]])) return false;
      const up = !!low && low.y > s.y + 0.01,
        at = [p[0], up ? low.y : s.y, p[2]],
        L = m.shape.map((r) => moved(boxOf(r), at, m.q));
      /* 먼저 있던 몸은 물러나지 않는다 */ for (const b of things.near(at, 1, t)) if (b.k !== who && bodies.of(b.k) && !b.at.way) for (const c of things.boxes(b.k, t)) if (L.some((a) => overlap(a, c) > 0.05)) return false;
      /* 몸이 들어설 데에 있던 것은 밀려난다: 매여 있지 않고, 몸이 미는 힘보다 가벼우면. 물에 뜬 통도 그렇게 비켜난다 */ const away = [];
      for (const k of low?.into ?? []) {
        const q = things.of(k),
          w = things.at(k, t);
        if (joins.of(k).length || !q.at.p || things.load(k) > from.lift(who)) return false;
        const c = things.boxes(k, t),
          x = w.p[0] - at[0],
          z = w.p[2] - at[2],
          n = Math.sqrt(x * x + z * z),
          /* 가운데면 보고 선 쪽으로 */ d = n > 0.02 ? [x / n, z / n] : ((f) => [f[0], f[2]])(spin(m.q, [0, 0, 1])),
          far = Math.max(...L.map((a) => Math.abs(a.c[0] - at[0]) + Math.max(a.e[0], a.e[2]))) + Math.max(...c.map((b) => Math.max(b.e[0], b.e[2]))),
          to = [w.p[0] + d[0] * Math.max(0, far - n), w.p[1], w.p[2] + d[1] * Math.max(0, far - n)],
          B = c.map((b) => ({ ...b, c: [b.c[0] + to[0] - w.p[0], b.c[1], b.c[2] + to[2] - w.p[2]] }));
        /* 밀려날 데가 막혔으면 못 민다 */ if (!from.clear([at[0], w.p[1] + 0.05, at[2]], [to[0], w.p[1] + 0.05, to[2]])) return false;
        for (const r of things.near(to, 1, t)) if (r.k !== k && r.k !== who && !things.of(r.k).at.in && B.some((b) => things.boxes(r.k, t).some((e) => overlap(b, e) > 0.05))) return false;
        away.push(['things.move', k, q.n, q.at, { ...q.at, p: to, q: w.q, ...(q.at.on !== undefined ? { on: undefined } : {}) }]);
      }
      submit([...away, ['things.move', who, 1, o.at, things.seat(up ? low.by : s.k, at, m.q, t)], ['things.shape', who, m.shape]], who);
    },
  };
};
